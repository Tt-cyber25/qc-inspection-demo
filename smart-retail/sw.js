// Works at the site root or under a sub-folder (e.g. GitHub Pages /…/smart-retail/).
const CACHE_NAME = "smart-retail-shell-v2";
const SCOPE = new URL(self.registration.scope);
const at = (path) => new URL(path, SCOPE).href;
const APP_SHELL = [at("./"), at("manifest.webmanifest"), at("icons/store.svg")];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.includes("/api/")) {
    return;
  }

  if (request.mode === "navigate" || url.pathname.endsWith("/demo-runtime/manifest.json")) {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok && request.mode !== "navigate") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match(request.mode === "navigate" ? at("./") : request)));
    return;
  }

  // Built files and the demo runtime never change under the same name: cache first.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    })),
  );
});
