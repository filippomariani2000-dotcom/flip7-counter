// Ripalta on three phones and a watcher: joining, every kind of picker by tapping, undo, reload, leaving, a new leader, the end,
// a new game, moving the table and a game alone. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// The watcher runs with lang=check and lists phrases without Italian; pictures go to /tmp/shots/ripalta-b-*.png
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 9000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq'], URL_ = 'http://localhost:8080/ripalta/';
async function phone(lang, name) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); if (!localStorage.getItem('lang')) localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(7000); p.on('pageerror', e => errs.push(`${name}: ${e.message}`));
  p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(`${name}: ${m.text()}`); }); return p;
}
const btn = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last();
const tap = async (p, act, arg) => { await sleep(370); await btn(p, act, arg).click(); };
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/ripalta-b-${n}.png`, fullPage: full });
const state = (p, k = 'ripalta') => p.evaluate(k => JSON.parse(localStorage[`${k}.game`]), k);
const tbl = async p => (await state(p)).table;
let ps = [], lead; // the phones seated at the table, and the leader's
const same = async what => ok(await until(async () => { const r = (await Promise.all(ps.map(tbl))).map(t => t.rev); return r.every(x => x === r[0]); }), `all phones agree: ${what}`);
const all = f => until(async () => (await Promise.all(ps.map(tbl))).every(f));
const narrow = async (p, what) => { const w = await p.evaluate(() => { const d = document.querySelector('#dlg[open]'); return Math.max(document.documentElement.scrollWidth - innerWidth, d ? d.scrollWidth - d.clientWidth : 0); }); if (w > 0) ok(false, `${what}: ${w}px wider than the phone`); };
/** Change the table by hand, through the leader's phone. patch: { st, p: { id: fields }, g: { id: guests } } */
async function rig(patch) {
  await lead.evaluate(async patch => {
    const C = await import('/party/core.js'), s = JSON.parse(localStorage['ripalta.game']), t = s.table, st = t.st;
    Object.assign(st, { at: {}, passed: [], gave: [], ev: null }, patch.st);
    for (const [id, v] of Object.entries(patch.p || {})) Object.assign(st.p[id], v);
    for (const [id, l] of Object.entries(patch.g || {})) { st.p[id].g = C.hide(s, l); st.p[id].gn = l.length; }
    t.past = []; t.rev += 10000; localStorage['ripalta.game'] = JSON.stringify(s);
  }, patch);
  await lead.reload(); await same('after a hand-set table');
}
/** One move by taps: open the place, make the choices, confirm; then every phone has it. */
async function move(p, place, choices, name) {
  const before = await tbl(p), me = (await state(p)).me;
  await tap(p, 'place', place); await p.locator('[data-do=unpick]').waitFor();
  for (const [act, arg] of choices) await tap(p, act, arg);
  await sleep(100); await narrow(p, name); await shot(p, name);
  const pv = await p.locator('.pv').innerText();
  if (!await p.locator('[data-do=confirm]:enabled').count()) { ok(false, `${name}: Confirm stays off, "${pv}"`); await tap(p, 'unpick'); return {}; }
  await tap(p, 'confirm');
  ok(await until(async () => (await tbl(p)).rev !== before.rev), `${name}: confirmed (${pv.split('\n')[0]})`);
  await same(name); const after = (await tbl(p)).st; return { was: before.st.p[me], is: after.p[me], before: before.st, after };
}
async function passTap(p) {
  const rev = (await tbl(p)).rev; await tap(p, 'pass');
  await until(async () => (await p.locator('#dlg[open] [data-do=passyes]').count()) || (await tbl(p)).rev !== rev, 2000);
  if (await p.locator('#dlg[open] [data-do=passyes]').count()) await tap(p, 'passyes');
  ok(await until(async () => (await tbl(p)).rev !== rev), 'passed'); await same('pass');
}
async function join(lang, name, link) { const p = await phone(lang, name); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players, .res, .strip').first().waitFor({ state: 'attached' }); return p; }

async function main() {
  const a = await phone('en', 'Anna'); lead = a; await a.goto(URL_); await a.fill('#me', NAMES[0]); await shot(a, 'home', true);
  await a.selectOption('#o-years', '4'); await a.click('form[data-form=create] button.btn:not([data-do])'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  const [bp, cp] = await Promise.all([join('it', NAMES[1], link), join('en', NAMES[2], link)]); ps.push(bp, cp);
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 3)), 'three in the lobby'); await tap(a, 'begin');
  ok(await all(t => t.st?.ph === 'play' && t.st.years === 4 && t.st.ids.length === 3), 'a game of 4 years starts on every phone'); await same('start');
  const [A, Be, Ca] = await Promise.all(ps.map(async p => (await state(p)).me)); await sleep(400);
  for (const [i, p] of ps.entries()) { await narrow(p, `start ${i}`); await shot(p, `start${i}`, true); }

  // Spring: two vines, a building, odd jobs with undo, and nobody acts out of turn.
  const order = [A, Be, Ca], rich = { c: 30 };
  await rig({ st: { season: 0, order, turn: A, row: { ...(await tbl(a)).st.row, v: [5, 1, 0, 7, 9] } }, p: { [A]: rich, [Be]: rich, [Ca]: rich } });
  let m = await move(a, 'plant', [['set', 'row:0'], ['set', 'plot:2'], ['set', 'row:1'], ['set', 'plot:0']], 'plant');
  ok(m.is?.vines[2] === 5 && m.is?.vines[0] === 1 && m.was.c - m.is.c === 8, 'two vines planted for one price');
  const rev = (await tbl(a)).rev; await tap(cp, 'place', 'jobs'); await sleep(300);
  ok(await cp.locator('#dlg[open]').count() === 1 && await cp.locator('[data-do=confirm], [data-do=pass]').count() === 0, 'not my turn: only a note, no confirm and no pass'); await shot(cp, 'not-turn'); await tap(cp, 'close');
  ok((await tbl(a)).rev === rev, 'nothing changed');
  m = await move(bp, 'build', [['set', 'b:press']], 'build-it'); ok(m.is?.b.includes('press'), 'the press is built');
  m = await move(cp, 'jobs', [], 'jobs'); ok(m.is?.c === 32, 'odd jobs: 2 coins');
  ok(await a.locator('#undo2 [data-do=undo]').count() === 1 && await bp.locator('#undo2 [data-do=undo]').count() === 0, 'undo for the mover and the leader only');
  await tap(cp, 'undo'); ok(await all(t => t.st.turn === Ca && t.st.p[Ca].c === 30), 'undo gives the coins and the turn back'); await same('undo');
  await move(cp, 'jobs', [], 'jobs-again');
  await tap(a, 'pass'); await a.locator('#dlg[open] [data-do=passyes]').waitFor(); await shot(a, 'pass-dialog'); await narrow(a, 'pass dialog'); await tap(a, 'passyes');
  ok(await all(t => t.st.passed.includes(A) && t.st.p[A].c === 23), 'pass with its dialog, 1 coin for the first'); await same('pass');

  // A fourth phone comes late and watches.
  const d = await join('check', NAMES[3], link); ps.push(d); await same('a late phone'); await sleep(300);
  ok(await d.locator('.res, [data-do=pass], [data-do=actfor]').count() === 0 && /watching/.test(await d.locator('#body').innerText()), 'the late phone watches'); await shot(d, 'watching', true); await narrow(d, 'watching');
  await tap(d, 'place', 'jobs'); await sleep(200); ok(await d.locator('[data-do=confirm]').count() === 0, 'and cannot act'); await tap(d, 'close');
  await tap(d, 'tab', 'players'); await tap(d, 'whose', A); await sleep(200); await shot(d, 'other-estate', true); await narrow(d, 'another estate'); await tap(d, 'tab', 'village');

  // Autumn: harvest, winery, a guest at the inn.
  const ripeVines = [12, 13, 5, 7, 9, -1, -1, -1, -1], fresh = { h: 5, c: 20, open: 1, vines: ripeVines, cut: [0, 0, 0] };
  await rig({ st: { season: 2, sky: 0, order, turn: A }, p: { [A]: fresh, [Be]: { h: 5, c: 20, crates: [{ v: 7, q: 4 }, { v: 9, q: 5 }, { v: 1, q: 3 }] }, [Ca]: { h: 5, c: 20 } }, g: { [Ca]: [21, 0] } });
  m = await move(a, 'harvest', [], 'harvest'); ok(m.is?.crates.length === 5, `both terraces harvested (${m.is?.crates.length} crates)`);
  m = await move(bp, 'ferment', [['wtype', 'r'], ['crate', '0'], ['crate', '0']], 'winery-it'); ok(m.is?.wines.length === 1 && m.is.wines[0].t === 'r' && m.is.crates.length === 1, 'red wine made');
  m = await move(cp, 'inn', [['set', 'g:21']], 'inn'); ok(m.is?.c === 22 && m.is.r - m.was.r === 1 && m.is.gn === 1, 'the baker: 2 coins and 1 renown');
  await tap(a, 'tab', 'estate'); await sleep(200); await shot(a, 'estate', true); await narrow(a, 'estate'); await tap(a, 'tab', 'village');
  await tap(bp, 'tab', 'estate'); await sleep(200); await shot(bp, 'estate-it', true); await narrow(bp, 'estate it'); await tap(bp, 'tab', 'village');

  // Winter: order board and pier.
  await rig({ st: { season: 3, order, turn: A, row: { ...(await tbl(a)).st.row, o: [8, 9, 10, 11, 12] } }, p: { [A]: { h: 5, orders: [0] }, [Be]: { h: 5, orders: [0, 1], wines: [{ t: 'w', q: 4, age: 0, seen: 0 }, { t: 'r', q: 3, age: 0, seen: 0 }] }, [Ca]: { h: 5 } } });
  m = await move(a, 'broker', [['set', 'o:0']], 'order-board'); ok(m.is?.orders.length === 2 && m.is.orders[1] === 8, 'an order taken');
  m = await move(bp, 'deliver', [], 'pier-it'); ok(m.is?.done.length === 2 && m.is.wines.length === 0, 'two orders delivered');

  // A reload keeps the seat.
  await cp.reload(); ok(await until(async () => (await cp.locator('.res').count()) && (await state(cp)).me === Ca), 'after a reload the phone is back in its seat'); await same('reload'); await shot(cp, 'reloaded');
  m = await move(cp, 'jobs', [], 'jobs-reloaded'); ok(m.is?.c === m.was?.c + 2, 'and plays');

  // Somebody leaves: the leader's phone plays for them.
  await tap(cp, 'menu'); await tap(cp, 'askleave'); await tap(cp, 'leave'); ps.splice(2, 1);
  ok(await until(async () => (await state(a)).players[Ca].left === 1), 'Carlo has left');
  const tn = (await tbl(a)).st.tn; await rig({ st: { turn: Ca }, p: { [Ca]: { h: 3 } } });
  ok(await until(async () => (await tbl(a)).st.tn > tn && (await tbl(a)).st.turn !== Ca), 'the leader’s phone plays for the one who left'); await same('played for somebody away');

  // Leader hands over.
  await tap(a, 'menu'); await tap(a, 'newleader'); await tap(a, 'nominate', Be); ok(await all(t => t.host === Be), 'Bea is the leader'); lead = bp; await same('new leader');
  if ((await tbl(bp)).st.turn === Be) await passTap(bp);
  const who = (await tbl(bp)).st.turn, before = (await tbl(bp)).st.tn;
  await tap(bp, 'actfor'); await shot(bp, 'actfor-it'); await tap(bp, 'autoplay'); ok(await all(t => t.st.tn > before), `the new leader plays for ${who === A ? 'Anna' : 'another'}`); await same('actfor');
  ok(await a.locator('[data-do=actfor]').count() === 0, 'the old leader cannot');

  // On to the last winter, then the last moves by hand.
  await bp.evaluate(async () => {
    const G = await import('/ripalta/game.js'), s = JSON.parse(localStorage['ripalta.game']);
    for (let i = 0; i < 400 && !(s.table.st.y === 4 && s.table.st.season === 3) && G.playing(s.table.st); i++) G.auto(s);
    localStorage['ripalta.game'] = JSON.stringify(s);
  });
  await bp.reload(); await same('the last winter'); ok((await tbl(a)).st.y === 4 && (await tbl(a)).st.season === 3, 'year 4, winter');
  for (let i = 0; i < 12 && (await tbl(a)).st.ph === 'play'; i++) {
    const t = (await tbl(a)).st.turn, p = t === A ? a : t === Be ? bp : null;
    if (p) await passTap(p); else { const rv = (await tbl(a)).rev; await until(async () => (await tbl(a)).rev !== rv); await same('the leader plays for Carlo'); }
  }
  ok(await all(t => t.st.ph === 'over'), 'the game is over'); await same('the end'); await sleep(500);
  for (const [i, p] of ps.entries()) { await shot(p, `end${i}`, true); await narrow(p, `end ${i}`); ok(await p.locator('table.end').count() > 0, `end screen on phone ${i}`); }
  await tap(bp, 'finish'); ok(await all(t => t.ended === 1), 'final score'); await same('final'); await sleep(500);
  for (const [i, p] of ps.entries()) {
    ok((await p.locator('#won').innerText()).length > 3 && await p.locator('#table tbody tr').count() === 3, `final score on phone ${i}: ${await p.locator('#won').innerText()}`); await shot(p, `final${i}`, true); await narrow(p, `final ${i}`);
    await tap(p, 'menu'); await tap(p, 'record'); await p.locator('#rec li').first().waitFor(); ok(await p.locator('#rec li').count() > 10, `record on phone ${i}`); await shot(p, `record${i}`); await narrow(p, `record ${i}`); await tap(p, 'close');
    await tap(p, 'menu'); await tap(p, 'rules'); await sleep(200); ok((await p.locator('#dlg').innerText()).length > 1500, `rules on phone ${i}`); await shot(p, `rules${i}`); await narrow(p, `rules ${i}`); await tap(p, 'close');
  }

  await tap(bp, 'askagain'); await tap(bp, 'again'); ok(await all(t => !t.ended && !t.st), 'new game: back to the lobby'); await same('again');
  await tap(bp, 'begin'); ok(await all(t => t.st?.ph === 'play' && t.st.y === 1 && t.st.ids.length === 3), 'the same players (and the watcher) play again'); await same('second game'); await sleep(300); await shot(d, 'second-game');

  // Move the table to another game and back.
  const at = (p, g) => until(async () => p.url().includes(`/${g}/`) && (await state(p, g)).table?.id === 'table', 15000);
  await tap(bp, 'menu'); await tap(bp, 'newgame'); await shot(bp, 'move'); await tap(bp, 'hop', 'dice');
  // The leader arrives first and opens the table of the other game; the others follow into it.
  await bp.locator('form[data-form=create] button.btn:not([data-do])').click(); await bp.locator('#players').waitFor({ state: 'attached' });
  ok((await Promise.all(ps.map(p => at(p, 'dice')))).every(Boolean), 'everybody moves to Dice');
  await until(async () => (await bp.locator('[data-do=menu]').count())); await sleep(1200); await tap(bp, 'menu'); await tap(bp, 'newgame');
  ok(await bp.locator('[data-do=hop][data-arg=ripalta]').count() === 1, 'Dice offers Ripalta'); await tap(bp, 'hop', 'ripalta');
  ok((await Promise.all(ps.map(p => at(p, 'ripalta')))).every(Boolean), 'and everybody comes back'); await same('back in Ripalta');

  // Alone, on one phone.
  const s = await phone('it', 'solo'); await s.goto(URL_); await s.fill('#me', 'Soloqq'); await s.selectOption('#o-years', '4'); await s.click('form[data-form=create] button.btn:not([data-do])'); await s.locator('.qr svg').waitFor(); await tap(s, 'close'); await tap(s, 'begin');
  ok(await until(async () => (await tbl(s)).st?.ids.length === 1 && (await tbl(s)).st.cousins), 'a game alone starts'); ps = [s]; await sleep(400); await shot(s, 'solo', true); await narrow(s, 'solo');
  m = await move(s, 'jobs', [], 'solo-jobs'); ok(m.is?.c === m.was?.c + 2, 'and a move is made');
  await s.evaluate(async () => { const G = await import('/ripalta/game.js'), x = JSON.parse(localStorage['ripalta.game']); for (let i = 0; i < 400 && G.playing(x.table.st); i++) G.auto(x); localStorage['ripalta.game'] = JSON.stringify(x); });
  await s.reload(); ok(await until(async () => await s.locator('.medal').count()), 'alone: the end shows a medal line'); await shot(s, 'solo-end', true); await narrow(s, 'solo end');
}
await main().catch(e => ok(false, e.message.slice(0, 900)));
for (const m of missing) console.log('MISSING ' + m.replace(/(Anna|Bea|Carlo|Dino|Solo)qq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
