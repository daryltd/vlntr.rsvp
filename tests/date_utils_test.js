import { assertEquals } from "https://deno.land/std/assert/mod.ts";
import {
  getMonthGrid, getWeekDays, getHoursOfDay, isSameDay, isDateInRange,
  formatMonthYear, formatHour, getEventsForDate, navigateMonth,
  navigateWeek, navigateDay, getEventDisplayType
} from "../public/js/calendar/date-utils.js";

Deno.test("getMonthGrid - returns 42 days", () => {
  const grid = getMonthGrid(2026, 3); // April 2026
  assertEquals(grid.length, 42);
});

Deno.test("getMonthGrid - first day is Sunday or before month start", () => {
  const grid = getMonthGrid(2026, 3);
  assertEquals(grid[0].getDay(), 0); // Sunday
});

Deno.test("getMonthGrid - contains the 1st of the month", () => {
  const grid = getMonthGrid(2026, 3);
  const first = grid.find(d => d.getDate() === 1 && d.getMonth() === 3);
  assertEquals(first !== undefined, true);
});

Deno.test("getWeekDays - returns 7 days", () => {
  const days = getWeekDays(new Date(2026, 2, 6)); // March 6, 2026 (Friday)
  assertEquals(days.length, 7);
  assertEquals(days[0].getDay(), 0); // Starts on Sunday
});

Deno.test("getHoursOfDay - returns 24 hours", () => {
  assertEquals(getHoursOfDay().length, 24);
  assertEquals(getHoursOfDay()[0], 0);
  assertEquals(getHoursOfDay()[23], 23);
});

Deno.test("isSameDay - same day", () => {
  assertEquals(isSameDay(new Date(2026, 2, 6), new Date(2026, 2, 6, 15, 30)), true);
});

Deno.test("isSameDay - different day", () => {
  assertEquals(isSameDay(new Date(2026, 2, 6), new Date(2026, 2, 7)), false);
});

Deno.test("isDateInRange - inside range", () => {
  assertEquals(isDateInRange(new Date(2026, 3, 15, 12), "2026-04-15T09:00:00Z", "2026-04-15T17:00:00Z"), true);
});

Deno.test("formatMonthYear - formats correctly", () => {
  assertEquals(formatMonthYear(2026, 3), "April 2026");
  assertEquals(formatMonthYear(2026, 0), "January 2026");
});

Deno.test("formatHour - formats AM/PM", () => {
  assertEquals(formatHour(0), "12 AM");
  assertEquals(formatHour(9), "9 AM");
  assertEquals(formatHour(12), "12 PM");
  assertEquals(formatHour(15), "3 PM");
});

Deno.test("getEventsForDate - finds events on date", () => {
  const events = [
    { name: "Event 1", startDate: "2026-04-15T09:00:00Z", endDate: "2026-04-15T17:00:00Z" },
    { name: "Event 2", startDate: "2026-04-16T09:00:00Z", endDate: "2026-04-16T17:00:00Z" }
  ];
  const result = getEventsForDate(events, new Date(2026, 3, 15));
  assertEquals(result.length, 1);
  assertEquals(result[0].name, "Event 1");
});

Deno.test("getEventsForDate - multi-day events", () => {
  const events = [
    { name: "Multi-day", startDate: "2026-04-14T09:00:00Z", endDate: "2026-04-16T17:00:00Z" }
  ];
  assertEquals(getEventsForDate(events, new Date(2026, 3, 15)).length, 1);
});

Deno.test("navigateMonth - forward", () => {
  const result = navigateMonth(2026, 11, 1);
  assertEquals(result.year, 2027);
  assertEquals(result.month, 0);
});

Deno.test("navigateMonth - backward", () => {
  const result = navigateMonth(2026, 0, -1);
  assertEquals(result.year, 2025);
  assertEquals(result.month, 11);
});

Deno.test("navigateWeek - adds 7 days", () => {
  const d = new Date(2026, 2, 6);
  const result = navigateWeek(d, 1);
  assertEquals(result.getDate(), 13);
});

Deno.test("navigateDay - adds 1 day", () => {
  const d = new Date(2026, 2, 31);
  const result = navigateDay(d, 1);
  assertEquals(result.getMonth(), 3); // April
  assertEquals(result.getDate(), 1);
});

Deno.test("getEventDisplayType - shift", () => {
  const event = { slots: [{ type: "https://vocab.example.org/volunteer-calendar#TimeSlot" }] };
  assertEquals(getEventDisplayType(event), "shift");
});

Deno.test("getEventDisplayType - donation", () => {
  const event = { slots: [{ type: "https://vocab.example.org/volunteer-calendar#ItemRequest" }] };
  assertEquals(getEventDisplayType(event), "donation");
});

Deno.test("getEventDisplayType - rsvp", () => {
  const event = { slots: [{ type: "https://vocab.example.org/volunteer-calendar#AttendanceSlot" }] };
  assertEquals(getEventDisplayType(event), "rsvp");
});

Deno.test("getEventDisplayType - mixed", () => {
  const event = { slots: [
    { type: "https://vocab.example.org/volunteer-calendar#TimeSlot" },
    { type: "https://vocab.example.org/volunteer-calendar#ItemRequest" }
  ] };
  assertEquals(getEventDisplayType(event), "mixed");
});

Deno.test("getEventDisplayType - no slots defaults to rsvp", () => {
  assertEquals(getEventDisplayType({ slots: [] }), "rsvp");
});
