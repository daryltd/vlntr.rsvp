import { assertEquals, assertStringIncludes } from "https://deno.land/std/assert/mod.ts";
import { eventsToICS, eventToVEVENT, formatICSDate, escapeICSText, summarizeSlots, validateICS } from "../public/js/utils/ical-export.js";

Deno.test("formatICSDate - formats ISO to ICS", () => {
  const result = formatICSDate("2026-04-15T09:00:00.000Z");
  assertEquals(result, "20260415T090000Z");
});

Deno.test("formatICSDate - handles no milliseconds", () => {
  const result = formatICSDate("2026-04-15T09:00:00Z");
  assertEquals(result, "20260415T090000Z");
});

Deno.test("formatICSDate - returns empty for invalid date", () => {
  assertEquals(formatICSDate("not-a-date"), "");
});

Deno.test("escapeICSText - escapes special chars", () => {
  assertEquals(escapeICSText("Hello; World, Test\\n"), "Hello\\; World\\, Test\\\\n");
});

Deno.test("escapeICSText - escapes newlines", () => {
  assertEquals(escapeICSText("line1\nline2"), "line1\\nline2");
});

Deno.test("eventToVEVENT - generates valid VEVENT", () => {
  const vevent = eventToVEVENT({
    id: "event-001",
    name: "Garden Cleanup",
    description: "Spring cleanup",
    location: "Main St",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    slots: []
  });
  assertStringIncludes(vevent, "BEGIN:VEVENT");
  assertStringIncludes(vevent, "END:VEVENT");
  assertStringIncludes(vevent, "UID:event-001@volunteer-calendar");
  assertStringIncludes(vevent, "SUMMARY:Garden Cleanup");
  assertStringIncludes(vevent, "DESCRIPTION:Spring cleanup");
  assertStringIncludes(vevent, "LOCATION:Main St");
  assertStringIncludes(vevent, "DTSTART:20260415T090000Z");
  assertStringIncludes(vevent, "DTEND:20260415T150000Z");
});

Deno.test("eventToVEVENT - omits empty fields", () => {
  const vevent = eventToVEVENT({
    id: "e1", name: "Test", startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T10:00:00Z", description: "", location: "",
    organizer: "", slots: []
  });
  assertEquals(vevent.includes("DESCRIPTION:"), false);
  assertEquals(vevent.includes("LOCATION:"), false);
  assertEquals(vevent.includes("ORGANIZER:"), false);
});

Deno.test("eventsToICS - generates valid VCALENDAR", () => {
  const ics = eventsToICS([{
    id: "e1", name: "Event 1", startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z", slots: []
  }]);
  assertStringIncludes(ics, "BEGIN:VCALENDAR");
  assertStringIncludes(ics, "END:VCALENDAR");
  assertStringIncludes(ics, "VERSION:2.0");
  assertStringIncludes(ics, "PRODID:");
  assertStringIncludes(ics, "BEGIN:VEVENT");
});

Deno.test("eventsToICS - multiple events", () => {
  const ics = eventsToICS([
    { id: "e1", name: "A", startDate: "2026-04-15T09:00:00Z", endDate: "2026-04-15T10:00:00Z", slots: [] },
    { id: "e2", name: "B", startDate: "2026-04-16T09:00:00Z", endDate: "2026-04-16T10:00:00Z", slots: [] }
  ]);
  const count = (ics.match(/BEGIN:VEVENT/g) || []).length;
  assertEquals(count, 2);
});

Deno.test("eventsToICS - empty events array", () => {
  const ics = eventsToICS([]);
  assertStringIncludes(ics, "BEGIN:VCALENDAR");
  assertStringIncludes(ics, "END:VCALENDAR");
  assertEquals(ics.includes("BEGIN:VEVENT"), false);
});

Deno.test("summarizeSlots - all three types", () => {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const summary = summarizeSlots([
    { type: VC + "TimeSlot", name: "Morning", capacity: 5 },
    { type: VC + "ItemRequest", name: "Bags", quantityNeeded: 3 },
    { type: VC + "AttendanceSlot", name: "RSVP", capacity: 50 }
  ]);
  assertStringIncludes(summary, "Shift: Morning");
  assertStringIncludes(summary, "Item: Bags");
  assertStringIncludes(summary, "RSVP: RSVP");
});

Deno.test("summarizeSlots - empty array", () => {
  assertEquals(summarizeSlots([]), "");
});

Deno.test("validateICS - valid ICS passes", () => {
  const ics = eventsToICS([{
    id: "e1", name: "Test", startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T10:00:00Z", slots: []
  }]);
  const result = validateICS(ics);
  assertEquals(result.valid, true);
  assertEquals(result.errors.length, 0);
});

Deno.test("validateICS - detects missing VCALENDAR", () => {
  const result = validateICS("BEGIN:VEVENT\r\nEND:VEVENT\r\n");
  assertEquals(result.valid, false);
  assertEquals(result.errors.length > 0, true);
});

Deno.test("validateICS - detects mismatched VEVENT", () => {
  const result = validateICS("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:test\r\nBEGIN:VEVENT\r\nEND:VCALENDAR\r\n");
  assertEquals(result.valid, false);
});

Deno.test("eventsToICS - uses CRLF line endings (RFC 5545)", () => {
  const ics = eventsToICS([{
    id: "e1", name: "Test", startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T10:00:00Z", slots: []
  }]);
  // Every line should end with \r\n
  const lines = ics.split("\r\n");
  assertEquals(lines.length > 5, true);
  // No bare \n without preceding \r
  assertEquals(ics.replace(/\r\n/g, "").includes("\n"), false);
});
