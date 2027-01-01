// Tressette and maraffone on real screens: four phones play a hand of maraffone, then two play tressette and draw, one of them in 3D.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
// node test/table/tricks.browser.mjs [maraffone] [tressette]
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });

const C = await import('../../docs/party/core.js'), G = await import('../../docs/table/tricks.js');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click();
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/tricks-${n}.png` });
const state = (p, game) => p.evaluate(g => JSON.parse(localStorage[`${g}.game`]), game);
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
async function table(game, n, goal, langs) {
  const a = await phone(langs[0]); await a.goto(`http://localhost:8080/${game}/`); await a.fill('#me', NAMES[0]); await a.selectOption('#o-goal', String(goal));
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (let i = 1; i < n; i++) { const p = await phone(langs[i] || 'en'); await p.goto(link); await p.fill('#me', NAMES[i]); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(k => k === n)), `${game}: ${n} phones are seated`); await tap(a, 'begin');
  const T = { ps, game, table: async p => (await state(p || a, game)).table };
  ok(await until(async () => (await Promise.all(ps.map(T.table))).every(t => t.st)), `${game}: the deal reaches every phone`);
  T.ids = await Promise.all(ps.map(async p => (await state(p, game)).me));
  T.same = (list, rev) => until(async () => (await Promise.all(list.map(T.table))).every(t => t.rev === rev));
  T.turn = async () => { const t = await T.table(), p = ps[T.ids.indexOf(t.st.turn)]; await T.same([p], t.rev); await p.waitForTimeout(400); return [p, t.st]; };
  T.hand = async p => { const s = await state(p, game); return G.handOf({ ...s, table: s.table }, s.me); };
  return T;
}
const arrived = async (T, rev, p) => { if (!await until(async () => (await T.table()).rev !== rev, 5000)) { await shot(p, 'stuck'); throw Error(`${T.game}: the move did not arrive`); } };
/** One move by whoever has the turn, on their own phone, with the buttons they see. */
async function move(T) {
  const [p, st] = await T.turn(), rev = (await T.table(p)).rev;
  if (st.ph === 'suit') await p.locator('#actions [data-do=suit]').nth(1).click();
  else {
    const hand = await T.hand(p), i = hand.findIndex((c, k) => G.fits(st, hand, k));
    if (await p.locator('#t3').count()) for (let y = 610; y > 450 && (await T.table(p)).rev === rev; y -= 35) for (let x = 45; x < 370 && (await T.table(p)).rev === rev; x += 25) { await p.mouse.click(x, y); await p.waitForTimeout(150); } // in 3D the card itself is tapped
    else await p.locator(`#actions [data-do=play][data-arg="${i}"]`).click();
  }
  await arrived(T, rev, p);
}
async function finishHand(T, each) {
  for (let i = 0; i < 90; i++) { const t = await T.table(); if (t.st.ph === 'over') break; await move(T); await each?.(i); }
  await T.same(T.ps, (await T.table()).rev);
}
const close = T => Promise.all(T.ps.map(p => p.context().close()));
async function maraffone() {
  const T = await table('maraffone', 4, 21, ['en', 'check', 'it', 'en']), { ps } = T, a = ps[0];
  let [p, st] = await T.turn(); const other = ps[(T.ids.indexOf(st.turn) + 1) % 4];
  ok(st.ph === 'suit' && await p.locator('#actions [data-do=suit]').count() === 4 && await p.locator('#actions .deck button').count() === 10, 'four suits to choose from, with the hand in sight');
  ok((await other.locator('#head h1').innerText()).length > 0 && await other.locator('[data-do=suit]').count() === 0, 'the others see who chooses');
  await shot(p, 'suit'); await shot(ps[2], 'suit-it'); await move(T);
  await T.same(ps, (await T.table()).rev);
  ok(await until(async () => (await Promise.all(ps.map(q => q.locator('.trump').count()))).every(k => k === 1)), 'the briscola is on every phone');
  [p, st] = await T.turn();
  ok(await p.locator('#actions [data-do=sig]').count() === 3, 'whoever leads may say something');
  const hand = await T.hand(p), alone = k => G.honest(hand, k, 'volo'), not = hand.findIndex((c, k) => !alone(k));
  await p.locator('[data-do=sig][data-arg=volo]').click(); await p.locator(`#actions [data-do=play][data-arg="${not}"]`).click(); await p.waitForTimeout(300);
  ok((await T.table(p)).st.trick.length === 0 && (await p.locator('#toast.on').count()) === 1, 'a false volo is not said and the card stays'); await shot(p, 'volo-no');
  await p.locator('[data-do=sig][data-arg=volo]').click(); await p.waitForTimeout(100); await p.locator('[data-do=sig][data-arg=busso]').click(); await p.waitForTimeout(3600); await shot(p, 'signal');
  let rev = (await T.table(p)).rev; await p.locator(`#actions [data-do=play][data-arg="${not}"]`).click(); await arrived(T, rev, p); await T.same(ps, (await T.table(p)).rev); await a.waitForTimeout(500);
  ok((await Promise.all(ps.map(q => q.locator('.trick .sig').count()))).every(k => k === 1), 'everybody sees the signal'); ok(await p.locator('[data-do=sig]').count() === 0, 'and the buttons are gone');
  [p, st] = await T.turn(); const h2 = await T.hand(p), no = h2.findIndex((c, k) => !G.fits(st, h2, k));
  if (no >= 0) { await p.locator(`#actions [data-do=play][data-arg="${no}"]`).click(); await p.waitForTimeout(300); ok((await T.table(p)).st.trick.length === 1 && (await p.locator('#toast.on').count()) === 1, 'a card of another suit cannot be played'); await shot(p, 'follow'); }
  await move(T); await move(T); await a.waitForTimeout(500); await shot(ps[2], 'three-it'); await move(T); await T.same(ps, (await T.table()).rev); await a.waitForTimeout(500);
  ok((await Promise.all(ps.map(q => q.locator('.played .win').count()))).every(k => k === 1), 'every phone sees the finished trick');
  await shot(a, 'took'); await shot(ps[2], 'took-it'); ok((await Promise.all(ps.map(wide))).every(w => w <= 0), 'nothing sticks out sideways');
  await finishHand(T, async i => { if (i === 12) { await a.waitForTimeout(500); await shot(a, 'middle'); } });
  await a.waitForTimeout(800); st = (await T.table()).st;
  ok(st.ph === 'over' && (await Promise.all(ps.map(q => q.locator('.scores thead th').count()))).every(k => k === 2), 'the hand ends with a score for the two teams');
  await shot(a, 'over'); await shot(ps[2], 'over-it');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(300); ok((await a.locator('#rec li').count()) > 10, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(ps[1], 'menu'); await tap(ps[1], 'record'); await ps[1].waitForTimeout(300); await tap(ps[1], 'close');
  await a.waitForTimeout(400); await tap(a, st.win ? 'finish' : 'begin'); ok(await until(async () => (await Promise.all(ps.map(T.table))).every(t => (st.win ? t.ended : t.st.r === 2))), st.win ? 'the final score on every phone' : 'the next hand');
  await close(T);
}
async function tressette() {
  const T = await table('tressette', 2, 11, ['en', 'check']), { ps } = T, a = ps[0];
  await move(T); await move(T); await T.same(ps, (await T.table()).rev); await a.waitForTimeout(500);
  let st = (await T.table()).st;
  ok(st.drew?.length === 2 && (await Promise.all(ps.map(p => p.locator('.drew figure').count()))).every(k => k === 2), 'both phones see the two cards drawn'); ok(st.n === 18, '18 cards left');
  await shot(a, 'drew'); await shot(ps[1], 'drew-b');
  const [p] = await T.turn(); await tap(p, 'menu'); await tap(p, 'view'); await p.locator('#t3 canvas').waitFor(); await p.waitForTimeout(3500); await shot(p, '3d-hand');
  await move(T); await p.waitForTimeout(1500); ok((await T.table(p)).st.trick.length === 1, 'a tap on a card in 3D plays it'); await shot(p, '3d-one');
  await T.same(ps, (await T.table(p)).rev); await move(T); await p.waitForTimeout(2500); await shot(p, '3d-drew');
  for (let i = 0; i < 6; i++) await move(T); await p.waitForTimeout(2000); await shot(p, '3d-middle'); await p.locator('.hud [data-do=view]').click(); // back to 2D for the rest, which is quicker
  await finishHand(T); await p.waitForTimeout(600); st = (await T.table()).st;
  ok(st.ph === 'over' && st.n === 0, `the whole pack is played (${st.ph}, ${st.n} left, drew ${st.drew?.length || 0})`); await shot(p, 'two-over'); await shot(a, 'two-over-a');
  await close(T);
}
/** Two games called out, one right and one wrong, then a cappotto: the tables are arranged so that it happens soon. */
async function callout() {
  for (const right of what.includes('right') ? [1] : [1, 0]) {
    const T = await table('tressette', 2, 11, ['check', 'it']), { ps } = T, a = ps[0]; let n = 0, mine;
    for (;;) { // right: wait for enough points; wrong: call as soon as the button is there
      const on = await T.table(); if (on.st.ph === 'over') { if (on.st.win) break; await T.same(ps, on.rev); await tap(a, 'begin'); await until(async () => (await T.table()).st.ph === 'play'); continue; }
      const [p] = await T.turn(), s = await state(p, 'tressette'), st = s.table.st; await p.waitForTimeout(200);
      const got = JSON.parse(JSON.stringify(C.peek(s, st.pts) || {})), now = Math.floor((got[st.turn] || 0) / 3) + st.decl.filter(d => d[0] === st.turn).reduce((k, d) => k + d[3], 0), there = await p.locator('#actions [data-do=callout]').count();
      if (there !== (G.canClaim(s) ? 1 : 0)) ok(false, 'the button is there only when it can be true');
      if (there && (right ? now >= 11 : now < 11)) { mine = p; await p.locator('#actions [data-do=callout]').click(); await p.waitForTimeout(300); await shot(p, `call-${right}`); await tap(p, 'claim'); break; }
      await move(T); if (++n > 110) break;
    }
    if (!mine) { console.log('     nobody could call this time'); await close(T); continue; }
    ok(await until(async () => (await Promise.all(ps.map(T.table))).every(t => t.st.ph === 'over' && t.st.res.claim?.[1] === right)), `calling out ${right ? 'rightly' : 'wrongly'} ends the game on both phones`);
    await a.waitForTimeout(500); const t = await T.table(); ok((t.st.win[0] === t.st.res.claim[0]) === !!right, right ? 'the caller wins' : 'the other wins'); await shot(a, `called-${right}`); await shot(ps[1], `called-${right}-it`);
    await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(300); await tap(a, 'close'); await a.waitForTimeout(300); await tap(a, 'finish'); await a.waitForTimeout(600); await shot(a, `final-${right}`); await close(T);
  }
}
const what = process.argv.slice(2);
if (!what.length || what.includes('maraffone')) await maraffone().catch(e => ok(false, e.message.slice(0, 1500)));
if (!what.length || what.includes('tressette')) await tressette().catch(e => ok(false, e.message.slice(0, 1500)));
if (!what.length || what.includes('callout') || what.includes('right')) await callout().catch(e => ok(false, e.message.slice(0, 1500)));
for (const m of missing) if (!/qq|\d|^Italiano$|^[A-Z0-9]{6}$/.test(m)) console.log('MISSING ' + m);
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
