# Volunteer Calendar - RDF Data Model

## Namespace Prefixes

| Prefix | URI | Usage |
|---|---|---|
| `schema` | `http://schema.org/` | Events, names, descriptions, dates, agents, action statuses |
| `ical` | `http://www.w3.org/2002/12/cal/ical#` | Calendar date/time properties (dtstart, dtend) |
| `vc` | `https://vocab.example.org/volunteer-calendar#` | Custom volunteer calendar types and properties |
| `foaf` | `http://xmlns.com/foaf/0.1/` | Person profiles, names |
| `acl` | `http://www.w3.org/ns/auth/acl#` | Web Access Control |
| `ldp` | `http://www.w3.org/ns/ldp#` | Linked Data Platform containers |
| `xsd` | `http://www.w3.org/2001/XMLSchema#` | XML Schema datatypes (dateTime, integer, string) |

## Pod Container Layout

### Organizer's Pod

```
{pod-root}/
  volunteer-calendar/
    events/
      event-001.ttl              # Event with slots (RDF)
      event-001.ttl.acl          # ACL: public, private, or shared
      event-002.ttl
      event-002.ttl.acl
      ...
    my-signups/
      signups.ttl                # Private: organizer's own sign-ups for OTHER people's events
```

### Volunteer's Pod

```
{pod-root}/
  volunteer-calendar/
    my-signups/
      signups.ttl                # Private: references to events the volunteer signed up for
```

The `events/` container is only needed for organizers who create events. Volunteers who only sign up for others' events only need `my-signups/`.

## Entity Definitions

### VolunteerEvent

A volunteer event using `schema:Event` as its RDF type.

```turtle
@prefix schema: <http://schema.org/> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

<#event-001>
  a schema:Event ;
  schema:name "Community Garden Cleanup" ;
  schema:description "Spring cleanup of the community garden. Bring gloves!" ;
  schema:location "123 Main St Community Garden" ;
  schema:startDate "2026-04-15T09:00:00Z"^^xsd:dateTime ;
  schema:endDate "2026-04-15T15:00:00Z"^^xsd:dateTime ;
  schema:organizer <https://alice.solidcommunity.net/profile/card#me> ;
  vc:hasSlot <#shift-001>, <#shift-002>, <#item-001>, <#rsvp-001> ;
  vc:eventStatus "active" .
```

### TimeSlot

A time-bounded volunteer shift within an event.

```turtle
@prefix schema: <http://schema.org/> .
@prefix ical: <http://www.w3.org/2002/12/cal/ical#> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

<#shift-001>
  a vc:TimeSlot ;
  schema:name "Morning Setup Crew" ;
  ical:dtstart "2026-04-15T09:00:00Z"^^xsd:dateTime ;
  ical:dtend "2026-04-15T11:00:00Z"^^xsd:dateTime ;
  vc:capacity 5 ;
  vc:filledCount 2 .

<#shift-002>
  a vc:TimeSlot ;
  schema:name "Afternoon Planting" ;
  ical:dtstart "2026-04-15T12:00:00Z"^^xsd:dateTime ;
  ical:dtend "2026-04-15T15:00:00Z"^^xsd:dateTime ;
  vc:capacity 8 ;
  vc:filledCount 0 .
```

### ItemRequest

An item needed for an event, with quantity tracking.

```turtle
@prefix schema: <http://schema.org/> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .

<#item-001>
  a vc:ItemRequest ;
  schema:name "Garden Rakes" ;
  schema:description "Standard garden rakes for clearing debris" ;
  vc:quantityNeeded 4 ;
  vc:quantityFulfilled 1 .

<#item-002>
  a vc:ItemRequest ;
  schema:name "Bags of Mulch" ;
  vc:quantityNeeded 10 ;
  vc:quantityFulfilled 3 .
```

### AttendanceSlot

A simple RSVP attendance tracker.

```turtle
@prefix schema: <http://schema.org/> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .

<#rsvp-001>
  a vc:AttendanceSlot ;
  schema:name "General Attendance" ;
  vc:capacity 30 ;
  vc:attendeeCount 12 .
```

### SignUp

A volunteer's commitment to a specific slot in an event.

```turtle
@prefix schema: <http://schema.org/> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

<#signup-001>
  a vc:SignUp ;
  vc:event <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#event-001> ;
  vc:slot <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#shift-001> ;
  schema:agent <https://bob.solidcommunity.net/profile/card#me> ;
  schema:actionStatus schema:ActiveActionStatus ;
  schema:startTime "2026-04-10T14:30:00Z"^^xsd:dateTime .

<#signup-002>
  a vc:SignUp ;
  vc:event <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#event-001> ;
  vc:slot <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#item-001> ;
  schema:agent <https://carol.solidcommunity.net/profile/card#me> ;
  schema:actionStatus schema:ActiveActionStatus ;
  vc:quantityPledged 2 ;
  schema:startTime "2026-04-11T10:00:00Z"^^xsd:dateTime .
```

## ACL Examples

### Public Event (Anyone Can Read)

```turtle
@prefix acl: <http://www.w3.org/ns/auth/acl#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .

<#owner>
  a acl:Authorization ;
  acl:agent <https://alice.solidcommunity.net/profile/card#me> ;
  acl:accessTo <./event-001.ttl> ;
  acl:mode acl:Read, acl:Write, acl:Control .

<#public-read>
  a acl:Authorization ;
  acl:agentClass foaf:Agent ;
  acl:accessTo <./event-001.ttl> ;
  acl:mode acl:Read .

<#public-append>
  a acl:Authorization ;
  acl:agentClass foaf:Agent ;
  acl:accessTo <./event-001.ttl> ;
  acl:mode acl:Append .
```

### Private Event Shared with Specific WebIDs

```turtle
@prefix acl: <http://www.w3.org/ns/auth/acl#> .

<#owner>
  a acl:Authorization ;
  acl:agent <https://alice.solidcommunity.net/profile/card#me> ;
  acl:accessTo <./event-002.ttl> ;
  acl:mode acl:Read, acl:Write, acl:Control .

<#shared-read>
  a acl:Authorization ;
  acl:agent <https://bob.solidcommunity.net/profile/card#me>,
            <https://carol.solidcommunity.net/profile/card#me> ;
  acl:accessTo <./event-002.ttl> ;
  acl:mode acl:Read .

<#shared-append>
  a acl:Authorization ;
  acl:agent <https://bob.solidcommunity.net/profile/card#me>,
            <https://carol.solidcommunity.net/profile/card#me> ;
  acl:accessTo <./event-002.ttl> ;
  acl:mode acl:Append .
```

### Append Access for Sign-Ups

The key ACL pattern for volunteer sign-ups is **Append** access. This allows volunteers to add sign-up triples to an event resource without being able to read or modify existing data (beyond what Read access grants separately).

```turtle
<#volunteer-append>
  a acl:Authorization ;
  acl:agentClass foaf:Agent ;
  acl:accessTo <./event-001.ttl> ;
  acl:mode acl:Append .
```

## Cross-Pod Interaction: Sign-Up Flow

This diagram shows how a volunteer (Bob) signs up for an organizer's (Alice) event.

```
Bob's Browser                     Alice's Pod                        Bob's Pod
     |                                |                                  |
     |  1. GET event-001.ttl          |                                  |
     |------------------------------->|                                  |
     |  200 OK (event RDF)            |                                  |
     |<-------------------------------|                                  |
     |                                |                                  |
     |  2. PATCH event-001.ttl        |                                  |
     |     (Append sign-up triple)    |                                  |
     |------------------------------->|                                  |
     |  200 OK                        |                                  |
     |<-------------------------------|                                  |
     |                                |                                  |
     |  3. PATCH my-signups/signups.ttl (track sign-up locally)          |
     |------------------------------------------------------------------>|
     |  200 OK                                                           |
     |<------------------------------------------------------------------|
```

**Step 1**: Bob fetches the event from Alice's pod (requires Read access).

**Step 2**: Bob appends a sign-up triple to Alice's event resource (requires Append access). The PATCH request adds a new `vc:SignUp` with Bob's WebID, the slot reference, and a timestamp.

**Step 3**: Bob records the sign-up in his own pod's `my-signups/signups.ttl` so it appears on his personal calendar. This is a reference to the original event on Alice's pod.

### Fallback: Own-Pod Sign-Up

If the organizer's pod does not support Append, or if the ACL does not grant it, the volunteer falls back to storing the sign-up only in their own pod:

```
Bob's Browser                     Alice's Pod                        Bob's Pod
     |                                |                                  |
     |  1. GET event-001.ttl          |                                  |
     |------------------------------->|                                  |
     |  200 OK (event RDF)            |                                  |
     |<-------------------------------|                                  |
     |                                |                                  |
     |  2. PATCH event-001.ttl        |                                  |
     |     (Append sign-up triple)    |                                  |
     |------------------------------->|                                  |
     |  403 Forbidden                 |                                  |
     |<-------------------------------|                                  |
     |                                |                                  |
     |  3. PATCH my-signups/signups.ttl (store full sign-up locally)     |
     |------------------------------------------------------------------>|
     |  200 OK                                                           |
     |<------------------------------------------------------------------|
```

In this fallback scenario, the organizer will not see Bob's sign-up unless they check Bob's pod or Bob communicates it through another channel.

### Volunteer's my-signups/signups.ttl

```turtle
@prefix schema: <http://schema.org/> .
@prefix vc: <https://vocab.example.org/volunteer-calendar#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

<#my-signup-001>
  a vc:SignUp ;
  vc:event <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#event-001> ;
  vc:slot <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#shift-001> ;
  schema:agent <https://bob.solidcommunity.net/profile/card#me> ;
  schema:actionStatus schema:ActiveActionStatus ;
  schema:startTime "2026-04-10T14:30:00Z"^^xsd:dateTime ;
  vc:signupLocation "remote" .

<#my-signup-002>
  a vc:SignUp ;
  vc:event <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#event-001> ;
  vc:slot <https://alice.solidcommunity.net/volunteer-calendar/events/event-001.ttl#item-001> ;
  schema:agent <https://bob.solidcommunity.net/profile/card#me> ;
  schema:actionStatus schema:ActiveActionStatus ;
  vc:quantityPledged 2 ;
  schema:startTime "2026-04-11T10:00:00Z"^^xsd:dateTime ;
  vc:signupLocation "remote" .
```
