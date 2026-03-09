import { assertEquals, assertThrows } from "https://deno.land/std/assert/mod.ts";

import { createEvent, validateEvent, eventToRdfData, rdfDataToEvent } from "../public/js/events/event-model.js";
import { createTimeSlot, timeSlotToRdfData, rdfDataToTimeSlot, createItemRequest, itemRequestToRdfData, rdfDataToItemRequest, createAttendanceSlot, attendanceSlotToRdfData, rdfDataToAttendanceSlot } from "../public/js/events/slot-models.js";
import { createSignUp, cancelSignUp, signUpToRdfData, rdfDataToSignUp, isActiveSignUp } from "../public/js/events/signup-model.js";
import { TYPES, PREDICATES, ACTION_STATUS } from "../public/js/rdf/namespaces.js";

// ==================== Event Tests ====================

Deno.test("createEvent - creates valid event", () => {
  const event = createEvent({
    name: "Garden Cleanup",
    description: "Spring cleanup",
    location: "Main St Garden",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  });
  assertEquals(event.name, "Garden Cleanup");
  assertEquals(event.description, "Spring cleanup");
  assertEquals(event.location, "Main St Garden");
  assertEquals(event.type, TYPES.vcVolunteerEvent);
  assertEquals(event.slots.length, 0);
});

Deno.test("createEvent - trims whitespace", () => {
  const event = createEvent({
    name: "  Garden Cleanup  ",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  });
  assertEquals(event.name, "Garden Cleanup");
});

Deno.test("createEvent - throws on missing name", () => {
  assertThrows(() => createEvent({
    name: "",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  }), Error, "Event name is required");
});

Deno.test("createEvent - throws on missing organizer", () => {
  assertThrows(() => createEvent({
    name: "Test",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: ""
  }), Error, "Organizer WebID is required");
});

Deno.test("createEvent - throws on end before start", () => {
  assertThrows(() => createEvent({
    name: "Test",
    startDate: "2026-04-15T15:00:00Z",
    endDate: "2026-04-15T09:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  }), Error, "End date must be after start date");
});

Deno.test("createEvent - date-only (no end date) defaults to end of day", () => {
  const event = createEvent({
    name: "All-day Event",
    startDate: "2026-04-15",
    organizer: "https://alice.example/profile/card#me"
  });
  assertEquals(event.name, "All-day Event");
  assertEquals(event.startDate.startsWith("2026-04-15"), true);
  // End date should be end of the same day
  assertEquals(event.endDate.includes("2026-04-15"), true);
});

Deno.test("createEvent - date-only with end date", () => {
  const event = createEvent({
    name: "Multi-day",
    startDate: "2026-04-15",
    endDate: "2026-04-17",
    organizer: "https://alice.example/profile/card#me"
  });
  assertEquals(event.startDate.startsWith("2026-04-15"), true);
  assertEquals(event.endDate.startsWith("2026-04-17"), true);
});

Deno.test("createEvent - throws on invalid date", () => {
  assertThrows(() => createEvent({
    name: "Test",
    startDate: "not-a-date",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  }), Error, "Invalid start date");
});

Deno.test("validateEvent - valid event returns no errors", () => {
  const event = createEvent({
    name: "Test",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  });
  const result = validateEvent(event);
  assertEquals(result.valid, true);
  assertEquals(result.errors.length, 0);
});

Deno.test("validateEvent - invalid event returns errors", () => {
  const result = validateEvent({ name: "", startDate: "", endDate: "", organizer: "" });
  assertEquals(result.valid, false);
  assertEquals(result.errors.length > 0, true);
});

Deno.test("eventToRdfData - serializes correctly", () => {
  const event = createEvent({
    name: "Cleanup",
    description: "Spring cleanup",
    location: "Park",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  });
  const rdf = eventToRdfData(event);
  assertEquals(rdf.types.includes(TYPES.vcVolunteerEvent), true);
  assertEquals(rdf.types.includes(TYPES.schemaEvent), true);
  assertEquals(rdf.literals[PREDICATES.schemaName], "Cleanup");
  assertEquals(rdf.urls[PREDICATES.schemaOrganizer], "https://alice.example/profile/card#me");
});

Deno.test("rdfDataToEvent - round-trip", () => {
  const original = createEvent({
    name: "Cleanup",
    description: "Desc",
    location: "Park",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me"
  });
  const rdf = eventToRdfData(original);
  const restored = rdfDataToEvent(original.id, rdf);
  assertEquals(restored.name, original.name);
  assertEquals(restored.description, original.description);
  assertEquals(restored.organizer, original.organizer);
});

// ==================== TimeSlot Tests ====================

Deno.test("createTimeSlot - creates valid slot", () => {
  const slot = createTimeSlot({
    name: "Morning Shift",
    startTime: "2026-04-15T09:00:00Z",
    endTime: "2026-04-15T12:00:00Z",
    capacity: 5
  });
  assertEquals(slot.name, "Morning Shift");
  assertEquals(slot.capacity, 5);
  assertEquals(slot.type, TYPES.vcTimeSlot);
});

Deno.test("createTimeSlot - throws on invalid capacity", () => {
  assertThrows(() => createTimeSlot({
    name: "Shift",
    startTime: "2026-04-15T09:00:00Z",
    endTime: "2026-04-15T12:00:00Z",
    capacity: 0
  }), Error, "Capacity must be at least 1");
});

Deno.test("createTimeSlot - throws on end before start", () => {
  assertThrows(() => createTimeSlot({
    name: "Shift",
    startTime: "2026-04-15T12:00:00Z",
    endTime: "2026-04-15T09:00:00Z",
    capacity: 5
  }), Error, "End time must be after start time");
});

Deno.test("timeSlotToRdfData - serializes correctly", () => {
  const slot = createTimeSlot({
    name: "Morning",
    startTime: "2026-04-15T09:00:00Z",
    endTime: "2026-04-15T12:00:00Z",
    capacity: 5
  });
  const rdf = timeSlotToRdfData(slot);
  assertEquals(rdf.types[0], TYPES.vcTimeSlot);
  assertEquals(rdf.literals[PREDICATES.vcCapacity], "5");
});

Deno.test("rdfDataToTimeSlot - round-trip", () => {
  const original = createTimeSlot({
    name: "Morning",
    startTime: "2026-04-15T09:00:00Z",
    endTime: "2026-04-15T12:00:00Z",
    capacity: 5
  });
  const rdf = timeSlotToRdfData(original);
  const restored = rdfDataToTimeSlot(original.id, rdf);
  assertEquals(restored.name, original.name);
  assertEquals(restored.capacity, original.capacity);
});

// ==================== ItemRequest Tests ====================

Deno.test("createItemRequest - creates valid item", () => {
  const item = createItemRequest({ name: "Trash Bags", quantityNeeded: 3 });
  assertEquals(item.name, "Trash Bags");
  assertEquals(item.quantityNeeded, 3);
  assertEquals(item.quantityFulfilled, 0);
  assertEquals(item.type, TYPES.vcItemRequest);
});

Deno.test("createItemRequest - throws on missing name", () => {
  assertThrows(() => createItemRequest({ name: "", quantityNeeded: 3 }), Error, "Item name is required");
});

Deno.test("createItemRequest - throws on invalid quantity", () => {
  assertThrows(() => createItemRequest({ name: "Bags", quantityNeeded: 0 }), Error, "Quantity needed must be at least 1");
});

Deno.test("itemRequestToRdfData - serializes correctly", () => {
  const item = createItemRequest({ name: "Rakes", quantityNeeded: 4 });
  const rdf = itemRequestToRdfData(item);
  assertEquals(rdf.literals[PREDICATES.schemaName], "Rakes");
  assertEquals(rdf.literals[PREDICATES.vcQuantityNeeded], "4");
  assertEquals(rdf.literals[PREDICATES.vcQuantityFulfilled], "0");
});

Deno.test("rdfDataToItemRequest - round-trip", () => {
  const original = createItemRequest({ name: "Rakes", quantityNeeded: 4 });
  const rdf = itemRequestToRdfData(original);
  const restored = rdfDataToItemRequest(original.id, rdf);
  assertEquals(restored.name, original.name);
  assertEquals(restored.quantityNeeded, original.quantityNeeded);
});

// ==================== AttendanceSlot Tests ====================

Deno.test("createAttendanceSlot - creates valid slot", () => {
  const slot = createAttendanceSlot({ name: "General Attendance", capacity: 50 });
  assertEquals(slot.name, "General Attendance");
  assertEquals(slot.capacity, 50);
  assertEquals(slot.attendeeCount, 0);
  assertEquals(slot.type, TYPES.vcAttendanceSlot);
});

Deno.test("createAttendanceSlot - throws on invalid capacity", () => {
  assertThrows(() => createAttendanceSlot({ name: "RSVP", capacity: 0 }), Error, "Capacity must be at least 1");
});

Deno.test("attendanceSlotToRdfData - serializes correctly", () => {
  const slot = createAttendanceSlot({ name: "Attend", capacity: 30 });
  const rdf = attendanceSlotToRdfData(slot);
  assertEquals(rdf.literals[PREDICATES.vcCapacity], "30");
  assertEquals(rdf.literals[PREDICATES.vcAttendeeCount], "0");
});

Deno.test("rdfDataToAttendanceSlot - round-trip", () => {
  const original = createAttendanceSlot({ name: "Attend", capacity: 30 });
  const rdf = attendanceSlotToRdfData(original);
  const restored = rdfDataToAttendanceSlot(original.id, rdf);
  assertEquals(restored.name, original.name);
  assertEquals(restored.capacity, original.capacity);
});

// ==================== SignUp Tests ====================

Deno.test("createSignUp - creates valid signup", () => {
  const signup = createSignUp({
    eventUrl: "https://alice.example/vc/events/event-1.ttl#event-1",
    slotId: "https://alice.example/vc/events/event-1.ttl#slot-1",
    volunteerWebId: "https://bob.example/profile/card#me"
  });
  assertEquals(signup.type, TYPES.vcSignUp);
  assertEquals(signup.status, ACTION_STATUS.active);
  assertEquals(signup.volunteerWebId, "https://bob.example/profile/card#me");
});

Deno.test("createSignUp - throws on missing eventUrl", () => {
  assertThrows(() => createSignUp({
    eventUrl: "",
    slotId: "slot-1",
    volunteerWebId: "https://bob.example/profile/card#me"
  }), Error, "Event URL is required");
});

Deno.test("cancelSignUp - sets cancelled status", () => {
  const signup = createSignUp({
    eventUrl: "https://example/event",
    slotId: "slot-1",
    volunteerWebId: "https://bob.example/profile/card#me"
  });
  const cancelled = cancelSignUp(signup);
  assertEquals(cancelled.status, ACTION_STATUS.cancelled);
  assertEquals(isActiveSignUp(cancelled), false);
});

Deno.test("isActiveSignUp - returns true for active", () => {
  const signup = createSignUp({
    eventUrl: "https://example/event",
    slotId: "slot-1",
    volunteerWebId: "https://bob.example/profile/card#me"
  });
  assertEquals(isActiveSignUp(signup), true);
});

Deno.test("signUpToRdfData - serializes correctly", () => {
  const signup = createSignUp({
    eventUrl: "https://example/event",
    slotId: "slot-1",
    volunteerWebId: "https://bob.example/profile/card#me"
  });
  const rdf = signUpToRdfData(signup);
  assertEquals(rdf.types[0], TYPES.vcSignUp);
  assertEquals(rdf.urls[PREDICATES.vcEvent], "https://example/event");
  assertEquals(rdf.urls[PREDICATES.schemaAgent], "https://bob.example/profile/card#me");
});

Deno.test("rdfDataToSignUp - round-trip", () => {
  const original = createSignUp({
    eventUrl: "https://example/event",
    slotId: "slot-1",
    volunteerWebId: "https://bob.example/profile/card#me"
  });
  const rdf = signUpToRdfData(original);
  const restored = rdfDataToSignUp(original.id, rdf);
  assertEquals(restored.eventUrl, original.eventUrl);
  assertEquals(restored.volunteerWebId, original.volunteerWebId);
  assertEquals(restored.status, ACTION_STATUS.active);
});

// ==================== Container Path Tests ====================

Deno.test("container - vlntr paths", () => {
  const CONTAINERS = {
    ROOT: "vlntr/",
    EVENTS: "vlntr/events/",
    MY_SIGNUPS: "vlntr/my-signups/"
  };
  const podUrl = "https://alice.example/";
  assertEquals(new URL(CONTAINERS.EVENTS, podUrl).href, "https://alice.example/vlntr/events/");
  assertEquals(new URL(CONTAINERS.MY_SIGNUPS, podUrl).href, "https://alice.example/vlntr/my-signups/");
});
