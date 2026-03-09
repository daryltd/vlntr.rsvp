# Phase 04: iCal Export & Polish

## Overview

Add iCal/ICS export for individual events and personal calendars. Polish the application with responsive mobile design, accessibility improvements (WCAG 2.1 AA), loading/error/empty states, GitHub Actions CI, and deployment documentation. Stretch goals include recurring events and event templates.

## Goals

1. Export individual events to ICS format (RFC 5545 VEVENT)
2. Export the user's full personal calendar to ICS
3. Polish responsive design for mobile devices
4. Improve accessibility to WCAG 2.1 AA standards
5. Add loading states, error handling, and empty state messages
6. Set up GitHub Actions CI workflow
7. Write deployment documentation
8. Stretch: recurring events support
9. Stretch: event templates for common volunteer activities

## Dependencies

- Phase 03 (sign-ups, calendar views, complete event flow)

## Key Technical Decisions

- **ICS generation**: Pure JS implementation, no external library; generate RFC 5545 compliant VCALENDAR/VEVENT
- **File download**: Use Blob + URL.createObjectURL for browser-based ICS download
- **Accessibility**: Semantic HTML, ARIA labels on interactive elements, keyboard navigation, focus management
- **CI**: GitHub Actions with Deno test runner

## Deliverables

| Deliverable | Path |
|---|---|
| ICS export module | `src/utils/ical-export.js` |
| Export UI controls | `src/ui/components/export-button.js` |
| Loading/error states | `src/ui/components/status-states.js` |
| GitHub Actions CI | `.github/workflows/ci.yml` |
| Deployment docs | `docs/deployment.md` |
| ICS export tests | `tests/ical_test.js` |
| Accessibility tests | `tests/a11y_test.js` |

## Acceptance Criteria

- [ ] User can export a single event as an .ics file download
- [ ] User can export their full personal calendar as an .ics file
- [ ] Exported ICS files are valid RFC 5545 (VCALENDAR with VEVENT entries)
- [ ] ICS includes event title, description, location, start/end times, organizer
- [ ] App is usable on mobile devices (responsive layout, touch targets)
- [ ] Interactive elements have ARIA labels and roles
- [ ] Keyboard navigation works for all major flows
- [ ] Loading spinners show during data fetching
- [ ] Error messages display on fetch/save failures
- [ ] Empty states show helpful messages when no events exist
- [ ] GitHub Actions CI runs tests on push/PR
- [ ] Deployment documentation covers static hosting setup
- [ ] All tests pass

## Task Checklist

- [ ] Create `src/utils/ical-export.js` with eventToICS, calendarToICS
- [ ] Create `src/ui/components/export-button.js` with download trigger
- [ ] Create `src/ui/components/status-states.js` with loading, error, empty components
- [ ] Add ARIA labels to all interactive elements in existing views
- [ ] Add keyboard navigation support (tab order, Enter/Space activation)
- [ ] Add focus management for view transitions
- [ ] Audit and fix responsive issues on mobile viewports
- [ ] Create `.github/workflows/ci.yml` for Deno test CI
- [ ] Create `docs/deployment.md` with hosting instructions
- [ ] Write tests for ICS generation and validation
- [ ] Write tests for accessibility attributes
- [ ] Final integration testing of complete user flows
- [ ] Stretch: Add recurring event support (ical:rrule)
- [ ] Stretch: Add event template system
