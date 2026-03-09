import { createEvent } from "../../events/event-model.js";
import { createTimeSlot, createItemRequest, createAttendanceSlot } from "../../events/slot-models.js";

export function renderEventCreateForm(container, callbacks, organizerWebId) {
  const form = container.querySelector("#event-form");
  if (!form) return;

  // Progressive date/time fields
  const timeState = { hasStartTime: false, hasEndTime: false, hasEndDate: false };
  const timeOptions = form.querySelector("#time-options");
  const timeFields = form.querySelector("#time-fields");
  const startDateInput = form.querySelector("#event-start-date");

  function renderTimeOptions() {
    // Preserve existing values before re-rendering
    const savedStartTime = form.querySelector("#event-start-time")?.value || timeState.startTimeVal || "09:00";
    const savedEndTime = form.querySelector("#event-end-time")?.value || timeState.endTimeVal || "";
    const savedEndDate = form.querySelector("#event-end-date")?.value || timeState.endDateVal || "";

    while (timeOptions.firstChild) timeOptions.removeChild(timeOptions.firstChild);
    while (timeFields.firstChild) timeFields.removeChild(timeFields.firstChild);

    if (!timeState.hasStartTime) {
      timeOptions.appendChild(makeLink("+ Add start time", () => {
        timeState.hasStartTime = true;
        renderTimeOptions();
      }));
      return;
    }

    // Layout: Start Time | End Date (if multi-day) | End Time
    const cols = [1]; // start time
    if (timeState.hasEndDate) cols.push(1);
    if (timeState.hasEndTime) cols.push(1);

    const row = document.createElement("div");
    row.style.cssText = `display:grid;grid-template-columns:${cols.map(() => "1fr").join(" ")};gap:0.5rem;margin-bottom:0.5rem;`;

    // Start time
    const startDiv = document.createElement("div");
    startDiv.appendChild(makeFieldLabel("Start Time", () => {
      timeState.hasStartTime = false;
      timeState.hasEndTime = false;
      timeState.hasEndDate = false;
      timeState.startTimeVal = "";
      timeState.endTimeVal = "";
      timeState.endDateVal = "";
      renderTimeOptions();
    }));
    const startInput = document.createElement("input");
    startInput.type = "time";
    startInput.id = "event-start-time";
    startInput.value = savedStartTime;
    startInput.style.margin = "0";
    startDiv.appendChild(startInput);
    row.appendChild(startDiv);

    let endInput = null;

    // End date (between start time and end time)
    if (timeState.hasEndDate) {
      const endDateDiv = document.createElement("div");
      endDateDiv.appendChild(makeFieldLabel("End Date", () => {
        timeState.endDateVal = "";
        timeState.hasEndDate = false;
        timeState.startTimeVal = form.querySelector("#event-start-time")?.value;
        timeState.endTimeVal = form.querySelector("#event-end-time")?.value;
        renderTimeOptions();
      }));
      const edInput = document.createElement("input");
      edInput.type = "date";
      edInput.id = "event-end-date";
      edInput.style.margin = "0";
      if (savedEndDate) {
        edInput.value = savedEndDate;
      } else {
        const sd = form.querySelector("#event-start-date");
        if (sd?.value) {
          const d = new Date(sd.value + "T12:00:00");
          d.setDate(d.getDate() + 1);
          edInput.value = d.toISOString().split("T")[0];
        }
      }
      endDateDiv.appendChild(edInput);
      row.appendChild(endDateDiv);
    }

    // End time
    if (timeState.hasEndTime) {
      const endDiv = document.createElement("div");
      endDiv.appendChild(makeFieldLabel("End Time", () => {
        timeState.endTimeVal = "";
        timeState.hasEndTime = false;
        timeState.startTimeVal = form.querySelector("#event-start-time")?.value;
        timeState.endDateVal = form.querySelector("#event-end-date")?.value;
        renderTimeOptions();
      }));
      endInput = document.createElement("input");
      endInput.type = "time";
      endInput.id = "event-end-time";
      endInput.style.margin = "0";
      if (savedEndTime) {
        endInput.value = savedEndTime;
      } else {
        const [h, m] = savedStartTime.split(":").map(Number);
        endInput.value = `${String(Math.min(h + 1, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      }
      endDiv.appendChild(endInput);
      row.appendChild(endDiv);

      startInput.addEventListener("change", () => {
        const [h2, m2] = startInput.value.split(":").map(Number);
        endInput.value = `${String(Math.min(h2 + 1, 23)).padStart(2, "0")}:${String(m2).padStart(2, "0")}`;
      });
    }

    timeFields.appendChild(row);

    // Remaining add options
    if (!timeState.hasEndTime) {
      timeOptions.appendChild(makeLink("+ Add end time", () => {
        timeState.startTimeVal = form.querySelector("#event-start-time")?.value;
        timeState.hasEndTime = true;
        renderTimeOptions();
      }));
    }
    if (!timeState.hasEndDate) {
      timeOptions.appendChild(makeLink("+ Add end date", () => {
        timeState.startTimeVal = form.querySelector("#event-start-time")?.value;
        timeState.endTimeVal = form.querySelector("#event-end-time")?.value;
        timeState.hasEndDate = true;
        renderTimeOptions();
      }));
    }
  }

  renderTimeOptions();

  // Slot management
  let slotCounter = 0;
  const slotsContainer = form.querySelector("#slots-container");

  form.querySelector("#add-shift-btn").addEventListener("click", () => {
    addShiftSlot(slotsContainer, ++slotCounter, startDateInput);
  });
  form.querySelector("#add-item-btn").addEventListener("click", () => {
    addItemSlot(slotsContainer, ++slotCounter);
  });
  form.querySelector("#add-rsvp-btn").addEventListener("click", () => {
    addRsvpSlot(slotsContainer, ++slotCounter);
  });

  // Sharing toggle
  form.querySelectorAll('input[name="sharing"]').forEach(radio => {
    radio.addEventListener("change", () => {
      form.querySelector("#shared-webids-container").classList.toggle("hidden",
        radio.value !== "shared" || !radio.checked);
    });
  });

  form.querySelector("#cancel-btn").addEventListener("click", () => callbacks.onCancel());

  // Submit
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector("button[type='submit']");
    if (submitBtn.disabled) return;
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";
    const errorsEl = form.querySelector("#form-errors");
    errorsEl.classList.add("hidden");

    try {
      const startDateVal = form.querySelector("#event-start-date").value;
      const startTimeVal = form.querySelector("#event-start-time")?.value;
      const endTimeVal = form.querySelector("#event-end-time")?.value;
      const endDateVal = form.querySelector("#event-end-date")?.value;

      const startStr = startTimeVal ? `${startDateVal}T${startTimeVal}` : startDateVal;
      let endStr = null;
      if (endDateVal && endTimeVal) {
        endStr = `${endDateVal}T${endTimeVal}`;
      } else if (endDateVal) {
        endStr = `${endDateVal}T23:59`;
      } else if (endTimeVal) {
        endStr = `${startDateVal}T${endTimeVal}`;
      }

      const event = createEvent({
        name: form.querySelector("#event-name").value,
        description: form.querySelector("#event-description").value,
        location: form.querySelector("#event-location").value,
        startDate: new Date(startStr).toISOString(),
        endDate: endStr ? new Date(endStr).toISOString() : null,
        organizer: organizerWebId
      });

      // Collect slots
      for (const slotForm of slotsContainer.querySelectorAll(".slot-entry")) {
        const slotType = slotForm.dataset.slotType;
        let slot;
        if (slotType === "shift") {
          const shiftDate = slotForm.querySelector(".slot-date")?.value || startDateVal;
          const shiftStart = slotForm.querySelector(".slot-start-time")?.value;
          const shiftEnd = slotForm.querySelector(".slot-end-time")?.value;
          const shiftEndDate = slotForm.querySelector(".slot-end-date")?.value;

          const stStr = shiftStart ? `${shiftDate}T${shiftStart}` : `${shiftDate}T09:00`;
          let etStr;
          if (shiftEndDate && shiftEnd) {
            etStr = `${shiftEndDate}T${shiftEnd}`;
          } else if (shiftEnd) {
            etStr = `${shiftDate}T${shiftEnd}`;
          } else {
            const [h, m] = (shiftStart || "09:00").split(":").map(Number);
            etStr = `${shiftDate}T${String(Math.min(h + 1, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
          }

          slot = createTimeSlot({
            name: slotForm.querySelector(".slot-name").value,
            startTime: new Date(stStr).toISOString(),
            endTime: new Date(etStr).toISOString(),
            capacity: parseInt(slotForm.querySelector(".slot-capacity").value, 10)
          });
        } else if (slotType === "item") {
          slot = createItemRequest({
            name: slotForm.querySelector(".slot-name").value,
            quantityNeeded: parseInt(slotForm.querySelector(".slot-quantity").value, 10)
          });
        } else if (slotType === "rsvp") {
          slot = createAttendanceSlot({
            name: slotForm.querySelector(".slot-name").value,
            capacity: parseInt(slotForm.querySelector(".slot-capacity").value, 10)
          });
        }
        event.slots.push(slot);
      }

      // Sharing
      const sharingValue = form.querySelector('input[name="sharing"]:checked').value;
      const sharing = { isPublic: sharingValue === "public", sharedWithWebIds: [] };
      if (sharingValue === "shared") {
        sharing.sharedWithWebIds = form.querySelector("#shared-webids").value.split("\n").map(s => s.trim()).filter(Boolean);
      }

      const accessCode = form.querySelector("#event-access-code")?.value?.trim();
      if (accessCode) {
        const { hashAccessCode } = await import("../../events/event-model.js");
        event.accessCodeHash = await hashAccessCode(accessCode);
      }

      event.completionMessage = form.querySelector("#event-completion")?.value?.trim() || "";

      await callbacks.onSave(event, sharing);
    } catch (err) {
      errorsEl.textContent = err.message;
      errorsEl.classList.remove("hidden");
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Event";
    }
  });
}

// ---- Slot form builders (clone from templates) ----

function addShiftSlot(container, index, eventDateInput) {
  const tpl = document.getElementById("tpl-shift-slot");
  const frag = tpl.content.cloneNode(true);
  const entry = frag.querySelector(".slot-entry");

  const shiftState = { hasEndTime: false, hasEndDate: false };

  // Default shift date to event date
  const slotDateInput = entry.querySelector(".slot-date");
  if (eventDateInput?.value) slotDateInput.value = eventDateInput.value;
  eventDateInput?.addEventListener("change", () => {
    if (!slotDateInput.value) slotDateInput.value = eventDateInput.value;
  });

  const optionsDiv = entry.querySelector(".shift-time-options");
  const extraFields = entry.querySelector(".shift-extra-fields");

  function renderShiftOptions() {
    // Preserve values
    const savedEndTime = entry.querySelector(".slot-end-time")?.value || shiftState.endTimeVal || "";
    const savedEndDate = entry.querySelector(".slot-end-date")?.value || shiftState.endDateVal || "";

    while (optionsDiv.firstChild) optionsDiv.removeChild(optionsDiv.firstChild);
    while (extraFields.firstChild) extraFields.removeChild(extraFields.firstChild);

    if (!shiftState.hasEndTime) {
      optionsDiv.appendChild(makeLink("+ Add end time", () => {
        shiftState.hasEndTime = true;
        renderShiftOptions();
      }));
    } else {
      // Layout: End Date (if multi-day) | End Time
      const cols = [];
      if (shiftState.hasEndDate) cols.push(1);
      cols.push(1);

      const row = document.createElement("div");
      row.style.cssText = `display:grid;grid-template-columns:${cols.map(() => "1fr").join(" ")};gap:0.5rem;margin-bottom:0.5rem;`;

      // End date (before end time for multi-day shifts)
      if (shiftState.hasEndDate) {
        const endDateDiv = document.createElement("div");
        endDateDiv.appendChild(makeFieldLabel("End Date", () => {
          shiftState.endDateVal = "";
          shiftState.hasEndDate = false;
          shiftState.endTimeVal = entry.querySelector(".slot-end-time")?.value;
          renderShiftOptions();
        }));
        const edInput = document.createElement("input");
        edInput.type = "date";
        edInput.className = "slot-end-date";
        edInput.style.margin = "0";
        if (savedEndDate) {
          edInput.value = savedEndDate;
        } else {
          const sd = entry.querySelector(".slot-date");
          if (sd?.value) {
            const d = new Date(sd.value + "T12:00:00");
            d.setDate(d.getDate() + 1);
            edInput.value = d.toISOString().split("T")[0];
          }
        }
        endDateDiv.appendChild(edInput);
        row.appendChild(endDateDiv);
      }

      // End time
      const endTimeDiv = document.createElement("div");
      endTimeDiv.appendChild(makeFieldLabel("End Time", () => {
        shiftState.endTimeVal = "";
        shiftState.hasEndTime = false;
        shiftState.hasEndDate = false;
        shiftState.endDateVal = "";
        renderShiftOptions();
      }));
      const etInput = document.createElement("input");
      etInput.type = "time";
      etInput.className = "slot-end-time";
      etInput.style.margin = "0";
      if (savedEndTime) {
        etInput.value = savedEndTime;
      } else {
        const st = entry.querySelector(".slot-start-time");
        const [h, m] = (st?.value || "09:00").split(":").map(Number);
        etInput.value = `${String(Math.min(h + 1, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      }
      endTimeDiv.appendChild(etInput);
      row.appendChild(endTimeDiv);

      // Auto-update end time when start changes
      const stInput = entry.querySelector(".slot-start-time");
      stInput?.addEventListener("change", () => {
        const [h2, m2] = stInput.value.split(":").map(Number);
        etInput.value = `${String(Math.min(h2 + 1, 23)).padStart(2, "0")}:${String(m2).padStart(2, "0")}`;
      });

      extraFields.appendChild(row);

      if (!shiftState.hasEndDate) {
        optionsDiv.appendChild(makeLink("+ Add end date (multi-day)", () => {
          shiftState.endTimeVal = entry.querySelector(".slot-end-time")?.value;
          shiftState.hasEndDate = true;
          renderShiftOptions();
        }));
      }
    }
  }

  renderShiftOptions();
  entry.querySelector(".remove-slot-btn").addEventListener("click", () => entry.remove());
  container.appendChild(entry);
}

function addItemSlot(container, index) {
  const tpl = document.getElementById("tpl-item-slot");
  const frag = tpl.content.cloneNode(true);
  const entry = frag.querySelector(".slot-entry");
  entry.querySelector(".remove-slot-btn").addEventListener("click", () => entry.remove());
  container.appendChild(entry);
}

function addRsvpSlot(container, index) {
  const tpl = document.getElementById("tpl-rsvp-slot");
  const frag = tpl.content.cloneNode(true);
  const entry = frag.querySelector(".slot-entry");
  entry.querySelector(".remove-slot-btn").addEventListener("click", () => entry.remove());
  container.appendChild(entry);
}

function makeLink(text, onClick) {
  const link = document.createElement("button");
  link.type = "button";
  link.className = "btn btn--outline";
  link.textContent = text;
  link.style.cssText = "font-size:0.75rem;padding:0.2rem 0.5rem;";
  link.addEventListener("click", onClick);
  return link;
}

function makeFieldLabel(text, onRemove) {
  const wrapper = document.createElement("div");
  wrapper.style.cssText = "display:flex;align-items:center;justify-content:space-between;";
  const label = document.createElement("label");
  label.style.cssText = "font-size:0.8rem;margin:0;";
  label.textContent = text;
  wrapper.appendChild(label);
  const rmBtn = document.createElement("button");
  rmBtn.type = "button";
  rmBtn.textContent = "\u00d7";
  rmBtn.title = `Remove ${text.toLowerCase()}`;
  rmBtn.style.cssText = "background:none;border:none;color:var(--error,#dc3545);cursor:pointer;font-size:1rem;line-height:1;padding:0;";
  rmBtn.addEventListener("click", onRemove);
  wrapper.appendChild(rmBtn);
  return wrapper;
}
