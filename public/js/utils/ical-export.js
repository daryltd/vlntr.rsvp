/**
 * iCal/ICS Export Utilities
 * Pure functions for generating RFC 5545 compliant ICS files.
 * No browser dependencies - fully testable in Deno.
 */

/**
 * Generate an ICS VCALENDAR string for one or more events
 * @param {object[]} events - Array of event objects
 * @returns {string} RFC 5545 compliant ICS string
 */
export function eventsToICS(events) {
  let ics = "BEGIN:VCALENDAR\r\n";
  ics += "VERSION:2.0\r\n";
  ics += "PRODID:-//Volunteer Calendar//Solid//EN\r\n";
  ics += "CALSCALE:GREGORIAN\r\n";
  ics += "METHOD:PUBLISH\r\n";

  for (const event of events) {
    ics += eventToVEVENT(event);
  }

  ics += "END:VCALENDAR\r\n";
  return ics;
}

/**
 * Generate a single VEVENT block
 * @param {object} event
 * @returns {string}
 */
export function eventToVEVENT(event) {
  let vevent = "BEGIN:VEVENT\r\n";
  vevent += `UID:${event.id}@volunteer-calendar\r\n`;
  vevent += `DTSTART:${formatICSDate(event.startDate)}\r\n`;
  vevent += `DTEND:${formatICSDate(event.endDate)}\r\n`;
  vevent += `DTSTAMP:${formatICSDate(new Date().toISOString())}\r\n`;
  vevent += `SUMMARY:${escapeICSText(event.name)}\r\n`;

  if (event.description) {
    vevent += `DESCRIPTION:${escapeICSText(event.description)}\r\n`;
  }
  if (event.location) {
    vevent += `LOCATION:${escapeICSText(event.location)}\r\n`;
  }
  if (event.organizer) {
    vevent += `ORGANIZER:${event.organizer}\r\n`;
  }

  // Add slot summary as custom property
  if (event.slots && event.slots.length > 0) {
    const slotSummary = summarizeSlots(event.slots);
    if (slotSummary) {
      vevent += `X-VOLUNTEER-SLOTS:${escapeICSText(slotSummary)}\r\n`;
    }
  }

  vevent += "END:VEVENT\r\n";
  return vevent;
}

/**
 * Format ISO date to ICS date format (YYYYMMDDTHHMMSSZ)
 * @param {string} isoDate
 * @returns {string}
 */
export function formatICSDate(isoDate) {
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/**
 * Escape text for ICS (RFC 5545 TEXT value)
 * @param {string} text
 * @returns {string}
 */
export function escapeICSText(text) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Generate a text summary of slots for ICS description
 * @param {object[]} slots
 * @returns {string}
 */
export function summarizeSlots(slots) {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const parts = [];
  for (const slot of slots) {
    if (slot.type === VC + "TimeSlot") {
      parts.push(`Shift: ${slot.name} (${slot.capacity} spots)`);
    } else if (slot.type === VC + "ItemRequest") {
      parts.push(`Item: ${slot.name} (need ${slot.quantityNeeded})`);
    } else if (slot.type === VC + "AttendanceSlot") {
      parts.push(`RSVP: ${slot.name} (capacity ${slot.capacity})`);
    }
  }
  return parts.join("; ");
}

/**
 * Validate that an ICS string has correct structure
 * @param {string} ics
 * @returns {{valid: boolean, errors: string[]}}
 */
export function validateICS(ics) {
  const errors = [];
  if (!ics.startsWith("BEGIN:VCALENDAR\r\n")) errors.push("Missing VCALENDAR begin");
  if (!ics.endsWith("END:VCALENDAR\r\n")) errors.push("Missing VCALENDAR end");
  if (!ics.includes("VERSION:2.0")) errors.push("Missing VERSION");
  if (!ics.includes("PRODID:")) errors.push("Missing PRODID");

  const beginCount = (ics.match(/BEGIN:VEVENT/g) || []).length;
  const endCount = (ics.match(/END:VEVENT/g) || []).length;
  if (beginCount !== endCount) errors.push("Mismatched VEVENT begin/end");

  return { valid: errors.length === 0, errors };
}
