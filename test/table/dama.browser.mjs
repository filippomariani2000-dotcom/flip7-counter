// Checkers on two and three phones: moving by two taps, compulsory and multiple captures, the draw offer, giving up,
// the international board, winner stays on, and the board in 3D. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// One phone runs with lang=check and lists phrases without Italian.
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
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/dama-${n}.png`, fullPage: full });
const state = p => p.evaluate(() => JSON.parse(localStorage['dama.game']));
const table_ = async p => (await state(p)).table;
let ps = [], ids = [];
const same = () => until(async () => { const r = (await Promise.all(ps.map(table_))).map(t => t.rev); return r.every(x => x === r[0]); });
async function mover() { await same(); const id = await ps[0].evaluate(async () => (await import('./game.js')).turn(JSON.parse(localStorage['dama.game']))); return ps[ids.indexOf(id)]; }
const cell = (p, c) => p.locator(`.bd [data-arg="${c}"]`).click();
/** Whoever has the turn plays a sensible move with their fingers: the piece, then every cell of its way. */
async function play() {
  const p = await mover(), t = await table_(p);
  const path = await p.evaluate(async () => { const G = await import('./game.js'), st = JSON.parse(localStorage['dama.game']).table.st; return G.think(st.b, st.side, st.rules, 300).path; });
  for (const c of path) { if ((await table_(p)).rev !== t.rev) break; await cell(p, c); await p.waitForTimeout(60); }
  if (!await until(async () => (await table_(ps[0])).rev !== t.rev, 6000)) throw Error(`the move ${path} did not arrive`);
}
/** Puts a position on the table from the leader's phone. list = [x, y, piece]. */
async function position(list, side = 0) {
  await same(); const a = ps[0];
  await a.evaluate(([list, side]) => { const s = JSON.parse(localStorage['dama.game']), st = s.table.st, n = st.n, b = Array(n * n).fill('.'); for (const [x, y, p] of list) b[y * n + x] = p; Object.assign(st, { b: b.join(''), side, hist: [], quiet: 0, last: null }); st.ply += 2; s.table.rev += 10000; localStorage['dama.game'] = JSON.stringify(s); }, [list, side]);
  await a.reload(); await a.locator('.bd, #t3 canvas').first().waitFor(); await same(); await a.waitForTimeout(500);
}
async function setup(n, opts, langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/dama/'); await a.fill('#me', NAMES[0]);
  for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v));
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, name] of NAMES.slice(1, n).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(c => c === n));
  ids = await Promise.all(ps.map(async p => (await state(p)).me)); await tap(a, 'begin'); await Promise.all(ps.map(p => p.locator('.bd').waitFor()));
}
const toast = p => p.locator('#toast').textContent();
const close = () => Promise.all(ps.map(p => p.context().close()));
async function flat() {
  await setup(2, {}, ['check', 'it']); const [a, z] = ps;
  let m = await mover(); await shot(a, 'start'); await shot(z, 'start-it');
  const size = await m.locator('.bd button').first().boundingBox(); ok(size.width >= 40, `cells are ${size.width.toFixed(1)} px wide`);
  const low = await m.locator('.bar .pair').boundingBox(), top = await m.locator('.bd').boundingBox(); ok(top.y + top.height <= low.y + 2, 'the board and the buttons fit on the screen');
  ok(await m.locator('.bd .may').count() === 4, 'the pieces that can move are ringed');
  const first = +(await m.locator('.bd .may').first().getAttribute('data-arg')); await cell(m, first); await m.waitForTimeout(150); ok(await m.locator('.bd .to').count() > 0, 'the squares it can go to are marked'); await shot(m, 'chosen');
  for (let i = 0; i < 4; i++) await play();
  // two jumps in a row, tapped one at a time
  const C8 = (x, y) => y * 8 + x;
  await position([[4, 6, 'w'], [6, 6, 'w'], [3, 5, 'b'], [1, 3, 'b'], [5, 5, 'b'], [6, 0, 'b'], [1, 1, 'W']], 0);
  m = await mover(); if (m !== a) await m.waitForTimeout(300);
  await shot(m, 'must'); ok((await m.locator('.must').textContent()).length > 10, 'the phone says that capturing is compulsory');
  ok(await m.locator('.bd .sel').count() === 1, 'the only piece that can move is chosen already');
  await cell(m, C8(6, 6)); await m.waitForTimeout(150); ok((await toast(m)).length > 5, `a piece that may not move says why: ${await toast(m)}`);
  await cell(m, C8(2, 4)); await shot(m, 'jumping'); ok(await m.locator('.bd .gone').count() === 1, 'the piece jumped fades'); await cell(m, C8(0, 2));
  ok(await until(async () => (await table_(a)).st.b[C8(0, 2)] === 'w'), 'the double capture is made'); await same();
  await shot(m, 'captured');
  // the other side offers a draw together with its move
  m = await mover(); await tap(m, 'offer'); await same(); await shot(m, 'offered'); await play(); const o = await mover();
  ok(await o.locator('[data-do=accept]').count() === 1, 'the offer is seen'); await o.waitForTimeout(300); await shot(o, 'offer'); await tap(o, 'accept');
  ok(await until(async () => (await table_(a)).st.ph === 'over'), 'accepted: the round is drawn'); await same(); await a.waitForTimeout(400); await shot(a, 'draw'); await shot(z, 'draw-it');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) >= 5, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(z, 'menu'); await tap(z, 'record'); await z.waitForTimeout(200); await shot(z, 'record-it'); await tap(z, 'close');
  await tap(a, 'begin'); ok(await until(async () => (await table_(z)).st.ph === 'play'), 'next round'); m = await mover();
  await tap(m, 'askgive'); await shot(m, 'giveask'); await tap(m, 'give'); ok(await until(async () => (await table_(a)).st.why === 'gave'), 'giving up ends the round'); await same(); await a.waitForTimeout(400); await shot(a, 'gave'); await shot(z, 'gave-it');
  await tap(a, 'undo'); ok(await until(async () => (await table_(z)).st.ph === 'play'), 'undo');
  await close();
}
async function three() {
  await setup(3, { rules: 1, crowd: 1 }, ['check', 'check', 'it']); const [a, z, it] = ps;
  await shot(a, 'int'); await shot(it, 'int-wait-it');
  ok(await a.locator('.bd button').count() === 100, 'ten by ten');
  for (let i = 0; i < 3; i++) await play();
  await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3500); await shot(a, '3d-int');
  const dock = await a.locator('.dock').boundingBox(); ok(dock.height <= 190, `the dock is low: ${dock.height}`);
  const still = async c => { let was = null; for (let i = 0; i < 40; i++) { const q = await a.evaluate(c => document.querySelector('#t3 canvas').propPoint(c), c); if (q && was && Math.hypot(q.x - was.x, q.y - was.y) < 1.5) return q; was = q; await a.waitForTimeout(300); } return was; };
  const finger = async c => { const q = await still(c); await a.touchscreen.tap(q.x, q.y); await a.waitForTimeout(350); };
  // the first phone plays the rest: with three, it may be the one waiting at first
  if (!(await table_(a)).st.sides.flat().includes(ids[0])) { await play(); const m = await mover(); await tap(a, 'view'); await tap(m, 'askgive'); await tap(m, 'give'); await same(); await tap(a, 'begin'); await same(); await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); }
  const side = (await table_(a)).st.sides[0].includes(ids[0]) ? 0 : 1, at = c => (side ? 99 - c : c);
  const mine = list => list.map(([x, y, p]) => (side ? [9 - x, 9 - y, p === p.toLowerCase() ? (p === 'w' ? 'b' : 'w') : (p === 'W' ? 'B' : 'W')] : [x, y, p]));
  await position(mine([[4, 7, 'w'], [5, 6, 'b'], [5, 4, 'b'], [1, 8, 'W'], [0, 1, 'b'], [9, 8, 'w']]), side); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3500);
  await shot(a, '3d-must'); await finger(at(74)); await shot(a, '3d-chosen');
  const t = await table_(a), path = await a.evaluate(async () => { const G = await import('./game.js'), st = JSON.parse(localStorage['dama.game']).table.st; return G.legal(st.b, st.side, 1).moves[0].path; });
  for (const c of path) { if ((await table_(a)).rev !== t.rev) break; await finger(c); }
  ok(await until(async () => (await table_(a)).rev !== t.rev, 4000), 'a capture tapped on the 3D board'); await a.waitForTimeout(400); await shot(a, '3d-jump'); await a.waitForTimeout(1500); await shot(a, '3d-after');
  await position(mine([[0, 9, 'W'], [3, 6, 'b']]), side); await a.waitForTimeout(1500);
  await finger(at(90)); await finger(at(45));
  ok(await until(async () => (await table_(a)).st.ph === 'over'), 'the last piece is taken'); await a.waitForTimeout(3000); await shot(a, '3d-over');
  await tap(a, 'view'); await a.locator('.result').waitFor(); await shot(a, 'int-over', true); await shot(it, 'int-over-it');
  const was = (await table_(a)).st.queue[0]; await tap(a, 'begin'); ok(await until(async () => (await table_(a)).st.ph === 'play' && (await table_(a)).st.sides.flat().includes(was)), 'the one waiting comes in');
  await close();
}
const what = process.argv.slice(2);
if (!what.length || what.includes('flat')) await flat().catch(async e => { ok(false, e.stack.slice(0, 1500)); });
if (!what.length || what.includes('3d')) await three().catch(e => ok(false, e.stack.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
