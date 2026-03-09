export function showError(message) {
  let errorEl = document.getElementById("error-message");
  if (!errorEl) {
    errorEl = document.createElement("div");
    errorEl.id = "error-message";
    errorEl.className = "text-error panel";
    const app = document.getElementById("app");
    if (app) app.prepend(errorEl);
  }
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}

export function clearError() {
  const errorEl = document.getElementById("error-message");
  if (errorEl) errorEl.classList.add("hidden");
}
