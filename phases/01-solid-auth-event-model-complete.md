# Phase 01: Solid Authentication & Event Data Model

## Overview

Implement Solid-OIDC authentication (login, logout, session restore) and pod discovery. Create the volunteer-calendar container hierarchy in the user's pod (events/, my-signups/). Define the core RDF data models for VolunteerEvent, TimeSlot, ItemRequest, AttendanceSlot, and SignUp with full serialization/deserialization using schema.org, iCal, and custom vc: vocabulary. Unit tests for all models.

## Goals

1. Implement Solid-OIDC login flow using @inrupt/solid-client-authn-browser
2. Handle login callback, session restore on page load, and logout
3. Discover the user's pod URL from their WebID profile
4. Create the volunteer-calendar/ container hierarchy (events/, my-signups/) if it does not exist
5. Define RDF data model classes/functions for all five entities
6. Implement Turtle serialization and deserialization for each model
7. Write comprehensive unit tests for all model operations

## Dependencies

- Phase 00 (project foundation, import maps, test infrastructure)

## Key Technical Decisions

- **Namespace prefixes**: schema: (http://schema.org/), ical: (http://www.w3.org/2002/12/cal/ical#), vc: (https://vocab.example.org/volunteer-calendar#), foaf: (http://xmlns.com/foaf/0.1/), xsd: (http://www.w3.org/2001/XMLSchema#)
- **Container creation**: Use @inrupt/solid-client createContainerAt() and createContainerInContainer()
- **Model approach**: Pure functions that convert between JS objects and SolidDataset/Thing representations
- **ID generation**: UUID-based fragment identifiers (e.g., #event-{uuid})

## Deliverables

| Deliverable | Path |
|---|---|
| Auth module | `src/auth/solid-auth.js` |
| Pod discovery | `src/pod/pod-manager.js` |
| Container setup | `src/pod/container-setup.js` |
| Namespace constants | `src/rdf/namespaces.js` |
| VolunteerEvent model | `src/rdf/event-model.js` |
| TimeSlot model | `src/rdf/timeslot-model.js` |
| ItemRequest model | `src/rdf/item-model.js` |
| AttendanceSlot model | `src/rdf/attendance-model.js` |
| SignUp model | `src/rdf/signup-model.js` |
| Auth tests | `tests/auth_test.js` |
| Model tests | `tests/models_test.js` |

## Acceptance Criteria

- [ ] User can log in with a Solid identity provider URL
- [ ] User can log out and session is cleared
- [ ] Session is restored on page reload if still valid
- [ ] User's pod URL is discovered from their WebID profile
- [ ] volunteer-calendar/events/ and volunteer-calendar/my-signups/ containers are created on first login
- [ ] VolunteerEvent can be serialized to and deserialized from RDF (SolidDataset)
- [ ] TimeSlot, ItemRequest, and AttendanceSlot can be serialized/deserialized
- [ ] SignUp can be serialized/deserialized with references to event and slot
- [ ] All namespace prefixes are correctly defined and exported
- [ ] Unit tests cover >80% of model logic
- [ ] All tests pass with `deno task test`

## Task Checklist

- [ ] Create `src/rdf/namespaces.js` with all prefix constants
- [ ] Create `src/auth/solid-auth.js` with login, logout, handleRedirect, getSession
- [ ] Create `src/pod/pod-manager.js` with getPodUrl from WebID
- [ ] Create `src/pod/container-setup.js` with ensureContainers
- [ ] Create `src/rdf/event-model.js` with VolunteerEvent CRUD helpers
- [ ] Create `src/rdf/timeslot-model.js` with TimeSlot helpers
- [ ] Create `src/rdf/item-model.js` with ItemRequest helpers
- [ ] Create `src/rdf/attendance-model.js` with AttendanceSlot helpers
- [ ] Create `src/rdf/signup-model.js` with SignUp helpers
- [ ] Write tests for namespace constants
- [ ] Write tests for each model (create, serialize, deserialize, validate)
- [ ] Write tests for auth flow (mock-based)
- [ ] Wire auth into `src/app.js` entry point
- [ ] Update login/dashboard UI toggle on auth state change
