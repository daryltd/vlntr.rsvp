import { assertEquals } from "https://deno.land/std/assert/mod.ts";
import { encodeEventUrl, decodeEventUrl } from "../public/js/utils/event-url.js";

Deno.test("event-url - round-trip full URL", () => {
  const url = "https://paa.pub/luke/vlntr/events/event-7eefd449-5211-4a7d-9f70-e3165141c080.ttl";
  assertEquals(decodeEventUrl(encodeEventUrl(url)), url);
});

Deno.test("event-url - encode produces host--path--name format", () => {
  const encoded = encodeEventUrl("https://paa.pub/luke/vlntr/events/event-abc.ttl");
  const parts = encoded.split("--");
  assertEquals(parts.length, 3);
  assertEquals(parts[0], "paa.pub");
  assertEquals(parts[2], "event-abc.ttl");
});

Deno.test("event-url - host is readable", () => {
  const encoded = encodeEventUrl("https://example.solidcommunity.net/alice/vlntr/events/ev1.ttl");
  assertEquals(encoded.startsWith("example.solidcommunity.net--"), true);
});

Deno.test("event-url - resource name is readable", () => {
  const encoded = encodeEventUrl("https://paa.pub/user/vlntr/events/event-123.ttl");
  assertEquals(encoded.endsWith("--event-123.ttl"), true);
});

Deno.test("event-url - container path is opaque base64url", () => {
  const encoded = encodeEventUrl("https://paa.pub/luke/vlntr/events/event-1.ttl");
  const path = encoded.split("--")[1];
  // Should only contain base64url chars (A-Z, a-z, 0-9, -, _)
  assertEquals(/^[A-Za-z0-9_-]+$/.test(path), true);
});

Deno.test("event-url - decode non-encoded string returns as-is", () => {
  const plain = "https://paa.pub/luke/vlntr/events/event-1.ttl";
  assertEquals(decodeEventUrl(plain), plain);
});

Deno.test("event-url - decode with different hosts", () => {
  const url = "https://solidweb.org/bob/apps/vlntr/events/ev99.ttl";
  assertEquals(decodeEventUrl(encodeEventUrl(url)), url);
});
