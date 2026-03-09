// Event detail page entry point

import { initPage, showError } from "../shared/page-shell.js";
import { loadAllEvents } from "../shared/event-loader.js";
import { encodeEventUrl } from "../utils/event-url.js";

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

    content.textContent = "";
    const loadingP = document.createElement("p");
    loadingP.className = "text-muted";
    loadingP.textContent = "Loading event...";
    content.appendChild(loadingP);

    await renderDetail(content, eventId, webId, podUrl);
  }
});

async function renderDetail(container, eventId, webId, podUrl) {
  const allEvents = await loadAllEvents(podUrl);
  const event = allEvents.find(e => e.id === eventId);
  if (!event) {
    showError("Event not found.");
    return;
  }

  const eventResourceUrl = new URL(`vlntr/events/${eventId}.ttl`, podUrl).href;

  const { renderEventDetail } = await import("../ui/views/event-detail.js");

  container.textContent = "";
  renderEventDetail(container, event, {
    onBack: () => { window.location.href = "dashboard.html"; },
    onRefresh: async () => { await renderDetail(container, eventId, webId, podUrl); },
    onRemoveVolunteer: async (slotId, vol) => {
      try {
        const { removeSingleVolunteerSparql } = await import("../events/signup-serializer.js");
        const { appendSignupToEvent } = await import("../events/my-signups.js");
        const sparql = removeSingleVolunteerSparql(slotId, vol, eventResourceUrl);
        await appendSignupToEvent(eventResourceUrl, sparql);
        await renderDetail(container, eventId, webId, podUrl);
      } catch (err) {
        showError(`Failed to remove volunteer: ${err.message}`);
      }
    },
    onClearAllSignups: async (evt) => {
      try {
        const { clearAllSignupsSparql } = await import("../events/signup-serializer.js");
        const { appendSignupToEvent } = await import("../events/my-signups.js");
        const sparql = clearAllSignupsSparql(evt, eventResourceUrl);
        if (!sparql) { showError("No sign-ups to clear."); return; }
        await appendSignupToEvent(eventResourceUrl, sparql);
        await renderDetail(container, eventId, webId, podUrl);
      } catch (err) {
        showError(`Failed to clear sign-ups: ${err.message}`);
      }
    }
  }, { webId, isOwner: event._isOwner !== false });

  // Action buttons row via template
  const actionsFrag = document.getElementById("tpl-detail-actions").content.cloneNode(true);
  const shareBtn = actionsFrag.querySelector('[data-ref="shareBtn"]');
  shareBtn.addEventListener("click", () => {
    const shareUrl = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, "")}signup.html?e=${encodeEventUrl(eventResourceUrl)}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      shareBtn.textContent = "Link Copied!";
      setTimeout(() => { shareBtn.textContent = "Share Event"; }, 2000);
    }).catch(() => {
      prompt("Copy this link to share:", shareUrl);
    });
  });

  const exportSlot = actionsFrag.querySelector('[data-ref="exportSlot"]');
  const { createExportButton } = await import("../ui/components/export-button.js");
  const exportBtn = createExportButton("Export to ICS", [event], `${event.name.replace(/\s+/g, "-")}.ics`);
  exportSlot.replaceWith(exportBtn);

  container.appendChild(actionsFrag);
}
