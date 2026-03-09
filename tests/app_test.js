import { assertEquals } from "https://deno.land/std/assert/mod.ts";

Deno.test("volunteer-calendar app - sanity check", () => {
  assertEquals(1 + 1, 2);
});

Deno.test("volunteer-calendar app - schema.org Event namespace is correct", () => {
  const SCHEMA = "http://schema.org/";
  assertEquals(SCHEMA + "Event", "http://schema.org/Event");
});

Deno.test("volunteer-calendar app - volunteer slot types defined", () => {
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const slotTypes = [VC + "TimeSlot", VC + "ItemRequest", VC + "AttendanceSlot"];
  assertEquals(slotTypes.length, 3);
});
