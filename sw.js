// Keeps the page working without internet. The song is never stored.
const V = 'moon2-deac6b63', FILES = ["./","kit.css","kit.js","style.css","script.js","words.js","manifest.webmanifest","404.html","fonts/kalam.woff2","fonts/yatra.woff2","icons/icon.svg","icons/icon-192.png","assets/moon.webp","assets/her.webp"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('moon2-') && k !== V)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || /\.(mp3|m4a)$/.test(u.pathname)) return;
  if (r.mode === 'navigate') return e.respondWith(fetch(r).catch(() => caches.match('./')));
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(h => h || fetch(r)));
});
