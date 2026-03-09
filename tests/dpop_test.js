import { assertEquals, assertExists, assertNotEquals } from "https://deno.land/std/assert/mod.ts";
import { generateDpopKeyPair, createDpopProof, signJwt, decodeJwt, base64UrlEncode, base64UrlDecode } from "../public/js/auth/dpop.js";

Deno.test("dpop - generateDpopKeyPair returns keys and JWK", async () => {
  const keys = await generateDpopKeyPair();
  assertExists(keys.privateKey);
  assertExists(keys.publicKey);
  assertExists(keys.publicJwk);
  assertEquals(keys.publicJwk.kty, "EC");
  assertEquals(keys.publicJwk.crv, "P-256");
  assertEquals(keys.publicJwk.d, undefined); // No private material
});

Deno.test("dpop - createDpopProof generates valid JWT", async () => {
  const keys = await generateDpopKeyPair();
  const proof = await createDpopProof(keys.privateKey, keys.publicJwk, "POST", "https://example.com/token");
  const parts = proof.split(".");
  assertEquals(parts.length, 3);

  const { header, claims } = decodeJwt(proof);
  assertEquals(header.typ, "dpop+jwt");
  assertEquals(header.alg, "ES256");
  assertExists(header.jwk);
  assertEquals(claims.htm, "POST");
  assertEquals(claims.htu, "https://example.com/token");
  assertExists(claims.iat);
  assertExists(claims.jti);
});

Deno.test("dpop - createDpopProof unique jti each time", async () => {
  const keys = await generateDpopKeyPair();
  const proof1 = await createDpopProof(keys.privateKey, keys.publicJwk, "GET", "https://example.com");
  const proof2 = await createDpopProof(keys.privateKey, keys.publicJwk, "GET", "https://example.com");
  const { claims: c1 } = decodeJwt(proof1);
  const { claims: c2 } = decodeJwt(proof2);
  assertNotEquals(c1.jti, c2.jti);
});

Deno.test("dpop - createDpopProof with access token includes ath", async () => {
  const keys = await generateDpopKeyPair();
  const proof = await createDpopProof(keys.privateKey, keys.publicJwk, "GET", "https://example.com", "test-token");
  const { claims } = decodeJwt(proof);
  assertExists(claims.ath);
  assertEquals(typeof claims.ath, "string");
});

Deno.test("dpop - base64UrlEncode and decode roundtrip", () => {
  const original = "Hello, World! Special chars: +/= 🎉";
  const encoded = base64UrlEncode(new TextEncoder().encode(original));
  assertEquals(encoded.includes("+"), false);
  assertEquals(encoded.includes("/"), false);
  assertEquals(encoded.includes("="), false);
  const decoded = base64UrlDecode(encoded);
  assertEquals(decoded, original);
});

Deno.test("dpop - decodeJwt parses JWT parts", () => {
  const header = base64UrlEncode(new TextEncoder().encode('{"alg":"ES256"}'));
  const claims = base64UrlEncode(new TextEncoder().encode('{"sub":"user1"}'));
  const jwt = `${header}.${claims}.signature`;
  const result = decodeJwt(jwt);
  assertEquals(result.header.alg, "ES256");
  assertEquals(result.claims.sub, "user1");
});

Deno.test("dpop - signJwt produces 3-part JWT", async () => {
  const keys = await generateDpopKeyPair();
  const jwt = await signJwt({ alg: "ES256" }, { sub: "test" }, keys.privateKey);
  assertEquals(jwt.split(".").length, 3);
});
