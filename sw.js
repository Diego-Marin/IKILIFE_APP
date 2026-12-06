// Network-first navigation, deliberately no cache of personal data or API responses.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request, {cache: "no-store"}).catch(() => new Response(
    '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IKILIFE</title><body style="background:#0e0e0f;color:#eee;font:16px system-ui;padding:32px"><h1>IKILIFE</h1><p>Necesitas conexión a internet.</p><button onclick="location.reload()">Reintentar</button></body></html>',
    {headers:{'Content-Type':'text/html; charset=utf-8'},status:503}
  )));
});
