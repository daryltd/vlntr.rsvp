import { assertEquals } from "https://deno.land/std/assert/mod.ts";

// Auth guard uses browser APIs (window, localStorage, etc.)
// These tests verify the module structure and exports

Deno.test("auth-guard module exports required functions", async () => {
  // We can't fully test in Deno without browser globals,
  // but we can verify the module parses and exports correctly
  const moduleUrl = new URL("../public/js/shared/auth-guard.js", import.meta.url).href;

  // Verify the module file exists and has the expected structure
  const content = await Deno.readTextFile(new URL("../public/js/shared/auth-guard.js", import.meta.url));
  assertEquals(content.includes("export async function requireAuth"), true);
  assertEquals(content.includes("export async function tryAuth"), true);
  assertEquals(content.includes("export function clearAuthState"), true);
});

Deno.test("event-parser module exports required functions", async () => {
  const content = await Deno.readTextFile(new URL("../public/js/shared/event-parser.js", import.meta.url));
  assertEquals(content.includes("export function parseFullEvent"), true);
  assertEquals(content.includes("export function findUserSignups"), true);
  assertEquals(content.includes("export async function fetchVolunteerProfile"), true);
  assertEquals(content.includes("export async function updateWebIdProfile"), true);
  assertEquals(content.includes("export function turtleLiteral"), true);
  assertEquals(content.includes("export function turtleUrl"), true);
  assertEquals(content.includes("export function turtleInt"), true);
  assertEquals(content.includes("export function groupTriplesBySubject"), true);
});

Deno.test("event-loader module exports loadAllEvents", async () => {
  const content = await Deno.readTextFile(new URL("../public/js/shared/event-loader.js", import.meta.url));
  assertEquals(content.includes("export async function loadAllEvents"), true);
});

Deno.test("nav module exports renderNav", async () => {
  const content = await Deno.readTextFile(new URL("../public/js/shared/nav.js", import.meta.url));
  assertEquals(content.includes("export function renderNav"), true);
});

Deno.test("page-shell module exports initPage, showError, clearError", async () => {
  const content = await Deno.readTextFile(new URL("../public/js/shared/page-shell.js", import.meta.url));
  assertEquals(content.includes("export async function initPage"), true);
  assertEquals(content.includes("export function showError"), true);
  assertEquals(content.includes("export function clearError"), true);
});
