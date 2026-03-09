import { assertEquals } from "https://deno.land/std/assert/mod.ts";
import { encode, decode } from "../public/js/utils/crockford32.js";

Deno.test("crockford32 - round-trip simple string", () => {
  const original = "hello";
  assertEquals(decode(encode(original)), original);
});

Deno.test("crockford32 - round-trip URL", () => {
  const url = "https://paa.pub/luke/vlntr/events/event-7eefd449-5211-4a7d-9f70-e3165141c080.ttl";
  assertEquals(decode(encode(url)), url);
});

Deno.test("crockford32 - encode produces only valid characters", () => {
  const encoded = encode("https://example.com/path?query=value");
  assertEquals(/^[0-9A-HJKMNP-TV-Z]+$/i.test(encoded), true);
});

Deno.test("crockford32 - decode is case-insensitive", () => {
  const original = "test string";
  const encoded = encode(original);
  assertEquals(decode(encoded.toLowerCase()), original);
  assertEquals(decode(encoded.toUpperCase()), original);
});

Deno.test("crockford32 - decode handles hyphens as separators", () => {
  const original = "hello";
  const encoded = encode(original);
  const withHyphens = encoded.match(/.{1,4}/g).join("-");
  assertEquals(decode(withHyphens), original);
});

Deno.test("crockford32 - decode handles O→0, I→1, L→1 substitutions", () => {
  const encoded = encode("A");
  // Replace any 0s with O and 1s with I to test substitution
  const modified = encoded.replace(/0/g, "O").replace(/1/g, "I");
  assertEquals(decode(modified), decode(encoded));
});

Deno.test("crockford32 - empty string", () => {
  assertEquals(encode(""), "");
  assertEquals(decode(""), "");
});
