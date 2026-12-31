// Memory on three phones: rounds through the real cards, undo, the biggest grids and the 3D table.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. Phones with lang=check list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  // While the three.js build has no Raycaster, the 3D room cannot open: a stand-in lets the pictures be checked.
  if (!/\bRaycaster\b/.test(await (await fetch('http://localhost:8080/room3d/three-r180.js')).text())) await c.route('**/room3d/room.js', async r => { console.log('WARN three-r180.js lacks Raycaster, using a stand-in'); const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('new T.Raycaster()', '{ setFromCamera() {}, intersectObjects: () => [] }').replace('new T.Vector2()', '{ set() {} }') }); });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(380); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/memory-${n}.png` });
const state = p => p.evaluate(() => JSON.parse(localStorage['memory.game']));
const table = async p => (await state(p)).table;
const same = ps => until(async () => { const r = (await Promise.all(ps.map(table))).map(t => t.rev); return r.every(x => x === r[0]); });
const layout = p => p.evaluate(async () => { const s = JSON.parse(localStorage['memory.game']), C = await import('../party/core.js'); return C.peek(s, s.table.st.deck); });
async function seat(langs, size, set) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/memory/'); await a.fill('#me', NAMES[0]); await a.selectOption('#o-size', String(size)); await a.selectOption('#o-set', String(set)); await shot(a, 'home');
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (const [i, n] of NAMES.slice(1).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', n); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 3)), 'three phones are seated'); await tap(a, 'begin');
  const ids = await Promise.all(ps.map(async p => (await state(p)).me)); await until(async () => (await Promise.all(ps.map(table))).every(t => t.st)); return [ps, ids];
}
const mover = async (ps, ids) => { await same(ps); return ps[ids.indexOf((await table(ps[0])).st.turn)]; };
/** One card turned by whoever has the turn, on their own phone. */
async function turnUp(ps, ids, i) { const t = await table(ps[0]), p = await mover(ps, ids); await p.locator(`[data-do=turnup][data-arg="${i}"]:enabled`).click(); await until(async () => (await table(ps[0])).rev !== t.rev); return p; }
const gone = st => st.got.flatMap(g => [g[0], g[1]]);
const pair = (d, st) => { const i = d.findIndex((v, k) => !gone(st).includes(k) && !st.up.some(u => u[0] === k)); return [i, d.findIndex((v, k) => k !== i && v === d[i])]; };
const miss = (d, st) => { const free = d.map((v, k) => k).filter(k => !gone(st).includes(k) && !st.up.some(u => u[0] === k)); return [free[0], free.find(k => d[k] !== d[free[0]])]; };
/** Does the whole grid show without scrolling, above the bar? */
const fits = p => p.evaluate(() => { const g = document.querySelector('.mem').getBoundingClientRect(), bar = document.querySelector('#bar'), c = document.querySelector('.mc').getBoundingClientRect(); return { ok: scrollY === 0 && g.bottom <= (bar.hidden ? innerHeight : bar.getBoundingClientRect().top) + 1, bottom: Math.round(g.bottom), card: `${Math.round(c.width)}x${Math.round(c.height)}` }; });
async function game(langs) {
  const [ps, ids] = await seat(langs, 8, 0), a = ps[0], d = await layout(a);
  let p = await mover(ps, ids), [i, j] = pair(d, (await table(a)).st);
  await turnUp(ps, ids, i); await p.waitForTimeout(350); await shot(p, 'one'); await turnUp(ps, ids, j);
  ok((await table(a)).st.got.length === 1 && Object.values((await table(a)).score)[0] === 1, 'a pair scores through the cards');
  const [x, y] = miss(d, (await table(a)).st); await turnUp(ps, ids, x); const q = await turnUp(ps, ids, y);
  ok(await until(async () => (await Promise.all(ps.map(p => p.locator('.mc.up').count()))).every(n => n === 2)), 'a miss stays visible on every phone'); await a.waitForTimeout(350); await shot(ps[1], 'miss');
  await tap(q, 'undo'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('.mc.up').count()))).every(n => n === 1)), 'undo turns the last card back on every phone');
  for (let n = 0; n < 20 && (await table(a)).st.ph === 'play'; n++) { const st = (await table(a)).st; if (st.up.length === 1) { await turnUp(ps, ids, d.findIndex((v, k) => k !== st.up[0][0] && v === st.up[0][1])); continue; } const [i, j] = pair(d, st); await turnUp(ps, ids, i); await turnUp(ps, ids, j); }
  ok((await table(a)).st.ph === 'over', 'the round ends'); await same(ps); await a.waitForTimeout(500); await shot(a, 'over'); await shot(ps[2], 'over-it');
  ok((await Promise.all(ps.map(p => p.locator('#body tbody tr').count()))).every(n => n === 3), 'the summary on every phone');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 5, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(a, 'begin'); ok(await until(async () => (await Promise.all(ps.map(table))).every(t => t.st.n === 2 && t.st.ph === 'play')), 'the next round');
  const z = ps[2]; await tap(z, 'menu'); await tap(z, 'askleave'); await tap(z, 'leave'); ps.pop(); const zid = ids.pop(); await a.waitForTimeout(3000);
  for (let n = 0; n < 4; n++) { const st = (await table(a)).st, w = st.turn === zid ? null : ps[ids.indexOf(st.turn)]; if (!w) break; const [i, j] = miss(await layout(a), st); await turnUp(ps, ids, i); await turnUp(ps, ids, j); }
  ok((await table(a)).st.turn !== zid, 'the turn passes over somebody who left');
  await Promise.all(ps.map(x => x.context().close()));
}
async function big(size, set) {
  const [ps, ids] = await seat(['en', 'it', 'en'], size, set), a = ps[0], d = await layout(a);
  const [i, j] = pair(d, (await table(a)).st); await turnUp(ps, ids, i); await turnUp(ps, ids, j); const [x, y] = miss(d, (await table(a)).st); await turnUp(ps, ids, x); await turnUp(ps, ids, y);
  await a.waitForTimeout(500); const q = await mover(ps, ids);
  for (const [k, p] of ps.entries()) { const f = await fits(p); ok(f.ok, `${size} pairs, set ${set}, phone ${k}: the grid fits (cards ${f.card}, bottom ${f.bottom})`); }
  await shot(q, `grid${size}-${set}-mine`); await shot(a, `grid${size}-${set}-leader`);
  if (size > 18) { ok(!(await a.locator('[data-do=view]').count()), `no 3D table with ${size} pairs`); await Promise.all(ps.map(x => x.context().close())); return; }
  await tap(a, 'view'); if (q !== a) await tap(q, 'view'); await q.locator('#t3 canvas').waitFor(); await a.locator('#t3 canvas').waitFor(); await q.waitForTimeout(5000); await shot(q, `3d${size}-${set}`);
  ok((await a.locator('.tag3').count()) === 2, 'the 3D table shows the others');
  await Promise.all(ps.map(x => x.context().close()));
}
for (const [f, args] of [[game, [['check', 'check', 'it']]], [big, [8, 0]], [big, [12, 1]], [big, [24, 1]], [big, [18, 0]], [big, [30, 2]], [big, [30, 3]]]) await f(...args).catch(e => ok(false, e.message.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
