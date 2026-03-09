import { TYPES, PREDICATES } from "../rdf/namespaces.js";
import { uuid } from "../utils/uuid.js";

// ==================== TimeSlot ====================

/**
 * Create a TimeSlot object
 */
export function createTimeSlot({ name, startTime, endTime, capacity, id }) {
  if (!name || !name.trim()) throw new Error("Slot name is required");
  if (!startTime) throw new Error("Start time is required");
  if (!endTime) throw new Error("End time is required");
  if (!capacity || capacity < 1) throw new Error("Capacity must be at least 1");

  const start = new Date(startTime);
  const end = new Date(endTime);
  if (isNaN(start.getTime())) throw new Error("Invalid start time");
  if (isNaN(end.getTime())) throw new Error("Invalid end time");
  if (end <= start) throw new Error("End time must be after start time");

  return {
    type: TYPES.vcTimeSlot,
    id: id || `slot-${uuid()}`,
    name: name.trim(),
    startTime: start.toISOString(),
    endTime: end.toISOString(),
    capacity,
    volunteers: []
  };
}

/**
 * Serialize TimeSlot to RDF data
 */
export function timeSlotToRdfData(slot) {
  return {
    types: [TYPES.vcTimeSlot],
    literals: {
      [PREDICATES.schemaName]: slot.name,
      [PREDICATES.icalDtstart]: slot.startTime,
      [PREDICATES.icalDtend]: slot.endTime,
      [PREDICATES.vcCapacity]: String(slot.capacity)
    },
    urls: {}
  };
}

/**
 * Deserialize RDF data to TimeSlot
 */
export function rdfDataToTimeSlot(id, rdfData) {
  return {
    type: TYPES.vcTimeSlot,
    id,
    name: rdfData.literals[PREDICATES.schemaName] || "",
    startTime: rdfData.literals[PREDICATES.icalDtstart] || "",
    endTime: rdfData.literals[PREDICATES.icalDtend] || "",
    capacity: parseInt(rdfData.literals[PREDICATES.vcCapacity] || "0", 10),
    volunteers: []
  };
}

// ==================== ItemRequest ====================

/**
 * Create an ItemRequest object
 */
export function createItemRequest({ name, quantityNeeded, id }) {
  if (!name || !name.trim()) throw new Error("Item name is required");
  if (!quantityNeeded || quantityNeeded < 1) throw new Error("Quantity needed must be at least 1");

  return {
    type: TYPES.vcItemRequest,
    id: id || `item-${uuid()}`,
    name: name.trim(),
    quantityNeeded,
    quantityFulfilled: 0,
    pledges: []
  };
}

/**
 * Serialize ItemRequest to RDF data
 */
export function itemRequestToRdfData(item) {
  return {
    types: [TYPES.vcItemRequest],
    literals: {
      [PREDICATES.schemaName]: item.name,
      [PREDICATES.vcQuantityNeeded]: String(item.quantityNeeded),
      [PREDICATES.vcQuantityFulfilled]: String(item.quantityFulfilled)
    },
    urls: {}
  };
}

/**
 * Deserialize RDF data to ItemRequest
 */
export function rdfDataToItemRequest(id, rdfData) {
  return {
    type: TYPES.vcItemRequest,
    id,
    name: rdfData.literals[PREDICATES.schemaName] || "",
    quantityNeeded: parseInt(rdfData.literals[PREDICATES.vcQuantityNeeded] || "0", 10),
    quantityFulfilled: parseInt(rdfData.literals[PREDICATES.vcQuantityFulfilled] || "0", 10),
    pledges: []
  };
}

// ==================== AttendanceSlot ====================

/**
 * Create an AttendanceSlot object
 */
export function createAttendanceSlot({ name, capacity, id }) {
  if (!name || !name.trim()) throw new Error("Attendance slot name is required");
  if (!capacity || capacity < 1) throw new Error("Capacity must be at least 1");

  return {
    type: TYPES.vcAttendanceSlot,
    id: id || `rsvp-${uuid()}`,
    name: name.trim(),
    capacity,
    attendeeCount: 0,
    attendees: []
  };
}

/**
 * Serialize AttendanceSlot to RDF data
 */
export function attendanceSlotToRdfData(slot) {
  return {
    types: [TYPES.vcAttendanceSlot],
    literals: {
      [PREDICATES.schemaName]: slot.name,
      [PREDICATES.vcCapacity]: String(slot.capacity),
      [PREDICATES.vcAttendeeCount]: String(slot.attendeeCount)
    },
    urls: {}
  };
}

/**
 * Deserialize RDF data to AttendanceSlot
 */
export function rdfDataToAttendanceSlot(id, rdfData) {
  return {
    type: TYPES.vcAttendanceSlot,
    id,
    name: rdfData.literals[PREDICATES.schemaName] || "",
    capacity: parseInt(rdfData.literals[PREDICATES.vcCapacity] || "0", 10),
    attendeeCount: parseInt(rdfData.literals[PREDICATES.vcAttendeeCount] || "0", 10),
    attendees: []
  };
}
