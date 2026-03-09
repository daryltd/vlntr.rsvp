import { getAuthFetch } from "../auth/solid-auth.js";
import { CONTAINERS } from "../pod/pod-manager.js";
import { signupsToTurtle } from "./signup-serializer.js";

/**
 * Save all personal sign-ups to the pod
 * @param {string} podUrl
 * @param {object[]} signups
 */
export async function saveMySignups(podUrl, signups) {
  try {
    const fetch = getAuthFetch();
    const url = new URL(`${CONTAINERS.MY_SIGNUPS}signups.ttl`, podUrl).href;
    const turtle = signupsToTurtle(signups);
    const resp = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "text/turtle" },
      body: turtle
    });
    if (!resp.ok) {
      console.warn(`[signups] Failed to save personal signups (${resp.status}) — sign-up on organizer's event still succeeded`);
    }
  } catch (err) {
    console.warn("[signups] Could not save personal signups:", err.message);
  }
}

/**
 * Fetch raw sign-ups Turtle from pod
 * @param {string} podUrl
 * @returns {Promise<string>}
 */
export async function fetchMySignupsTurtle(podUrl) {
  const fetch = getAuthFetch();
  const url = new URL(`${CONTAINERS.MY_SIGNUPS}signups.ttl`, podUrl).href;
  try {
    const response = await fetch(url, { headers: { "Accept": "text/turtle" } });
    if (!response.ok) return "";
    return response.text();
  } catch {
    return "";
  }
}

/**
 * Try to append a sign-up to organizer's event via SPARQL Update PATCH
 * @param {string} eventUrl - The event resource URL on organizer's pod
 * @param {string} sparqlUpdate - SPARQL UPDATE string
 * @returns {Promise<boolean>} true if successful
 */
export async function appendSignupToEvent(eventUrl, sparqlUpdate) {
  const fetch = getAuthFetch();
  try {
    const response = await fetch(eventUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/sparql-update" },
      body: sparqlUpdate
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error(`[signup] PATCH ${eventUrl} failed: ${response.status}`, body, "\nSPARQL:", sparqlUpdate);
    }
    return response.ok;
  } catch {
    return false;
  }
}
