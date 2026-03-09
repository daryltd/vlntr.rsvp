// Edit event page entry point

import { initPage, showError } from "../shared/page-shell.js";
import { loadAllEvents } from "../shared/event-loader.js";
import { enqueuePendingOp, setCachedEvents, getCachedEvents } from "../shared/offline-store.js";

initPage({
  currentPage: "dashboard",
  onReady: async ({ webId, podUrl }) => {
    const content = document.getElementById("page-content");
    if (!content) return;

    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get("id");
    if (!eventId) {
      showError("No event ID provided.");
      return;
    }

    const allEvents = await loadAllEvents(podUrl);
    const event = allEvents.find(e => e.id === eventId);
    if (!event) {
      showError("Event not found.");
      return;
    }

    const { renderEventEditForm } = await import("../ui/views/event-edit.js");
    const { saveEventToPod } = await import("../events/event-crud.js");

    renderEventEditForm(content, event, {
      onSave: async (updatedEvent, sharing) => {
        try {
          await saveEventToPod(podUrl, updatedEvent, sharing);
          window.location.href = "dashboard.html";
        } catch (err) {
          if (!navigator.onLine) {
            await enqueuePendingOp({ type: "edit", podUrl, event: updatedEvent, sharing });
            // Update local cache
            const cached = await getCachedEvents();
            const idx = cached.findIndex(e => e.id === updatedEvent.id);
            if (idx >= 0) cached[idx] = { ...updatedEvent, _isOwner: true, _pending: true };
            else cached.push({ ...updatedEvent, _isOwner: true, _pending: true });
            await setCachedEvents(cached);
            window.location.href = "dashboard.html";
          } else {
            showError(`Failed to save event: ${err.message}`);
          }
        }
      },
      onCancel: () => { window.location.href = "dashboard.html"; }
    }, webId);
  }
});
