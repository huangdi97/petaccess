/*
 * Static-mode service worker: app shell + published dataset caching.
 *
 * Deliberately dumb and boring. It never caches API responses (static mode makes
 * none), it never caches personal data (that lives in IndexedDB, out of reach of
 * the Cache API), and a cache-version bump evicts every older cache after the new
 * one activates — an old worker must not be able to keep blocking a new build.
 */
const CACHE = "pa-static-r1-7";
const FALLBACK_SHELL = ["./", "./static.html", "./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // The build writes precache.json with its own hashed asset names; without it
      // a reload while offline would fetch a JS file that was never cached.
      const shell = await fetch("./precache.json")
        .then((response) => (response.ok ? response.json() : FALLBACK_SHELL))
        .catch(() => FALLBACK_SHELL);
      await cache.addAll(Array.isArray(shell) ? shell : FALLBACK_SHELL).catch(async () => {
        await cache.addAll(FALLBACK_SHELL).catch(() => undefined);
      });
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

// The app shell tells us which hashed assets this build actually loaded, so a
// reload while offline is possible after the first successful visit.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(data.urls.filter((url) => typeof url === "string")))
      .catch(() => undefined),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/community/")) return;

  // Documents: network first (so a new build is picked up), cached shell offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches
            .open(CACHE)
            .then((cache) => cache.put(request, copy))
            .catch(() => undefined);
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((hit) => hit ?? caches.match("./static.html"))
            .then((hit) => hit ?? Response.error()),
        ),
    );
    return;
  }

  // Published dataset: network first, cache as the offline fallback. A dataset
  // update replaces files under the same URLs, so cache-first would keep serving
  // the previous version indefinitely.
  if (url.pathname.includes("/data/")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches
              .open(CACHE)
              .then((cache) => cache.put(request, copy))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit ?? Response.error())),
    );
    return;
  }

  // Everything else (hashed assets, icons): cache first, then network.
  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response.ok && (url.pathname.includes("/assets/") || url.pathname.includes("/data/"))) {
          const copy = response.clone();
          caches
            .open(CACHE)
            .then((cache) => cache.put(request, copy))
            .catch(() => undefined);
        }
        return response;
      });
    }),
  );
});
