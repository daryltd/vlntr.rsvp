# Application Specification for Claude Code

## Project Overview

**Project Name:** Volunteer Calendar

**Description:**
A Solid Protocol client single-page application for volunteer activity coordination. Organizers create volunteer events with three sign-up types (time shifts, item donations, RSVP attendance), stored as RDF in Solid pods with ACL-based sharing. Volunteers browse events, sign up for slots, and manage their personal calendar. All data lives in users' Solid pods with fine-grained access control.

**Target Users:**
Event organizers coordinating volunteer activities and volunteers who want to discover and sign up for opportunities. Designed for community groups, nonprofits, and local organizations.

## Technical Stack

### Required Technologies
- **Language:** Vanilla JavaScript (ES modules)
- **Frontend:** HTML5, CSS3
- **Authentication:** @inrupt/solid-client-authn-browser (Solid-OIDC)
- **Data Access:** @inrupt/solid-client
- **Vocabularies:** schema.org, iCal ontology, FOAF, custom vc: namespace
- **Testing Framework:** Deno test runner

### Optional/Preferred Technologies
- Import maps for dependency resolution (no bundler)
- CSS Grid for calendar layouts

## Architecture & Structure

**Application Type:** Static multi-page application (MPA)

**Preferred Architecture:**
- [ ] Monolithic
- [ ] Microservices
- [X] Serverless
- [ ] Other: [specify]

No server-side code. The app runs entirely in the browser and communicates directly with Solid pods.

**Project Structure Preferences:**
- `public/` - Static assets (HTML, CSS, images, client scripts)
- `public/js/` - JavaScript ES modules (auth, events, pod, rdf, calendar, ui, utils, shared, pages)
- `tests/` - Deno test files
- `docs/` - Data model and design documentation
- `phases/` - Development phase plans

## Core Features & Requirements

### Must-Have Features (MVP)
1. Solid-OIDC login/logout via any Solid identity provider
2. Create volunteer events with three slot types:
   - **Time Shifts**: date/time ranges with capacity (e.g., "Setup crew 8am-10am, 5 volunteers needed")
   - **Item Donations**: named items with quantities (e.g., "Folding tables, need 3")
   - **RSVP Attendance**: simple headcount with optional capacity cap
3. ACL-based sharing: public events, private events, share with specific WebIDs
4. Volunteer sign-up and RSVP for event slots
5. Calendar views: month (CSS Grid), week, and day views with view toggle
6. Color-coded event types (shift=blue, donation=green, RSVP=purple)

### Nice-to-Have Features (Future)
1. iCal/ICS export (RFC 5545 VEVENT)
2. Notifications and reminders
3. Recurring events
4. Event templates
5. Map/location integration

### User Workflows

**Organizer Workflow:**
1. Log in with Solid-OIDC
2. Create a new volunteer event (title, description, location, date/time)
3. Add slots: time shifts, item requests, and/or RSVP attendance
4. Set sharing: public, private, or shared with specific WebIDs
5. View sign-up status for each slot
6. Manage and update events

**Volunteer Workflow:**
1. Log in with Solid-OIDC
2. Browse available events (public or shared with them)
3. View event details and available slots
4. Sign up for time shifts, claim item donations, or RSVP
5. View personal calendar with all commitments
6. Cancel or modify sign-ups

## Data Model

### Entities
- **VolunteerEvent**: A volunteer event (schema:Event) with title, description, location, date/time, organizer WebID
- **TimeSlot**: A time-bounded shift within an event (ical:dtstart/dtend, vc:capacity)
- **ItemRequest**: An item needed for an event (schema:name, vc:quantityNeeded, vc:quantityFulfilled)
- **AttendanceSlot**: An RSVP slot for simple attendance tracking (vc:capacity, vc:attendeeCount)
- **SignUp**: A volunteer's commitment to a specific slot (vc:event, vc:slot, schema:agent, schema:actionStatus)

### Pod Container Layout

**Organizer's pod:**
```
/volunteer-calendar/
  events/
    {event-id}.ttl          # Event data (per-event ACLs)
    {event-id}.ttl.acl      # ACL for this event
  my-signups/
    signups.ttl              # Private: organizer's own sign-ups for other events
```

**Volunteer's pod:**
```
/volunteer-calendar/
  my-signups/
    signups.ttl              # Private: references to organizer events the volunteer signed up for
```

### RDF Examples

**VolunteerEvent (Turtle):**
```turtle
@prefix schema: <http://schema.org/> .
@prefix ical: <http://www.w3.org/2002/12/cal/ical#> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

<#event-001>
  a schema:Event ;
  schema:name "Community Garden Cleanup" ;
  schema:description "Spring cleanup of the community garden." ;
  schema:location "Main St Community Garden" ;
  schema:startDate "2026-04-15T09:00:00Z"^^xsd:dateTime ;
  schema:endDate "2026-04-15T15:00:00Z"^^xsd:dateTime ;
  schema:organizer <https://alice.solidcommunity.net/profile/card#me> ;
  vc:hasSlot <#shift-001>, <#item-001>, <#rsvp-001> .
```

**TimeSlot:**
```turtle
<#shift-001>
  a vc:TimeSlot ;
  schema:name "Morning Setup" ;
  ical:dtstart "2026-04-15T09:00:00Z"^^xsd:dateTime ;
  ical:dtend "2026-04-15T11:00:00Z"^^xsd:dateTime ;
  vc:capacity 5 .
```

**ItemRequest:**
```turtle
<#item-001>
  a vc:ItemRequest ;
  schema:name "Garden Rakes" ;
  vc:quantityNeeded 4 ;
  vc:quantityFulfilled 1 .
```

**AttendanceSlot:**
```turtle
<#rsvp-001>
  a vc:AttendanceSlot ;
  schema:name "General Attendance" ;
  vc:capacity 30 ;
  vc:attendeeCount 12 .
```

**SignUp:**
```turtle
<#signup-001>
  a vc:SignUp ;
  vc:event <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#event-001> ;
  vc:slot <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#shift-001> ;
  schema:agent <https://bob.solidcommunity.net/profile/card#me> ;
  schema:actionStatus schema:ActiveActionStatus ;
  schema:startTime "2026-04-10T14:30:00Z"^^xsd:dateTime .
```

## Development Requirements

### Testing Strategy
- **Approach:** Test-Driven Development (TDD) - Write tests before implementation
- **Test Coverage:** >80% coverage on logic modules
- **Test Types:**
  - [X] Unit tests
  - [X] Integration tests
  - [ ] End-to-end tests
  - [ ] Other: [specify]
- **Test Runner:** Deno test runner

### Security Considerations
- ACL-based sharing: public, private, or specific WebIDs
- Append access for sign-ups (volunteers can add but not modify/delete others' sign-ups)
- WebID validation before granting access
- No server-side code; all auth flows via Solid-OIDC in the browser
- Cross-pod interaction security for sign-ups

## Constraints & Preferences

### Technical Constraints
- No server-side code; pure client-side SPA
- Must work with any Solid Protocol-compliant server
- Import maps for dependency management (no bundler/transpiler)
- Cross-pod interaction required for volunteer sign-ups on organizer events

### Design Preferences
- Vanilla HTML, CSS, and JavaScript
- CSS Grid for calendar layouts
- Responsive design for mobile and desktop
- Accessible (WCAG 2.1 AA target)

## Development Workflow Preferences

- [X] Create feature branches for each major feature
- [X] Write commit messages in conventional commits format
- [ ] Generate API documentation automatically
- [X] Set up CI/CD pipeline
- [ ] [Other preferences...]

---

## Instructions for Claude Code

When building this application:

1. **Read this file first** before starting any implementation
2. **Ask clarifying questions** if any requirements are unclear or missing
3. **Follow TDD approach:** Write tests before implementing features
4. **Create incremental commits** for each feature or significant change
5. **Validate against requirements** as you build each feature
6. **Update this document** if requirements change or need clarification

## Current Status

**Phase:** Development

**Implementation Phases:** See `phases/` directory for detailed phase documents.

| Phase | Document | Status |
|-------|----------|--------|
| 00 | `phases/00-project-foundation-complete.md` | Complete |
| 01 | `phases/01-solid-auth-event-model-complete.md` | Complete |
| 02 | `phases/02-event-creation-sharing-complete.md` | Complete |
| 03 | `phases/03-signup-calendar-views-complete.md` | Complete |
| 04 | `phases/04-ical-export-polish-complete.md` | Complete |

Phases are sequential: each depends on the previous. When a phase is complete, rename its file to end with `-complete.md`.

**Completed Features:**
- [x] Project directory structure (src/, public/, tests/, docs/, phases/)
- [x] Import maps for @inrupt Solid client libraries (no bundler)
- [x] Deno dev server (`deno task serve`) and test runner (`deno task test`)
- [x] npm dependencies installed (@inrupt/solid-client, solid-client-authn-browser, vocab-common-rdf, vocab-solid)
- [x] HTML app shell with login form and hidden dashboard
- [x] CSS with custom properties, responsive layout, event-type color coding
- [x] Calendar CSS Grid layouts (month 7-col, week 8-col, day 2-col) with responsive breakpoints
- [x] Sanity tests passing (3 tests)
- [x] CLAUDE.md specification and phase documents (00-04)
- [x] RDF data model documentation with cross-pod interaction diagrams
- [x] Solid-OIDC authentication module (login, logout, session restore, redirect handling)
- [x] Pod discovery and container hierarchy creation (volunteer-calendar/{events/, my-signups/})
- [x] RDF namespace constants (SCHEMA, ICAL, VC, FOAF with PREDICATES, TYPES, ACTION_STATUS)
- [x] VolunteerEvent model (create, validate, serialize/deserialize RDF)
- [x] TimeSlot model (create, serialize/deserialize RDF)
- [x] ItemRequest model (create, serialize/deserialize RDF)
- [x] AttendanceSlot model (create, serialize/deserialize RDF)
- [x] SignUp model (create, cancel, serialize/deserialize RDF, isActive check)
- [x] UI module (login/dashboard toggle, error display)
- [x] App entry point wired with auth flow
- [x] 43 tests passing (namespaces, all 5 data models, container paths)
- [x] Event Turtle serializer (event + all 3 slot types to Turtle RDF, with proper prefixes)
- [x] ACL Turtle generator (owner, public, private, shared-with-WebIDs, Append for sign-ups)
- [x] Event CRUD operations (save to pod, list events, fetch Turtle, delete, update sharing)
- [x] Event creation form UI (title, description, location, datetime, dynamic slot management)
- [x] Slot form components (time shift, item request, RSVP - add/remove dynamically)
- [x] Sharing panel (public/private/specific WebIDs radio toggle)
- [x] Event list dashboard view (with create/view/delete actions, slot type counts)
- [x] Event detail view (type-colored slot cards with capacity/fulfillment display)
- [x] Client-side view router
- [x] Nav links (My Events, Create Event) wired into app
- [x] Turtle parsing for event summaries and full event details
- [x] 59 tests passing (+ 12 serializer/ACL, 4 router)
- [x] Calendar date utilities (month grid, week days, day navigation, event filtering, display types)
- [x] Month view (CSS Grid 7-col, today highlight, event indicators, color-coded by type)
- [x] Week view (time grid with day columns, event cards positioned by hour)
- [x] Day view (single-day time grid with event details)
- [x] View toggle (month/week/day) with navigation (prev/next month/week/day)
- [x] Event type color coding (shift=blue, donation=green, RSVP=purple, mixed=default)
- [x] Sign-up Turtle serializer (personal signups + Append snippets for organizer events)
- [x] Personal sign-up pod management (save/fetch/append)
- [x] Volunteer sign-up UI (slot display with capacity, sign-up buttons per type)
- [x] Calendar nav link wired into app, calendar state management
- [x] 83 tests passing (+ 21 date-utils, 3 signup serializer)
- [x] iCal/ICS export (RFC 5545 VCALENDAR/VEVENT with CRLF line endings)
- [x] Single event export and full calendar export as .ics download
- [x] ICS validation function
- [x] Slot summary in ICS (X-VOLUNTEER-SLOTS custom property)
- [x] Export buttons on event detail and calendar views
- [x] Reusable status state components (loading spinner, error alert, empty state)
- [x] ARIA accessibility (role attributes, aria-labels, skip link, focus-visible, sr-only)
- [x] Print styles and loading spinner animation
- [x] GitHub Actions CI workflow
- [x] Deployment documentation (GitHub Pages, Cloudflare Pages, static hosts, Solid servers)
- [x] 99 tests passing (+ 16 iCal export/validation)
- [x] Multi-page architecture: split SPA into separate HTML pages with page-specific scripts
- [x] Shared modules: auth-guard, nav, page-shell, event-parser, event-loader
- [x] Page entry scripts: login, dashboard, create, edit, event-detail, calendar, signup, browse
- [x] HTML pages: index (login), dashboard, create, edit, event, calendar, signup, browse
- [x] Removed: app.js (monolithic entry), router.js (client-side router)
- [x] 147 tests passing (+ 22 event-parser/auth-guard tests, -4 router tests)

**All phases complete.**
