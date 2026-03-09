import { TYPES, PREDICATES, ACTION_STATUS } from "../rdf/namespaces.js";
import { uuid } from "../utils/uuid.js";

/**
 * Create a SignUp object
 */
export function createSignUp({ eventUrl, slotId, volunteerWebId, id }) {
  if (!eventUrl) throw new Error("Event URL is required");
  if (!slotId) throw new Error("Slot ID is required");
  if (!volunteerWebId) throw new Error("Volunteer WebID is required");

  return {
    type: TYPES.vcSignUp,
    id: id || `signup-${uuid()}`,
    eventUrl,
    slotId,
    volunteerWebId,
    status: ACTION_STATUS.active,
    signedUpAt: new Date().toISOString()
  };
}

/**
 * Cancel a sign-up
 */
export function cancelSignUp(signup) {
  return {
    ...signup,
    status: ACTION_STATUS.cancelled
  };
}

/**
 * Serialize SignUp to RDF data
 */
export function signUpToRdfData(signup) {
  return {
    types: [TYPES.vcSignUp],
    literals: {
      [PREDICATES.schemaStartTime]: signup.signedUpAt
    },
    urls: {
      [PREDICATES.vcEvent]: signup.eventUrl,
      [PREDICATES.vcSlot]: signup.slotId,
      [PREDICATES.schemaAgent]: signup.volunteerWebId,
      [PREDICATES.schemaActionStatus]: signup.status
    }
  };
}

/**
 * Deserialize RDF data to SignUp
 */
export function rdfDataToSignUp(id, rdfData) {
  return {
    type: TYPES.vcSignUp,
    id,
    eventUrl: rdfData.urls[PREDICATES.vcEvent] || "",
    slotId: rdfData.urls[PREDICATES.vcSlot] || "",
    volunteerWebId: rdfData.urls[PREDICATES.schemaAgent] || "",
    status: rdfData.urls[PREDICATES.schemaActionStatus] || ACTION_STATUS.active,
    signedUpAt: rdfData.literals[PREDICATES.schemaStartTime] || ""
  };
}

/**
 * Check if a sign-up is active
 */
export function isActiveSignUp(signup) {
  return signup.status === ACTION_STATUS.active;
}
