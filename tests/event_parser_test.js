import { assertEquals } from "https://deno.land/std/assert/mod.ts";
import {
  turtleLiteral,
  turtleUrl,
  turtleInt,
  groupTriplesBySubject,
  parseFullEvent,
  findUserSignups
} from "../public/js/shared/event-parser.js";

Deno.test("turtleLiteral - extracts literal with prefixed predicate", () => {
  const turtle = `<#event> schema:name "Community Garden Cleanup" .`;
  assertEquals(turtleLiteral(turtle, "schema:name"), "Community Garden Cleanup");
});

Deno.test("turtleLiteral - extracts literal with full URI predicate", () => {
  const turtle = `<#event> <http://schema.org/name> "Garden Party" .`;
  assertEquals(turtleLiteral(turtle, "<http://schema.org/name>"), "Garden Party");
});

Deno.test("turtleLiteral - returns empty string when not found", () => {
  const turtle = `<#event> schema:name "Test" .`;
  assertEquals(turtleLiteral(turtle, "schema:description"), "");
});

Deno.test("turtleLiteral - tries multiple patterns", () => {
  const turtle = `<#event> <https://schema.org/name> "HTTPS Name" .`;
  assertEquals(turtleLiteral(turtle, "schema:name", "<http://schema.org/name>", "<https://schema.org/name>"), "HTTPS Name");
});

Deno.test("turtleUrl - extracts URL", () => {
  const turtle = `<#event> schema:organizer <https://alice.example/profile/card#me> .`;
  assertEquals(turtleUrl(turtle, "schema:organizer"), "https://alice.example/profile/card#me");
});

Deno.test("turtleUrl - returns empty string when not found", () => {
  const turtle = `<#event> schema:name "Test" .`;
  assertEquals(turtleUrl(turtle, "schema:organizer"), "");
});

Deno.test("turtleInt - extracts integer", () => {
  const turtle = `<#slot> vc:capacity 5 .`;
  assertEquals(turtleInt(turtle, "vc:capacity"), 5);
});

Deno.test("turtleInt - extracts quoted integer", () => {
  const turtle = `<#slot> vc:capacity "10" .`;
  assertEquals(turtleInt(turtle, "vc:capacity"), 10);
});

Deno.test("turtleInt - returns 0 when not found", () => {
  const turtle = `<#slot> schema:name "Test" .`;
  assertEquals(turtleInt(turtle, "vc:capacity"), 0);
});

Deno.test("groupTriplesBySubject - groups triples correctly", () => {
  const turtle = `@prefix schema: <http://schema.org/> .

<http://example.com/events/e1#event1> a schema:Event ;
  schema:name "Test" .
<http://example.com/events/e1#slot1> a vc:TimeSlot ;
  schema:name "Morning" .`;

  const groups = groupTriplesBySubject(turtle);
  assertEquals(Object.keys(groups).length, 2);
  assertEquals(groups["http://example.com/events/e1#event1"].length, 2);
  assertEquals(groups["http://example.com/events/e1#slot1"].length, 2);
});

Deno.test("groupTriplesBySubject - skips prefix lines", () => {
  const turtle = `@prefix schema: <http://schema.org/> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .

<http://example.com#e1> schema:name "Test" .`;

  const groups = groupTriplesBySubject(turtle);
  assertEquals(Object.keys(groups).length, 1);
});

Deno.test("parseFullEvent - parses basic event", () => {
  const turtle = `@prefix schema: <http://schema.org/> .

<http://example.com/events/evt1.ttl#evt1> a schema:Event ;
  schema:name "Garden Cleanup" ;
  schema:description "Spring cleanup" ;
  schema:location "Main St" ;
  schema:startDate "2026-04-15T09:00:00Z" ;
  schema:endDate "2026-04-15T15:00:00Z" ;
  schema:organizer <https://alice.example/profile/card#me> .`;

  const event = parseFullEvent(turtle, "evt1");
  assertEquals(event.id, "evt1");
  assertEquals(event.name, "Garden Cleanup");
  assertEquals(event.description, "Spring cleanup");
  assertEquals(event.location, "Main St");
  assertEquals(event.startDate, "2026-04-15T09:00:00Z");
  assertEquals(event.organizer, "https://alice.example/profile/card#me");
  assertEquals(event.slots.length, 0);
});

Deno.test("parseFullEvent - parses event with time slot", () => {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const turtle = `@prefix schema: <http://schema.org/> .
@prefix vc: <${VC}> .
@prefix ical: <http://www.w3.org/2002/12/cal/ical#> .

<http://example.com/events/e1.ttl#e1> a schema:Event ;
  schema:name "Test Event" .
<http://example.com/events/e1.ttl#shift1> a vc:TimeSlot ;
  schema:name "Morning Shift" ;
  ical:dtstart "2026-04-15T09:00:00Z" ;
  ical:dtend "2026-04-15T11:00:00Z" ;
  vc:capacity 5 .`;

  const event = parseFullEvent(turtle, "e1");
  assertEquals(event.slots.length, 1);
  assertEquals(event.slots[0].type, VC + "TimeSlot");
  assertEquals(event.slots[0].name, "Morning Shift");
  assertEquals(event.slots[0].capacity, 5);
});

Deno.test("parseFullEvent - parses event with item request", () => {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const turtle = `@prefix schema: <http://schema.org/> .
@prefix vc: <${VC}> .

<http://example.com/events/e1.ttl#e1> a schema:Event ;
  schema:name "Test Event" .
<http://example.com/events/e1.ttl#item1> a vc:ItemRequest ;
  schema:name "Rakes" ;
  vc:quantityNeeded 4 ;
  vc:quantityFulfilled 1 .`;

  const event = parseFullEvent(turtle, "e1");
  assertEquals(event.slots.length, 1);
  assertEquals(event.slots[0].type, VC + "ItemRequest");
  assertEquals(event.slots[0].name, "Rakes");
  assertEquals(event.slots[0].quantityNeeded, 4);
});

Deno.test("findUserSignups - finds user's signups in event", () => {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const webId = "https://bob.example/profile/card#me";
  const event = {
    slots: [
      {
        id: "shift1",
        name: "Morning",
        type: VC + "TimeSlot",
        capacity: 5,
        volunteers: [
          { uri: webId, _fragmentId: "vol-123", _fullUri: "http://example.com#vol-123" }
        ]
      },
      {
        id: "item1",
        name: "Rakes",
        type: VC + "ItemRequest",
        quantityNeeded: 4,
        pledges: []
      }
    ]
  };

  const signups = findUserSignups(event, webId);
  assertEquals(signups.length, 1);
  assertEquals(signups[0].slotId, "shift1");
  assertEquals(signups[0].slotType, "shift");
  assertEquals(signups[0].volFragmentId, "vol-123");
  assertEquals(signups[0].additionalPeople.length, 0);
});

Deno.test("findUserSignups - returns empty for no matches", () => {
  const event = {
    slots: [
      { id: "s1", name: "Test", type: "TimeSlot", volunteers: [{ uri: "https://other.example/card#me" }] }
    ]
  };

  const signups = findUserSignups(event, "https://bob.example/card#me");
  assertEquals(signups.length, 0);
});

Deno.test("findUserSignups - includes guests added by user", () => {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const webId = "https://bob.example/profile/card#me";
  const hostUri = "http://example.com/events/e1.ttl#vol-100";
  const event = {
    slots: [
      {
        id: "shift1",
        name: "Morning",
        type: VC + "TimeSlot",
        capacity: 5,
        volunteers: [
          { uri: webId, _fragmentId: "vol-100", _fullUri: hostUri },
          { uri: undefined, name: "Alice", email: "alice@example.com", _fragmentId: "guest-200", _fullUri: "http://example.com/events/e1.ttl#guest-200", guestOf: hostUri },
          { uri: undefined, name: "Charlie", _fragmentId: "guest-300", _fullUri: "http://example.com/events/e1.ttl#guest-300", guestOf: hostUri },
        ]
      }
    ]
  };

  const signups = findUserSignups(event, webId);
  assertEquals(signups.length, 1);
  assertEquals(signups[0].additionalPeople.length, 2);
  assertEquals(signups[0].additionalPeople[0].name, "Alice");
  assertEquals(signups[0].additionalPeople[0].email, "alice@example.com");
  assertEquals(signups[0].additionalPeople[0]._fragmentId, "guest-200");
  assertEquals(signups[0].additionalPeople[1].name, "Charlie");
});

Deno.test("findUserSignups - handles missing slots", () => {
  const event = {};
  const signups = findUserSignups(event, "https://bob.example/card#me");
  assertEquals(signups.length, 0);
});
