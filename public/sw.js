// Service Worker for Volunteer Calendar PWA

const CACHE_NAME = "volcal-v5";

// App shell — static assets to precache on install
const APP_SHELL = [
  "/public/index.html",
  "/public/dashboard.html",
  "/public/create.html",
  "/public/edit.html",
  "/public/event.html",
  "/public/calendar.html",
  "/public/signup.html",
  "/public/browse.html",
  "/public/css/style.css",
  "/public/css/calendar.css",
  "/public/manifest.json",
];

// Install — precache app shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch — strategy depends on request type
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests (mutations go straight to network)
  if (event.request.method !== "GET") return;

  // Skip cross-origin API calls to Solid pods (auth headers, DPoP)
  if (url.origin !== self.location.origin) return;

  // JS modules: cache-first with network update (stale-while-revalidate)
  if (url.pathname.endsWith(".js")) {
    event.respondWith(staleWhileRevalidate(event.request));
    return;
  }

  // HTML pages and CSS: cache-first with network update
  if (url.pathname.endsWith(".html") || url.pathname.endsWith(".css") || url.pathname.endsWith(".json")) {
    event.respondWith(staleWhileRevalidate(event.request));
    return;
  }

  // Everything else: network-first with cache fallback
  event.respondWith(networkFirst(event.request));
});

/**
 * Stale-while-revalidate: serve from cache immediately,
 * fetch update in background for next load.
 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  }).catch(() => cached);

  return cached || fetchPromise;
}

/**
 * Network-first: try network, fall back to cache.
 */
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response("Offline", { status: 503, statusText: "Offline" });
  }
}
