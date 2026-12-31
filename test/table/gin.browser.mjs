// Gin rummy on three phones: the first card, drawing, undo, knocking with lay-offs, gin, winner stays, the 3D table.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await sleep(380); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/gin-${n}.png`, fullPage: full });
const state = p => p.evaluate(() => JSON.parse(localStorage['gin.game']));
const tbl = async p => (await state(p)).table;
let ps;
const same = () => until(async () => { const r = (await Promise.all(ps.map(tbl))).map(t => t.rev); return r.every(x => x === r[0]); });
const all = f => until(async () => (await Promise.all(ps.map(tbl))).every(f));
/** Put chosen cards on the table, through the leader's phone. */
async function rig(turn, hands, more) {
  await ps[0].evaluate(async ({ turn, hands, more }) => {
    const C = await import('/party/core.js'), s = JSON.parse(localStorage['gin.game']), t = s.table, st = t.st;
    for (const [id, h] of Object.entries(hands)) { st.hands[id] = C.hide(s, h); st.cnt[id] = h.length; }
    Object.assign(st, { ph: 'play', turn, tn: st.tn + 5, drawn: 0, took: -1, must: 0, lim: 10, ev: null }, more); t.past = []; t.rev += 10000; localStorage['gin.game'] = JSON.stringify(s);
  }, { turn, hands, more });
  await ps[0].reload(); ok(await same(), 'the chosen cards reach every phone');
}
const fits = async (p, what) => { const r = await p.evaluate(() => { const bar = document.querySelector('.bar').getBoundingClientRect(); const c = [...document.querySelectorAll('.hand button')].map(e => e.getBoundingClientRect()); return { bottom: bar.bottom, top: bar.top, rows: new Set(c.map(r => Math.round(r.top / 20))).size, w: Math.min(...c.map(r => r.width)) }; }); ok(r.bottom <= 781 && r.w >= 44 && r.top > 150, `${what}: bar ${r.top.toFixed(0)}-${r.bottom.toFixed(0)}, cards ${r.w.toFixed(0)}px`); };
const K = (r, s = 0) => ({ A: 12, J: 9, Q: 10, K: 11 }[r] ?? r - 2) * 4 + s;
const MINE = [K('A'), K(2), K(3), K(5, 1), K(6, 1), K(7, 1), K(9, 0), K(9, 1), K(9, 2), K('K', 3)];
const LAYER = [K(4), K(9, 3), K(2, 3), K(3, 3), K(4, 3), K('Q', 0), K('J', 1), K(8, 2), K(6, 3), K(10, 2)];
const OTHER = [K(2, 2), K(3, 2), K(4, 2), K(8, 3), K(9, 3), K(10, 3), K('J', 1), K('Q', 1), K('K', 1), K(5, 0)];

async function main() {
  const a = await phone('check'); await a.goto('http://localhost:8080/gin/'); await a.fill('#me', NAMES[0]); await shot(a, 'home', true);
  await a.selectOption('#o-goal', '200'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, lang] of ['it', 'en'].entries()) { const p = await phone(lang); await p.goto(link); await p.fill('#me', NAMES[i + 1]); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 3)); await tap(a, 'begin');
  ok(await all(t => t.st?.ph === 'first'), 'the cards are dealt on every phone');
  const ids = await Promise.all(ps.map(async p => (await state(p)).me)), of = id => ps[ids.indexOf(id)];
  await sleep(600);
  for (const [i, p] of ps.entries()) await shot(p, `deal${i}`);
  // Everybody passes, then the first player draws.
  const first = (await tbl(a)).st.turn;
  for (let i = 0; i < 3; i++) { const t = await tbl(a), p = of(t.st.turn); await until(async () => await p.locator('[data-do=pass]').count()); if (!i) await shot(p, 'first'); await tap(p, 'pass'); await until(async () => (await tbl(a)).rev !== t.rev); await same(); }
  const p = of(first); await until(async () => await p.locator('[data-do=draw]').count()); ok(await p.locator('.piles button:disabled').count() === 1, 'after all pass the discard cannot be taken');
  await fits(p, 'ten cards'); await tap(p, 'draw'); ok(await all(t => t.st.drawn === 1 && t.st.cnt[first] === 11), 'a card from the stock'); await sleep(300); await fits(p, 'eleven cards'); await shot(p, 'drawn');
  await sleep(400); await p.locator('[data-do=undo]').click(); ok(await all(t => t.st.drawn === 0 && t.st.cnt[first] === 10), 'undo gives the card back'); await tap(p, 'draw'); await same();
  if (!await p.locator('.hand button[aria-pressed=true]').count()) await tap(p, 'pick', await p.locator('[data-do=pick]').first().getAttribute('data-arg')); await tap(p, 'drop'); ok(await all(t => t.st.turn !== first), 'the turn passes');

  // Bea (Italian) knocks; the knock is suggested by itself.
  const [anna, bea, carlo] = ids, q = ps[1];
  await rig(bea, { [anna]: LAYER, [bea]: MINE, [carlo]: OTHER }, { pile: [K('A', 3)] });
  await until(async () => await q.locator('[data-do=take]').count()); await tap(q, 'take'); await sleep(500); await fits(q, 'knock'); await shot(q, 'knock');
  const offer = await q.locator('.acts').textContent().catch(() => 'none'); ok(/(Bussa con|Knock with) \d/.test(offer), 'the best discard is chosen and knocking offered: ' + offer);
  await tap(q, 'sortby'); await sleep(150); await tap(q, 'sortby'); await sleep(150); await shot(q, 'sorted'); await tap(q, 'sortby');
  await tap(q, 'knock'); ok(await all(t => t.st.ph === 'over' && t.st.res[anna].o.length === 2), 'knock: lay-offs on every phone'); await sleep(700);
  for (const [i, x] of ps.entries()) await shot(x, `over${i}`, true);
  await tap(a, 'begin'); ok(await all(t => t.st.n === 2 && t.st.ph === 'first'), 'next hand');

  // 3D: tap a card, then gin.
  await rig(anna, { [anna]: [...MINE.slice(0, 10), K('A', 3)], [bea]: LAYER, [carlo]: OTHER }, { drawn: 1, pile: [K('J', 3)] });
  await sleep(600); await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await sleep(4500); await shot(a, '3d');
  ok((await a.locator('.dock').boundingBox()).height <= 200, `dock ${(await a.locator('.dock').boundingBox()).height} px`);
  let hit = false; const before = await a.locator('.dock [data-do=drop]').isEnabled();
  for (let y = 620; y > 300 && !hit; y -= 15) for (let x = 90; x <= 300 && !hit; x += 70) { await a.mouse.click(x, y); await sleep(150); hit = (await a.locator('.dock [data-do=drop]').isEnabled()) !== before; }
  ok(hit, 'a 3D card can be tapped'); await sleep(500); await shot(a, '3d-picked');
  await a.locator('[data-do=view]').click(); await sleep(400);
  await rig(anna, { [anna]: [K('A'), K(2), K(3), K(4), K(5, 1), K(6, 1), K(7, 1), K(9, 0), K(9, 1), K(9, 2), K('K', 3)] }, { drawn: 1 });
  await until(async () => await a.locator('[data-do=knock]').count()); await shot(a, 'gin'); await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await sleep(2500); await tap(a, 'knock');
  ok(await all(t => t.st.ph === 'over' && t.st.kind === 1), 'gin'); await sleep(2500); await shot(a, '3d-over'); await a.locator('[data-do=view]').click(); await sleep(400); await shot(a, 'gin-over', true);

  // Winner stays: two play, the third waits and sees no hidden card. Then the game is won.
  await tap(a, 'menu'); await tap(a, 'options'); await a.selectOption('#o-crowd', '1'); await a.selectOption('#o-goal', '50'); await tap(a, 'saveopts'); await same(); await tap(a, 'begin');
  ok(await all(t => t.st.n === 3 && t.st.order.length === 2 && t.st.queue.length === 1), 'two play, one waits');
  const t = await tbl(a), waiting = of(t.st.queue[0]); await sleep(600); ok(await waiting.locator('.hand').count() === 0, 'no cards for the one who waits'); await shot(waiting, 'waiting');
  const [x, y] = t.st.order; await rig(x, { [x]: [K('A'), K(2), K(3), K(4), K(5, 1), K(6, 1), K(7, 1), K(9, 0), K(9, 1), K(9, 2), K('K', 3)], [y]: OTHER }, { drawn: 1 });
  const w = of(x); await until(async () => await w.locator('[data-do=knock]').count()); await tap(w, 'knock'); ok(await all(t => t.st.win?.length === 1), 'the goal is reached'); await sleep(600); await shot(a, 'won');
  await tap(a, 'menu'); await tap(a, 'record'); await sleep(400); ok((await a.locator('#rec li').count()) > 2, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(a, 'menu'); await tap(a, 'rules'); await sleep(300); await shot(a, 'rules'); await tap(a, 'close');
  await tap(a, 'finish'); await sleep(800); await shot(a, 'final'); await q.reload(); await sleep(1200); await shot(q, 'final-it');
}
await main().catch(e => ok(false, e.message.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
