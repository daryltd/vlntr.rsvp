import { assertEquals, assertStringIncludes } from "https://deno.land/std/assert/mod.ts";
import { eventToTurtle, escapeTurtle, generateAclTurtle } from "../public/js/events/event-serializer.js";
import { createEvent } from "../public/js/events/event-model.js";
import { createTimeSlot, createItemRequest, createAttendanceSlot } from "../public/js/events/slot-models.js";
import { TYPES } from "../public/js/rdf/namespaces.js";

Deno.test("eventToTurtle - generates valid Turtle prefixes", () => {
  const event = createEvent({
    name: "Test Event",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    id: "event-001"
  });
  const turtle = eventToTurtle(event);
  assertStringIncludes(turtle, "@prefix schema:");
  assertStringIncludes(turtle, "@prefix vc:");
  assertStringIncludes(turtle, "@prefix ical:");
  assertStringIncludes(turtle, "@prefix xsd:");
});

Deno.test("eventToTurtle - includes event data", () => {
  const event = createEvent({
    name: "Garden Cleanup",
    description: "Help clean up",
    location: "Main St",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    id: "event-001"
  });
  const turtle = eventToTurtle(event);
  assertStringIncludes(turtle, '<#event-001>');
  assertStringIncludes(turtle, 'schema:name "Garden Cleanup"');
  assertStringIncludes(turtle, 'schema:description "Help clean up"');
  assertStringIncludes(turtle, 'schema:location "Main St"');
  assertStringIncludes(turtle, "a schema:Event");
  assertStringIncludes(turtle, "a vc:VolunteerEvent");
  assertStringIncludes(turtle, "schema:organizer <https://alice.example/profile/card#me>");
});

Deno.test("eventToTurtle - includes time slot", () => {
  const event = createEvent({
    name: "Test",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    id: "event-001"
  });
  event.slots.push(createTimeSlot({
    name: "Morning Shift",
    startTime: "2026-04-15T09:00:00Z",
    endTime: "2026-04-15T12:00:00Z",
    capacity: 5,
    id: "slot-001"
  }));
  const turtle = eventToTurtle(event);
  assertStringIncludes(turtle, "vc:hasSlot <#slot-001>");
  assertStringIncludes(turtle, "a vc:TimeSlot");
  assertStringIncludes(turtle, 'schema:name "Morning Shift"');
  assertStringIncludes(turtle, 'vc:capacity "5"');
});

Deno.test("eventToTurtle - includes item request", () => {
  const event = createEvent({
    name: "Test",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    id: "event-001"
  });
  event.slots.push(createItemRequest({
    name: "Trash Bags",
    quantityNeeded: 3,
    id: "item-001"
  }));
  const turtle = eventToTurtle(event);
  assertStringIncludes(turtle, "a vc:ItemRequest");
  assertStringIncludes(turtle, 'schema:name "Trash Bags"');
  assertStringIncludes(turtle, 'vc:quantityNeeded "3"');
});

Deno.test("eventToTurtle - includes attendance slot", () => {
  const event = createEvent({
    name: "Test",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    id: "event-001"
  });
  event.slots.push(createAttendanceSlot({
    name: "General",
    capacity: 30,
    id: "rsvp-001"
  }));
  const turtle = eventToTurtle(event);
  assertStringIncludes(turtle, "a vc:AttendanceSlot");
  assertStringIncludes(turtle, 'vc:capacity "30"');
  assertStringIncludes(turtle, 'vc:attendeeCount "0"');
});

Deno.test("eventToTurtle - multiple slots with hasSlot references", () => {
  const event = createEvent({
    name: "Multi-Slot",
    startDate: "2026-04-15T09:00:00Z",
    endDate: "2026-04-15T15:00:00Z",
    organizer: "https://alice.example/profile/card#me",
    id: "event-001"
  });
  event.slots.push(createTimeSlot({
    name: "Shift 1", startTime: "2026-04-15T09:00:00Z",
    endTime: "2026-04-15T12:00:00Z", capacity: 5, id: "slot-001"
  }));
  event.slots.push(createItemRequest({
    name: "Bags", quantityNeeded: 3, id: "item-001"
  }));
  const turtle = eventToTurtle(event);
  assertStringIncludes(turtle, "vc:hasSlot <#slot-001>");
  assertStringIncludes(turtle, "vc:hasSlot <#item-001>");
});

Deno.test("escapeTurtle - escapes special characters", () => {
  assertEquals(escapeTurtle('He said "hello"'), 'He said \\"hello\\"');
  assertEquals(escapeTurtle("line1\nline2"), "line1\\nline2");
  assertEquals(escapeTurtle("back\\slash"), "back\\\\slash");
});

// ACL tests

Deno.test("generateAclTurtle - owner authorization always present", () => {
  const acl = generateAclTurtle(
    "https://pod.example/vc/events/ev1.ttl",
    "https://alice.example/profile/card#me",
    { isPublic: false, sharedWithWebIds: [] }
  );
  assertStringIncludes(acl, "acl:agent <https://alice.example/profile/card#me>");
  assertStringIncludes(acl, "acl:mode acl:Read");
  assertStringIncludes(acl, "acl:mode acl:Write");
  assertStringIncludes(acl, "acl:mode acl:Control");
});

Deno.test("generateAclTurtle - public event has foaf:Agent access", () => {
  const acl = generateAclTurtle(
    "https://pod.example/vc/events/ev1.ttl",
    "https://alice.example/profile/card#me",
    { isPublic: true, sharedWithWebIds: [] }
  );
  assertStringIncludes(acl, "acl:agentClass foaf:Agent");
  assertStringIncludes(acl, "acl:mode acl:Read");
  // Public events allow anyone to append (sign up)
  assertStringIncludes(acl, "acl:mode acl:Append");
});

Deno.test("generateAclTurtle - private event has no public access", () => {
  const acl = generateAclTurtle(
    "https://pod.example/vc/events/ev1.ttl",
    "https://alice.example/profile/card#me",
    { isPublic: false, sharedWithWebIds: [] }
  );
  assertEquals(acl.includes("foaf:Agent"), false);
  assertEquals(acl.includes("AuthenticatedAgent"), false);
});

Deno.test("generateAclTurtle - shared with specific WebIDs", () => {
  const acl = generateAclTurtle(
    "https://pod.example/vc/events/ev1.ttl",
    "https://alice.example/profile/card#me",
    { isPublic: false, sharedWithWebIds: [
      "https://bob.example/profile/card#me",
      "https://carol.example/profile/card#me"
    ]}
  );
  assertStringIncludes(acl, "acl:agent <https://bob.example/profile/card#me>");
  assertStringIncludes(acl, "acl:agent <https://carol.example/profile/card#me>");
  assertStringIncludes(acl, "acl:Append");
});

Deno.test("generateAclTurtle - combined public and shared", () => {
  const acl = generateAclTurtle(
    "https://pod.example/vc/events/ev1.ttl",
    "https://alice.example/profile/card#me",
    { isPublic: true, sharedWithWebIds: ["https://bob.example/profile/card#me"] }
  );
  assertStringIncludes(acl, "foaf:Agent");
  assertStringIncludes(acl, "acl:agent <https://bob.example/profile/card#me>");
});
