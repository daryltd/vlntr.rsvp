import { assertEquals, assertRejects } from "https://deno.land/std/assert/mod.ts";
import { discoverOIDC, registerClient } from "../public/js/auth/oidc-discovery.js";

function mockFetch(data, status = 200) {
  return async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => JSON.stringify(data)
  });
}

Deno.test("oidc-discovery - fetches and parses config", async () => {
  const config = {
    issuer: "https://example.com",
    authorization_endpoint: "https://example.com/authorize",
    token_endpoint: "https://example.com/token"
  };
  const result = await discoverOIDC("https://example.com", mockFetch(config));
  assertEquals(result.issuer, "https://example.com");
  assertEquals(result.token_endpoint, "https://example.com/token");
});

Deno.test("oidc-discovery - strips trailing slash from issuer", async () => {
  let calledUrl = "";
  const mockFn = async (url) => {
    calledUrl = url;
    return { ok: true, json: async () => ({ issuer: "test" }) };
  };
  await discoverOIDC("https://example.com/", mockFn);
  assertEquals(calledUrl, "https://example.com/.well-known/openid-configuration");
});

Deno.test("oidc-discovery - throws on error status", async () => {
  await assertRejects(
    () => discoverOIDC("https://example.com", mockFetch({}, 404)),
    Error, "OIDC discovery failed"
  );
});

Deno.test("registerClient - sends correct payload", async () => {
  let receivedBody = null;
  const mockFn = async (url, opts) => {
    receivedBody = JSON.parse(opts.body);
    return { ok: true, json: async () => ({ client_id: "new-id" }) };
  };
  const result = await registerClient("https://example.com/register", "My App", ["http://localhost/callback"], {}, mockFn);
  assertEquals(result.client_id, "new-id");
  assertEquals(receivedBody.client_name, "My App");
  assertEquals(receivedBody.redirect_uris, ["http://localhost/callback"]);
  assertEquals(receivedBody.token_endpoint_auth_method, "none");
});

Deno.test("registerClient - throws on error", async () => {
  await assertRejects(
    () => registerClient("https://example.com/register", "App", ["http://localhost"], {}, mockFetch({}, 400)),
    Error, "Client registration failed"
  );
});
