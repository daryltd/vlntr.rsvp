import { TYPES } from "../../rdf/namespaces.js";

/**
 * Render event detail view with owner management controls.
 * @param {HTMLElement} container
 * @param {object} event
 * @param {object} callbacks - {onBack, onRemoveVolunteer, onClearAllSignups}
 * @param {object} [viewer] - {webId, isOwner} - current viewer info
 */
export function renderEventDetail(container, event, callbacks, viewer) {
  const isOwner = viewer?.isOwner !== false; // default to owner for backward compat
  container.textContent = "";

  // Top bar
  const topBarFrag = document.getElementById("tpl-detail-topbar").content.cloneNode(true);
  const backBtn = topBarFrag.querySelector('[data-ref="backBtn"]');
  backBtn.addEventListener("click", () => callbacks.onBack());

  const refreshBtn = topBarFrag.querySelector('[data-ref="refreshBtn"]');
  if (callbacks.onRefresh) {
    refreshBtn.addEventListener("click", async () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Refreshing...";
      await callbacks.onRefresh();
    });
  } else {
    refreshBtn.remove();
  }

  container.appendChild(topBarFrag);

  // Header panel
  const headerFrag = document.getElementById("tpl-detail-header").content.cloneNode(true);
  headerFrag.querySelector('[data-ref="name"]').textContent = event.name;

  const descEl = headerFrag.querySelector('[data-ref="description"]');
  if (event.description) {
    descEl.textContent = event.description;
  } else {
    descEl.remove();
  }

  headerFrag.querySelector('[data-ref="dateText"]').textContent = formatEventDate(event.startDate, event.endDate);

  const locationBr = headerFrag.querySelector('[data-ref="locationBr"]');
  const locationText = headerFrag.querySelector('[data-ref="locationText"]');
  if (event.location) {
    locationText.textContent = "Location: " + event.location;
  } else {
    locationBr.remove();
    locationText.remove();
  }

  const organizerEl = headerFrag.querySelector('[data-ref="organizer"]');
  const orgParts = [event.organizerName, event.organizerEmail].filter(Boolean);
  if (orgParts.length > 0) {
    organizerEl.textContent = "Organized by " + orgParts.join(" \u2014 ");
  } else {
    organizerEl.remove();
  }

  container.appendChild(headerFrag);

  // No slots message
  if (!event.slots || event.slots.length === 0) {
    const noSlotsFrag = document.getElementById("tpl-detail-no-slots").content.cloneNode(true);
    container.appendChild(noSlotsFrag);
    return;
  }

  // Check if any slot has sign-ups
  const hasAnySignups = event.slots.some(s =>
    (s.volunteers?.length || 0) + (s.pledges?.length || 0) + (s.attendees?.length || 0) > 0
  );

  const slotsSection = document.createElement("div");

  for (const slot of event.slots) {
    const slotFrag = document.getElementById("tpl-slot-card").content.cloneNode(true);
    const slotCard = slotFrag.querySelector(".panel");
    const titleEl = slotFrag.querySelector('[data-ref="title"]');
    const timeRangeEl = slotFrag.querySelector('[data-ref="timeRange"]');
    const statusEl = slotFrag.querySelector('[data-ref="status"]');
    const volunteerContainer = slotFrag.querySelector('[data-ref="volunteerContainer"]');

    const volunteers = slot.volunteers || slot.pledges || slot.attendees || [];

    if (slot.type === TYPES.vcTimeSlot) {
      const filled = slot.volunteers?.length || 0;
      slotCard.style.borderLeft = "4px solid var(--shift-color)";
      titleEl.textContent = "Time Shift: " + slot.name;
      timeRangeEl.textContent = formatTime(slot.startTime) + " \u2014 " + formatTime(slot.endTime);
      statusEl.textContent = "Signed up: " + filled + " / " + slot.capacity;
    } else if (slot.type === TYPES.vcItemRequest) {
      slotCard.style.borderLeft = "4px solid var(--donation-color)";
      titleEl.textContent = "Item Request: " + slot.name;
      timeRangeEl.remove();
      statusEl.textContent = "Pledged: " + slot.quantityFulfilled + " / " + slot.quantityNeeded;
    } else if (slot.type === TYPES.vcAttendanceSlot) {
      slotCard.style.borderLeft = "4px solid var(--rsvp-color)";
      titleEl.textContent = "RSVP: " + slot.name;
      timeRangeEl.remove();
      statusEl.textContent = "Attending: " + slot.attendeeCount + " / " + slot.capacity;
    }

    if (volunteers.length > 0) {
      if (isOwner) {
        volunteerContainer.appendChild(renderVolunteerList(volunteers, slot.id, callbacks.onRemoveVolunteer, volunteers));
      } else if (viewer?.webId) {
        const myEntries = volunteers.filter(v =>
          v.uri === viewer.webId || v.uri?.includes(viewer.webId) || v._fullUri?.includes(viewer.webId)
        );
        const myVolUris = new Set(myEntries.map(v => v._fullUri).filter(Boolean));
        const myGuests = volunteers.filter(v => v.guestOf && myVolUris.has(v.guestOf));
        const allMine = [...myEntries, ...myGuests.filter(g => !myEntries.includes(g))];
        if (allMine.length > 0) {
          const labelFrag = document.getElementById("tpl-your-signup-label").content.cloneNode(true);
          volunteerContainer.appendChild(labelFrag);
          volunteerContainer.appendChild(renderVolunteerList(allMine, slot.id, null, volunteers));
        }
      }
    }

    slotsSection.appendChild(slotFrag);
  }

  container.appendChild(slotsSection);

  // Clear all sign-ups button (owner only)
  if (isOwner && hasAnySignups && callbacks.onClearAllSignups) {
    const clearFrag = document.getElementById("tpl-clear-signups").content.cloneNode(true);
    const clearBtn = clearFrag.querySelector('[data-ref="clearBtn"]');
    clearBtn.addEventListener("click", () => {
      import("../components/dialog.js").then(({ showConfirm }) => {
        showConfirm("Remove ALL sign-ups from this event? This cannot be undone.", {
          title: "Clear Sign-Ups", confirmLabel: "Clear All", danger: true
        }).then(ok => { if (ok) callbacks.onClearAllSignups(event); });
      });
    });
    container.appendChild(clearFrag);
  }
}

/**
 * Render list of volunteers with optional remove buttons (for owners).
 */
function renderVolunteerList(volunteers, slotId, onRemove, allVolunteers) {
  const list = document.createElement("ul");
  list.style.cssText = "list-style:none;padding:0;margin:0.5rem 0 0;";

  for (const vol of volunteers) {
    const liFrag = document.getElementById("tpl-volunteer-item").content.cloneNode(true);
    const li = liFrag.querySelector("li");

    const nameText = li.querySelector('[data-ref="nameText"]');
    const emailLink = li.querySelector('[data-ref="emailLink"]');
    const profileLink = li.querySelector('[data-ref="profileLink"]');
    const fallbackText = li.querySelector('[data-ref="fallbackText"]');
    const qtyBadge = li.querySelector('[data-ref="qtyBadge"]');
    const detailsEl = li.querySelector('[data-ref="details"]');
    const guestOfEl = li.querySelector('[data-ref="guestOf"]');
    const removeBtn = li.querySelector('[data-ref="removeBtn"]');

    // Name / profile / fallback display
    if (vol.name) {
      nameText.textContent = vol.name;
      profileLink.remove();
      fallbackText.remove();
      if (vol.email) {
        emailLink.setAttribute("href", "mailto:" + vol.email);
        emailLink.textContent = " (" + vol.email + ")";
      } else {
        emailLink.remove();
      }
    } else if (vol.uri && vol.uri.startsWith("http")) {
      nameText.remove();
      fallbackText.remove();
      profileLink.setAttribute("href", vol.uri);
      profileLink.textContent = "Profile";
      if (vol.email) {
        emailLink.setAttribute("href", "mailto:" + vol.email);
        emailLink.textContent = " (" + vol.email + ")";
      } else {
        emailLink.remove();
      }
    } else {
      nameText.remove();
      emailLink.remove();
      profileLink.remove();
      fallbackText.textContent = vol.uri || "Unknown";
    }

    // Quantity badge
    if (vol.quantity && vol.quantity !== "1") {
      qtyBadge.textContent = "\u00d7" + vol.quantity;
    } else {
      qtyBadge.remove();
    }

    // Details
    if (vol.details) {
      detailsEl.textContent = vol.details;
    } else {
      detailsEl.remove();
    }

    // Guest of
    if (vol.guestOf && allVolunteers) {
      const host = allVolunteers.find(v => v._fullUri === vol.guestOf);
      const hostName = host?.name || "another volunteer";
      guestOfEl.textContent = "Guest of " + hostName;
    } else {
      guestOfEl.remove();
    }

    // Remove button (owner only)
    if (onRemove) {
      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const displayName = vol.name || vol.email || vol.uri || "this volunteer";
        import("../components/dialog.js").then(({ showConfirm }) => {
          showConfirm("Remove " + displayName + " from this slot?", {
            title: "Remove Volunteer", confirmLabel: "Remove", danger: true
          }).then(ok => { if (ok) onRemove(slotId, vol); });
        });
      });
    } else {
      removeBtn.remove();
    }

    list.appendChild(liFrag);
  }

  return list;
}

function formatEventDate(startDate, endDate) {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : null;
  if (isNaN(start.getTime())) return "";
  const dateOpts = { year: "numeric", month: "long", day: "numeric" };
  const timeOpts = { hour: "2-digit", minute: "2-digit" };
  const startHasTime = start.getHours() !== 0 || start.getMinutes() !== 0;
  const startStr = startHasTime
    ? `${start.toLocaleDateString(undefined, dateOpts)} at ${start.toLocaleTimeString(undefined, timeOpts)}`
    : start.toLocaleDateString(undefined, dateOpts);
  if (!end || isNaN(end.getTime())) return startStr;
  const sameDay = start.toDateString() === end.toDateString();
  const endHasTime = end.getHours() !== 23 || end.getMinutes() !== 59;
  if (sameDay && endHasTime) return `${startStr} \u2014 ${end.toLocaleTimeString(undefined, timeOpts)}`;
  if (sameDay) return startStr;
  const endStr = endHasTime
    ? `${end.toLocaleDateString(undefined, dateOpts)} at ${end.toLocaleTimeString(undefined, timeOpts)}`
    : end.toLocaleDateString(undefined, dateOpts);
  return `${startStr} \u2014 ${endStr}`;
}

function formatTime(isoStr) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  return isNaN(d.getTime()) ? "" : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
