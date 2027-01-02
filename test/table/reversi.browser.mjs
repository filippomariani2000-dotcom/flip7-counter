// Reversi on simulated phones: moves, hints, a skipped turn, undo, the round end, three players and the 3D board.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. Phones with lang=check list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(370); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/reversi-${n}.png`, fullPage: full });
const state = p => p.evaluate(() => JSON.parse(localStorage['reversi.game']));
const table_ = async p => (await state(p)).table;
let ps = [], ids = [];
const same = () => until(async () => { const r = (await Promise.all(ps.map(table_))).map(t => t.rev); return r.every(x => x === r[0]); });
const phoneOf = id => ps[ids.indexOf(id)];
const mover = async () => { await same(); const st = (await table_(ps[0])).st, l = st.sides[st.side]; return l[st.at[st.side] % l.length]; };
const changed = async rev => { if (!await until(async () => (await table_(ps[0])).rev !== rev, 6000)) throw Error('the move did not arrive'); await same(); };
/** One move by whoever has the turn, on their board. */
async function move(cell) {
  const p = phoneOf(await mover()), rev = (await table_(ps[0])).rev;
  await p.waitForTimeout(370); await (cell == null ? p.locator('#body .bd button.to').first() : p.locator(`#body .bd [data-arg="${cell}"]`)).click(); await changed(rev); return p;
}
async function setup(n, opts, langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/reversi/'); await a.fill('#me', NAMES[0]);
  for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v));
  await shot(a, 'home'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, name] of NAMES.slice(1, n).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(c => c === n));
  ids = await Promise.all(ps.map(async p => (await state(p)).me)); await tap(a, 'begin'); await Promise.all(ps.map(p => p.locator('#body .bd').waitFor())); await same();
}
/** The leader's phone sets up a position: cells by number. */
async function position(cells, side) {
  const a = ps[0]; await a.evaluate(([cells, side]) => { const s = JSON.parse(localStorage['reversi.game']), st = s.table.st; st.cells = Array.from({ length: st.n * st.n }, (_, i) => cells[i] ?? '.').join(''); st.side = side; st.last = null; st.turned = []; s.table.rev += 20000; localStorage['reversi.game'] = JSON.stringify(s); }, [cells, side]);
  await a.reload(); await a.locator('#body .bd').waitFor({ state: 'attached' }); await same(); await a.waitForTimeout(600);
}
const fits = p => p.evaluate(() => { const r = document.querySelector('#body .bd').getBoundingClientRect(); return [Math.round(r.bottom + scrollY), Math.round(r.width), Math.round(document.querySelector('#body .bd button').getBoundingClientRect().width), document.documentElement.scrollWidth]; });
async function flat() {
  await setup(2, {}, ['check', 'it']); const [a, it] = ps;
  const [bottom, width, cell, sw] = await fits(a); ok(bottom <= 780 && cell >= 42 && sw <= 390, `board ${width} px, cells ${cell} px, ends at ${bottom}`);
  const first = phoneOf(await mover()), other = ps.find(p => p !== first);
  ok(await first.locator('#body .bd button.to').count() === 4 && await other.locator('#body .bd button.to').count() === 0, 'dots only for the player to move');
  ok(await other.locator('#body .bd button:enabled').count() === 0, 'the other cannot tap');
  await shot(a, 'start'); await shot(it, 'start-it');
  await first.waitForTimeout(370); await first.locator('#body .bd [data-arg="0"]').click(); ok(await until(async () => (await first.locator('#toast.on').textContent()).length > 0), 'an illegal tap says why');
  const before = (await table_(a)).st;
  const p = await move(19); await p.waitForTimeout(700); await shot(a, 'moved'); await shot(it, 'moved-it');
  ok((await table_(a)).st.turned.length === 1, 'one disc turned');
  await p.locator('[data-do=undo]').click(); ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => JSON.stringify(t.st) === JSON.stringify(before))), 'undo takes the move back on every phone');
  // black takes the only white disc of the top row; white cannot move, black goes again
  await position({ 1: '1', 2: '0', 16: '0', 17: '1' }, 0);
  await move(0); await a.waitForTimeout(700); await shot(a, 'skip'); await shot(it, 'skip-it');
  ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#body .say').count()))).every(Boolean)), 'the skip is announced on both phones');
  ok((await table_(a)).st.side === 0, 'black plays again');
  await move(18); await a.waitForTimeout(800); ok((await table_(a)).st.ph === 'over', 'the round ends before the board is full');
  await shot(a, 'over'); await shot(it, 'over-it', true);
  ok(await a.locator('.scores').count() === 1, 'a score table');
  { const [bottom] = await fits(a), top = await a.locator('#bar').evaluate(e => e.getBoundingClientRect().top); ok(bottom <= top, `result and board are seen together (${bottom}, bar at ${Math.round(top)})`); }
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) >= 4, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(it, 'menu'); await tap(it, 'record'); await it.waitForTimeout(200); await shot(it, 'record-it'); await tap(it, 'close');
  await tap(a, 'begin'); ok(await until(async () => (await table_(it)).st.ph === 'play'), 'next round');
  await Promise.all(ps.map(p => p.context().close()));
}
async function three() {
  await setup(3, { hints: 0 }, ['check', 'en', 'it']); const [a, z, it] = ps;
  ok(await phoneOf(await mover()).locator('#body .bd button.to').count() === 0, 'hidden hints: no dots');
  await shot(it, 'team-it');
  const seen = [];
  for (const c of [19, 18, 17]) { seen.push(await mover()); await move(c); }
  ok(seen.length === 3 && seen[0] !== seen[2], 'the two of a team take turns');
  // winner stays on, 6x6, from the next round
  await position({ 1: '1', 2: '0' }, 0); await move(0); await a.waitForTimeout(500);
  await tap(a, 'menu'); await tap(a, 'options'); await a.selectOption('#o-crowd', '1'); await a.selectOption('#o-size', '6'); await a.selectOption('#o-hints', '1'); await tap(a, 'saveopts');
  await tap(a, 'begin'); await until(async () => (await table_(a)).st.stay === 1); await same(); await a.waitForTimeout(500);
  const wait = phoneOf((await table_(a)).st.queue[0]); ok(/play next|Giochi la prossima/.test(await wait.locator('#head').textContent()), 'the third waits'); await shot(wait, 'waiting');
  const [bottom, width, cell] = await fits(a); ok(bottom <= 780 && cell >= 44, `6x6: ${width} px, cells ${cell} px`);
  await move(); await move(); await a.waitForTimeout(600); await shot(a, '6x6');
  // the one to move leaves: the other colour wins
  await same(); const id = await mover(), out = phoneOf(id), side = (await table_(a)).st.side; await tap(out, 'menu'); await tap(out, 'askleave'); await tap(out, 'leave'); ps.splice(ids.indexOf(id), 1); ids.splice(ids.indexOf(id), 1);
  ok(await until(async () => (await table_(ps[0])).st.ph === 'over', 20000), 'a player who leaves on their turn ends the round'); await same();
  ok((await table_(ps[0])).st.won === 1 - side, 'the other colour wins');
  await Promise.all(ps.map(p => p.context().close()));
}
async function deep() {
  await setup(2, {}, ['check', 'it']); const [a, z] = ps;
  for (const p of ps) { await tap(p, 'view'); await p.locator('#t3 canvas').waitFor(); }
  await a.waitForTimeout(3500); await shot(a, '3d-start'); await shot(z, '3d-start-it');
  const p = phoneOf(await mover()), still = async c => { let was = null; for (let i = 0; i < 40; i++) { const q = await p.evaluate(c => document.querySelector('#t3 canvas').propPoint(c), c); if (q && was && Math.hypot(q.x - was.x, q.y - was.y) < 1.5) return q; was = q; await p.waitForTimeout(400); } return was; };
  const rev = (await table_(a)).rev, q = await still(19); await p.touchscreen.tap(q.x, q.y); await changed(rev);
  ok((await table_(a)).st.last === 19, 'a tap on the 3D board places the disc'); await a.waitForTimeout(2500); await shot(a, '3d-moved'); await shot(z, '3d-moved-it');
  await position({ 1: '1', 2: '0', 16: '0', 17: '1' }, 0); if (!await a.locator('#t3 canvas').count()) await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(2500);
  for (const c of [0, 18]) { const w = phoneOf(await mover()), r = (await table_(a)).rev; await w.waitForTimeout(600); const at = await w.evaluate(c => document.querySelector('#t3 canvas').propPoint(c), c); await w.touchscreen.tap(at.x, at.y); await changed(r); await a.waitForTimeout(2000); await shot(a, c ? '3d-over' : '3d-skip'); }
  ok((await table_(a)).st.ph === 'over', 'a round ends in 3D'); await shot(z, '3d-over-it');
  await tap(a, 'view'); await a.locator('.scores').waitFor(); ok(true, 'back to the normal view');
  await Promise.all(ps.map(p => p.context().close()));
}
const what = process.argv.slice(2);
for (const [k, f] of Object.entries({ flat, three, deep })) if (!what.length || what.includes(k)) await f().catch(e => ok(false, e.stack.slice(0, 1500)));
// names, table codes, clock times and the language button are not phrases
const left = [...missing].map(m => m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME')).filter(m => !/^([A-Z0-9]{6}|NAME(, NAME)*|Italiano|2D|3D|\d\d:\d\d( [AP]M)?)$/.test(m));
for (const m of left) console.log('MISSING ' + m);
ok(!left.length, 'every phrase has its Italian'); ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
