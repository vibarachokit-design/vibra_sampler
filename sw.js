// Vibra Sampler · funciona sin conexión después de la primera visita
// Creado por Vibarachokit (Ibar Araya) · Estudio Creativo Vibarachokit
const CACHE = 'vibra-sampler-v5';
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/favicon.png', 'assets/vb-badge.webp', 'assets/vb-full.webp', 'assets/logo-icon.webp', 'assets/wordmark.webp', 'assets/tab-sonidos.webp', 'assets/tab-sampler.webp', 'assets/tab-ritmo.webp', 'assets/tab-efectos.webp', 'assets/tab-bajo.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin){ // fuentes: primero la caché
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); return res; })));
    return;
  }
  e.respondWith(fetch(req).then(res => { if (res.ok){ const c = res.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return res; })
    .catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
