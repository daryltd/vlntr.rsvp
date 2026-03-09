/**
 * Shared Turtle parsing utilities for volunteer calendar events.
 * Extracted from app.js — used by dashboard, event-detail, signup, calendar pages.
 */

const VC_NS = "https://vocab.example.org/volunteer-calendar#";

// Predicate patterns to match (prefixed + both http/https full URIs)
const NAME = ["schema:name", "<http://schema.org/name>", "<https://schema.org/name>"];
const DESC = ["schema:description", "<http://schema.org/description>", "<https://schema.org/description>"];
const LOC = ["schema:location", "<http://schema.org/location>", "<https://schema.org/location>"];
const SDATE = ["schema:startDate", "<http://schema.org/startDate>", "<https://schema.org/startDate>"];
const EDATE = ["schema:endDate", "<http://schema.org/endDate>", "<https://schema.org/endDate>"];
const ORG = ["schema:organizer", "<http://schema.org/organizer>", "<https://schema.org/organizer>"];
const DTSTART = ["ical:dtstart", "<http://www.w3.org/2002/12/cal/ical#dtstart>"];
const DTEND = ["ical:dtend", "<http://www.w3.org/2002/12/cal/ical#dtend>"];
const CAP = ["vc:capacity", `<${VC_NS}capacity>`];
const QNEED = ["vc:quantityNeeded", `<${VC_NS}quantityNeeded>`];
const QFULL = ["vc:quantityFulfilled", `<${VC_NS}quantityFulfilled>`];
const ACOUNT = ["vc:attendeeCount", `<${VC_NS}attendeeCount>`];

export { VC_NS };

export function turtleLiteral(turtle, ...patterns) {
  for (const p of patterns) {
    const m = turtle.match(new RegExp(`(?:${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\s+"([^"]+)"`));
    if (m) return m[1];
  }
  return "";
}

export function turtleUrl(turtle, ...patterns) {
  for (const p of patterns) {
    const m = turtle.match(new RegExp(`(?:${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\s+<([^>]+)>`));
    if (m) return m[1];
  }
  return "";
}

export function turtleInt(turtle, ...patterns) {
  for (const p of patterns) {
    const m = turtle.match(new RegExp(`(?:${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\s+"?(\\d+)"?`));
    if (m) return parseInt(m[1], 10);
  }
  return 0;
}

/**
 * Group Turtle triples by their subject URI.
 * Handles both one-triple-per-line and Turtle shorthand (;) formats.
 */
export function groupTriplesBySubject(turtle) {
  const subjects = {};
  let currentSubject = null;

  for (const line of turtle.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("@prefix")) continue;

    const isIndented = line.length > 0 && (line[0] === " " || line[0] === "\t");

    if (!isIndented && trimmed.startsWith("<")) {
      const subjectMatch = trimmed.match(/^(<[^>]+>)\s/);
      if (subjectMatch) {
        currentSubject = subjectMatch[1].replace(/^<|>$/g, "");
        if (!subjects[currentSubject]) subjects[currentSubject] = [];
        subjects[currentSubject].push(trimmed);
      }
    } else if (currentSubject && trimmed && !trimmed.startsWith("@")) {
      subjects[currentSubject].push(trimmed);
    }
  }

  return subjects;
}

/**
 * Parse a full event from Turtle RDF.
 */
export function parseFullEvent(turtle, eventId) {
  const event = {
    id: eventId,
    name: turtleLiteral(turtle, ...NAME),
    description: turtleLiteral(turtle, ...DESC),
    location: turtleLiteral(turtle, ...LOC),
    startDate: turtleLiteral(turtle, ...SDATE),
    endDate: turtleLiteral(turtle, ...EDATE),
    organizer: turtleUrl(turtle, ...ORG),
    organizerName: turtleLiteral(turtle, "vc:organizerName", `<${VC_NS}organizerName>`),
    organizerEmail: turtleLiteral(turtle, "vc:organizerEmail", `<${VC_NS}organizerEmail>`),
    completionMessage: turtleLiteral(turtle, "vc:completionMessage", `<${VC_NS}completionMessage>`),
    slots: []
  };

  const subjects = groupTriplesBySubject(turtle);

  for (const [subjectUri, triples] of Object.entries(subjects)) {
    const hashIdx = subjectUri.indexOf("#");
    if (hashIdx < 0) continue;
    const id = subjectUri.slice(hashIdx + 1);
    if (id === eventId) continue;

    const blob = triples.join("\n");
    const isTimeSlot = blob.includes("TimeSlot");
    const isItemRequest = blob.includes("ItemRequest");
    const isAttendance = blob.includes("AttendanceSlot");

    const volunteerRefs = [];
    for (const line of blob.split("\n")) {
      if (line.includes("volunteer") && !line.includes("VolunteerEvent")) {
        const uriPattern = /<([^>]+)>/g;
        let uriMatch;
        while ((uriMatch = uriPattern.exec(line)) !== null) {
          const uri = uriMatch[1];
          if (uri.includes("volunteer")) continue;
          if (uri.endsWith("#" + id)) continue;
          if (uri.includes("schema.org")) continue;
          if (uri.includes("w3.org")) continue;
          volunteerRefs.push(uri);
        }
      }
    }

    const volunteerDetails = volunteerRefs.map(ref => {
      const volTriples = subjects[ref];
      if (!volTriples) return { uri: ref };
      const volBlob = volTriples.join("\n");
      const webIdUrl = turtleUrl(volBlob, "schema:url", "<https://schema.org/url>", "<http://schema.org/url>") || undefined;
      const refHash = ref.indexOf("#");
      const fragmentId = refHash >= 0 ? ref.slice(refHash + 1) : ref;
      let guestOfUri = turtleUrl(volBlob, "vc:guestOf", `<${VC_NS}guestOf>`) || undefined;
      if (!guestOfUri) {
        for (const vLine of volBlob.split("\n")) {
          if (vLine.includes("guestOf")) {
            const goMatch = vLine.match(/<([^>]+)>\s*[.;]?\s*$/);
            if (goMatch && !goMatch[1].includes("guestOf")) {
              guestOfUri = goMatch[1];
              break;
            }
          }
        }
      }

      return {
        uri: webIdUrl || ref,
        _fragmentId: fragmentId,
        _fullUri: ref,
        name: turtleLiteral(volBlob, ...NAME) || undefined,
        email: turtleLiteral(volBlob, "schema:email", "<https://schema.org/email>", "<http://schema.org/email>") || undefined,
        quantity: turtleLiteral(volBlob, "vc:quantity", `<${VC_NS}quantity>`) || undefined,
        details: turtleLiteral(volBlob, "schema:description", "<https://schema.org/description>", "<http://schema.org/description>") || undefined,
        guestOf: guestOfUri
      };
    });

    const totalVolunteerQty = volunteerDetails.reduce((sum, v) => sum + (parseInt(v.quantity, 10) || 1), 0);

    if (isTimeSlot) {
      event.slots.push({
        type: VC_NS + "TimeSlot", id,
        name: turtleLiteral(blob, ...NAME),
        startTime: turtleLiteral(blob, ...DTSTART),
        endTime: turtleLiteral(blob, ...DTEND),
        capacity: turtleInt(blob, ...CAP),
        volunteers: volunteerDetails
      });
    } else if (isItemRequest) {
      event.slots.push({
        type: VC_NS + "ItemRequest", id,
        name: turtleLiteral(blob, ...NAME),
        quantityNeeded: turtleInt(blob, ...QNEED),
        quantityFulfilled: Math.max(turtleInt(blob, ...QFULL), totalVolunteerQty),
        pledges: volunteerDetails
      });
    } else if (isAttendance) {
      event.slots.push({
        type: VC_NS + "AttendanceSlot", id,
        name: turtleLiteral(blob, ...NAME),
        capacity: turtleInt(blob, ...CAP),
        attendeeCount: Math.max(turtleInt(blob, ...ACOUNT), totalVolunteerQty),
        attendees: volunteerDetails
      });
    }
  }
  return event;
}

/**
 * Find an authenticated user's existing sign-ups in the event data.
 * Includes guests added by this user as additionalPeople on each signup.
 */
export function findUserSignups(event, webId) {
  const results = [];
  for (const slot of (event.slots || [])) {
    const allVolunteers = [
      ...(slot.volunteers || []),
      ...(slot.pledges || []),
      ...(slot.attendees || [])
    ];
    for (const vol of allVolunteers) {
      const isMatch = vol.uri === webId
        || vol.uri?.includes(webId)
        || vol._fullUri?.includes(webId);
      if (!isMatch) continue;

      // Find guests linked to this volunteer entry
      const guests = allVolunteers.filter(v =>
        v.guestOf && v.guestOf === vol._fullUri
      ).map(g => ({
        name: g.name || "",
        email: g.email || "",
        _fragmentId: g._fragmentId,
        _fullUri: g._fullUri
      }));

      const slotType = slot.type?.includes("TimeSlot") ? "shift"
        : slot.type?.includes("ItemRequest") ? "item" : "rsvp";
      results.push({
        slotId: slot.id,
        slotName: slot.name,
        slotType,
        volFragmentId: vol._fragmentId,
        volName: vol.name || "",
        volEmail: vol.email || "",
        quantity: parseInt(vol.quantity, 10) || 1,
        details: vol.details || "",
        maxQty: slotType === "item"
          ? (slot.quantityNeeded || 99)
          : (slot.capacity || 99),
        additionalPeople: guests
      });
    }
  }
  return results;
}

/**
 * Fetch a volunteer's WebID profile and extract name + email.
 */
export async function fetchVolunteerProfile(webId) {
  try {
    const { getAuthFetch } = await import("../auth/solid-auth.js");
    const authFetch = getAuthFetch();
    const profileUrl = webId.split("#")[0];
    const resp = await authFetch(profileUrl, { headers: { "Accept": "text/turtle" } });
    if (!resp.ok) return {};
    const turtle = await resp.text();

    let name = turtleLiteral(turtle, "foaf:name", "<http://xmlns.com/foaf/0.1/name>");
    if (!name) {
      const first = turtleLiteral(turtle, "foaf:firstName", "<http://xmlns.com/foaf/0.1/firstName>");
      const last = turtleLiteral(turtle, "foaf:lastName", "<http://xmlns.com/foaf/0.1/lastName>",
        "foaf:familyName", "<http://xmlns.com/foaf/0.1/familyName>",
        "foaf:family_name", "<http://xmlns.com/foaf/0.1/family_name>");
      if (first || last) name = [first, last].filter(Boolean).join(" ");
    }
    if (!name) {
      name = turtleLiteral(turtle, "schema:name", "<https://schema.org/name>", "<http://schema.org/name>",
        "vcard:fn", "<http://www.w3.org/2006/vcard/ns#fn>");
    }

    let email = turtleUrl(turtle, "foaf:mbox", "<http://xmlns.com/foaf/0.1/mbox>");
    if (email) email = email.replace(/^mailto:/, "");
    if (!email) {
      email = turtleLiteral(turtle, "schema:email", "<https://schema.org/email>",
        "vcard:hasEmail", "<http://www.w3.org/2006/vcard/ns#hasEmail>");
    }

    return { name: name || undefined, email: email || undefined };
  } catch {
    return {};
  }
}

/**
 * Try to update the user's WebID profile with name and email.
 */
export async function updateWebIdProfile(webId, newProfile, existingProfile) {
  try {
    const { getAuthFetch } = await import("../auth/solid-auth.js");
    const authFetch = getAuthFetch();
    const profileUrl = webId.split("#")[0];
    const subject = `<${webId}>`;

    const triples = [];
    if (newProfile.name && !existingProfile?.name) {
      const escaped = newProfile.name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
      triples.push(`  ${subject} <http://xmlns.com/foaf/0.1/name> "${escaped}" .`);
    }
    if (newProfile.email && !existingProfile?.email) {
      triples.push(`  ${subject} <http://xmlns.com/foaf/0.1/mbox> <mailto:${newProfile.email}> .`);
    }
    if (triples.length === 0) return;

    const sparql = `INSERT DATA {\n${triples.join("\n")}\n}`;
    const resp = await authFetch(profileUrl, {
      method: "PATCH",
      headers: { "Content-Type": "application/sparql-update" },
      body: sparql
    });

    if (resp.ok) {
      console.log("[profile] Updated WebID profile with name/email");
    } else {
      console.warn("[profile] Could not update profile:", resp.status);
    }
  } catch (err) {
    console.warn("[profile] Profile update failed:", err.message);
  }
}
