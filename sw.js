const CACHE = 'mytodo-v7';
const INTI = [
  './', 'index.html', 'css/style.css', 'js/script.js', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'asset/Kids%20Magazine.ttf', 'asset/montserrat.italic.ttf', 'asset/montserrat.extrabold.ttf'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(INTI.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req).then((cached) => {
      const jaringan = fetch(req).then((res) => {
        if (res.ok) { const salinan = res.clone(); caches.open(CACHE).then((c) => c.put(req, salinan)); }
        return res;
      }).catch(() => cached || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()));
      return cached || jaringan;
    })
  );
});
