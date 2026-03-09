# Deployment Guide

Volunteer Calendar is a static SPA that runs entirely in the browser. All dependencies are loaded from the esm.sh CDN via import maps — no build step or package manager required.

## Local Development

```bash
cd volunteer-calendar
deno task serve
# Opens at http://localhost:4507
```

## GitHub Pages

1. Push to GitHub
2. Settings -> Pages -> Source: branch `main`, folder `/ (root)` or `/volunteer-calendar`
3. No build step needed — dependencies load from esm.sh CDN

## Cloudflare Pages

1. Connect repository in Cloudflare Pages
2. Build command: (none)
3. Output directory: `volunteer-calendar`

## Static Host (Nginx, Apache, etc.)

Serve the entire `volunteer-calendar/` directory. Ensure:
- `public/index.html` is the entry point
- MIME types are set for `.js` (application/javascript) and `.ttl` (text/turtle)

## Solid Server

This app works with any Solid Protocol server:
- Community Solid Server (CSS)
- Node Solid Server (NSS)
- Enterprise Solid Server (ESS)

Users provide their Solid Identity Provider URL at login.
