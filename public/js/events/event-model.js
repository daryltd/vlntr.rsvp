import { TYPES, PREDICATES } from "../rdf/namespaces.js";
import { uuid } from "../utils/uuid.js";

/**
 * Create a new VolunteerEvent object
 * @param {object} params
 * @param {string} params.name - Event title
 * @param {string} [params.description] - Event description
 * @param {string} [params.location] - Event location
 * @param {string} params.startDate - ISO 8601 datetime string
 * @param {string} params.endDate - ISO 8601 datetime string
 * @param {string} params.organizer - WebID of the organizer
 * @param {string} [params.id] - Optional fragment ID (defaults to generated)
 * @returns {object} VolunteerEvent object
 */
export function createEvent({ name, description, location, startDate, endDate, organizer, organizerName, organizerEmail, id, accessCodeHash }) {
  if (!name || !name.trim()) throw new Error("Event name is required");
  if (!startDate) throw new Error("Start date is required");
  if (!organizer) throw new Error("Organizer WebID is required");

  const start = new Date(startDate);
  if (isNaN(start.getTime())) throw new Error("Invalid start date");

  let end;
  if (endDate) {
    end = new Date(endDate);
    if (isNaN(end.getTime())) throw new Error("Invalid end date");
    if (end <= start) throw new Error("End date must be after start date");
  } else {
    // Default to end of the same day
    end = new Date(start);
    end.setHours(23, 59, 59, 999);
  }

  return {
    type: TYPES.vcVolunteerEvent,
    id: id || `event-${uuid()}`,
    name: name.trim(),
    description: description?.trim() || "",
    location: location?.trim() || "",
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    organizer,
    organizerName: organizerName?.trim() || "",
    organizerEmail: organizerEmail?.trim() || "",
    accessCodeHash: accessCodeHash || "",
    slots: []
  };
}

/**
 * Hash an access code using SHA-256
 * @param {string} code
 * @returns {Promise<string>} hex-encoded hash
 */
export async function hashAccessCode(code) {
  const encoder = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(code.trim().toLowerCase()));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Verify an access code against a hash
 */
export async function verifyAccessCode(code, hash) {
  const computed = await hashAccessCode(code);
  return computed === hash;
}

/**
 * Validate a VolunteerEvent object
 * @param {object} event
 * @returns {{valid: boolean, errors: string[]}}
 */
export function validateEvent(event) {
  const errors = [];
  if (!event.name) errors.push("Event name is required");
  if (!event.startDate) errors.push("Start date is required");
  if (!event.organizer) errors.push("Organizer is required");
  if (event.startDate && event.endDate) {
    const start = new Date(event.startDate);
    const end = new Date(event.endDate);
    if (end <= start) errors.push("End date must be after start date");
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Serialize a VolunteerEvent to a plain object for RDF conversion
 * @param {object} event
 * @returns {object} RDF-ready object with predicate-value pairs
 */
export function eventToRdfData(event) {
  const data = {
    types: [TYPES.schemaEvent, TYPES.vcVolunteerEvent],
    literals: {
      [PREDICATES.schemaName]: event.name,
      [PREDICATES.schemaStartDate]: event.startDate,
      [PREDICATES.schemaEndDate]: event.endDate
    },
    urls: {
      [PREDICATES.schemaOrganizer]: event.organizer
    }
  };
  if (event.description) {
    data.literals[PREDICATES.schemaDescription] = event.description;
  }
  if (event.location) {
    data.literals[PREDICATES.schemaLocation] = event.location;
  }
  return data;
}

/**
 * Deserialize RDF data back to a VolunteerEvent object
 * @param {string} id - Fragment identifier
 * @param {object} rdfData - Object with literals and urls
 * @returns {object} VolunteerEvent object
 */
export function rdfDataToEvent(id, rdfData) {
  return {
    type: TYPES.vcVolunteerEvent,
    id,
    name: rdfData.literals[PREDICATES.schemaName] || "",
    description: rdfData.literals[PREDICATES.schemaDescription] || "",
    location: rdfData.literals[PREDICATES.schemaLocation] || "",
    startDate: rdfData.literals[PREDICATES.schemaStartDate] || "",
    endDate: rdfData.literals[PREDICATES.schemaEndDate] || "",
    organizer: rdfData.urls[PREDICATES.schemaOrganizer] || "",
    slots: []
  };
}
