const CACHE_VERSION = "polyglot-shell-v5";
const STATIC_FILES = new Set([
  "/",
  "/index.html",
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

function isNetworkOnlyPath(url) {
  return (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/data/") ||
    url.pathname.startsWith("/vault") ||
    url.pathname.startsWith("/testbank") ||
    url.pathname.startsWith("/audio/") ||
    url.pathname.startsWith("/audio-compressed/")
  );
}

async function precacheShellAndAssets(cache) {
  await Promise.all(
    [...STATIC_FILES].map((assetUrl) => cache.add(assetUrl).catch(() => undefined)),
  );
  try {
    const shellRes = (await cache.match("/index.html")) || (await cache.match("/"));
    if (!shellRes) return;
    const html = await shellRes.clone().text();
    const assetMatches = html.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || [];
    const uniqueAssets = [...new Set(assetMatches)].slice(0, 32);
    await Promise.all(
      uniqueAssets.map((assetUrl) => cache.add(assetUrl).catch(() => undefined)),
    );
  } catch {}
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => precacheShellAndAssets(cache)),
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

  if (request.method !== "GET") return;
  if (request.headers && request.headers.has("authorization")) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isNetworkOnlyPath(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && res.type === "basic") {
            const copyIndex = res.clone();
            const copyRoot = res.clone();
            void caches.open(CACHE_VERSION).then(async (c) => {
              await c.put("/index.html", copyIndex);
              await c.put("/", copyRoot);
            });
          }
          return res;
        })
        .catch(() =>
          caches
            .match("/index.html", { ignoreSearch: true })
            .then(
              (cached) =>
                cached ||
                caches
                  .match("/", { ignoreSearch: true })
                  .then((root) => root || new Response("Offline", { status: 503, statusText: "Offline" })),
            ),
        ),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        let lastRes = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const res = await fetch(request);
            if (
              res.status === 200 &&
              res.ok &&
              (res.type === "basic" || res.type === "default")
            ) {
              const copy = res.clone();
              void caches.open(CACHE_VERSION).then(async (c) => {
                await c.put(request, copy);
                const keys = await c.keys();
                const assetKeys = keys.filter((k) =>
                  new URL(k.url).pathname.startsWith("/assets/"),
                );
                for (let i = 0; i < assetKeys.length - 80; i++) {
                  await c.delete(assetKeys[i]);
                }
              });
              return res;
            }
            lastRes = res;
            if ((res.status === 502 || res.status === 503) && attempt === 0) {
              await new Promise((r) => setTimeout(r, 300));
              continue;
            }
            return res;
          } catch {
            lastRes = null;
            if (attempt === 0) {
              await new Promise((r) => setTimeout(r, 300));
              continue;
            }
          }
        }
        return lastRes || new Response("Offline", { status: 503, statusText: "Offline" });
      }),
    );
    return;
  }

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
