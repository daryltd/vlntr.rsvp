import { SCHEMA, VC, XSD } from "../rdf/namespaces.js";

/**
 * Serialize an array of sign-ups to Turtle
 * @param {object[]} signups - SignUp objects
 * @returns {string} Turtle RDF
 */
export function signupsToTurtle(signups) {
  let turtle = `@prefix schema: <${SCHEMA}> .\n`;
  turtle += `@prefix vc: <${VC}> .\n`;
  turtle += `@prefix xsd: <${XSD}> .\n\n`;

  for (const signup of signups) {
    turtle += `<#${signup.id}>\n`;
    turtle += `  a vc:SignUp ;\n`;
    turtle += `  vc:event <${signup.eventUrl}> ;\n`;
    turtle += `  vc:slot <${signup.slotId}> ;\n`;
    turtle += `  schema:agent <${signup.volunteerWebId}> ;\n`;
    turtle += `  schema:actionStatus <${signup.status}> ;\n`;
    turtle += `  schema:startTime "${signup.signedUpAt}"^^xsd:dateTime .\n\n`;
  }

  return turtle;
}

/**
 * Generate a SPARQL UPDATE to append a volunteer to an event slot
 * @param {object} signup
 * @param {string} slotFragmentId - e.g. "slot-001"
 * @param {string} resourceUrl - The event resource URL
 * @param {object} [profile] - Optional {name, email} from the volunteer's WebID profile
 * @returns {string} SPARQL UPDATE string
 */
let _volCounter = 0;

export function signupAppendSparql(signup, slotFragmentId, resourceUrl, profile, quantity, details) {
  const volId = `vol-${Date.now()}-${_volCounter++}`;
  const escape = s => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  let triples = `  <${resourceUrl}#${slotFragmentId}> <${VC}volunteer> <${resourceUrl}#${volId}> .\n`;
  triples += `  <${resourceUrl}#${volId}> <https://schema.org/url> <${signup.volunteerWebId}> .\n`;
  if (profile?.name) {
    triples += `  <${resourceUrl}#${volId}> <https://schema.org/name> "${escape(profile.name)}" .\n`;
  }
  if (profile?.email) {
    const email = profile.email.replace(/^mailto:/, "");
    triples += `  <${resourceUrl}#${volId}> <https://schema.org/email> "${escape(email)}" .\n`;
  }
  if (quantity && quantity > 1) {
    triples += `  <${resourceUrl}#${volId}> <${VC}quantity> "${quantity}" .\n`;
  }
  if (details) {
    triples += `  <${resourceUrl}#${volId}> <https://schema.org/description> "${escape(details)}" .\n`;
  }
  return { sparql: `INSERT DATA {\n${triples}}`, volId };
}

/**
 * Generate a SPARQL UPDATE to append a guest sign-up to an event resource.
 * Uses flat triples (no blank nodes) for maximum compatibility.
 * @param {string} guestName
 * @param {string} guestEmail
 * @param {string} slotFragmentId - e.g. "slot-001"
 * @param {string} resourceUrl - The event resource URL (for graph scoping)
 * @returns {string} SPARQL UPDATE string
 */
let _guestCounter = 0;

export function guestSignupSparql(guestName, guestEmail, slotFragmentId, resourceUrl, quantity, details, hostVolUri) {
  const guestId = `guest-${Date.now()}-${_guestCounter++}`;
  const escape = s => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  let triples = `  <${resourceUrl}#${slotFragmentId}> <${VC}volunteer> <${resourceUrl}#${guestId}> .\n`;
  triples += `  <${resourceUrl}#${guestId}> <https://schema.org/name> "${escape(guestName)}" .\n`;
  if (guestEmail) {
    triples += `  <${resourceUrl}#${guestId}> <https://schema.org/email> "${escape(guestEmail)}" .\n`;
  }
  if (quantity && quantity > 1) {
    triples += `  <${resourceUrl}#${guestId}> <${VC}quantity> "${quantity}" .\n`;
  }
  if (details) {
    triples += `  <${resourceUrl}#${guestId}> <https://schema.org/description> "${escape(details)}" .\n`;
  }
  if (hostVolUri) {
    triples += `  <${resourceUrl}#${guestId}> <${VC}guestOf> <${hostVolUri}> .\n`;
  }
  return { sparql: `INSERT DATA {\n${triples}}`, guestId };
}

/**
 * Generate SPARQL to delete a user's volunteer entries.
 * @param {object[]} signups - [{slotId, volFragmentId}]
 * @param {string} resourceUrl
 * @returns {string} SPARQL UPDATE (multiple statements separated by ;)
 */
export function deleteVolunteerSparql(signups, resourceUrl) {
  const statements = [];
  for (const s of signups) {
    if (!s.volFragmentId) continue;
    const volUri = `${resourceUrl}#${s.volFragmentId}`;
    const slotUri = `${resourceUrl}#${s.slotId}`;
    statements.push(`DELETE DATA { <${slotUri}> <${VC}volunteer> <${volUri}> . }`);
    statements.push(`DELETE { <${volUri}> ?p ?o . } WHERE { <${volUri}> ?p ?o . }`);
  }
  return statements.join(" ;\n");
}

/**
 * Generate SPARQL to remove a single volunteer from a slot.
 * @param {string} slotId - Fragment ID of the slot
 * @param {object} vol - Volunteer object with _fragmentId and _fullUri
 * @param {string} resourceUrl
 * @returns {string} SPARQL UPDATE
 */
/**
 * Return a single SPARQL UPDATE string to remove a volunteer and all their triples.
 * @returns {string}
 */
export function removeSingleVolunteerSparql(slotId, vol, resourceUrl) {
  const volUri = vol._fullUri || `${resourceUrl}#${vol._fragmentId}`;
  const slotUri = `${resourceUrl}#${slotId}`;
  return `DELETE DATA { <${slotUri}> <${VC}volunteer> <${volUri}> . } ;\n` +
    `DELETE { <${volUri}> ?p ?o . } WHERE { <${volUri}> ?p ?o . }`;
}

/**
 * Return a single SPARQL UPDATE string to clear ALL volunteer sign-ups.
 * @returns {string}
 */
export function clearAllSignupsSparql(event, resourceUrl) {
  const statements = [];
  for (const slot of (event.slots || [])) {
    const allVols = [...(slot.volunteers || []), ...(slot.pledges || []), ...(slot.attendees || [])];
    for (const vol of allVols) {
      const volUri = vol._fullUri || `${resourceUrl}#${vol._fragmentId}`;
      const slotUri = `${resourceUrl}#${slot.id}`;
      if (vol._fragmentId || vol._fullUri) {
        statements.push(`DELETE DATA { <${slotUri}> <${VC}volunteer> <${volUri}> . }`);
        statements.push(`DELETE { <${volUri}> ?p ?o . } WHERE { <${volUri}> ?p ?o . }`);
      }
    }
  }
  return statements.join(" ;\n");
}

/**
 * Build a single SPARQL UPDATE that deletes old entries and inserts new ones.
 * Skips unchanged cart items to minimize the update.
 *
 * @param {object[]} existingSignups - From findUserSignups (with additionalPeople, volFragmentId)
 * @param {object[]} cartItems - New cart items (slotId, slotType, slotName, quantity, details, additionalPeople)
 * @param {string} eventUrl - The event resource URL
 * @param {string} volunteerWebId
 * @param {object} profile - {name, email}
 * @returns {{ sparql: string, signups: object[], volIds: Record<string, string> }}
 */
export function buildCartSparql(existingSignups, cartItems, eventUrl, volunteerWebId, profile) {
  const escape = s => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const statements = [];
  const insertTriples = [];
  const signups = [];
  const volIds = {};
  const ts = Date.now();
  let counter = 0;

  // Determine which slots changed
  const existingBySlot = {};
  for (const ex of existingSignups) {
    existingBySlot[ex.slotId] = ex;
  }

  // Figure out what to delete and what to insert
  const slotsToDelete = new Set();
  const slotsToInsert = new Set();

  for (const item of cartItems) {
    const ex = existingBySlot[item.slotId];
    if (!ex) {
      // New slot — just insert
      slotsToInsert.add(item.slotId);
      continue;
    }
    // Check if anything changed
    const qtyChanged = (item.quantity || 1) !== (ex.quantity || 1);
    const detailsChanged = (item.details || "") !== (ex.details || "");
    const guestsChanged = !guestsEqual(ex.additionalPeople || [], item.additionalPeople || []);
    if (qtyChanged || detailsChanged || guestsChanged) {
      slotsToDelete.add(item.slotId);
      slotsToInsert.add(item.slotId);
    }
    // Unchanged — skip entirely
  }

  // Also delete slots that were removed from the cart
  for (const ex of existingSignups) {
    if (!cartItems.find(c => c.slotId === ex.slotId)) {
      slotsToDelete.add(ex.slotId);
    }
  }

  // Build DELETE statements for changed/removed slots
  for (const slotId of slotsToDelete) {
    const ex = existingBySlot[slotId];
    if (!ex) continue;
    // Delete guests
    for (const guest of (ex.additionalPeople || [])) {
      if (!guest._fragmentId) continue;
      const guestUri = guest._fullUri || `${eventUrl}#${guest._fragmentId}`;
      statements.push(`DELETE DATA { <${eventUrl}#${slotId}> <${VC}volunteer> <${guestUri}> . }`);
      statements.push(`DELETE { <${guestUri}> ?p ?o . } WHERE { <${guestUri}> ?p ?o . }`);
    }
    // Delete user's own entry
    if (ex.volFragmentId) {
      const volUri = `${eventUrl}#${ex.volFragmentId}`;
      statements.push(`DELETE DATA { <${eventUrl}#${slotId}> <${VC}volunteer> <${volUri}> . }`);
      statements.push(`DELETE { <${volUri}> ?p ?o . } WHERE { <${volUri}> ?p ?o . }`);
    }
  }

  // Build INSERT triples for new/changed slots
  for (const item of cartItems) {
    if (!slotsToInsert.has(item.slotId)) continue;

    const volId = `vol-${ts}-${counter++}`;
    volIds[item.slotId] = volId;
    insertTriples.push(`  <${eventUrl}#${item.slotId}> <${VC}volunteer> <${eventUrl}#${volId}> .`);
    insertTriples.push(`  <${eventUrl}#${volId}> <https://schema.org/url> <${volunteerWebId}> .`);
    if (profile?.name) {
      insertTriples.push(`  <${eventUrl}#${volId}> <https://schema.org/name> "${escape(profile.name)}" .`);
    }
    if (profile?.email) {
      insertTriples.push(`  <${eventUrl}#${volId}> <https://schema.org/email> "${escape(profile.email.replace(/^mailto:/, ""))}" .`);
    }
    if (item.quantity && item.quantity > 1) {
      insertTriples.push(`  <${eventUrl}#${volId}> <${VC}quantity> "${item.quantity}" .`);
    }
    if (item.details) {
      insertTriples.push(`  <${eventUrl}#${volId}> <https://schema.org/description> "${escape(item.details)}" .`);
    }

    // Guests
    const hostVolUri = `${eventUrl}#${volId}`;
    for (const person of (item.additionalPeople || [])) {
      if (!person.name?.trim()) continue;
      const gId = `guest-${ts}-${counter++}`;
      insertTriples.push(`  <${eventUrl}#${item.slotId}> <${VC}volunteer> <${eventUrl}#${gId}> .`);
      insertTriples.push(`  <${eventUrl}#${gId}> <https://schema.org/name> "${escape(person.name.trim())}" .`);
      if (person.email?.trim()) {
        insertTriples.push(`  <${eventUrl}#${gId}> <https://schema.org/email> "${escape(person.email.trim())}" .`);
      }
      insertTriples.push(`  <${eventUrl}#${gId}> <${VC}guestOf> <${hostVolUri}> .`);
    }

    signups.push({
      eventUrl: `${eventUrl}#${item.slotId}`,
      slotId: `${eventUrl}#${item.slotId}`,
      volunteerWebId
    });
  }

  // Combine: DELETEs first, then one INSERT DATA block
  if (insertTriples.length > 0) {
    statements.push(`INSERT DATA {\n${insertTriples.join("\n")}\n}`);
  }

  return {
    sparql: statements.join(" ;\n"),
    signups,
    volIds,
    hasChanges: statements.length > 0
  };
}

/**
 * Build a single SPARQL UPDATE for a guest (unauthenticated) cart.
 */
export function buildGuestCartSparql(guestName, guestEmail, cartItems, eventUrl) {
  const escape = s => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const triples = [];
  const ts = Date.now();
  let counter = 0;

  for (const item of cartItems) {
    const gId = `guest-${ts}-${counter++}`;
    triples.push(`  <${eventUrl}#${item.slotId}> <${VC}volunteer> <${eventUrl}#${gId}> .`);
    triples.push(`  <${eventUrl}#${gId}> <https://schema.org/name> "${escape(guestName)}" .`);
    if (guestEmail) {
      triples.push(`  <${eventUrl}#${gId}> <https://schema.org/email> "${escape(guestEmail)}" .`);
    }
    if (item.quantity && item.quantity > 1) {
      triples.push(`  <${eventUrl}#${gId}> <${VC}quantity> "${item.quantity}" .`);
    }
    if (item.details) {
      triples.push(`  <${eventUrl}#${gId}> <https://schema.org/description> "${escape(item.details)}" .`);
    }

    const hostVolUri = `${eventUrl}#${gId}`;
    for (const person of (item.additionalPeople || [])) {
      if (!person.name?.trim()) continue;
      const pId = `guest-${ts}-${counter++}`;
      triples.push(`  <${eventUrl}#${item.slotId}> <${VC}volunteer> <${eventUrl}#${pId}> .`);
      triples.push(`  <${eventUrl}#${pId}> <https://schema.org/name> "${escape(person.name.trim())}" .`);
      if (person.email?.trim()) {
        triples.push(`  <${eventUrl}#${pId}> <https://schema.org/email> "${escape(person.email.trim())}" .`);
      }
      triples.push(`  <${eventUrl}#${pId}> <${VC}guestOf> <${hostVolUri}> .`);
    }
  }

  return `INSERT DATA {\n${triples.join("\n")}\n}`;
}

function guestsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if ((a[i].name || "") !== (b[i].name || "")) return false;
    if ((a[i].email || "") !== (b[i].email || "")) return false;
  }
  return true;
}
