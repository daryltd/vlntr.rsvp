/**
 * Shared dialog utility using <dialog> element.
 * Replaces alert() and confirm() with styled, non-blocking dialogs.
 * Uses <template id="tpl-dialog"> from the HTML page.
 */

let dialogEl = null;

function ensureDialog() {
  if (dialogEl) return dialogEl;
  const tpl = document.getElementById("tpl-dialog");
  if (tpl) {
    const clone = tpl.content.cloneNode(true);
    dialogEl = clone.querySelector("dialog");
    document.body.appendChild(dialogEl);
  } else {
    // Fallback: create programmatically if template missing
    dialogEl = document.createElement("dialog");
    dialogEl.id = "app-dialog";
    dialogEl.style.cssText = `
      border: 1px solid var(--border, #dee2e6);
      border-radius: 8px;
      padding: 1.5rem;
      max-width: 420px;
      width: 90%;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      font-family: inherit;
    `;
    const contentDiv = document.createElement("div");
    contentDiv.id = "dialog-content";
    dialogEl.appendChild(contentDiv);
    const actionsDiv = document.createElement("div");
    actionsDiv.id = "dialog-actions";
    actionsDiv.style.cssText = "display:flex;gap:0.5rem;justify-content:flex-end;margin-top:1rem;";
    dialogEl.appendChild(actionsDiv);
    document.body.appendChild(dialogEl);
  }
  // Close on backdrop click
  dialogEl.addEventListener("click", (e) => {
    if (e.target === dialogEl) dialogEl.close("cancel");
  });
  return dialogEl;
}

/**
 * Show an alert dialog (replaces window.alert)
 * @param {string} message
 * @param {string} [title]
 * @returns {Promise<void>} Resolves when closed
 */
export function showAlert(message, title) {
  return new Promise((resolve) => {
    const dialog = ensureDialog();
    const content = dialog.querySelector("#dialog-content");
    const actions = dialog.querySelector("#dialog-actions");

    // Clear and populate content
    while (content.firstChild) content.removeChild(content.firstChild);
    if (title) {
      const h3 = document.createElement("h3");
      h3.style.cssText = "margin:0 0 0.5rem;";
      h3.textContent = title;
      content.appendChild(h3);
    }
    const p = document.createElement("p");
    p.style.margin = "0";
    p.textContent = message;
    content.appendChild(p);

    while (actions.firstChild) actions.removeChild(actions.firstChild);
    const okBtn = document.createElement("button");
    okBtn.className = "btn";
    okBtn.textContent = "OK";
    okBtn.addEventListener("click", () => dialog.close("ok"));
    actions.appendChild(okBtn);

    dialog.onclose = () => resolve();
    dialog.showModal();
    okBtn.focus();
  });
}

/**
 * Show a confirm dialog (replaces window.confirm)
 * @param {string} message
 * @param {object} [options]
 * @param {string} [options.title]
 * @param {string} [options.confirmLabel="Confirm"]
 * @param {string} [options.cancelLabel="Cancel"]
 * @param {boolean} [options.danger=false] - If true, confirm button is red
 * @returns {Promise<boolean>} Resolves to true if confirmed
 */
export function showConfirm(message, options = {}) {
  return new Promise((resolve) => {
    const dialog = ensureDialog();
    const content = dialog.querySelector("#dialog-content");
    const actions = dialog.querySelector("#dialog-actions");

    // Clear and populate content
    while (content.firstChild) content.removeChild(content.firstChild);
    if (options.title) {
      const h3 = document.createElement("h3");
      h3.style.cssText = "margin:0 0 0.5rem;";
      h3.textContent = options.title;
      content.appendChild(h3);
    }
    const p = document.createElement("p");
    p.style.margin = "0";
    p.textContent = message;
    content.appendChild(p);

    while (actions.firstChild) actions.removeChild(actions.firstChild);

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "btn btn--outline";
    cancelBtn.textContent = options.cancelLabel || "Cancel";
    cancelBtn.addEventListener("click", () => dialog.close("cancel"));

    const confirmBtn = document.createElement("button");
    confirmBtn.className = options.danger ? "btn btn--error" : "btn";
    confirmBtn.textContent = options.confirmLabel || "Confirm";
    confirmBtn.addEventListener("click", () => dialog.close("ok"));

    actions.appendChild(cancelBtn);
    actions.appendChild(confirmBtn);

    dialog.onclose = () => resolve(dialog.returnValue === "ok");
    dialog.showModal();
    confirmBtn.focus();
  });
}
