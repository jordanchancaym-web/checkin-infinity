/* Pasaporte Explore It: guarda la página, sus imágenes y las fuentes en el celular del viajero, para que se abra
 * y se navegue sin señal (pedido de Jordan, 2 dic 2026: «que lo puedan abrir y navegar en el bus»).
 * - La página y el código: primero la red (así llega siempre la versión nueva) y, si no hay, lo guardado.
 * - Las imágenes (sellos, fotos de los viajes, foto de perfil y miniaturas de recuerdos) y las fuentes: primero lo guardado.
 * - Los pedidos al servidor (Apps Script, POST) no se tocan: los datos del pasaporte los guarda la página.
 * La primera vez que se abre necesita internet: antes no hay nada guardado. */
var PAGINA = 'pasaporte-pagina-v31';
var IMAGENES = 'pasaporte-img-v1';
var BASICOS = ['./', 'pasaporte.css?v=31', 'pasaporte.js?v=31', 'logo.png', 'icono-pasaporte.png', '../favicon-32.png',
  'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(PAGINA).then(function (c) {
    return Promise.all(BASICOS.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('pasaporte-pagina-') === 0 && k !== PAGINA; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function deRed(req, clave) {
  return fetch(req).then(function (r) {
    if (r && r.ok) { var copia = r.clone(); caches.open(PAGINA).then(function (c) { c.put(clave || req, copia); }); }
    return r;
  }).catch(function () {
    return caches.match(clave || req).then(function (m) { return m || caches.match(req, { ignoreSearch: true }); });
  });
}

function deGuardado(req) {
  return caches.match(req).then(function (m) {
    return m || fetch(req).then(function (r) {
      if (r && (r.ok || r.type === 'opaque')) { var copia = r.clone(); caches.open(IMAGENES).then(function (c) { c.put(req, copia); }); }
      return r;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var propio = url.origin === self.location.origin;
  if (propio && /version\.json$/.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    // La página se guarda como «./», sin el link secreto (?t=) de cada viajero
    if (propio) e.respondWith(deRed(req, new Request(self.registration.scope)));
    return;
  }
  var imagen = req.destination === 'image' || /\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname);
  // De Google solo la foto de perfil (=w400) y las miniaturas (=w360): las fotos grandes ocuparían demasiado
  var googleImg = url.hostname === 'lh3.googleusercontent.com' && /=w(360|400)$/.test(url.pathname + url.search);
  var fuentes = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if ((propio && imagen) || googleImg || fuentes) { e.respondWith(deGuardado(req)); return; }
  if (propio || url.hostname === 'cdn.jsdelivr.net') { e.respondWith(deRed(req)); return; }
});
