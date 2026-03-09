# Phase 03: Sign-Up Flow & Calendar Views

## Overview

Implement the volunteer sign-up flow where volunteers open an event URL, view available slots, and sign up. Write sign-ups using ACL Append access (primary strategy) with an own-pod fallback. Track personal sign-ups in my-signups/signups.ttl. Build calendar month view (CSS Grid), week view, and day view with a view toggle. Color-code events by type. Support cancellation and modification of sign-ups.

## Goals

1. Implement event browsing: volunteer opens/receives an event URL and views available slots
2. Implement sign-up flow for each slot type (claim a shift, pledge an item, RSVP)
3. Write sign-ups to the organizer's event resource via ACL Append access (primary)
4. Implement own-pod fallback: if Append fails, write sign-up reference to volunteer's my-signups/
5. Track all personal sign-ups in my-signups/signups.ttl for the volunteer's calendar
6. Build month view calendar with CSS Grid (7 columns, date cells, event indicators)
7. Build week view calendar (time grid with day columns)
8. Build day view calendar (single-day time grid)
9. Implement view toggle (month/week/day)
10. Color-code events by type: shifts=blue (--shift-color), donations=green (--donation-color), RSVP=purple (--rsvp-color)
11. Implement sign-up cancellation and modification

## Dependencies

- Phase 02 (event creation, ACL management, event detail views)

## Key Technical Decisions

- **Append access**: Primary sign-up strategy uses WAC Append permission on the event resource so volunteers can add triples without reading/modifying existing ones
- **Own-pod fallback**: If Append is not supported or fails, the volunteer stores a sign-up reference in their own pod's my-signups/signups.ttl
- **Calendar data source**: Aggregates events from the user's own events/ container and their my-signups/ references
- **Navigation**: Month/week/day views share the same data but render differently

## Deliverables

| Deliverable | Path |
|---|---|
| Sign-up flow UI | `src/ui/views/event-signup.js` |
| Sign-up logic | `src/events/signup-manager.js` |
| Personal sign-up tracker | `src/events/my-signups.js` |
| Month view | `src/calendar/month-view.js` |
| Week view | `src/calendar/week-view.js` |
| Day view | `src/calendar/day-view.js` |
| Calendar controller | `src/calendar/calendar-controller.js` |
| Sign-up tests | `tests/signup_test.js` |
| Calendar view tests | `tests/calendar_test.js` |

## Acceptance Criteria

- [ ] Volunteer can open an event URL and see available slots with current status
- [ ] Volunteer can sign up for a time shift (decrement available capacity)
- [ ] Volunteer can pledge an item donation (increment fulfilled quantity)
- [ ] Volunteer can RSVP for attendance (increment attendee count)
- [ ] Sign-up is written via Append access to the organizer's event resource
- [ ] If Append fails, sign-up reference is stored in volunteer's own pod
- [ ] Personal sign-ups are tracked in my-signups/signups.ttl
- [ ] Month view renders a 7-column CSS Grid with date numbers and event indicators
- [ ] Today's date is highlighted in the month view
- [ ] Week view shows a time-based grid with events positioned by time
- [ ] Day view shows a single day's time grid
- [ ] View toggle switches between month, week, and day
- [ ] Events are color-coded: blue for shifts, green for donations, purple for RSVP
- [ ] Volunteer can cancel a sign-up
- [ ] Calendar aggregates own events and signed-up events
- [ ] All tests pass

## Task Checklist

- [ ] Create `src/events/signup-manager.js` with signUp, cancelSignUp, getSignUps
- [ ] Create `src/events/my-signups.js` with trackSignUp, getMySignUps, removeSignUp
- [ ] Create `src/ui/views/event-signup.js` with slot display and sign-up buttons
- [ ] Create `src/calendar/calendar-controller.js` with view state, navigation, data loading
- [ ] Create `src/calendar/month-view.js` with CSS Grid month rendering
- [ ] Create `src/calendar/week-view.js` with time-based week rendering
- [ ] Create `src/calendar/day-view.js` with time-based day rendering
- [ ] Write tests for sign-up operations (Append and fallback)
- [ ] Write tests for calendar date calculations
- [ ] Write tests for calendar rendering logic
- [ ] Wire calendar views into app routing
- [ ] Add calendar navigation to header nav
