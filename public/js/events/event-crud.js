import { getAuthFetch } from "../auth/solid-auth.js";
import { CONTAINERS } from "../pod/pod-manager.js";
import { eventToTurtle, generateAclTurtle } from "./event-serializer.js";

/**
 * Save an event (with slots) to the pod
 * @param {string} podUrl
 * @param {object} event - VolunteerEvent with slots array
 * @param {object} sharing - {isPublic: boolean, sharedWithWebIds: string[]}
 */
export async function saveEventToPod(podUrl, event, sharing = { isPublic: false, sharedWithWebIds: [] }) {
  const fetch = getAuthFetch();
  const eventUrl = new URL(`${CONTAINERS.EVENTS}${event.id}.ttl`, podUrl).href;
  const aclUrl = eventUrl + ".acl";

  // Write event Turtle
  const turtle = eventToTurtle(event);
  await fetch(eventUrl, {
    method: "PUT",
    headers: { "Content-Type": "text/turtle" },
    body: turtle
  });

  // Write ACL
  const ownerWebId = event.organizer;
  const aclTurtle = generateAclTurtle(eventUrl, ownerWebId, sharing);
  const aclResp = await fetch(aclUrl, {
    method: "PUT",
    headers: { "Content-Type": "text/turtle" },
    body: aclTurtle
  });
  if (!aclResp.ok) {
    console.error(`[event] ACL PUT failed: ${aclResp.status}`, await aclResp.text().catch(() => ""));
  }
}

/**
 * List all events in the user's pod
 * @param {string} podUrl
 * @returns {Promise<string[]>} Array of event resource URLs
 */
export async function listEventUrls(podUrl) {
  const fetch = getAuthFetch();
  const containerUrl = new URL(CONTAINERS.EVENTS, podUrl).href;

  const response = await fetch(containerUrl, {
    headers: { "Accept": "text/turtle" }
  });

  if (!response.ok) return [];

  const text = await response.text();
  // Parse ldp:contains references from the container listing
  const urlSet = new Set();
  const regex = /<([^>]+\.ttl)>/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const url = match[1];
    if (!url.endsWith(".acl")) {
      urlSet.add(new URL(url, containerUrl).href);
    }
  }
  return [...urlSet];
}

/**
 * Fetch a raw event Turtle from the pod
 * @param {string} eventUrl
 * @returns {Promise<string>} Raw Turtle content
 */
export async function fetchEventTurtle(eventUrl) {
  const fetch = getAuthFetch();
  const response = await fetch(eventUrl, {
    headers: { "Accept": "text/turtle" }
  });
  if (!response.ok) throw new Error(`Failed to fetch event: ${response.status}`);
  return response.text();
}

/**
 * Delete an event and its ACL from the pod
 * @param {string} podUrl
 * @param {string} eventId
 */
export async function deleteEventFromPod(podUrl, eventId) {
  const fetch = getAuthFetch();
  const eventUrl = new URL(`${CONTAINERS.EVENTS}${eventId}.ttl`, podUrl).href;

  const resp = await fetch(eventUrl, { method: "DELETE" });
  if (!resp.ok && resp.status !== 404) {
    throw new Error(`Failed to delete event (${resp.status}). Your session may have expired — try logging out and back in.`);
  }
}

/**
 * Update event sharing/ACL
 * @param {string} podUrl
 * @param {string} eventId
 * @param {string} ownerWebId
 * @param {object} sharing
 */
export async function updateEventSharing(podUrl, eventId, ownerWebId, sharing) {
  const fetch = getAuthFetch();
  const eventUrl = new URL(`${CONTAINERS.EVENTS}${eventId}.ttl`, podUrl).href;
  const aclUrl = eventUrl + ".acl";

  const aclTurtle = generateAclTurtle(eventUrl, ownerWebId, sharing);
  await fetch(aclUrl, {
    method: "PUT",
    headers: { "Content-Type": "text/turtle" },
    body: aclTurtle
  });
}
