/**
 * Render the event list dashboard
 * @param {HTMLElement} container
 * @param {object[]} events
 * @param {object} callbacks - {onView, onCreate, onDelete, onShare, onEdit, onRefresh, onOpenSignup}
 */
export function renderEventList(container, events, callbacks) {
  container.innerHTML = "";

  // --- Header ---
  const headerFrag = document.getElementById("tpl-event-list-header").content.cloneNode(true);
  const refreshBtn = headerFrag.querySelector('[data-slot="refresh-btn"]');
  const createBtn = headerFrag.querySelector('[data-slot="create-btn"]');

  refreshBtn.addEventListener("click", async () => {
    refreshBtn.disabled = true;
    refreshBtn.textContent = "Refreshing...";
    if (callbacks.onRefresh) await callbacks.onRefresh();
    refreshBtn.disabled = false;
    refreshBtn.textContent = "\u21bb Refresh";
  });

  createBtn.addEventListener("click", () => callbacks.onCreate());

  container.appendChild(headerFrag);

  // --- Empty state ---
  if (events.length === 0) {
    const emptyFrag = document.getElementById("tpl-event-list-empty").content.cloneNode(true);
    container.appendChild(emptyFrag);
    return;
  }

  // --- Event cards ---
  for (const event of events) {
    const cardFrag = document.getElementById("tpl-event-card").content.cloneNode(true);
    const card = cardFrag.querySelector(".panel");

    // Title
    const title = cardFrag.querySelector('[data-slot="title"]');
    title.textContent = event.name || "(Untitled)";

    // Signed-up styling for non-owner
    if (event._signedUp && !event._isOwner) {
      card.style.borderLeft = "4px solid var(--primary, #2c6fad)";
      const badgeFrag = document.getElementById("tpl-signed-up-badge").content.cloneNode(true);
      title.appendChild(document.createTextNode(" "));
      title.appendChild(badgeFrag);
    }

    // Meta (date + location)
    const meta = cardFrag.querySelector('[data-slot="meta"]');
    const startDate = event.startDate ? new Date(event.startDate) : null;
    if (startDate && !isNaN(startDate.getTime())) {
      const hasTime = startDate.getHours() !== 0 || startDate.getMinutes() !== 0;
      meta.textContent = hasTime
        ? `${startDate.toLocaleDateString()} ${startDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
        : startDate.toLocaleDateString();
    } else {
      meta.textContent = "Date not set";
    }
    if (event.location) meta.textContent += ` | ${event.location}`;

    // Organizer
    const orgEl = cardFrag.querySelector('[data-slot="organizer"]');
    const orgParts = [event.organizerName, event.organizerEmail].filter(Boolean);
    if (orgParts.length > 0) {
      orgEl.textContent = "Organized by " + orgParts.join(" \u2014 ");
    } else {
      orgEl.remove();
    }

    // Slot summary
    const slotSummary = cardFrag.querySelector('[data-slot="slot-summary"]');
    const slotCounts = [];
    if (event.shiftCount) slotCounts.push(`${event.shiftCount} shift(s)`);
    if (event.itemCount) slotCounts.push(`${event.itemCount} item(s)`);
    if (event.rsvpCount) slotCounts.push(`${event.rsvpCount} RSVP slot(s)`);
    slotSummary.textContent = slotCounts.join(" | ") || "No slots defined";

    // Action buttons
    const actions = cardFrag.querySelector('[data-slot="actions"]');
    const viewBtn = cardFrag.querySelector('[data-slot="view-btn"]');
    const editBtn = cardFrag.querySelector('[data-slot="edit-btn"]');
    const shareBtn = cardFrag.querySelector('[data-slot="share-btn"]');
    const deleteBtn = cardFrag.querySelector('[data-slot="delete-btn"]');

    viewBtn.addEventListener("click", (e) => { e.stopPropagation(); callbacks.onView(event.id); });

    if (event._isOwner) {
      editBtn.addEventListener("click", (e) => { e.stopPropagation(); callbacks.onEdit(event.id); });
      shareBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.onShare(event.id);
        shareBtn.textContent = "Copied!";
        setTimeout(() => { shareBtn.textContent = "Share"; }, 2000);
      });
      deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        import("../components/dialog.js").then(({ showConfirm }) => {
          showConfirm(`Delete "${event.name}"?`, { title: "Delete Event", confirmLabel: "Delete", danger: true })
            .then(ok => { if (ok) callbacks.onDelete(event.id); });
        });
      });
    } else {
      // Remove owner-only buttons
      editBtn.remove();
      shareBtn.remove();
      deleteBtn.remove();

      if (event._signedUp) {
        const signupFrag = document.getElementById("tpl-update-signup-btn").content.cloneNode(true);
        const openBtn = signupFrag.querySelector('[data-slot="update-signup-btn"]');
        openBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (callbacks.onOpenSignup) callbacks.onOpenSignup(event._resourceUrl);
        });
        actions.appendChild(signupFrag);
      }
    }

    card.addEventListener("click", () => callbacks.onView(event.id));

    container.appendChild(cardFrag);
  }
}
