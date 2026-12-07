/* Check-in Explore It: guarda la página del guía en el celular para que abra aunque no haya señal.
 * Primero intenta la red (así siempre se ve la versión nueva) y, si no hay, usa lo guardado.
 * No toca el pasaporte (/pasaporte/) ni los pedidos al servidor (son POST). */
var CACHE = 'checkin-guia-v2';
var CDN = ['https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js', 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var base = self.registration.scope.replace(/^https?:\/\/[^/]+/, '');
  var propio = url.origin === self.location.origin && url.pathname.indexOf(base) === 0 && url.pathname.indexOf(base + 'pasaporte/') !== 0;
  var cdn = CDN.indexOf(url.origin + url.pathname) >= 0;
  var fuentes = url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com';
  if (!propio && !cdn && !fuentes) return;
  e.respondWith(fetch(req).then(function (r) {
    if (r && (r.ok || r.type === 'opaque')) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copia); }); }
    return r;
  }).catch(function () {
    return caches.match(req).then(function (m) { return m || caches.match(req, { ignoreSearch: true }); });
  }));
});
