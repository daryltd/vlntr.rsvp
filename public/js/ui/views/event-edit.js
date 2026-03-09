import { createEvent } from "../../events/event-model.js";
import { createTimeSlot, createItemRequest, createAttendanceSlot } from "../../events/slot-models.js";

/**
 * Render the event edit form, pre-populated with existing event data.
 * Expects the form HTML to already exist in the container (from edit.html).
 * @param {HTMLElement} container
 * @param {object} event - The existing event object to edit
 * @param {object} callbacks - {onSave: fn(event, sharing), onCancel: fn()}
 * @param {string} organizerWebId
 */
export function renderEventEditForm(container, event, callbacks, organizerWebId) {
  const form = container.querySelector("#event-form");
  const loadingMsg = container.querySelector("#loading-message");
  if (!form) return;

  // Hide loading, show form
  if (loadingMsg) loadingMsg.remove();
  form.classList.remove("hidden");

  // Parse existing dates for pre-filling
  const existingStart = event.startDate ? new Date(event.startDate) : null;
  const existingEnd = event.endDate ? new Date(event.endDate) : null;

  const startDateVal = existingStart && !isNaN(existingStart.getTime())
    ? existingStart.toISOString().split("T")[0] : "";
  const startTimeVal = existingStart && !isNaN(existingStart.getTime()) &&
    (existingStart.getHours() || existingStart.getMinutes())
    ? existingStart.toTimeString().slice(0, 5) : "";
  const endDateVal = existingEnd && !isNaN(existingEnd.getTime())
    ? existingEnd.toISOString().split("T")[0] : "";
  const endTimeVal = existingEnd && !isNaN(existingEnd.getTime()) &&
    (existingEnd.getHours() !== 23 || existingEnd.getMinutes() !== 59)
    ? existingEnd.toTimeString().slice(0, 5) : "";

  // Fill in form fields
  form.querySelector("#event-name").value = event.name || "";
  form.querySelector("#event-description").textContent = event.description || "";
  form.querySelector("#event-location").value = event.location || "";
  form.querySelector("#event-start-date").value = startDateVal;
  form.querySelector("#event-start-time").value = startTimeVal;
  form.querySelector("#event-end-date").value = endDateVal;
  form.querySelector("#event-end-time").value = endTimeVal;

  // Completion message
  form.querySelector("#event-completion").textContent = event.completionMessage || "";

  // Access code hint
  const hintEl = form.querySelector("#access-code-hint");
  if (hintEl) {
    hintEl.textContent = event.accessCodeHash
      ? "Event has an access code. Enter a new one to change it, or leave empty to keep."
      : "If set, visitors must enter this code to view the event.";
  }

  const slotsContainer = form.querySelector("#slots-container");
  let slotCounter = 0;

  // Pre-populate existing slots
  const VC = "https://vocab.example.org/volunteer-calendar#";
  for (const slot of (event.slots || [])) {
    if (slot.type === VC + "TimeSlot") {
      addSlotForm(slotsContainer, "shift", ++slotCounter, slot);
    } else if (slot.type === VC + "ItemRequest") {
      addSlotForm(slotsContainer, "item", ++slotCounter, slot);
    } else if (slot.type === VC + "AttendanceSlot") {
      addSlotForm(slotsContainer, "rsvp", ++slotCounter, slot);
    }
  }

  // Add slot buttons
  form.querySelector("#add-shift-btn").addEventListener("click", () => {
    addSlotForm(slotsContainer, "shift", ++slotCounter);
  });
  form.querySelector("#add-item-btn").addEventListener("click", () => {
    addSlotForm(slotsContainer, "item", ++slotCounter);
  });
  form.querySelector("#add-rsvp-btn").addEventListener("click", () => {
    addSlotForm(slotsContainer, "rsvp", ++slotCounter);
  });

  // Sharing radio toggle
  form.querySelectorAll('input[name="sharing"]').forEach(radio => {
    radio.addEventListener("change", () => {
      const webidsContainer = form.querySelector("#shared-webids-container");
      webidsContainer.classList.toggle("hidden", radio.value !== "shared" || !radio.checked);
    });
  });

  // Cancel button
  form.querySelector("#cancel-btn").addEventListener("click", () => callbacks.onCancel());

  // Form submission
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector("button[type='submit']");
    if (submitBtn.disabled) return;
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";
    const errorsEl = form.querySelector("#form-errors");
    errorsEl.classList.add("hidden");

    try {
      const startDateInput = form.querySelector("#event-start-date").value;
      const startTimeInput = form.querySelector("#event-start-time").value;
      const startStr = startTimeInput ? `${startDateInput}T${startTimeInput}` : startDateInput;

      const endDateInput = form.querySelector("#event-end-date").value;
      const endTimeInput = form.querySelector("#event-end-time").value;
      let endStr = null;
      if (endDateInput) {
        endStr = endTimeInput ? `${endDateInput}T${endTimeInput}` : `${endDateInput}T23:59`;
      } else if (startTimeInput && endTimeInput) {
        endStr = `${startDateInput}T${endTimeInput}`;
      }

      const updatedEvent = createEvent({
        id: event.id, // Keep the same ID
        name: form.querySelector("#event-name").value,
        description: form.querySelector("#event-description").value,
        location: form.querySelector("#event-location").value,
        startDate: new Date(startStr).toISOString(),
        endDate: endStr ? new Date(endStr).toISOString() : null,
        organizer: organizerWebId
      });

      // Collect slots
      const slotForms = slotsContainer.querySelectorAll(".slot-entry");
      for (const slotForm of slotForms) {
        const slotType = slotForm.dataset.slotType;
        const existingId = slotForm.dataset.slotId || undefined;
        let slot;

        if (slotType === "shift") {
          slot = createTimeSlot({
            id: existingId,
            name: slotForm.querySelector(".slot-name").value,
            startTime: new Date(slotForm.querySelector(".slot-start").value).toISOString(),
            endTime: new Date(slotForm.querySelector(".slot-end").value).toISOString(),
            capacity: parseInt(slotForm.querySelector(".slot-capacity").value, 10)
          });
        } else if (slotType === "item") {
          slot = createItemRequest({
            id: existingId,
            name: slotForm.querySelector(".slot-name").value,
            quantityNeeded: parseInt(slotForm.querySelector(".slot-quantity").value, 10)
          });
        } else if (slotType === "rsvp") {
          slot = createAttendanceSlot({
            id: existingId,
            name: slotForm.querySelector(".slot-name").value,
            capacity: parseInt(slotForm.querySelector(".slot-capacity").value, 10)
          });
        }

        updatedEvent.slots.push(slot);
      }

      // Sharing
      const sharingValue = form.querySelector('input[name="sharing"]:checked').value;
      const sharing = {
        isPublic: sharingValue === "public",
        sharedWithWebIds: []
      };
      if (sharingValue === "shared") {
        const webidsText = form.querySelector("#shared-webids").value;
        sharing.sharedWithWebIds = webidsText.split("\n").map(s => s.trim()).filter(Boolean);
      }

      // Access code — keep existing hash if no new code entered
      const newAccessCode = form.querySelector("#event-access-code")?.value?.trim();
      if (newAccessCode) {
        const { hashAccessCode } = await import("../../events/event-model.js");
        updatedEvent.accessCodeHash = await hashAccessCode(newAccessCode);
      } else {
        updatedEvent.accessCodeHash = event.accessCodeHash || "";
      }

      updatedEvent.completionMessage = form.querySelector("#event-completion")?.value?.trim() || "";

      await callbacks.onSave(updatedEvent, sharing);
    } catch (err) {
      errorsEl.textContent = err.message;
      errorsEl.classList.remove("hidden");
      submitBtn.disabled = false;
      submitBtn.textContent = "Save Changes";
    }
  });
}

function addSlotForm(container, type, index, existingSlot) {
  const tplId = type === "shift" ? "tpl-shift-slot" : type === "item" ? "tpl-item-slot" : "tpl-rsvp-slot";
  const tpl = document.getElementById(tplId);
  const frag = tpl.content.cloneNode(true);
  const entry = frag.querySelector(".slot-entry");

  if (existingSlot?.id) entry.dataset.slotId = existingSlot.id;

  // Fill in name
  entry.querySelector(".slot-name").value = existingSlot?.name || "";

  if (type === "shift") {
    const startVal = existingSlot?.startTime ? new Date(existingSlot.startTime).toISOString().slice(0, 16) : "";
    const endVal = existingSlot?.endTime ? new Date(existingSlot.endTime).toISOString().slice(0, 16) : "";
    const capVal = existingSlot?.capacity || 5;
    entry.querySelector(".slot-start").value = startVal;
    entry.querySelector(".slot-end").value = endVal;
    entry.querySelector(".slot-capacity").value = capVal;
  } else if (type === "item") {
    entry.querySelector(".slot-quantity").value = existingSlot?.quantityNeeded || 1;
  } else if (type === "rsvp") {
    entry.querySelector(".slot-capacity").value = existingSlot?.capacity || 50;
  }

  entry.querySelector(".remove-slot-btn").addEventListener("click", () => entry.remove());
  container.appendChild(entry);
}
