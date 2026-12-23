// Red primero (para recibir siempre la última versión) y caché como respaldo sin conexión.
const CACHE = 'tu-entreno-v10';
const CORE = ['./', 'index.html', 'css/styles.css', 'js/gift.js', 'js/data.js', 'js/videos.js', 'js/figures.js', 'js/app.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icon.svg', 'icons/logo.svg', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const own = url.origin === location.origin, font = url.hostname.startsWith('fonts.g');
  if (e.request.method !== 'GET' || (!own && !font)) return; // YouTube y demás: directo
  let saved;
  // no-cache: revalida con el servidor para no quedarse con una versión antigua
  const net = fetch(e.request, own ? { cache: 'no-cache' } : {}).then(r => {
    if (r.ok) { const copy = r.clone(); saved = caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  // Aunque se responda con la copia, la descarga termina y actualiza la caché
  e.waitUntil(net.then(() => saved).catch(() => { }));
  const cached = () => caches.match(e.request, { ignoreSearch: own }).then(m => m || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  // Con mala cobertura no se espera más de 3 s si ya hay copia guardada
  const slow = new Promise(res => setTimeout(res, 3000)).then(cached).then(m => m || net);
  e.respondWith(Promise.race([net, slow]).catch(() => cached().then(m => m || Response.error())));
});
