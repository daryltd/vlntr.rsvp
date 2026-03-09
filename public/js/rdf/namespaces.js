// RDF Namespace prefixes for Volunteer Calendar

export const SCHEMA = "http://schema.org/";
export const ICAL = "http://www.w3.org/2002/12/cal/ical#";
export const VC = "https://vocab.example.org/volunteer-calendar#";
export const FOAF = "http://xmlns.com/foaf/0.1/";
export const RDF_NS = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
export const XSD = "http://www.w3.org/2001/XMLSchema#";
export const LDP = "http://www.w3.org/ns/ldp#";
export const ACL = "http://www.w3.org/ns/auth/acl#";

// Commonly used full URIs
export const PREDICATES = {
  // Schema.org
  schemaName: SCHEMA + "name",
  schemaDescription: SCHEMA + "description",
  schemaLocation: SCHEMA + "location",
  schemaStartDate: SCHEMA + "startDate",
  schemaEndDate: SCHEMA + "endDate",
  schemaOrganizer: SCHEMA + "organizer",
  schemaAgent: SCHEMA + "agent",
  schemaActionStatus: SCHEMA + "actionStatus",
  schemaStartTime: SCHEMA + "startTime",

  // iCal
  icalDtstart: ICAL + "dtstart",
  icalDtend: ICAL + "dtend",

  // Volunteer Calendar custom
  vcHasSlot: VC + "hasSlot",
  vcCapacity: VC + "capacity",
  vcSignedUpCount: VC + "signedUpCount",
  vcVolunteer: VC + "volunteer",
  vcQuantityNeeded: VC + "quantityNeeded",
  vcQuantityFulfilled: VC + "quantityFulfilled",
  vcAttendeeCount: VC + "attendeeCount",
  vcAttendee: VC + "attendee",
  vcEvent: VC + "event",
  vcSlot: VC + "slot",
  vcSlotType: VC + "slotType",
  vcPledgedBy: VC + "pledgedBy",
  vcPledgeQuantity: VC + "pledgeQuantity",

  // RDF
  rdfType: RDF_NS + "type"
};

// Type URIs
export const TYPES = {
  schemaEvent: SCHEMA + "Event",
  vcVolunteerEvent: VC + "VolunteerEvent",
  vcTimeSlot: VC + "TimeSlot",
  vcItemRequest: VC + "ItemRequest",
  vcAttendanceSlot: VC + "AttendanceSlot",
  vcSignUp: VC + "SignUp",
  vcItemPledge: VC + "ItemPledge"
};

// Action status values
export const ACTION_STATUS = {
  active: SCHEMA + "ActiveActionStatus",
  completed: SCHEMA + "CompletedActionStatus",
  cancelled: VC + "CancelledStatus"
};
