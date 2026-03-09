# Phase 00: Project Foundation

## Overview

Establish the project scaffolding, development tooling, and base application shell. This phase sets up the directory structure, import maps, development server, test infrastructure, base HTML/CSS app shell, and calendar CSS Grid layout. No Solid-specific functionality yet -- just the foundation everything else builds on.

## Goals

1. Create the complete directory structure for source, public assets, tests, docs, and phases
2. Configure import maps for Inrupt Solid client libraries (no bundler)
3. Set up Deno development server for serving static files
4. Set up Deno test runner with initial sanity tests
5. Build the base HTML app shell (header, nav, main, footer, login form, dashboard placeholder)
6. Create base CSS with custom properties, reset, and component styles
7. Create calendar-specific CSS with Grid layout for month/week/day views

## Dependencies

None. This is the first phase.

## Key Technical Decisions

- **No bundler**: Use browser-native import maps for all dependency resolution
- **Deno for tooling**: Dev server and test runner, but the app itself is a static SPA
- **CSS Grid for calendar**: Month view uses 7-column grid; week view uses 8-column grid (time + 7 days)
- **CSS custom properties**: Color theming for event types (shift=blue, donation=green, RSVP=purple)

## Deliverables

| Deliverable | Path |
|---|---|
| Project configuration | `deno.json`, `package.json` |
| Git ignore rules | `.gitignore` |
| App specification | `CLAUDE.md` |
| Project readme | `README.md` |
| HTML app shell | `public/index.html` |
| Base styles | `public/css/style.css` |
| Calendar styles | `public/css/calendar.css` |
| Entry point JS | `src/app.js` |
| Sanity tests | `tests/app_test.js` |
| Phase documents | `phases/00-04` |
| Data model doc | `docs/data-model.md` |

## Acceptance Criteria

- [ ] `npm install` succeeds and pulls Inrupt dependencies
- [ ] `deno task serve` serves the app at localhost
- [ ] `deno task test` runs and all sanity tests pass
- [ ] `public/index.html` renders the app shell with login form in a browser
- [ ] CSS custom properties for event type colors are defined
- [ ] Calendar CSS Grid renders a 7-column month layout
- [ ] Import map in `index.html` matches the tested working configuration
- [ ] Directory structure has all required subdirectories

## Task Checklist

- [ ] Create `deno.json` with serve and test tasks
- [ ] Create `package.json` with Inrupt dependencies
- [ ] Create `.gitignore`
- [ ] Create `CLAUDE.md` application specification
- [ ] Create `README.md`
- [ ] Create `public/index.html` with import map and app shell
- [ ] Create `public/css/style.css` with reset, variables, and component styles
- [ ] Create `public/css/calendar.css` with Grid layouts
- [ ] Create `src/app.js` entry point with TODO comments
- [ ] Create `tests/app_test.js` with sanity tests
- [ ] Create all phase documents (00-04)
- [ ] Create `docs/data-model.md`
- [ ] Verify `deno task test` passes
