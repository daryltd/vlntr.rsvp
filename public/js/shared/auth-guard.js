/**
 * Shared auth guard for multi-page app.
 * Handles session restoration and redirects to login page.
 */

import { handleRedirect, getSessionInfo } from "../auth/solid-auth.js";
import { discoverPods, ensureContainers } from "../pod/pod-manager.js";

const POD_URL_KEY = "solidPodUrl";
const CONTAINERS_OK_KEY = "solidContainersOk";

/**
 * Require authentication. Redirects to index.html if not logged in.
 * @returns {Promise<{webId: string, podUrl: string}>}
 */
export async function requireAuth() {
  const ctx = await tryAuth();
  if (!ctx) {
    const returnTo = window.location.pathname + window.location.search;
    window.location.href = `index.html?returnTo=${encodeURIComponent(returnTo)}`;
    // Throw to prevent further execution in the calling page
    throw new Error("Not authenticated — redirecting to login");
  }
  return ctx;
}

/**
 * Try to authenticate without redirecting.
 * @returns {Promise<{webId: string, podUrl: string}|null>}
 */
export async function tryAuth() {
  // Handle OIDC redirect callback (code + state in URL)
  const params = new URLSearchParams(window.location.search);
  if (params.has("code") && params.has("state")) {
    const sessionInfo = await handleRedirect();
    if (sessionInfo.isLoggedIn) {
      return await resolveCtx(sessionInfo.webId);
    }
    return null;
  }

  // Check existing session
  const { isLoggedIn, webId } = getSessionInfo();
  if (!isLoggedIn || !webId) {
    // Try restoring via handleRedirect (which calls restoreSession internally)
    const sessionInfo = await handleRedirect();
    if (!sessionInfo.isLoggedIn) return null;
    return await resolveCtx(sessionInfo.webId);
  }

  return await resolveCtx(webId);
}

async function resolveCtx(webId) {
  // Try cached pod URL first
  let podUrl = localStorage.getItem(POD_URL_KEY);
  if (!podUrl) {
    const pods = await discoverPods(webId);
    if (pods.length === 0) return null;
    podUrl = pods[0];
    localStorage.setItem(POD_URL_KEY, podUrl);
  }
  if (!sessionStorage.getItem(CONTAINERS_OK_KEY)) {
    await ensureContainers(podUrl);
    sessionStorage.setItem(CONTAINERS_OK_KEY, "1");
  }
  return { webId, podUrl };
}

/**
 * Clear stored pod URL on logout.
 */
export function clearAuthState() {
  localStorage.removeItem(POD_URL_KEY);
  sessionStorage.removeItem(CONTAINERS_OK_KEY);
}
