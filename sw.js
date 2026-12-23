const SHELL_CACHE = "fw-app-shell-v2";
const APP_ROOT = new URL("./", self.registration.scope).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    try {
      const response = await fetch(APP_ROOT, {cache:"reload"});
      if (response.ok) await cache.put(APP_ROOT, response.clone());
    } catch (error) {}
    self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("fw-app-shell-") && name !== SHELL_CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isAppNavigation = request.mode === "navigate" && url.origin === self.location.origin;
  event.respondWith((async () => {
    if (isAppNavigation) {
      try {
        const fresh = await fetch(request, {cache:"no-store"});
        if (fresh && fresh.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(APP_ROOT, fresh.clone());
        }
        return fresh;
      } catch (error) {
        const cache = await caches.open(SHELL_CACHE);
        const fallback = await cache.match(APP_ROOT);
        if (fallback) return fallback;
        return Response.error();
      }
    }
    const cached = await caches.match(request, {ignoreSearch:true});
    if (cached) return cached;
    try { return await fetch(request); }
    catch (error) { return Response.error(); }
  })());
});
