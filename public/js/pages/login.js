// Login page entry point

import { solidLogin, handleRedirect, fedcmLogin, fedcmAutoLogin, fedcmLoginAny, discoverFedcmProviders } from "../auth/solid-auth.js";
import { tryAuth } from "../shared/auth-guard.js";
import { showError, clearError } from "../shared/page-shell.js";

async function init() {
  const urlParams = new URLSearchParams(window.location.search);
  // Check for returnTo parameter — prefer URL param, then sessionStorage
  const returnToParam = urlParams.get("returnTo");
  if (returnToParam) {
    sessionStorage.setItem("loginReturnTo", returnToParam);
  }
  const returnTo = sessionStorage.getItem("loginReturnTo") || "dashboard.html";

  // Check for shared event URL — redirect to signup page
  const rawE = urlParams.get("e");
  const legacyEvent = urlParams.get("event");
  if (rawE || legacyEvent) {
    const signupParams = rawE ? `e=${rawE}` : `e=${legacyEvent}`;
    window.location.href = `signup.html?${signupParams}`;
    return;
  }

  function onSuccess() {
    sessionStorage.removeItem("loginReturnTo");
    window.location.href = returnTo;
  }

  // If already logged in, redirect
  try {
    const ctx = await tryAuth();
    if (ctx) { onSuccess(); return; }
  } catch {}

  // Handle OIDC redirect callback
  if (urlParams.has("code") && urlParams.has("state")) {
    try {
      const sessionInfo = await handleRedirect();
      if (sessionInfo.isLoggedIn) { onSuccess(); return; }
    } catch (err) {
      showError(`Authentication failed: ${err.message}`);
    }
  }

  // Try FedCM auto-login (only if last login was FedCM)
  if ("IdentityCredential" in window) {
    try {
      const result = await fedcmAutoLogin();
      if (result.isLoggedIn) { onSuccess(); return; }
    } catch {}
  }

  // All auth checks done — show the login form
  const loginLoading = document.getElementById("login-loading");
  if (loginLoading) loginLoading.remove();
  const loginSection = document.getElementById("login-section");
  if (loginSection) loginSection.classList.remove("hidden");

  const loginForm = document.getElementById("login-form");
  const lastIdp = localStorage.getItem("solidLastIdp");
  const idpField = document.getElementById("idp-input");
  if (lastIdp && idpField && !idpField.value) {
    idpField.value = lastIdp;
  }

  // Discover FedCM providers in background while user sees the form
  let fedcmProviders = [];
  if ("IdentityCredential" in window) {
    // Start discovery (non-blocking)
    const discoveryPromise = discoverFedcmProviders();

    // Show a "Sign In" button above the form once providers are found
    discoveryPromise.then((providers) => {
      fedcmProviders = providers;
      if (providers.length === 0) return;

      const section = document.getElementById("login-section");
      if (!section) return;

      // Insert the one-click sign-in above the OIDC form
      const fedcmSection = document.createElement("div");
      fedcmSection.style.cssText = "margin-bottom:1.5rem;text-align:center;";

      const signInBtn = document.createElement("button");
      signInBtn.type = "button";
      signInBtn.className = "btn";
      signInBtn.style.cssText = "font-size:1.1rem;padding:0.75rem 2rem;";
      signInBtn.textContent = "Sign In";
      signInBtn.addEventListener("click", async () => {
        clearError();
        signInBtn.disabled = true;
        signInBtn.textContent = "Signing in...";
        try {
          const result = await fedcmLoginAny(fedcmProviders);
          if (result.isLoggedIn) { onSuccess(); return; }
          showError("Sign-in was cancelled. You can try again or enter your provider URL below.");
        } catch (err) {
          showError(`Sign-in failed: ${err.message}`);
        }
        signInBtn.disabled = false;
        signInBtn.textContent = "Sign In";
      });

      fedcmSection.appendChild(signInBtn);

      const divider = document.createElement("p");
      divider.className = "text-muted";
      divider.style.cssText = "margin:1rem 0 0;font-size:0.85rem;";
      divider.textContent = "or enter your provider URL:";
      fedcmSection.appendChild(divider);

      // Insert before the form
      loginForm.parentNode.insertBefore(fedcmSection, loginForm);
    });
  }

  // OIDC form submission
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearError();
      const idpUrl = document.getElementById("idp-input")?.value?.trim();
      if (!idpUrl) { showError("Please enter an Identity Provider URL."); return; }
      try {
        const redirectUrl = new URL("index.html", window.location.origin + window.location.pathname.replace(/[^/]*$/, "")).href;
        await solidLogin(idpUrl, redirectUrl);
      } catch (err) { showError(`Login failed: ${err.message}`); }
    });
  }

  // FedCM button next to Log In (for explicit IdP URL)
  if ("IdentityCredential" in window) {
    const tpl = document.getElementById("tpl-fedcm-btn");
    if (tpl) {
      const clone = tpl.content.cloneNode(true);
      const fedcmBtn = clone.querySelector("button");
      fedcmBtn.addEventListener("click", async () => {
        clearError();
        const idpUrl = document.getElementById("idp-input")?.value?.trim();
        if (!idpUrl) { showError("Please enter an Identity Provider URL."); return; }
        try {
          const result = await fedcmLogin(idpUrl);
          if (result.isLoggedIn) { onSuccess(); return; }
          showError("FedCM login was cancelled. Try the regular Log In button instead.");
        } catch (err) { showError(`FedCM: ${err.message}`); }
      });
      loginForm?.querySelector("button[type='submit']")?.after(fedcmBtn);
    }
  }
}

init();
