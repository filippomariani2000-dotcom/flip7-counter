// Opens instantly and works offline: answer from cache, bump C with every release.
const C = 'flip7-v15';
const FILES = ['./', 'style.css', 'app.js', 'game.js', 'players.js', 'rules.js', 'rules/flip7.js', 'hop.js', 'lang.js', 'suits.js', 'net.js', 'qrcode.js', 'manifest.webmanifest', 'fonts/lilita.woff2', 'fonts/nunito.woff2', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('flip7-') && k !== C);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  // After an update, reload open pages at once: phones in one game must all speak the same version.
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r)));
});
