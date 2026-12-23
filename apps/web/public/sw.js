// Polyglot Offline-First App Shell Service Worker
// HARD SECURITY INVARIANT: Never cache authenticated API calls, testbanks, vault content, or user PII.

const CACHE_VERSION = "polyglot-shell-v3";
const STATIC_FILES = new Set([
  "/site.webmanifest",
  "/favicon.svg",
  "/favicons/favicon-light-32x32.png",
  "/favicons/favicon-light-64x64.png",
  "/favicons/favicon-dark-32x32.png",
  "/favicons/favicon-dark-64x64.png",
  "/apple-touch-icon.png",
  "/icon-192.png",
  "/icon-512.png",
  "/og-cover.svg",
  "/theme-init.js",
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll([...STATIC_FILES]).catch(() => undefined)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // 1. Network-only bypass for non-GET requests (mutations, submissions, auth)
  if (request.method !== "GET") return;

  // 2. Network-only bypass for authenticated headers
  if (request.headers && request.headers.has("authorization")) return;

  const url = new URL(request.url);

  // 3. Network-only bypass for cross-origin requests
  if (url.origin !== self.location.origin) return;

  // 4. Network-only bypass for API, Testbank, and Vault endpoints (SEC-05 pre-submit privacy)
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/data/")) return;

  // Navigation requests fall back to cached app shell when offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match("/index.html").then((cached) => cached || caches.match("/").then((root) => root || new Response("Offline", { status: 503, statusText: "Offline" }))),
      ),
    );
    return;
  }

  // 5. Cache-first for immutable hashed Vite JS/CSS chunks (bounded LRU-like trim)
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((res) => {
            if (res.ok && res.type === "basic") {
              const copy = res.clone();
              void caches.open(CACHE_VERSION).then(async (c) => {
                await c.put(request, copy);
                const keys = await c.keys();
                const assetKeys = keys.filter((k) => new URL(k.url).pathname.startsWith("/assets/"));
                for (let i = 0; i < assetKeys.length - 80; i++) {
                  await c.delete(assetKeys[i]);
                }
              });
            }
            return res;
          })
          .catch(() => new Response("Offline", { status: 503, statusText: "Offline" }));
      }),
    );
    return;
  }

  // 6. Stale-while-revalidate for allowlisted static shell assets
  if (STATIC_FILES.has(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res.ok && res.type === "basic") {
              const copy = res.clone();
              void caches.open(CACHE_VERSION).then((c) => c.put(request, copy));
            }
            return res;
          })
          .catch(() => cached || new Response("Offline", { status: 503, statusText: "Offline" }));
        return cached || networkFetch;
      }),
    );
  }
});
