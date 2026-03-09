/**
 * Shared navigation builder for all pages.
 * Uses <template id="tpl-nav"> from the HTML page.
 */

/**
 * Render the navigation bar.
 * @param {HTMLElement} container - The nav element
 * @param {object} options
 * @param {string} options.currentPage - Current page identifier for highlighting
 * @param {string} options.webId - Logged-in user's WebID
 * @param {function} options.onLogout - Logout callback
 */
export function renderNav(container, { currentPage, webId, onLogout }) {
  while (container.firstChild) container.removeChild(container.firstChild);

  const tpl = document.getElementById("tpl-nav");
  if (tpl) {
    const clone = tpl.content.cloneNode(true);

    // Highlight the current page link
    const links = clone.querySelectorAll("a[data-page]");
    for (const a of links) {
      if (a.dataset.page === currentPage) {
        a.setAttribute("aria-current", "page");
        a.style.fontWeight = "bold";
      }
    }

    // Attach logout handler
    const logoutBtn = clone.querySelector("#btn-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await onLogout();
      });
    }

    container.appendChild(clone);
  } else {
    // Fallback: build nav programmatically if template missing
    const links = [
      { id: "nav-events", label: "My Events", href: "dashboard.html", page: "dashboard" },
      { id: "nav-calendar", label: "Calendar", href: "calendar.html", page: "calendar" },
      { id: "nav-create", label: "Create Event", href: "create.html", page: "create" },
      { id: "nav-browse", label: "Open Event", href: "browse.html", page: "browse" },
    ];

    for (const link of links) {
      const a = document.createElement("a");
      a.id = link.id;
      a.href = link.href;
      a.textContent = link.label;
      if (link.page === currentPage) {
        a.setAttribute("aria-current", "page");
        a.style.fontWeight = "bold";
      }
      container.appendChild(a);
    }

    const logoutBtn = document.createElement("button");
    logoutBtn.id = "btn-logout";
    logoutBtn.className = "btn btn--outline";
    logoutBtn.textContent = "Logout";
    logoutBtn.style.color = "#fff";
    logoutBtn.style.borderColor = "#fff";
    logoutBtn.addEventListener("click", async () => {
      await onLogout();
    });
    container.appendChild(logoutBtn);
  }
}
