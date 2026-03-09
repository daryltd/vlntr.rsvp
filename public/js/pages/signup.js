// Signup page entry point — works with or without authentication

import { initPage, showError } from "../shared/page-shell.js";
import { decodeEventUrl, encodeEventUrl } from "../utils/event-url.js";
import { parseFullEvent, findUserSignups, fetchVolunteerProfile, updateWebIdProfile, turtleLiteral, VC_NS } from "../shared/event-parser.js";
import { solidLogin, fedcmLogin, getAuthFetch } from "../auth/solid-auth.js";
import { discoverPods } from "../pod/pod-manager.js";

initPage({
  requireAuth: false,
  currentPage: "signup",
  onReady: async (ctx) => {
    const content = document.getElementById("page-content");
    if (!content) return;

    const urlParams = new URLSearchParams(window.location.search);
    const rawE = urlParams.get("e");
    const legacyEvent = urlParams.get("event");
    const pendingEventUrl = sessionStorage.getItem("pendingEventUrl");

    let eventUrl;
    if (rawE) {
      eventUrl = decodeEventUrl(rawE);
    } else if (legacyEvent) {
      eventUrl = legacyEvent;
    } else if (pendingEventUrl) {
      eventUrl = pendingEventUrl;
      sessionStorage.removeItem("pendingEventUrl");
    }

    if (!eventUrl) {
      const errDiv = document.createElement("div");
      errDiv.className = "panel text-error";
      errDiv.textContent = "No event URL provided.";
      while (content.firstChild) content.removeChild(content.firstChild);
      content.appendChild(errDiv);
      return;
    }

    const webId = ctx?.webId || null;
    const podUrl = ctx?.podUrl || null;

    await showExternalEvent(content, eventUrl, webId, podUrl);
  }
});

async function showExternalEvent(container, eventUrl, webId, podUrl) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const loadingP = document.createElement("p");
  loadingP.className = "text-muted";
  loadingP.textContent = "Loading event...";
  container.appendChild(loadingP);

  try {
    let turtle;
    let fetchFailed = false;

    // Try public fetch first
    const publicResp = await fetch(eventUrl, { headers: { "Accept": "text/turtle" } }).catch(() => null);
    if (publicResp?.ok) {
      turtle = await publicResp.text();
    } else if (webId) {
      const { fetchEventTurtle } = await import("../events/event-crud.js");
      turtle = await fetchEventTurtle(eventUrl);
    } else {
      fetchFailed = true;
    }

    if (fetchFailed) {
      showLoginPrompt(container, eventUrl);
      return;
    }

    const eventIdMatch = eventUrl.match(/([^/]+)\.ttl$/);
    const event = parseFullEvent(turtle, eventIdMatch?.[1] || "external");

    // Check for access code
    const codeHash = turtleLiteral(turtle, "vc:accessCodeHash", `<${VC_NS}accessCodeHash>`);
    if (codeHash) {
      const ok = await promptAccessCode(container, codeHash);
      if (!ok) return;
    }

    let volunteerProfile = null;
    let existingSignups = [];
    if (webId) {
      volunteerProfile = await fetchVolunteerProfile(webId);
      existingSignups = findUserSignups(event, webId);
    }

    const { renderEventSignup } = await import("../ui/views/event-signup.js");

    while (container.firstChild) container.removeChild(container.firstChild);
    renderEventSignup(container, event, webId, {
      onSubmitCart: async (cartItems, guestInfo, updatedProfile, saveToProfile) => {
        try {
          const profile = updatedProfile || volunteerProfile;

          if (webId) {
            const { buildCartSparql } = await import("../events/signup-serializer.js");
            const { saveMySignups, appendSignupToEvent } = await import("../events/my-signups.js");

            // Build a single SPARQL UPDATE with all deletes + inserts
            const { sparql, signups, hasChanges } = buildCartSparql(
              existingSignups, cartItems, eventUrl, webId, profile
            );

            if (hasChanges) {
              const ok = await appendSignupToEvent(eventUrl, sparql);
              if (!ok) throw new Error("Sign-up failed. Your session may have expired.");
            }

            // Save personal signup references (non-blocking)
            if (podUrl && signups.length > 0) {
              const { createSignUp } = await import("../events/signup-model.js");
              const mySignups = signups.map(s => createSignUp({ ...s, volunteerWebId: webId }));
              await saveMySignups(podUrl, mySignups);
            }
          } else if (guestInfo) {
            const { buildGuestCartSparql } = await import("../events/signup-serializer.js");

            const sparql = buildGuestCartSparql(guestInfo.name, guestInfo.email, cartItems, eventUrl);
            const resp = await fetch(eventUrl, {
              method: "PATCH",
              headers: { "Content-Type": "application/sparql-update" },
              body: sparql
            });
            if (!resp.ok) {
              const errorBody = await resp.text().catch(() => "");
              throw new Error(`Sign-up failed (${resp.status}). ${errorBody || "The server may not support anonymous sign-ups yet."}`);
            }
          }

          // Only update WebID profile for fields the user explicitly opted in
          if (webId && saveToProfile && profile) {
            const profileUpdate = {};
            if (profile._saveName) profileUpdate.name = profile.name;
            if (profile._saveEmail) profileUpdate.email = profile.email;
            if (profileUpdate.name || profileUpdate.email) {
              await updateWebIdProfile(webId, profileUpdate, volunteerProfile);
            }
          }

          if (event.completionMessage) {
            showCompletionPage(container, event.completionMessage, event.name, eventUrl, webId, podUrl);
          } else {
            const { showAlert } = await import("../ui/components/dialog.js");
            await showAlert("Signed up successfully! Thank you.", "Sign-Up Complete");
            await showExternalEvent(container, eventUrl, webId, podUrl);
          }
        } catch (err) {
          showError(`Sign-up failed: ${err.message}`);
        }
      },
      onLogin: async (idpUrl) => {
        sessionStorage.setItem("pendingEventUrl", eventUrl);
        const redirectUrl = window.location.href.split("?")[0] + `?e=${encodeEventUrl(eventUrl)}`;
        await solidLogin(idpUrl, redirectUrl);
      },
      onBack: () => {
        if (webId) {
          window.location.href = "dashboard.html";
        } else {
          while (container.firstChild) container.removeChild(container.firstChild);
          const thankYouPanel = document.createElement("div");
          thankYouPanel.className = "panel text-center";
          const h2 = document.createElement("h2");
          h2.textContent = "Thank you!";
          thankYouPanel.appendChild(h2);
          const p = document.createElement("p");
          p.textContent = "You can close this page or sign up for more slots.";
          thankYouPanel.appendChild(p);
          container.appendChild(thankYouPanel);
        }
      }
    }, volunteerProfile, existingSignups);
  } catch (err) {
    while (container.firstChild) container.removeChild(container.firstChild);
    const errDiv = document.createElement("div");
    errDiv.className = "panel text-error";
    errDiv.textContent = "Failed to load event: " + err.message;
    container.appendChild(errDiv);
  }
}

function showLoginPrompt(container, eventUrl) {
  while (container.firstChild) container.removeChild(container.firstChild);

  const tpl = document.getElementById("tpl-login-prompt");
  const clone = tpl.content.cloneNode(true);
  container.appendChild(clone);

  const panel = container.querySelector(".panel");
  panel.querySelector("#guest-login-btn").addEventListener("click", async () => {
    const idpUrl = panel.querySelector("#guest-idp-input").value.trim();
    if (!idpUrl) return;
    try {
      sessionStorage.setItem("pendingEventUrl", eventUrl);
      const redirectUrl = window.location.href.split("?")[0] + `?e=${encodeEventUrl(eventUrl)}`;
      await solidLogin(idpUrl, redirectUrl);
    } catch (err) {
      showError(`Login failed: ${err.message}`);
    }
  });

  if ("IdentityCredential" in window) {
    const fedcmBtn = document.createElement("button");
    fedcmBtn.className = "btn";
    fedcmBtn.style.marginLeft = "0.5rem";
    fedcmBtn.textContent = "Quick Sign In (FedCM)";
    fedcmBtn.addEventListener("click", async () => {
      const idpUrl = panel.querySelector("#guest-idp-input").value.trim();
      if (!idpUrl) return;
      try {
        const result = await fedcmLogin(idpUrl);
        if (result.isLoggedIn) {
          const pods = await discoverPods(result.webId);
          const podUrl = pods.length > 0 ? pods[0] : null;
          await showExternalEvent(container, eventUrl, result.webId, podUrl);
        }
      } catch (err) { showError(`FedCM: ${err.message}`); }
    });
    panel.querySelector("#guest-login-btn").after(fedcmBtn);
  }
}

async function promptAccessCode(container, expectedHash) {
  const { verifyAccessCode } = await import("../events/event-model.js");
  return new Promise((resolve) => {
    while (container.firstChild) container.removeChild(container.firstChild);

    const tpl = document.getElementById("tpl-access-code");
    const clone = tpl.content.cloneNode(true);
    container.appendChild(clone);

    const panel = container.querySelector(".panel");
    panel.querySelector("#access-code-submit").addEventListener("click", async () => {
      const code = panel.querySelector("#access-code-input").value;
      if (await verifyAccessCode(code, expectedHash)) {
        resolve(true);
      } else {
        const errorEl = panel.querySelector("#access-code-error");
        errorEl.textContent = "Incorrect access code.";
        errorEl.classList.remove("hidden");
      }
    });
    panel.querySelector("#access-code-cancel").addEventListener("click", () => {
      while (container.firstChild) container.removeChild(container.firstChild);
      const denied = document.createElement("div");
      denied.className = "panel text-muted";
      denied.textContent = "Access denied.";
      container.appendChild(denied);
      resolve(false);
    });
  });
}

function showCompletionPage(container, message, eventName, eventUrl, webId, podUrl) {
  while (container.firstChild) container.removeChild(container.firstChild);

  const tpl = document.getElementById("tpl-completion");
  const clone = tpl.content.cloneNode(true);
  const panel = clone.querySelector(".panel");

  panel.querySelector(".completion__event-name").textContent = eventName;

  const contentDiv = panel.querySelector(".completion__content");

  const isUrl = /^https?:\/\//i.test(message.trim());
  if (isUrl) {
    const link = document.createElement("a");
    link.href = message.trim();
    link.textContent = message.trim();
    link.target = "_blank";
    link.rel = "noopener";
    link.style.wordBreak = "break-all";
    contentDiv.appendChild(link);
  } else {
    const parts = message.split(/(https?:\/\/[^\s]+)/g);
    for (const part of parts) {
      if (/^https?:\/\//.test(part)) {
        const link = document.createElement("a");
        link.href = part;
        link.textContent = part;
        link.target = "_blank";
        link.rel = "noopener";
        contentDiv.appendChild(link);
      } else {
        contentDiv.appendChild(document.createTextNode(part));
      }
    }
  }

  const doneBtn = panel.querySelector(".completion__done");
  doneBtn.addEventListener("click", () => {
    showExternalEvent(container, eventUrl, webId, podUrl);
  });

  container.appendChild(clone);
}
