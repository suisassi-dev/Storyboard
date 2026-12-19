/* Storyboard — service worker per l'uso offline.
   A ogni nuova versione cambia CACHE: l'app scarica i file aggiornati e cancella i vecchi. */
const CACHE = 'storyboard-v1.2';
const FILES = ['./', './index.html', './manifest.json',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('storyboard-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* Prima la copia in cache (si apre subito anche offline), poi aggiorna in background quando c'è rete. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(isPage ? './index.html' : req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok) c.put(isPage ? './index.html' : req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }));
});
