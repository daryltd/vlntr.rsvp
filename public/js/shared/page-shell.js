/**
 * Shared page initialization shell.
 * Handles auth check, nav rendering, error display, logout wiring.
 */

import { requireAuth, tryAuth, clearAuthState } from "./auth-guard.js";
import { renderNav } from "./nav.js";
import { solidLogoutUser } from "../auth/solid-auth.js";
import { replayPendingOps, getPendingOps } from "./offline-store.js";

/**
 * Initialize a page with auth and nav.
 * @param {object} options
 * @param {boolean} options.requireAuth - Whether auth is required (default: true)
 * @param {string} options.currentPage - Page identifier for nav highlighting
 * @param {function} options.onReady - Called with {webId, podUrl} when ready
 */
export async function initPage({ requireAuth: needsAuth = true, currentPage, onReady }) {
  registerServiceWorker();

  try {
    let ctx;
    if (needsAuth) {
      ctx = await requireAuth();
    } else {
      ctx = await tryAuth();
    }

    // Render nav if authenticated
    if (ctx) {
      const nav = document.getElementById("main-nav");
      if (nav) {
        renderNav(nav, {
          currentPage,
          webId: ctx.webId,
          onLogout: async () => {
            await solidLogoutUser();
            clearAuthState();
            window.location.href = "index.html";
          }
        });
      }
    }

    if (onReady) {
      await onReady(ctx);
    }
  } catch (err) {
    // requireAuth throws when redirecting — don't show error for that
    if (err.message?.includes("redirecting to login")) return;
    showError(err.message);
  }
}

export function showError(message) {
  let errorEl = document.getElementById("error-message");
  if (!errorEl) {
    errorEl = document.createElement("div");
    errorEl.id = "error-message";
    errorEl.className = "text-error panel";
    const main = document.querySelector("main") || document.body;
    main.prepend(errorEl);
  }
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}

export function clearError() {
  const errorEl = document.getElementById("error-message");
  if (errorEl) errorEl.classList.add("hidden");
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/public/sw.js").catch((err) => {
      console.warn("[sw] Registration failed:", err);
    });
  }
}

/**
 * Replay any queued offline operations now that we're online.
 */
export async function syncPendingOps() {
  if (!navigator.onLine) return;
  const pending = await getPendingOps();
  if (pending.length === 0) return;

  try {
    const { saveEventToPod, deleteEventFromPod } = await import("../events/event-crud.js");
    const { succeeded, failed } = await replayPendingOps(saveEventToPod, deleteEventFromPod);
    if (succeeded > 0) {
      showError(`Synced ${succeeded} offline change(s).` + (failed > 0 ? ` ${failed} failed.` : ""));
      // Auto-clear the success message after a few seconds
      setTimeout(() => clearError(), 4000);
    }
  } catch (err) {
    console.error("[offline] Sync failed:", err);
  }
}

// Replay pending ops when coming back online
if (typeof window !== "undefined") {
  window.addEventListener("online", () => syncPendingOps());
}
