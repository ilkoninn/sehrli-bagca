// Service worker: əvvəl şəbəkə, alınmasa keş (oflayn açılsın, yeniləmə də dərhal gəlsin).
// v1 öz service worker-i ilə v1/ qovluğunda yaşayır.
const CACHE = 'sehrli-bagca-v5';
const FILES = ['./', 'index.html', 'style.css', 'main.js', 'portraits.js', 'logic.js', 'fx.js', 'scene.js', 'manifest.webmanifest', 'assets/bg/bg1.webp', 'assets/items/coin.webp', 'assets/items/energy.webp', 'assets/items/star.webp', 'assets/items/bag_rose.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || /\/v[123]\//.test(new URL(e.request.url).pathname)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request)),
  );
});
