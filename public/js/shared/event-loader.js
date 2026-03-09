/**
 * Shared event loading logic.
 * Used by dashboard and calendar pages.
 * Caches events in IndexedDB for offline access and faster loads.
 */

import { listEventUrls, fetchEventTurtle } from "../events/event-crud.js";
import { fetchMySignupsTurtle } from "../events/my-signups.js";
import { parseFullEvent } from "./event-parser.js";
import { getCachedEvents, setCachedEvents } from "./offline-store.js";

/**
 * Load all events (owned + signed-up) from a user's pod.
 * Falls back to cached events when offline.
 * @param {string} podUrl
 * @returns {Promise<object[]>} Array of parsed events with _isOwner, _signedUp, _resourceUrl metadata
 */
export async function loadAllEvents(podUrl) {
  // If offline, serve from cache immediately
  if (!navigator.onLine) {
    const cached = await getCachedEvents();
    if (cached.length > 0) {
      console.log("[events] Serving", cached.length, "events from offline cache");
      return cached;
    }
  }

  const allEvents = [];

  try {
    const urls = await listEventUrls(podUrl);
    for (const url of urls) {
      try {
        const turtle = await fetchEventTurtle(url);
        const event = parseFullEvent(turtle, url.match(/([^/]+)\.ttl$/)?.[1] || "");
        if (event) {
          event._isOwner = true;
          event._resourceUrl = url;
          allEvents.push(event);
        }
      } catch (err) {
        console.error("[event] Failed to parse event from", url, err);
      }
    }

    // Load signed-up events from my-signups
    try {
      const signupsTurtle = await fetchMySignupsTurtle(podUrl);
      if (signupsTurtle) {
        const eventUrlPattern = /vc:event\s+<([^>]+)>|<https:\/\/vocab\.example\.org\/volunteer-calendar#event>\s+<([^>]+)>/g;
        const signedUpUrls = new Set();
        let m;
        while ((m = eventUrlPattern.exec(signupsTurtle)) !== null) {
          const eventRef = m[1] || m[2];
          const resourceUrl = eventRef.split("#")[0];
          if (!urls.includes(resourceUrl)) {
            signedUpUrls.add(resourceUrl);
          }
        }

        // Also deduplicate against already-loaded events by ID
        const loadedIds = new Set(allEvents.map(e => e.id));
        for (const url of signedUpUrls) {
          try {
            const turtle = await fetchEventTurtle(url);
            const event = parseFullEvent(turtle, url.match(/([^/]+)\.ttl$/)?.[1] || "");
            if (event && !loadedIds.has(event.id)) {
              event._isOwner = false;
              event._signedUp = true;
              event._resourceUrl = url;
              allEvents.push(event);
              loadedIds.add(event.id);
            }
          } catch {}
        }
      }
    } catch {}

    // Cache the fresh events for offline use
    await setCachedEvents(allEvents);
  } catch (err) {
    // Network failed — try cache
    console.warn("[events] Network load failed, trying cache:", err.message);
    const cached = await getCachedEvents();
    if (cached.length > 0) return cached;
  }

  return allEvents;
}
