import { getAuthFetch } from "../auth/solid-auth.js";

export const CONTAINERS = {
  ROOT: "vlntr/",
  EVENTS: "vlntr/events/",
  MY_SIGNUPS: "vlntr/my-signups/"
};

/**
 * Discover pod URL(s) from a WebID profile
 * @param {string} webId
 * @returns {Promise<string[]>}
 */
export async function discoverPods(webId) {
  const rawPods = [];
  const profileUrl = webId.split("#")[0];

  // Try to fetch and parse the WebID profile for storage root
  try {
    const authFetch = getAuthFetch();
    const response = await authFetch(profileUrl, {
      headers: { "Accept": "text/turtle" }
    });

    if (response.ok) {
      const turtle = await response.text();

      // Match all common prefix forms and full URI predicates for storage
      // CSS uses "space:storage", paa uses "pim:storage", some use "solid:storage"
      const patterns = [
        /pim:storage\s+<([^>]+)>/g,
        /space:storage\s+<([^>]+)>/g,
        /solid:storage\s+<([^>]+)>/g,
        /<http:\/\/www\.w3\.org\/ns\/pim\/space#storage>\s+<([^>]+)>/g,
        /<http:\/\/www\.w3\.org\/ns\/solid\/terms#storage>\s+<([^>]+)>/g,
      ];
      for (const pattern of patterns) {
        for (const m of turtle.matchAll(pattern)) {
          rawPods.push(m[1]);
        }
      }
    }
  } catch (err) {
    console.warn("[pod] Failed to fetch WebID profile:", err.message);
  }

  // Resolve relative URIs against the profile URL and deduplicate
  const resolved = rawPods.map(p => {
    try { return new URL(p, profileUrl).href; } catch { return p; }
  });
  const unique = [...new Set(resolved)];

  // Fallback: derive from WebID URL
  if (unique.length === 0) {
    const url = new URL(profileUrl);
    // For subdomain-based pods (user.solidcommunity.net), root is the origin
    // For path-based pods (paa.pub/username/), root is origin/username/
    const pathParts = url.pathname.split("/").filter(Boolean);
    if (pathParts.length >= 2 && pathParts[0] !== "profile") {
      // Path-based: https://paa.pub/username/profile/card → https://paa.pub/username/
      unique.push(`${url.origin}/${pathParts[0]}/`);
    } else {
      // Subdomain-based: https://user.solidcommunity.net/profile/card → https://user.solidcommunity.net/
      unique.push(url.origin + "/");
    }
  }

  return unique;
}

/**
 * Ensure a container exists, create it if not
 * @param {string} containerUrl
 */
async function ensureContainer(containerUrl) {
  const authFetch = getAuthFetch();
  // Try to create — server returns 201 (created) or 409/200 (already exists)
  // This avoids a HEAD request that logs 404 to console
  const resp = await authFetch(containerUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "text/turtle",
      "Link": '<http://www.w3.org/ns/ldp#BasicContainer>; rel="type"',
      "If-None-Match": "*"
    },
    body: ""
  });
  // 201 = created, 412 = already exists (If-None-Match), 409 = conflict (exists)
  // All are acceptable outcomes
  if (!resp.ok && resp.status !== 412 && resp.status !== 409) {
    console.warn(`[pod] Container creation returned ${resp.status} for ${containerUrl}`);
  }
}

/**
 * Ensure the volunteer-calendar container hierarchy exists
 * @param {string} podUrl
 */
export async function ensureContainers(podUrl) {
  for (const path of [CONTAINERS.ROOT, CONTAINERS.EVENTS, CONTAINERS.MY_SIGNUPS]) {
    await ensureContainer(new URL(path, podUrl).href);
  }
}
