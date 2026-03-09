import { assertEquals } from "https://deno.land/std/assert/mod.ts";

Deno.test("offline-store module exports required functions", async () => {
  const content = await Deno.readTextFile(new URL("../public/js/shared/offline-store.js", import.meta.url));
  assertEquals(content.includes("export async function getCachedEvents"), true);
  assertEquals(content.includes("export async function setCachedEvents"), true);
  assertEquals(content.includes("export async function getCachedEvent"), true);
  assertEquals(content.includes("export async function enqueuePendingOp"), true);
  assertEquals(content.includes("export async function getPendingOps"), true);
  assertEquals(content.includes("export async function clearPendingOps"), true);
  assertEquals(content.includes("export async function replayPendingOps"), true);
});

Deno.test("service worker file exists and has correct cache name", async () => {
  const content = await Deno.readTextFile(new URL("../public/sw.js", import.meta.url));
  assertEquals(content.includes('CACHE_NAME = "volcal-v'), true);
  assertEquals(content.includes("install"), true);
  assertEquals(content.includes("activate"), true);
  assertEquals(content.includes("fetch"), true);
});

Deno.test("manifest.json is valid JSON with required fields", async () => {
  const content = await Deno.readTextFile(new URL("../public/manifest.json", import.meta.url));
  const manifest = JSON.parse(content);
  assertEquals(typeof manifest.name, "string");
  assertEquals(typeof manifest.short_name, "string");
  assertEquals(manifest.display, "standalone");
  assertEquals(typeof manifest.start_url, "string");
  assertEquals(typeof manifest.theme_color, "string");
  assertEquals(Array.isArray(manifest.icons), true);
});

Deno.test("page-shell registers service worker and exports syncPendingOps", async () => {
  const content = await Deno.readTextFile(new URL("../public/js/shared/page-shell.js", import.meta.url));
  assertEquals(content.includes("registerServiceWorker"), true);
  assertEquals(content.includes("export async function syncPendingOps"), true);
  assertEquals(content.includes('addEventListener("online"'), true);
});

Deno.test("all HTML pages include manifest link", async () => {
  const pages = ["index", "dashboard", "create", "edit", "event", "calendar", "signup", "browse"];
  for (const page of pages) {
    const content = await Deno.readTextFile(new URL(`../public/${page}.html`, import.meta.url));
    assertEquals(content.includes('rel="manifest"'), true, `${page}.html missing manifest link`);
    assertEquals(content.includes('name="theme-color"'), true, `${page}.html missing theme-color`);
  }
});
