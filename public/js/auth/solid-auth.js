import { discoverOIDC, registerClient } from "./oidc-discovery.js";
import { generateDpopKeyPair, createDpopProof, decodeJwt, base64UrlEncode } from "./dpop.js";
import { uuid } from "../utils/uuid.js";

const SESSION_KEY = "solidAuth";
const CLIENT_KEY = "solidAuthClient";

let currentSession = null;

/**
 * Get the current auth session
 */
export function getSessionInfo() {
  if (currentSession) {
    return { isLoggedIn: true, webId: currentSession.webId };
  }
  return { isLoggedIn: false, webId: null };
}

// ==================== Solid-OIDC Login ====================

/**
 * Start Solid-OIDC login flow
 * @param {string} issuer - IdP URL (e.g., "https://paa.pub")
 * @param {string} redirectUrl - URL to redirect back to
 * @param {string} clientName - App name for dynamic registration
 */
export async function solidLogin(issuer, redirectUrl, clientName = "Volunteer.RSVP") {
  const config = await discoverOIDC(issuer);

  // Build client_id as the URL to the JSON-LD client document
  const appOrigin = new URL(redirectUrl).origin;
  const clientIdUrl = `${appOrigin}/public/client-id.jsonld`;

  // Use cached client registration or register a new one
  const clientCacheKey = `${CLIENT_KEY}:${issuer}`;
  let client;
  try {
    const cached = localStorage.getItem(clientCacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      // Invalidate cache if redirect_uri changed (IdP binds client to registered URIs)
      if (parsed._redirectUrl === redirectUrl) {
        client = parsed;
      } else {
        localStorage.removeItem(clientCacheKey);
      }
    }
  } catch {}
  if (!client?.client_id) {
    client = await registerClient(config.registration_endpoint, clientName, [redirectUrl], {
      client_id: clientIdUrl,
      client_uri: appOrigin,
      scope: "openid webid profile"
    });
    client._redirectUrl = redirectUrl;
    localStorage.setItem(clientCacheKey, JSON.stringify(client));
  }

  // Generate PKCE
  const verifier = uuid() + uuid();
  const encoder = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(verifier));
  const challenge = base64UrlEncode(new Uint8Array(hash));

  // Generate DPoP key pair
  const keys = await generateDpopKeyPair();
  // Export private key as JWK for persistence (CryptoKey can't be serialized to JSON)
  const privateJwk = await crypto.subtle.exportKey("jwk", keys.privateKey);

  // Store state for callback
  const state = uuid().replace(/-/g, "");
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({
    issuer,
    state,
    verifier,
    clientId: client.client_id,
    redirectUrl,
    tokenEndpoint: config.token_endpoint,
    endSessionEndpoint: config.end_session_endpoint || null,
    dpopPrivateJwk: privateJwk,
    dpopPublicJwk: keys.publicJwk
  }));

  // Build authorization URL
  const authUrl = new URL(config.authorization_endpoint);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", client.client_id);
  authUrl.searchParams.set("redirect_uri", redirectUrl);
  authUrl.searchParams.set("scope", "openid webid profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  // Redirect to IdP
  window.location.href = authUrl.toString();
}

/**
 * Handle the redirect callback after IdP authorization
 * @returns {Promise<{isLoggedIn: boolean, webId: string|null}>}
 */
export async function handleRedirect() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");

  if (!code || !state) {
    // Not a redirect - try to restore session from storage
    return restoreSession();
  }

  // Always clean the URL immediately to prevent stale code reuse on reload
  const cleanUrl = window.location.origin + window.location.pathname;
  window.history.replaceState({}, "", cleanUrl);

  // Retrieve stored login state
  const storedStr = sessionStorage.getItem(SESSION_KEY);
  if (!storedStr) {
    console.error("[auth] No stored session state found for redirect");
    return restoreSession();
  }

  const stored = JSON.parse(storedStr);
  if (stored.state !== state) {
    console.error("[auth] State mismatch:", stored.state, "!==", state);
    sessionStorage.removeItem(SESSION_KEY);
    return restoreSession();
  }

  try {
    // Reimport DPoP private key
    const privateKey = await crypto.subtle.importKey(
      "jwk",
      stored.dpopPrivateJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"]
    );

    // Exchange code for tokens (Bearer mode — DPoP proof sent per-request instead)
    const tokenResponse = await fetch(stored.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: stored.redirectUrl,
        client_id: stored.clientId,
        code_verifier: stored.verifier
      })
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("[auth] Token exchange failed:", tokenResponse.status, errorText);
      sessionStorage.removeItem(SESSION_KEY);
      // Clear cached client registration — it may be stale
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(CLIENT_KEY)) localStorage.removeItem(key);
      }
      return restoreSession();
    }

    const tokens = await tokenResponse.json();

    // Extract WebID from ID token
    const { claims } = decodeJwt(tokens.id_token);
    const webId = claims.webid || claims.sub;

    // Determine token type from response
    const tokenType = tokens.token_type || "Bearer";

    // Store session
    currentSession = {
      webId,
      accessToken: tokens.access_token,
      tokenType,
      idToken: tokens.id_token,
      refreshToken: tokens.refresh_token || null,
      tokenEndpoint: stored.tokenEndpoint,
      endSessionEndpoint: stored.endSessionEndpoint,
      clientId: stored.clientId,
      issuer: stored.issuer,
      dpopPrivateJwk: stored.dpopPrivateJwk,
      dpopPublicJwk: stored.dpopPublicJwk
    };

    // Persist to localStorage for session restore
    localStorage.setItem(SESSION_KEY, JSON.stringify(currentSession));
    localStorage.setItem(LAST_IDP_KEY, stored.issuer);
    localStorage.removeItem("solidLastFedcm");

    // Clean up sessionStorage
    sessionStorage.removeItem(SESSION_KEY);

    return { isLoggedIn: true, webId };
  } catch (err) {
    console.error("[auth] Token exchange error:", err);
    return { isLoggedIn: false, webId: null };
  }
}

// ==================== FedCM Login ====================

const LAST_IDP_KEY = "solidLastIdp";

/**
 * Login using FedCM (Federated Credential Management)
 * @param {string} issuer - IdP URL (e.g., "https://paa.pub")
 * @param {string} clientId - Optional client ID (uses origin if not provided)
 * @returns {Promise<{isLoggedIn: boolean, webId: string|null}>}
 */
export async function fedcmLogin(issuer, clientId) {
  if (!("IdentityCredential" in window)) {
    throw new Error("FedCM is not supported in this browser");
  }

  const configUrl = issuer.replace(/\/+$/, "") + "/fedcm/config.json";

  try {
    const credential = await navigator.credentials.get({
      identity: {
        providers: [{
          configURL: configUrl,
          clientId: clientId || window.location.origin,
          loginHint: ""
        }]
      },
      mediation: "optional"
    });

    if (!credential || !credential.token) {
      return { isLoggedIn: false, webId: null };
    }

    // The token from FedCM is a JWT assertion
    const { claims } = decodeJwt(credential.token);
    const webId = claims.webid || claims.sub;

    // Generate DPoP keys for authenticated requests
    const keys = await generateDpopKeyPair();
    const privateJwk = await crypto.subtle.exportKey("jwk", keys.privateKey);

    currentSession = {
      webId,
      accessToken: credential.token,
      idToken: credential.token,
      refreshToken: null,
      tokenEndpoint: null,
      endSessionEndpoint: null,
      clientId: clientId || window.location.origin,
      issuer,
      dpopPrivateJwk: privateJwk,
      dpopPublicJwk: keys.publicJwk,
      fedcm: true
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(currentSession));
    localStorage.setItem(LAST_IDP_KEY, issuer);
    localStorage.setItem("solidLastFedcm", "1");
    return { isLoggedIn: true, webId };
  } catch (err) {
    if (err.name === "NotAllowedError" || err.name === "AbortError") {
      return { isLoggedIn: false, webId: null };
    }
    if (err.name === "NetworkError") {
      throw new Error("FedCM requires being already signed in to the Identity Provider. Please use Solid-OIDC login instead, or sign in to your IdP first.");
    }
    throw err;
  }
}

// Well-known Solid IdPs to probe for FedCM support
const KNOWN_SOLID_IDPS = [
  "https://solidcommunity.net",
  "https://login.inrupt.com",
  "https://solidweb.org",
  "https://paa.pub",
];

/**
 * Check whether an IdP supports FedCM by fetching its config endpoint.
 * @param {string} issuer
 * @returns {Promise<boolean>}
 */
async function checkFedcmSupport(issuer) {
  try {
    const resp = await fetch(issuer.replace(/\/+$/, "") + "/fedcm/config.json", {
      method: "HEAD",
      mode: "cors",
      signal: AbortSignal.timeout(3000)
    });
    return resp.ok;
  } catch {
    return false;
  }
}

/**
 * Discover which known Solid IdPs support FedCM.
 * Probes in parallel, caches results in sessionStorage.
 * @returns {Promise<string[]>} List of IdP URLs that support FedCM
 */
export async function discoverFedcmProviders() {
  // Return cached result if available
  try {
    const cached = sessionStorage.getItem("fedcmProviders");
    if (cached) return JSON.parse(cached);
  } catch {}

  // Build candidate list: last-used IdP + well-known
  const lastIdp = localStorage.getItem(LAST_IDP_KEY);
  const candidates = lastIdp
    ? [lastIdp, ...KNOWN_SOLID_IDPS.filter(u => u !== lastIdp)]
    : KNOWN_SOLID_IDPS;

  // Probe all in parallel
  const results = await Promise.all(
    candidates.map(async (idp) => ({ idp, ok: await checkFedcmSupport(idp) }))
  );
  const supported = results.filter(r => r.ok).map(r => r.idp);

  sessionStorage.setItem("fedcmProviders", JSON.stringify(supported));
  return supported;
}

/**
 * Try FedCM auto-login using the user's last-used IdP.
 * Only attempts if the previous login was via FedCM.
 * @returns {Promise<{isLoggedIn: boolean, webId: string|null}>}
 */
export async function fedcmAutoLogin() {
  if (!("IdentityCredential" in window)) {
    return { isLoggedIn: false, webId: null };
  }

  const lastIdp = localStorage.getItem(LAST_IDP_KEY);
  const lastWasFedcm = localStorage.getItem("solidLastFedcm") === "1";
  if (!lastIdp || !lastWasFedcm) {
    return { isLoggedIn: false, webId: null };
  }

  try {
    return await fedcmLogin(lastIdp);
  } catch {
    return { isLoggedIn: false, webId: null };
  }
}

/**
 * Try FedCM login with all verified providers.
 * Probes each for support first, then calls fedcmLogin for each supported one
 * until one succeeds or all are dismissed.
 * @param {string[]} providers - Pre-verified IdP URLs (from discoverFedcmProviders)
 * @returns {Promise<{isLoggedIn: boolean, webId: string|null}>}
 */
export async function fedcmLoginAny(providers) {
  if (!("IdentityCredential" in window) || providers.length === 0) {
    return { isLoggedIn: false, webId: null };
  }

  for (const idp of providers) {
    try {
      const result = await fedcmLogin(idp);
      if (result.isLoggedIn) return result;
    } catch {
      // Dismissed or error — try next
    }
  }

  return { isLoggedIn: false, webId: null };
}

// ==================== Session Management ====================

/**
 * Restore session from localStorage
 */
function restoreSession() {
  const stored = localStorage.getItem(SESSION_KEY);
  if (!stored) return { isLoggedIn: false, webId: null };

  try {
    currentSession = JSON.parse(stored);
    return { isLoggedIn: true, webId: currentSession.webId };
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return { isLoggedIn: false, webId: null };
  }
}

/**
 * Logout and clear session
 */
export async function solidLogoutUser() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  currentSession = null;
}

// ==================== Authenticated Fetch ====================

/**
 * Get an authenticated fetch function that attaches DPoP proofs
 * @returns {function} fetch function with auth headers
 */
export function getAuthFetch() {
  return async function authFetch(url, options = {}) {
    if (!currentSession) return fetch(url, options);

    const method = (options.method || "GET").toUpperCase();
    const rawUrl = typeof url === "string" ? url : url.toString();
    const headers = new Headers(options.headers || {});

    if (currentSession.tokenType === "DPoP" && currentSession.dpopPrivateJwk) {
      try {
        // Strip query string and fragment for DPoP htu (RFC 9449 §4.2)
        const targetUrl = rawUrl.split("?")[0].split("#")[0];
        const privateKey = await crypto.subtle.importKey(
          "jwk",
          currentSession.dpopPrivateJwk,
          { name: "ECDSA", namedCurve: "P-256" },
          false,
          ["sign"]
        );
        const dpopProof = await createDpopProof(
          privateKey, currentSession.dpopPublicJwk, method, targetUrl,
          currentSession.accessToken
        );
        headers.set("Authorization", `DPoP ${currentSession.accessToken}`);
        headers.set("DPoP", dpopProof);
      } catch (err) {
        console.error("[auth] DPoP proof failed, falling back to Bearer:", err);
        headers.set("Authorization", `Bearer ${currentSession.accessToken}`);
      }
    } else {
      headers.set("Authorization", `Bearer ${currentSession.accessToken}`);
    }

    const response = await fetch(url, { ...options, headers });

    // If we get 401 with an auth token, the token has expired
    if (response.status === 401 && currentSession) {
      console.warn("[auth] Token expired — clearing session");
      localStorage.removeItem(SESSION_KEY);
      currentSession = null;
      // Redirect once — guard against multiple 401s in the same page
      if (typeof window !== "undefined" && !window._authRedirecting) {
        window._authRedirecting = true;
        const returnTo = window.location.pathname + window.location.search;
        window.location.href = `index.html?returnTo=${encodeURIComponent(returnTo)}`;
      }
    }

    return response;
  };
}
