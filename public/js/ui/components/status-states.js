/**
 * Reusable loading/error/empty state components.
 * Browser-only - uses DOM APIs.
 */

/**
 * Create a loading indicator
 * @param {string} message
 * @returns {HTMLElement}
 */
export function createLoadingState(message = "Loading...") {
  const el = document.createElement("div");
  el.className = "panel text-center text-muted";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.innerHTML = `<div class="spinner" aria-hidden="true"></div><p>${message}</p>`;
  return el;
}

/**
 * Create an error message
 * @param {string} message
 * @returns {HTMLElement}
 */
export function createErrorState(message) {
  const el = document.createElement("div");
  el.className = "panel text-error";
  el.setAttribute("role", "alert");
  el.textContent = message;
  return el;
}

/**
 * Create an empty state message
 * @param {string} message
 * @param {string} [actionLabel]
 * @param {function} [onAction]
 * @returns {HTMLElement}
 */
export function createEmptyState(message, actionLabel, onAction) {
  const el = document.createElement("div");
  el.className = "panel text-center text-muted";
  el.innerHTML = `<p>${message}</p>`;
  if (actionLabel && onAction) {
    const btn = document.createElement("button");
    btn.className = "btn mt-1";
    btn.textContent = actionLabel;
    btn.addEventListener("click", onAction);
    el.appendChild(btn);
  }
  return el;
}
