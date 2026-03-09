import { eventsToICS } from "../../utils/ical-export.js";

/**
 * Create an export button that downloads ICS
 * @param {string} label - Button text
 * @param {object[]} events - Events to export
 * @param {string} filename - Download filename
 * @returns {HTMLButtonElement}
 */
export function createExportButton(label, events, filename = "calendar.ics") {
  const btn = document.createElement("button");
  btn.className = "btn btn--outline";
  btn.textContent = label;
  btn.setAttribute("aria-label", `Export ${label}`);
  btn.addEventListener("click", () => {
    const ics = eventsToICS(events);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  });
  return btn;
}
