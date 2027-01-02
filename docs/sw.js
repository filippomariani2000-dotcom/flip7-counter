// The Flip 7 counter and the start screen open instantly and work offline: answer from cache, with a new number in C at every release
// (node tools/release.mjs does it). The other games are never touched here: they always come from the network.
const C = 'counter-v9';
const FILES = ['./', 'start.js', 'elsewhere/list.js', ...['about', 'app', 'game', 'it', 'net', 'rules'].map(f => `flip7/${f}.js`), 'flip7/style.css',
  ...['flip7', 'games', 'hop', 'italian', 'lang', 'players', 'qrcode', 'rules', 'suits'].map(f => `shared/${f}.js`),
  'manifest.webmanifest', 'fonts/lilita.woff2', 'fonts/nunito.woff2', 'icon-192.png'];
const ROOT = new URL('./', location.href).pathname, isCounter = url => [ROOT, ROOT + 'index.html'].includes(new URL(url).pathname);
// The list of games and what each says about itself change with those games, not with the counter: shown from cache, and fetched again for the next time.
const isList = path => path === 'shared/games.js' || /^\w+\/about\.js$/.test(path);
const fresh = f => new Request(f, { cache: 'reload' });
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C); await c.addAll(FILES.map(fresh));
  const ids = /IDS = \[([^\]]*)\]/.exec(await (await c.match('shared/games.js')).text())[1].match(/\w+/g);
  await Promise.all(ids.map(id => c.add(fresh(`${id}/about.js`)).catch(() => {}))); // for the start screen
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => /^(flip7|counter)-/.test(k) && k !== C);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  // After an update, reload open counters at once: phones in one game must all speak the same version.
  // Caches called flip7-… also answered for the other games, so the first time those reload too.
  const all = old.some(k => k.startsWith('flip7-'));
  if (old.length) for (const c of await self.clients.matchAll({ type: 'window' })) if (all || isCounter(c.url)) c.navigate(c.url).catch(() => {});
})()));
async function answer(e, r, path) {
  const from = e.clientId && await self.clients.get(e.clientId); if (from && !isCounter(from.url)) return fetch(r);
  const c = await caches.open(C), hit = await c.match(r, { ignoreSearch: true });
  if (!isList(path)) return hit || fetch(r);
  const now = fetch(new Request(r.url, { cache: 'no-cache' })).then(async a => { if (a.ok) await c.put(r.url, a.clone()); return a; });
  if (!hit) return now;
  e.waitUntil(now.catch(() => {})); return hit;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') { if (isCounter(r.url)) e.respondWith(caches.open(C).then(c => c.match('./')).then(hit => hit || fetch(r))); return; }
  if (u.pathname.startsWith(ROOT)) e.respondWith(answer(e, r, u.pathname.slice(ROOT.length)));
});
