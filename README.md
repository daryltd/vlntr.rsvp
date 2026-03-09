# Volunteer Calendar

A Solid Protocol client application for volunteer activity coordination. Organizers create events with multiple sign-up types, and volunteers browse and sign up -- all data stored as RDF in users' Solid pods with ACL-based access control.

## Features

- **Solid-OIDC authentication** -- Log in with any Solid Identity Provider
- **Three volunteer sign-up types:**
  - **Time Shifts** -- Date/time ranges with volunteer capacity
  - **Item Donations** -- Named items with needed/fulfilled quantities
  - **RSVP Attendance** -- Simple headcount with optional capacity
- **Event creation** -- Form with dynamic slot management for all three types
- **ACL-based sharing** -- Public, private, or shared with specific WebIDs
- **Calendar views** -- Month (CSS Grid), week, and day views with color-coded events
  - Shifts = blue, Donations = green, RSVP = purple
- **Cross-pod sign-ups** -- Volunteers sign up on organizer events across pods
- **iCal export** -- Export single events or full calendar as RFC 5545 .ics files
- **Personal sign-up tracking** -- Your commitments stored in your own pod
- **Accessible** -- WCAG 2.1 AA with ARIA labels, keyboard navigation, skip links
- **No server required** -- Fully static SPA, no build step, no Node/npm

## Getting Started

### Prerequisites

- [Deno](https://deno.land/) (v2+)
- A Solid pod (e.g., from [solidcommunity.net](https://solidcommunity.net/), or a self-hosted server like [Kaiāulu Pa'a](../paa/))

### Start Development Server

```bash
deno task serve
```

Opens at `http://localhost:4507/public/index.html`.

### Run Tests

```bash
deno task test
```

99 tests covering data models, RDF serialization, ACL generation, calendar date utilities, iCal export, routing, and namespace constants.

## Project Structure

```
volunteer-calendar/
  public/          HTML, CSS (including calendar grid styles), assets
  src/
    auth/          Solid-OIDC authentication
    events/        Event/slot/signup models, Turtle serializer, CRUD, signup management
    calendar/      Date utilities, month/week/day view renderers
    pod/           Pod discovery, container management
    rdf/           Namespace constants (schema.org, iCal, custom vc:)
    ui/
      views/       Event create, list, detail, signup views
      components/  Export button, status states (loading/error/empty)
      router.js    Client-side view router
    utils/         iCal/ICS export (RFC 5545)
  tests/           Deno test files
  phases/          Development phase documents
  docs/            Deployment guide, data model
```

## Tech Stack

- Vanilla JavaScript (ES modules, no framework, no build step)
- HTML5 / CSS3 (CSS Grid for calendar layouts)
- [esm.sh](https://esm.sh/) CDN for @inrupt Solid client libraries
- schema.org, iCal, FOAF RDF vocabularies
- Deno for dev server and test runner

## License

MIT
