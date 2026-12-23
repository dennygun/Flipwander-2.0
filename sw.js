const SHELL_CACHE = "fw-app-shell-v1";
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
  event.respondWith((async () => {
    const cached = await caches.match(request, {ignoreSearch:true});
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === "navigate") {
        const shell = await caches.open(SHELL_CACHE);
        const fallback = await shell.match(APP_ROOT);
        if (fallback) return fallback;
      }
      return Response.error();
    }
  })());
});
