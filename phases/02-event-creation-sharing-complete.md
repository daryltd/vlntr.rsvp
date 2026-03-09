# Phase 02: Event Creation & Sharing

## Overview

Build the event creation form UI with support for all three slot types (time shifts, item donations, RSVP attendance). Implement saving events as RDF to the user's pod. Build a sharing UI to toggle public/private access and add specific WebIDs. Create and update ACL resources for events. Implement the event list dashboard and event detail view.

## Goals

1. Build the event creation form (title, description, location, date/time picker, slot type selector)
2. Build slot definition UIs for each type:
   - Time shifts: start time, end time, capacity
   - Item requests: item name, quantity needed
   - RSVP attendance: capacity (optional)
3. Save complete events (event + slots) as RDF to the user's pod events/ container
4. Build sharing UI: toggle public/private, add/remove WebIDs for selective sharing
5. Create and update ACL resources (.acl files) based on sharing settings
6. Build event list dashboard showing the user's events
7. Build event detail view with slot status

## Dependencies

- Phase 01 (Solid auth, pod containers, RDF data models)

## Key Technical Decisions

- **One file per event**: Each event is stored as `events/{event-id}.ttl` with its slots in the same file
- **ACL per event**: Each event file gets its own `.acl` for fine-grained sharing control
- **Form validation**: Client-side validation before RDF serialization
- **Dynamic slot forms**: Add/remove slot entries dynamically in the creation form

## Deliverables

| Deliverable | Path |
|---|---|
| Event creation form UI | `src/ui/views/event-create.js` |
| Slot form components | `src/ui/components/slot-forms.js` |
| Event save logic | `src/events/event-crud.js` |
| ACL management | `src/pod/acl-manager.js` |
| Sharing UI | `src/ui/components/sharing-panel.js` |
| Event list view | `src/ui/views/event-list.js` |
| Event detail view | `src/ui/views/event-detail.js` |
| Event creation tests | `tests/event_crud_test.js` |
| ACL tests | `tests/acl_test.js` |

## Acceptance Criteria

- [ ] User can fill out the event creation form with title, description, location, date/time
- [ ] User can add multiple time shift slots with start/end times and capacity
- [ ] User can add multiple item request slots with names and quantities
- [ ] User can add RSVP attendance slots with optional capacity
- [ ] Event is saved as RDF in the user's pod under events/
- [ ] User can set an event as public (readable by anyone)
- [ ] User can set an event as private (readable only by the organizer)
- [ ] User can share an event with specific WebIDs
- [ ] ACL resources are correctly created/updated for each sharing mode
- [ ] Dashboard shows a list of the user's events with basic info
- [ ] Clicking an event shows its detail view with slot status
- [ ] Form validates required fields before saving
- [ ] Tests pass for event CRUD and ACL operations

## Task Checklist

- [ ] Create `src/ui/views/event-create.js` with event creation form
- [ ] Create `src/ui/components/slot-forms.js` with dynamic slot entry components
- [ ] Create `src/events/event-crud.js` with createEvent, getEvent, listEvents, updateEvent, deleteEvent
- [ ] Create `src/pod/acl-manager.js` with setPublicAccess, setPrivateAccess, shareWithWebIds
- [ ] Create `src/ui/components/sharing-panel.js` with sharing toggle and WebID list
- [ ] Create `src/ui/views/event-list.js` with dashboard event listing
- [ ] Create `src/ui/views/event-detail.js` with full event detail rendering
- [ ] Write tests for event CRUD operations
- [ ] Write tests for ACL creation and updates
- [ ] Wire event creation into app routing
- [ ] Add navigation links for create event and dashboard
