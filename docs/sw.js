// Opens instantly and works offline: answer from cache, bump C with every release.
const C = 'flip7-v2';
const FILES = ['./', 'style.css', 'app.js', 'game.js', 'net.js', 'qrcode.js', 'manifest.webmanifest', 'fonts/lilita.woff2', 'fonts/nunito.woff2', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('flip7-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r)));
});
