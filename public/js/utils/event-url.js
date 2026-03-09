/**
 * Encode/decode event resource URLs in the format:
 * {host}--{base64url container path}--{resource name}
 */

/**
 * Encode a full event resource URL
 * @param {string} eventUrl - e.g. "https://paa.pub/luke/vlntr/events/event-xxx.ttl"
 * @returns {string} - e.g. "paa.pub--bHVrZS92bG50ci9ldmVudHMv--event-xxx.ttl"
 */
export function encodeEventUrl(eventUrl) {
  const url = new URL(eventUrl);
  const pathParts = url.pathname.split("/");
  const resourceName = pathParts.pop(); // last segment (filename)
  const containerPath = pathParts.join("/") + "/"; // everything before the filename

  const pathEncoded = btoa(containerPath)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return `${url.host}--${pathEncoded}--${resourceName}`;
}

/**
 * Decode an encoded event URL back to a full URL
 * @param {string} encoded - e.g. "paa.pub--bHVrZS92bG50ci9ldmVudHMv--event-xxx.ttl"
 * @returns {string} - e.g. "https://paa.pub/luke/vlntr/events/event-xxx.ttl"
 */
export function decodeEventUrl(encoded) {
  const parts = encoded.split("--");
  if (parts.length !== 3) {
    // Not in host--path--name format, return as-is (might be a plain URL)
    return encoded;
  }

  const [host, pathEncoded, resourceName] = parts;
  const padded = pathEncoded + "=".repeat((4 - pathEncoded.length % 4) % 4);
  const containerPath = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));

  return `https://${host}${containerPath}${resourceName}`;
}
