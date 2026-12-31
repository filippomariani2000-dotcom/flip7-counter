// A release while tables are open: from the last site where all games had one version (171848f) to this one, then a release of
// Scopa alone. Needs brokers on 9001 and 9002; serves the site itself on port 8090, kept by the browser for ten minutes as on GitHub Pages.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import http from 'node:http'; import { readFileSync, writeFileSync, rmSync } from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const repo = new URL('..', import.meta.url).pathname, W = '/tmp/update-test', sh = c => execSync(c, { shell: '/bin/bash', maxBuffer: 1e9 });
sh(`rm -rf ${W} && mkdir -p ${W} && git -C ${repo} archive 171848f docs | tar x -C ${W}`);
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/json' };
const server = http.createServer((q, r) => {
  let f = new URL(q.url, 'http://x').pathname; if (f.endsWith('/')) f += 'index.html';
  try { const d = readFileSync(`${W}/docs${path.posix.normalize(f)}`); r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain', 'cache-control': 'max-age=600' }); r.end(d); } catch { r.writeHead(404); r.end(); }
}).listen(8090);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], AT = 'http://localhost:8090/';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function phone(counterFirst) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 } });
  await c.addInitScript(() => { for (const k of ['chips.relays', 'f7.relays']) localStorage.setItem(k, '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); for (const g of ['scopa', 'briscola', 'poker']) localStorage.setItem(g + '.gone', '24000'); }); // a sign of life every 6 s
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.loads = 0; p.on('load', () => p.loads++);
  if (counterFirst) { await p.goto(AT); await p.waitForTimeout(1500); } // the counter's offline cache is on this phone
  return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(360); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click({ timeout: 9000 }); };
async function table(game, first, second) {
  await first.goto(`${AT}${game}/`); await first.fill('#me', 'Anna'); await first.click('form[data-form=create] button.btn'); await first.locator('.qr svg').waitFor(); const link = first.url(); await tap(first, 'close');
  await second.goto(link); await second.fill('#me', 'Bea'); await second.locator('#joinb:enabled').click(); await until(async () => (await first.textContent('#players')).includes('Bea')); return link;
}
const saved = async (p, g) => { let v; await until(async () => { v = await saved_(p, g); return true; }); return v; }; // again if the page is just reloading
const saved_ = (p, g) => p.evaluate(k => JSON.stringify(JSON.parse(localStorage.getItem(k + '.game')).table?.st), g);
const release = (dir = `${repo}docs`) => { rmSync(`${W}/docs`, { recursive: true }); sh(`cp -r ${dir} ${W}/docs`); };
const offered = p => p.locator('dialog [data-do=update]').count();

const a = await phone(true), z = await phone(false), c = await phone(false), d = await phone(true), k = await phone(true);
await table('scopa', a, z); await tap(a, 'begin'); await z.locator('.deck').waitFor(); await table('briscola', c, d); await tap(c, 'begin'); await d.locator('.deck').waitFor();
await k.locator('.choose [data-do=home]').click(); await k.locator('[data-do=setup]').click(); await k.locator('form .btn:not(.alt)').click(); await k.locator('.tile').first().click(); for (const n of '50') await k.locator(`[data-do=key][data-arg="${n}"]`).click(); await k.locator('[data-do=savepad]').click();
const scopa = await saved(a, 'scopa'), briscola = await saved(c, 'briscola');
ok((await k.evaluate(() => caches.keys())).join() === 'flip7-v19', 'the old offline cache is there');

console.log('--- the new site is published while the tables are open');
release(); await tap(a, 'menu'); await tap(a, 'refresh');
ok(await until(async () => (await offered(z)) === 1), 'the other phone at the table is offered the update'); await tap(z, 'update');
ok(await until(async () => (await z.evaluate(() => performance.getEntriesByType('resource').some(e => e.name.includes('/shared/update.js')))) && (await z.locator('.deck').count()) > 0), 'it opens the new version, at the table');
ok(await saved(a, 'scopa') === scopa && await saved(z, 'scopa') === scopa, 'the cards are the same on both phones');
ok(await offered(c) === 0 && await saved(c, 'briscola') === briscola, 'the other table goes on');
await tap(c, 'menu'); await tap(c, 'invite'); ok(await until(async () => (await c.locator('.qr svg').count()) === 1), 'a phone still on the old version can show its QR code'); await tap(c, 'close');
await tap(c, 'menu'); await tap(c, 'refresh'); ok(await until(async () => (await offered(d)) === 1), 'the second table can update too'); await tap(d, 'update'); ok(await until(async () => (await d.locator('.deck').count()) > 0) && await saved(d, 'briscola') === briscola, 'and keeps its cards');
await k.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
ok(await until(async () => (await k.evaluate(() => caches.keys())).join().startsWith('counter-v') && (await k.locator('.tile').count()) > 0 && (await k.textContent('.tile')).includes('50')), 'the counter updates by itself and keeps its points');

console.log('--- a release of Scopa alone');
for (const p of [a, d, k]) await until(async () => (await p.evaluate(() => caches.keys())).join().startsWith('counter-v')); // the old cache reloads every page once, when it goes
await wait(1500); const loads = [c, d, k].map(p => p.loads), f = `${W}/docs/scopa/about.js`; writeFileSync(f, readFileSync(f, 'utf8').replace(/version: (\d+)/, (_, n) => `version: ${+n + 1}`));
await tap(a, 'menu'); await tap(a, 'refresh'); ok(await until(async () => (await offered(z)) === 1), 'the Scopa table is offered it'); await tap(z, 'update');
ok(await until(async () => (await z.locator('dialog[open]').count()) === 0 && (await z.locator('.deck').count()) > 0) && await saved(z, 'scopa') === scopa, 'and goes on with the same cards');
await tap(c, 'menu'); await tap(c, 'refresh'); await c.locator('.deck').waitFor(); await wait(8000);
ok(await offered(d) === 0 && await offered(c) === 0 && d.loads === loads[1] && k.loads === loads[2], 'the Briscola table and the counter are asked nothing and do not reload' + ` (${d.loads - loads[1]}, ${k.loads - loads[2]})`);

console.log('--- moving the table, and no connection');
await tap(a, 'menu'); await tap(a, 'newgame'); await tap(a, 'hop', 'ruba'); ok(await until(async () => (await z.textContent('dialog')).includes('Rubamazzo')), 'the table can still move to another game');
await k.context().setOffline(true); await k.goto(AT); ok(await until(async () => (await k.locator('.tile, .choose, .hero').count()) > 0), 'the counter opens offline');
const n = await k.evaluate(async () => (await Promise.all((await import('/shared/games.js')).IDS.map(id => caches.match(`/${id}/about.js`)))).filter(Boolean).length); const all_ = await k.evaluate(async () => (await import('/shared/games.js')).IDS.length); ok(n === all_, `the start screen has all its games offline (${n})`);
ok(!errs.length, 'no errors on any page ' + errs.join(' | ')); await b.close(); server.close(); process.exit();
