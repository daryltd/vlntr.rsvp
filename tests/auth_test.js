import { assertEquals, assertExists } from "https://deno.land/std/assert/mod.ts";

import { SCHEMA, ICAL, VC, FOAF, PREDICATES, TYPES, ACTION_STATUS } from "../public/js/rdf/namespaces.js";

Deno.test("namespaces - SCHEMA prefix is correct", () => {
  assertEquals(SCHEMA, "http://schema.org/");
});

Deno.test("namespaces - ICAL prefix is correct", () => {
  assertEquals(ICAL, "http://www.w3.org/2002/12/cal/ical#");
});

Deno.test("namespaces - VC prefix is correct", () => {
  assertEquals(VC, "https://vocab.example.org/volunteer-calendar#");
});

Deno.test("namespaces - FOAF prefix is correct", () => {
  assertEquals(FOAF, "http://xmlns.com/foaf/0.1/");
});

Deno.test("namespaces - PREDICATES schema values", () => {
  assertEquals(PREDICATES.schemaName, "http://schema.org/name");
  assertEquals(PREDICATES.schemaDescription, "http://schema.org/description");
  assertEquals(PREDICATES.schemaStartDate, "http://schema.org/startDate");
  assertEquals(PREDICATES.schemaOrganizer, "http://schema.org/organizer");
});

Deno.test("namespaces - PREDICATES ical values", () => {
  assertEquals(PREDICATES.icalDtstart, "http://www.w3.org/2002/12/cal/ical#dtstart");
  assertEquals(PREDICATES.icalDtend, "http://www.w3.org/2002/12/cal/ical#dtend");
});

Deno.test("namespaces - PREDICATES vc values", () => {
  assertEquals(PREDICATES.vcCapacity, "https://vocab.example.org/volunteer-calendar#capacity");
  assertEquals(PREDICATES.vcQuantityNeeded, "https://vocab.example.org/volunteer-calendar#quantityNeeded");
  assertEquals(PREDICATES.vcEvent, "https://vocab.example.org/volunteer-calendar#event");
});

Deno.test("namespaces - TYPES has all entity types", () => {
  assertExists(TYPES.vcVolunteerEvent);
  assertExists(TYPES.vcTimeSlot);
  assertExists(TYPES.vcItemRequest);
  assertExists(TYPES.vcAttendanceSlot);
  assertExists(TYPES.vcSignUp);
});

Deno.test("namespaces - ACTION_STATUS values", () => {
  assertEquals(ACTION_STATUS.active, "http://schema.org/ActiveActionStatus");
  assertEquals(ACTION_STATUS.completed, "http://schema.org/CompletedActionStatus");
  assertExists(ACTION_STATUS.cancelled);
});
