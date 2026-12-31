// Battleship on three phones: placing by touch, firing, undo, somebody leaving, the round end and the sea in 3D.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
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
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/battleship-${n}.png`, fullPage: full });
const state = p => p.evaluate(() => JSON.parse(localStorage['battleship.game']));
const table_ = async p => (await state(p)).table;
let ps = [], ids = [];
const same = () => until(async () => { const r = (await Promise.all(ps.map(table_))).map(t => t.rev); return r.every(x => x === r[0]); });
const phoneOf = id => ps[ids.indexOf(id)];
/** One shot by whoever has the turn, with the buttons they see. */
async function fire(cell) {
  await same(); const t = await table_(ps[0]), p = phoneOf(t.st.turn);
  const open_ = p.locator('.sea.enemy button.c:enabled'); await (cell == null ? open_.first() : p.locator(`.sea.enemy [data-arg="${cell}"]:enabled`)).click(); await tap(p, 'fire');
  if (!await until(async () => (await table_(ps[0])).rev !== t.rev, 6000)) throw Error('the shot did not arrive');
  return p;
}
/** The cells of the ships of one player, worked out on a phone. */
const cellsOf = (p, who) => p.evaluate(async who => { const G = await import('./game.js'), s = JSON.parse(localStorage['battleship.game']); return G.sea(s, s.table.st, who).ships.flatMap(q => q.cells); }, who);
async function setup(n, opts, langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/battleship/'); await a.fill('#me', NAMES[0]);
  for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v));
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, name] of NAMES.slice(1, n).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(c => c === n));
  ids = await Promise.all(ps.map(async p => (await state(p)).me)); await tap(a, 'begin'); await Promise.all(ps.map(p => p.locator('#plan').waitFor()));
}
const boat = p => p.evaluate(() => [...document.querySelectorAll('#plan .c')].map((e, i) => (e.classList.contains('ship') ? i : -1)).filter(i => i >= 0).join());
async function flat() {
  await setup(3, {}, ['check', 'check', 'it']); const [a, z, it] = ps;
  await shot(a, 'place');
  const size = await a.locator('#plan .c').first().boundingBox(); ok(size.width >= 32, `cells are ${size.width.toFixed(1)} px wide`);
  await tap(a, 'shuffle'); const first = await boat(a), cells = first.split(',').map(Number);
  await a.locator(`#plan [data-p="${cells[0]}"]`).tap(); await a.waitForTimeout(150); const turned = await boat(a);
  ok(turned !== first || /turn/.test(await a.locator('#toast').textContent()), 'a tap turns a ship');
  // drag a ship with a finger to another place
  const cdp = await a.context().newCDPSession(a), mid = async c => { const r = await a.locator(`#plan [data-p="${c}"]`).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  let moved = false;
  for (let tries = 0; tries < 12 && !moved; tries++) {
    const now = await boat(a), from = +now.split(',')[0], free = Array.from({ length: 100 }, (_, i) => i).filter(i => !now.split(',').map(Number).includes(i)), to = free[(tries * 23 + 55) % free.length];
    await a.locator(`#plan [data-p="${from}"]`).scrollIntoViewIfNeeded(); const s = await mid(from), e = await mid(to);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [s] });
    for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: s.x + (e.x - s.x) * k / 6, y: s.y + (e.y - s.y) * k / 6 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await a.waitForTimeout(150); moved = await boat(a) !== now;
  }
  ok(moved && (await boat(a)).split(',').length === 17, 'dragging moves a ship'); await shot(a, 'place2');
  const mine = (await boat(a)).split(',').map(Number).sort((x, y) => x - y);
  await tap(a, 'ready'); await tap(z, 'ready'); ok(await until(async () => (await a.locator('#actions').textContent()).includes('2 of 3')), 'two of three are ready'); await shot(a, 'waiting');
  await tap(z, 'unready'); await tap(z, 'ready'); await tap(it, 'ready');
  ok(await until(async () => (await table_(a)).st.ph === 'battle'), 'the battle starts when all are ready');
  ok(JSON.stringify((await cellsOf(a, ids[0])).sort((x, y) => x - y)) === JSON.stringify(mine), 'the fleet on the table is the one placed');
  await same();
  { const t = await table_(a), p = phoneOf(t.st.turn); await p.locator('.sea.enemy').waitFor(); await p.locator('.sea.enemy button.c:enabled').nth(33).click(); await p.waitForTimeout(150); await shot(p, 'aim'); await shot(p, 'aim-full', true);
    ok(await p.locator('.names button').count() === 2, 'with three players one chooses the sea'); }
  // a shot, then undo
  const before = (await table_(a)).st, p = await fire(); await p.waitForTimeout(400); await shot(p, 'fired'); await p.locator('[data-do=undo]').click();
  ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => JSON.stringify(t.st) === JSON.stringify(before))), 'undo takes the shot back on every phone');
  // sink the second player's ships
  const target = ids[1]; let cellsB = await cellsOf(a, target), mineShot = false;
  for (let i = 0; i < 60 && (await table_(a)).st.ph === 'battle'; i++) {
    await same(); const st = (await table_(a)).st, q = phoneOf(st.turn), me = st.turn;
    if (me !== target) {
      const c = cellsB.find(c => !(parseInt(st.shots[target][c >> 2], 16) & (1 << (c & 3))));
      if (c != null) { if (await q.locator(`.names [data-arg="${target}"][aria-pressed=false]`).count()) await tap(q, 'sea', target); await fire(c); }
      else { mineShot = true; await fire(); }
    } else await fire();
    if (i === 12) { await ps[0].waitForTimeout(400); await shot(it, 'battle', true); await shot(a, 'battle-full', true); }
    const bits = (await table_(a)).st.shots[target]; if (cellsB.every(c => parseInt(bits[c >> 2], 16) & (1 << (c & 3)))) break;
  }
  await same(); await a.waitForTimeout(400); ok((await table_(a)).st.ph === 'battle' && await z.locator('li.pl.me.out').count() === 1, 'a sunk player is out'); await shot(z, 'sunk', true);
  // the third one leaves: the round ends at once
  await tap(it, 'menu'); await tap(it, 'askleave'); await tap(it, 'leave'); ps.pop(); ids.pop();
  ok(await until(async () => (await table_(a)).st.ph === 'over'), 'a player who leaves does not stop the round'); await same(); await a.waitForTimeout(400);
  const t = await table_(a); ok(t.st.won === ids[0] && t.score[ids[0]] === 1, 'the last fleet afloat gets the point');
  ok((await Promise.all(ps.map(p => p.locator('.all .sea').count()))).every(n => n === 3), 'all fleets are shown on every phone'); await shot(a, 'over', true); await shot(z, 'over2');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 5, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(a, 'begin'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#plan').count()))).every(Boolean)), 'next round: place again');
  await tap(a, 'ready'); await tap(a, 'force'); ok(await until(async () => (await table_(a)).st.ph === 'battle'), 'the leader starts without the others');
  await Promise.all(ps.map(p => p.context().close()));
}
async function three() {
  await setup(2, { size: 8, again: 0 }, ['check', 'en']); const [a, z] = ps;
  await tap(a, 'ready'); await tap(z, 'ready'); await until(async () => (await table_(a)).st.ph === 'battle');
  await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3500); await shot(a, '3d-start');
  const point = c => a.evaluate(c => document.querySelector('#t3 canvas').cellPoint(c), c);
  const turnOf = async () => (await table_(a)).st.turn;
  if (await turnOf() !== ids[0]) { await fire(0); await a.waitForTimeout(1800); await shot(a, '3d-incoming'); await a.waitForTimeout(3000); }
  // every cell can be tapped: the point in its middle picks exactly that cell
  let good = 0; const all = [0, 7, 27, 36, 56, 63];
  for (const c of all) { await a.waitForTimeout(120); const q = await point(c); if (!q) continue; await a.touchscreen.tap(q.x, q.y); if (await until(async () => (await a.locator('[data-do=fire]').textContent()) === `Fire at ${'ABCDEFGH'[c % 8]}${Math.floor(c / 8) + 1}`, 2500)) good++; }
  ok(good === all.length, `tapping the 3D sea picks the cell (${good} of ${all.length})`);
  const theirs = await cellsOf(a, ids[1]);
  // the camera may still be on its way: wait until the cell stays where it is
  const still = async c => { let was = null; for (let i = 0; i < 60; i++) { const q = await point(c); if (q && was && Math.hypot(q.x - was.x, q.y - was.y) < 1.5) return q; was = q; await a.waitForTimeout(500); } return was; };
  const fire3 = async c => { const q = await still(c); await a.touchscreen.tap(q.x, q.y); await a.waitForTimeout(500); await shot(a, '3d-mark'); await tap(a, 'fire'); };
  await fire3(theirs[0]); await a.waitForTimeout(350); await shot(a, '3d-shell'); await a.waitForTimeout(1100); await shot(a, '3d-hit');
  // the other phone misses, then the first ship goes down
  for (const c of theirs.slice(1, 5)) { await same(); if (await turnOf() === ids[1]) await fire(); await until(async () => await a.locator('[data-do=fire]').count() === 1); await a.waitForTimeout(3500); await fire3(c); }
  await a.waitForTimeout(2000); await shot(a, '3d-sunk');
  await same(); if (await turnOf() === ids[1]) { await fire(); await a.waitForTimeout(600); }
  for (let i = 0; i < 40 && (await table_(a)).st.ph === 'battle'; i++) { await same(); const st = (await table_(a)).st; if (st.turn === ids[1]) { await fire(); continue; }
    const c = theirs.find(c => !(parseInt(st.shots[ids[1]][c >> 2], 16) & (1 << (c & 3)))); await until(async () => await a.locator('[data-do=fire]').count() === 1); await a.waitForTimeout(3300); await fire3(c); }
  await a.waitForTimeout(3500); await shot(a, '3d-over'); ok((await table_(a)).st.ph === 'over', 'a whole round in 3D');
  await tap(a, 'view'); await a.locator('.all').waitFor(); ok(true, 'back to the normal view');
  await Promise.all(ps.map(p => p.context().close()));
}
const what = process.argv.slice(2);
if (!what.length || what.includes('flat')) await flat().catch(async e => { ok(false, e.stack.slice(0, 1500)); });
if (!what.length || what.includes('3d')) await three().catch(e => ok(false, e.stack.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
