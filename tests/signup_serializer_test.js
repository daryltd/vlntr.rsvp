import { assertEquals, assertStringIncludes } from "https://deno.land/std/assert/mod.ts";
import { signupsToTurtle, signupAppendSparql, guestSignupSparql, buildCartSparql, buildGuestCartSparql } from "../public/js/events/signup-serializer.js";
import { ACTION_STATUS, VC } from "../public/js/rdf/namespaces.js";

Deno.test("signupsToTurtle - serializes sign-ups", () => {
  const signups = [{
    id: "signup-001",
    eventUrl: "https://alice.example/vc/events/ev1.ttl#ev1",
    slotId: "https://alice.example/vc/events/ev1.ttl#slot-001",
    volunteerWebId: "https://bob.example/profile/card#me",
    status: ACTION_STATUS.active,
    signedUpAt: "2026-03-10T14:00:00Z"
  }];
  const turtle = signupsToTurtle(signups);
  assertStringIncludes(turtle, "<#signup-001>");
  assertStringIncludes(turtle, "a vc:SignUp");
  assertStringIncludes(turtle, "vc:event <https://alice.example/vc/events/ev1.ttl#ev1>");
  assertStringIncludes(turtle, "schema:agent <https://bob.example/profile/card#me>");
});

Deno.test("signupsToTurtle - handles multiple sign-ups", () => {
  const signups = [
    { id: "s1", eventUrl: "e1", slotId: "sl1", volunteerWebId: "v1", status: ACTION_STATUS.active, signedUpAt: "2026-01-01T00:00:00Z" },
    { id: "s2", eventUrl: "e2", slotId: "sl2", volunteerWebId: "v2", status: ACTION_STATUS.cancelled, signedUpAt: "2026-01-02T00:00:00Z" }
  ];
  const turtle = signupsToTurtle(signups);
  assertStringIncludes(turtle, "<#s1>");
  assertStringIncludes(turtle, "<#s2>");
});

Deno.test("signupAppendSparql - generates SPARQL INSERT DATA and returns volId", () => {
  const signup = { volunteerWebId: "https://bob.example/profile/card#me" };
  const result = signupAppendSparql(signup, "slot-001", "https://alice.example/events/ev1.ttl");
  assertEquals(typeof result.volId, "string");
  assertStringIncludes(result.sparql, "INSERT DATA");
  assertStringIncludes(result.sparql, `<${VC}volunteer>`);
  assertStringIncludes(result.sparql, "<https://bob.example/profile/card#me>");
  assertStringIncludes(result.sparql, "https://alice.example/events/ev1.ttl#slot-001");
});

Deno.test("guestSignupSparql - generates SPARQL with name, email, and guestId", () => {
  const result = guestSignupSparql("Jane Doe", "jane@example.com", "slot-001", "https://alice.example/events/ev1.ttl");
  assertEquals(typeof result.guestId, "string");
  assertStringIncludes(result.sparql, "INSERT DATA");
  assertStringIncludes(result.sparql, '"Jane Doe"');
  assertStringIncludes(result.sparql, '"jane@example.com"');
  assertStringIncludes(result.sparql, "https://alice.example/events/ev1.ttl#slot-001");
});

Deno.test("guestSignupSparql - includes guestOf when hostVolUri provided", () => {
  const result = guestSignupSparql("Bob", "bob@example.com", "slot-001", "https://example.com/ev.ttl", 1, "", "https://example.com/ev.ttl#vol-123");
  assertStringIncludes(result.sparql, "guestOf");
  assertStringIncludes(result.sparql, "https://example.com/ev.ttl#vol-123");
});

Deno.test("buildCartSparql - new signup produces INSERT only", () => {
  const result = buildCartSparql(
    [], // no existing signups
    [{ slotId: "slot-1", slotType: "shift", slotName: "Morning", quantity: 1, details: "", additionalPeople: [] }],
    "https://example.com/ev.ttl",
    "https://bob.example/card#me",
    { name: "Bob", email: "bob@example.com" }
  );
  assertEquals(result.hasChanges, true);
  assertStringIncludes(result.sparql, "INSERT DATA");
  assertEquals(result.sparql.includes("DELETE"), false);
  assertStringIncludes(result.sparql, '"Bob"');
  assertStringIncludes(result.sparql, '"bob@example.com"');
});

Deno.test("buildCartSparql - unchanged item produces no changes", () => {
  const existing = [{
    slotId: "slot-1", slotType: "shift", slotName: "Morning",
    volFragmentId: "vol-old", quantity: 1, details: "",
    additionalPeople: []
  }];
  const cart = [{
    slotId: "slot-1", slotType: "shift", slotName: "Morning",
    quantity: 1, details: "", additionalPeople: []
  }];
  const result = buildCartSparql(existing, cart, "https://example.com/ev.ttl", "https://bob.example/card#me", {});
  assertEquals(result.hasChanges, false);
  assertEquals(result.sparql, "");
});

Deno.test("buildCartSparql - changed quantity produces DELETE + INSERT", () => {
  const existing = [{
    slotId: "slot-1", slotType: "item", slotName: "Rakes",
    volFragmentId: "vol-old", quantity: 1, details: "",
    additionalPeople: []
  }];
  const cart = [{
    slotId: "slot-1", slotType: "item", slotName: "Rakes",
    quantity: 3, details: "", additionalPeople: []
  }];
  const result = buildCartSparql(existing, cart, "https://example.com/ev.ttl", "https://bob.example/card#me", {});
  assertEquals(result.hasChanges, true);
  assertStringIncludes(result.sparql, "DELETE");
  assertStringIncludes(result.sparql, "INSERT DATA");
  assertStringIncludes(result.sparql, "vol-old");
});

Deno.test("buildCartSparql - removed slot produces DELETE only", () => {
  const existing = [{
    slotId: "slot-1", slotType: "shift", slotName: "Morning",
    volFragmentId: "vol-old", quantity: 1, details: "",
    additionalPeople: []
  }];
  const result = buildCartSparql(existing, [], "https://example.com/ev.ttl", "https://bob.example/card#me", {});
  assertEquals(result.hasChanges, true);
  assertStringIncludes(result.sparql, "DELETE");
  assertEquals(result.sparql.includes("INSERT"), false);
});

Deno.test("buildCartSparql - includes guests in INSERT", () => {
  const result = buildCartSparql(
    [],
    [{ slotId: "slot-1", slotType: "rsvp", slotName: "Attend", quantity: 1, details: "", additionalPeople: [{ name: "Alice", email: "a@b.com" }] }],
    "https://example.com/ev.ttl",
    "https://bob.example/card#me",
    { name: "Bob" }
  );
  assertStringIncludes(result.sparql, '"Alice"');
  assertStringIncludes(result.sparql, '"a@b.com"');
  assertStringIncludes(result.sparql, "guestOf");
});

Deno.test("buildGuestCartSparql - batches all items into one INSERT DATA", () => {
  const sparql = buildGuestCartSparql("Jane", "jane@example.com", [
    { slotId: "s1", quantity: 1, details: "", additionalPeople: [] },
    { slotId: "s2", quantity: 2, details: "notes", additionalPeople: [{ name: "Bob", email: "" }] }
  ], "https://example.com/ev.ttl");
  assertStringIncludes(sparql, "INSERT DATA");
  assertStringIncludes(sparql, '"Jane"');
  assertStringIncludes(sparql, "#s1");
  assertStringIncludes(sparql, "#s2");
  assertStringIncludes(sparql, '"Bob"');
  assertStringIncludes(sparql, "guestOf");
  // Should be a single INSERT DATA block, not multiple
  assertEquals(sparql.split("INSERT DATA").length, 2); // exactly one occurrence
});
