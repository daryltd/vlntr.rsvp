import { PREDICATES, TYPES, VC, ICAL, RDF_NS, XSD } from "../rdf/namespaces.js";

// Use https://schema.org/ to match paa's internal prefix
const SCHEMA_HTTPS = "https://schema.org/";

/**
 * Serialize a complete event (with slots) to Turtle format.
 * Avoids comma-separated object lists for maximum Turtle parser compatibility.
 * @param {object} event - VolunteerEvent object with slots array
 * @returns {string} Turtle RDF string
 */
export function eventToTurtle(event) {
  let turtle = `@prefix schema: <${SCHEMA_HTTPS}> .\n`;
  turtle += `@prefix ical: <${ICAL}> .\n`;
  turtle += `@prefix vc: <${VC}> .\n`;
  turtle += `@prefix xsd: <${XSD}> .\n\n`;

  // Event resource — one triple per line, no commas
  turtle += `<#${event.id}> a schema:Event .\n`;
  turtle += `<#${event.id}> a vc:VolunteerEvent .\n`;
  turtle += `<#${event.id}> schema:name "${escapeTurtle(event.name)}" .\n`;
  if (event.description) {
    turtle += `<#${event.id}> schema:description "${escapeTurtle(event.description)}" .\n`;
  }
  if (event.location) {
    turtle += `<#${event.id}> schema:location "${escapeTurtle(event.location)}" .\n`;
  }
  turtle += `<#${event.id}> schema:startDate "${event.startDate}"^^xsd:dateTime .\n`;
  turtle += `<#${event.id}> schema:endDate "${event.endDate}"^^xsd:dateTime .\n`;
  turtle += `<#${event.id}> schema:organizer <${event.organizer}> .\n`;
  if (event.organizerName) {
    turtle += `<#${event.id}> vc:organizerName "${escapeTurtle(event.organizerName)}" .\n`;
  }
  if (event.organizerEmail) {
    turtle += `<#${event.id}> vc:organizerEmail "${escapeTurtle(event.organizerEmail)}" .\n`;
  }
  if (event.accessCodeHash) {
    turtle += `<#${event.id}> vc:accessCodeHash "${event.accessCodeHash}" .\n`;
  }
  if (event.completionMessage) {
    turtle += `<#${event.id}> vc:completionMessage "${escapeTurtle(event.completionMessage)}" .\n`;
  }

  // Slot references — one per line
  for (const slot of (event.slots || [])) {
    turtle += `<#${event.id}> vc:hasSlot <#${slot.id}> .\n`;
  }
  turtle += "\n";

  // Slot resources
  for (const slot of (event.slots || [])) {
    turtle += serializeSlot(slot);
  }

  return turtle;
}

function serializeSlot(slot) {
  const id = slot.id;
  let turtle = "";

  if (slot.type === TYPES.vcTimeSlot) {
    turtle += `<#${id}> a vc:TimeSlot .\n`;
    turtle += `<#${id}> schema:name "${escapeTurtle(slot.name)}" .\n`;
    turtle += `<#${id}> ical:dtstart "${slot.startTime}"^^xsd:dateTime .\n`;
    turtle += `<#${id}> ical:dtend "${slot.endTime}"^^xsd:dateTime .\n`;
    turtle += `<#${id}> vc:capacity "${slot.capacity}" .\n\n`;
  } else if (slot.type === TYPES.vcItemRequest) {
    turtle += `<#${id}> a vc:ItemRequest .\n`;
    turtle += `<#${id}> schema:name "${escapeTurtle(slot.name)}" .\n`;
    turtle += `<#${id}> vc:quantityNeeded "${slot.quantityNeeded}" .\n`;
    turtle += `<#${id}> vc:quantityFulfilled "${slot.quantityFulfilled}" .\n\n`;
  } else if (slot.type === TYPES.vcAttendanceSlot) {
    turtle += `<#${id}> a vc:AttendanceSlot .\n`;
    turtle += `<#${id}> schema:name "${escapeTurtle(slot.name)}" .\n`;
    turtle += `<#${id}> vc:capacity "${slot.capacity}" .\n`;
    turtle += `<#${id}> vc:attendeeCount "${slot.attendeeCount}" .\n\n`;
  }

  return turtle;
}

/**
 * Escape special characters for Turtle string literals
 */
export function escapeTurtle(str) {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t");
}

/**
 * Generate ACL Turtle for an event resource.
 * Uses one triple per line for parser compatibility.
 */
export function generateAclTurtle(resourceUrl, ownerWebId, sharing) {
  const ACL_NS = "http://www.w3.org/ns/auth/acl#";
  const FOAF_NS = "http://xmlns.com/foaf/0.1/";

  let turtle = `@prefix acl: <${ACL_NS}> .\n`;
  turtle += `@prefix foaf: <${FOAF_NS}> .\n\n`;

  // Owner authorization - full control
  turtle += `<#owner> a acl:Authorization .\n`;
  turtle += `<#owner> acl:agent <${ownerWebId}> .\n`;
  turtle += `<#owner> acl:accessTo <${resourceUrl}> .\n`;
  turtle += `<#owner> acl:mode acl:Read .\n`;
  turtle += `<#owner> acl:mode acl:Write .\n`;
  turtle += `<#owner> acl:mode acl:Control .\n\n`;

  if (sharing.isPublic) {
    // Anyone can read and sign up (append)
    turtle += `<#public> a acl:Authorization .\n`;
    turtle += `<#public> acl:agentClass foaf:Agent .\n`;
    turtle += `<#public> acl:accessTo <${resourceUrl}> .\n`;
    turtle += `<#public> acl:mode acl:Read .\n`;
    turtle += `<#public> acl:mode acl:Append .\n\n`;
  }

  if (sharing.sharedWithWebIds && sharing.sharedWithWebIds.length > 0) {
    turtle += `<#shared> a acl:Authorization .\n`;
    for (const webId of sharing.sharedWithWebIds) {
      turtle += `<#shared> acl:agent <${webId}> .\n`;
    }
    turtle += `<#shared> acl:accessTo <${resourceUrl}> .\n`;
    turtle += `<#shared> acl:mode acl:Read .\n`;
    turtle += `<#shared> acl:mode acl:Append .\n\n`;
  }

  return turtle;
}
