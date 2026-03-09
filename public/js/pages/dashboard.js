// Dashboard page entry point

import { initPage, showError, syncPendingOps } from "../shared/page-shell.js";
import { loadAllEvents } from "../shared/event-loader.js";
import { encodeEventUrl } from "../utils/event-url.js";
import { enqueuePendingOp, setCachedEvents, getCachedEvents } from "../shared/offline-store.js";

initPage({
  currentPage: "dashboard",
  onReady: async ({ webId, podUrl }) => {
    const content = document.getElementById("dashboard-content");
    if (!content) return;

    // Sync any pending offline ops before loading
    await syncPendingOps();

    async function refresh() {
      const events = await loadAllEvents(podUrl);
      await renderList(content, events, podUrl, webId, refresh);
    }

    await refresh();
  }
});

async function renderList(container, allEvents, podUrl, webId, onRefresh) {
  const { renderEventList } = await import("../ui/views/event-list.js");

  const events = allEvents.map(e => ({
    ...e,
    shiftCount: e.slots?.filter(s => s.type?.includes("TimeSlot")).length || 0,
    itemCount: e.slots?.filter(s => s.type?.includes("ItemRequest")).length || 0,
    rsvpCount: e.slots?.filter(s => s.type?.includes("AttendanceSlot")).length || 0
  }));

  container.innerHTML = "";

  // Offline indicator
  if (!navigator.onLine) {
    const bannerFrag = document.getElementById("tpl-offline-banner").content.cloneNode(true);
    container.appendChild(bannerFrag);
  }

  renderEventList(container, events, {
    onCreate: () => { window.location.href = "create.html"; },
    onView: (eventId) => { window.location.href = `event.html?id=${eventId}`; },
    onDelete: async (eventId) => {
      try {
        const { deleteEventFromPod } = await import("../events/event-crud.js");
        await deleteEventFromPod(podUrl, eventId);
        await onRefresh();
      } catch (err) {
        if (!navigator.onLine) {
          await enqueuePendingOp({ type: "delete", podUrl, eventId });
          const cached = await getCachedEvents();
          await setCachedEvents(cached.filter(e => e.id !== eventId));
          await onRefresh();
        } else {
          showError(`Failed to delete event: ${err.message}`);
        }
      }
    },
    onShare: (eventId) => {
      const eventResourceUrl = new URL(`vlntr/events/${eventId}.ttl`, podUrl).href;
      const shareUrl = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, "")}signup.html?e=${encodeEventUrl(eventResourceUrl)}`;
      navigator.clipboard.writeText(shareUrl).catch(() => {
        prompt("Copy this link to share:", shareUrl);
      });
    },
    onEdit: (eventId) => { window.location.href = `edit.html?id=${eventId}`; },
    onOpenSignup: (eventUrl) => {
      window.location.href = `signup.html?e=${encodeEventUrl(eventUrl)}`;
    },
    onRefresh
  });
}
