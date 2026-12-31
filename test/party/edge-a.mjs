// Edge cases of Ride the Bus, Horse race and Most likely to. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// node test/party/edge-a.mjs [rules|flat|3d|live…] ; tables are made here with the real rules and put into the phones.
import { createRequire } from 'node:module';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
import * as C from '../../docs/party/core.js';
const G = Object.fromEntries(await Promise.all(['bus', 'horses', 'likely'].map(async g => [g, await import(`../../docs/${g}/game.js`)])));
const errs = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const id = i => 'abcdefghijklmnopqrstuvwxyz'[i].repeat(8), LONG = i => 'WMWMWMWMWMWMW'.slice(0, 13) + 'ABCDEFGHIJKLMNOPQRST'[i];
/** A table with n players in a room of its own; as(i) makes a phone's state the one of player i. */
function make(game, n, opts = {}, name = LONG) {
  const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[C.rand(24)]).join(''), s = C.newState(code); s.table = C.newTable(G[game].OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), name(i), 'dev' + i, 1000 + i); s.me = id(0); C.claim(s); return s;
}
const as = (s, i) => { s.me = id(i); return s; }, go = (s, i) => { const me = s.me; as(s, i); C.leave(s, 'dev' + i); s.me = me; };
const vote = (s, i, v) => { const me = s.me; as(s, i); C.put(s, v, 'dev' + i); s.me = me; };
const step = { // plays a game on up to a moment
  bus(s, to) { const g = G.bus; g.start(s); let n = 0; while (to !== 'guess' ? s.table.st.ph === 'guess' : n++ < s.table.st.order.length * 3) g.guess(s, g.CHOICES[s.table.st.q][C.rand(2)]); if (to === 'guess' || to === 'pyramid0') return s; for (let i = 0; i < 10; i++) g.flip(s); if (to === 'pyramid') return s; g.board(s); return s; },
  horses(s, to, draws = 12) { const g = G.horses; g.start(s); C.seats(s).forEach((p, i) => vote(s, i, { h: i % 4, n: 1 + i % 10 })); if (to === 'bet') return s; g.go(s); while (s.table.st.ph === 'race' && (to === 'over' || draws-- > 0)) g.step(s); return s; },
  likely(s, to) { const g = G.likely; g.start(s); C.seats(s).forEach((p, i, a) => vote(s, i, a[i % Math.min(a.length, 7)].id)); if (to === 'show') g.show(s); return s; },
};

/* ---------- a browser ---------- */
let b; const phones = [];
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
async function phone(game, s, i, { w = 360, h = 640, in3d = false } = {}) {
  if (!b) { const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'); b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); }
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(([g, st, dev, d3]) => { if (sessionStorage.in) return; sessionStorage.in = 1; localStorage['chips.relays'] = '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'; localStorage[g + '.game'] = st; localStorage[g + '.dev'] = JSON.stringify(dev); localStorage[g + '.view3d'] = JSON.stringify(d3); },
    [game, JSON.stringify({ ...s, me: i == null ? null : id(i), t: Date.now() }), 'dev' + i, in3d]);
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  await p.goto(`http://localhost:8080/${game}/#${s.code}`); await p.locator(in3d ? '#t3 canvas' : '#players li').first().waitFor(); phones.push(p); return p;
}
const shut = async p => { await p.context().close(); phones.splice(phones.indexOf(p), 1); };
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/a-${n}.png` });
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click();
const state = (p, g) => p.evaluate(g => JSON.parse(localStorage[g + '.game']), g);
/** What sticks out of the screen or of its own box, and whether the bar can be reached. */
const layout = p => p.evaluate(() => {
  const bad = [], W = innerWidth, H = innerHeight, bar = document.querySelector('#bar'), r = bar?.getBoundingClientRect();
  if (document.documentElement.scrollWidth > W) bad.push('page wider than the screen');
  if (r?.height && (r.bottom > H + 1 || r.top < 0)) bad.push(`bar ${r.top | 0}..${r.bottom | 0} of ${H}`);
  for (const e of document.querySelectorAll('#app button,#app p,#app h1,#app .pc,#app li>span,#app .pill3,#app .run')) {
    const q = e.getBoundingClientRect(), n = e.textContent.trim().slice(0, 25); if (!q.width) continue;
    if (q.right > W + 1 || q.left < -1) bad.push(`outside: ${e.className} ${n}`); if (!e.matches('.info') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') bad.push(`too long: ${e.className} ${n}`);
  }
  const box = e => e?.getBoundingClientRect(), hits = (a, c) => a && c && a.width && c.width && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
  for (const e of document.querySelectorAll('.hud-l .pill3')) for (const f of document.querySelectorAll('.hud-r button')) if (hits(box(e), box(f))) bad.push('the title covers a button');
  return bad.slice(0, 6);
});
const fits = async (p, m) => { const v = await layout(p); ok(!v.length, `${m} fits ${v.join(' | ')}`); await shot(p, m.replace(/\W+/g, '-')); };

const T = {
  async rules() {
    let s = make('bus', 3), B = G.bus; B.start(s); const st = () => s.table.st; // everybody of the round leaves, only a newcomer stays
    C.join(s, id(5), 'New', 'dev5', 5000); for (const i of [0, 1, 2]) go(s, i); as(s, 5); ok(C.isLeader(s) && B.guess(s, B.CHOICES[st().q ?? 0][0]) && st() === null && !!B.start(s), 'bus: all the players of the round gone, the newcomer deals again');
    s = step.bus(make('bus', 3), 'pyramid'); C.join(s, id(5), 'New', 'dev5', 5000); for (const i of [0, 1, 2]) go(s, i); as(s, 5); B.board(s); ok(st() === null, 'bus: nobody left to ride');
    for (const to of ['guess', 'pyramid0']) { s = make('bus', 4); B.start(s); B.skip(s); go(s, 2); while (st().ph === 'guess') B.guess(s, B.CHOICES[st().q][0]); ok(Object.values(st().hands).every(h => h.length === 4), 'bus: skipped and gone players still have four cards'); }
    s = step.bus(make('bus', 3, { pyramid: 0 }), 'pyramid0'); const r = [0, 1, 2].find(i => id(i) === st().rider); go(s, r); as(s, [0, 1, 2].find(i => C.leader(s) === id(i))); ok(B.guess(s, 'r') && st().ph === 'bus' && !!B.mercy(s) && st().ph === 'over', 'bus: the rider leaves, the leader ends the ride');
    for (const g of ['bus', 'horses', 'likely']) { // undo as far as it goes from everywhere, then play on
      for (const to of { bus: ['guess', 'pyramid0', 'pyramid', 'bus'], horses: ['bet', 'race', 'over'], likely: ['vote', 'show'] }[g]) { s = step[g](make(g, g === 'likely' ? 3 : 1), to); let n = 0; while (C.undo(s)) n++; step[g](s, to); ok(n > 0 && C.clean(JSON.parse(JSON.stringify(s.table)), G[g].OPTS) !== null, `${g} ${to}: ${n} steps back and on again`); }
    }
    s = step.likely(make('likely', 4), 'vote'); vote(s, 1, id(3)); go(s, 3); ok(!G.likely.vote(s, id(1)) && !G.likely.votes(s)[id(3)], 'likely: a vote for somebody who left does not count'); G.likely.show(s); go(s, 2); ok(!G.likely.start(s), 'likely: two are not enough');
  },
  async live() { // two phones and a newcomer on one table
    let s = make('horses', 2, { len: 8 }, i => ['Anna', 'Bea'][i]); step.horses(s, 'bet'); const H = 'horses';
    const a = await phone(H, s, 0), z = await phone(H, s, 1, { in3d: true }); await a.waitForTimeout(1500);
    await tap(a, 'go'); await tap(a, 'auto'); ok(await until(async () => (await state(z, H)).table.st.drawn?.length >= 3, 15000), 'the race runs, seen in 3D'); await tap(a, 'undo'); await a.waitForTimeout(2500); const n = (await state(a, H)).table.st.drawn.length; await a.waitForTimeout(2200); ok((await state(a, H)).table.st.drawn.length === n, 'undo also stops the automatic run');
    await tap(a, 'auto'); await a.waitForTimeout(2500); await tap(a, 'auto'); const m = (await state(a, H)).table.st.drawn.length; await a.waitForTimeout(2200); ok((await state(a, H)).table.st.drawn.length === m && m > n, 'pause and go on');
    await a.reload(); await a.locator('[data-do=step]').waitFor(); await tap(a, 'auto'); await a.waitForTimeout(500); await tap(a, 'menu'); await tap(a, 'newleader'); await tap(a, 'nominate', id(1)); ok(await until(async () => await z.locator('[data-do=auto]').count() === 1), 'the new leader gets the buttons in the middle of the race'); const k = (await state(z, H)).table.st.drawn.length; await a.waitForTimeout(2500); ok((await state(z, H)).table.st.drawn.length === k, 'and the old one draws no more');
    const c = await (await b.newContext({ viewport: { width: 360, height: 640 } })).newPage(); await c.addInitScript(() => { localStorage['chips.relays'] = '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'; localStorage['horses.view3d'] = 'true'; });
    await c.goto(a.url()); await c.fill('#me', 'Zoe'); await c.locator('#joinb:enabled').click(); await c.locator('#t3 canvas').waitFor(); await c.waitForTimeout(3000); ok((await c.textContent('.dock')).includes('You bet from the next race'), 'a newcomer watches the race in 3D'); await shot(c, 'late'); await tap(c, 'menu'); await tap(c, 'askleave'); await tap(c, 'leave'); await c.waitForTimeout(800); await c.context().close();
    for (let i = 0; i < 4; i++) { await tap(z, 'view'); await z.waitForTimeout(150); await tap(z, 'view'); await z.locator('#t3 canvas').waitFor(); await z.waitForTimeout(500); } await z.waitForTimeout(2500); ok((await z.locator('.tag3').count()) === 4 && (await z.locator('#t3 canvas').count()) === 1, '3D closed and opened again and again');
    await tap(z, 'askleave').catch(async () => { await tap(z, 'menu'); await tap(z, 'askleave'); }); await tap(z, 'leave'); ok(await until(async () => await a.locator('#bar [data-do=step],#bar [data-do=next]').count() === 1), 'the leader leaves, another one goes on');
    for (let i = 0; i < 80 && (await state(a, H)).table.st.ph === 'race'; i++) { await tap(a, 'step'); await a.waitForTimeout(370); } await a.locator('[data-do=next]').click(); await a.waitForTimeout(200); ok((await state(a, H)).table.st.ph === 'over', 'tapping on at the finish does not skip the result'); await shot(a, 'over'); await tap(a, 'menu'); await tap(a, 'record'); const rec = await a.textContent('#rec'); ok(/wins the race/.test(rec) && !/=>/.test(rec), 'the record is readable'); await tap(a, 'close'); await a.waitForTimeout(900); await tap(a, 'next'); await a.waitForTimeout(200); ok((await state(a, H)).table.st.ph === 'bet', 'the next race'); await shut(a);
    s = make('bus', 2, {}, i => ['Anna', 'Bea'][i]); do G.bus.start(s); while (s.table.st.order[0] !== id(1)); const p = await phone('bus', s, 0), q = await phone('bus', s, 1); await p.waitForTimeout(1500);
    await tap(p, 'actfor'); await p.locator('dialog [data-do=guess]').first().waitFor(); await tap(q, 'guess', 'r'); ok(await until(() => p.evaluate(() => !document.querySelector('dialog').open)), 'bus: the sheet to play for somebody closes when they play');
    while ((await state(p, 'bus')).table.st.ph === 'guess') { const st = (await state(p, 'bus')).table.st, w = st.order[st.i] === id(0) ? p : q; await w.locator('#actions [data-do=guess]').first().click(); await until(async () => { const v = (await state(p, 'bus')).table.st; return v.i !== st.i || v.ph !== st.ph; }); await p.waitForTimeout(400); }
    for (let i = 0; i < 9; i++) { await tap(p, 'flip'); await p.waitForTimeout(400); } await p.locator('[data-do=flip]').dblclick(); await p.waitForTimeout(200); ok((await state(p, 'bus')).table.st.ph === 'pyramid', 'bus: a double tap does not skip the last card'); await p.waitForTimeout(700); await tap(p, 'board'); ok(await until(async () => (await state(q, 'bus')).table.st.ph === 'bus'), 'bus: somebody rides');
    await q.reload(); await q.locator('#players li').first().waitFor(); await tap(q, 'menu'); await tap(q, 'askleave'); await tap(q, 'leave'); await p.waitForTimeout(800); if ((await state(p, 'bus')).table.st.rider === id(1)) { await tap(p, 'actfor'); await tap(p, 'mercy'); ok(await until(async () => (await state(p, 'bus')).table.st.ph === 'over'), 'bus: the rider left, the leader ends the ride'); } await shut(p);
  },
  async lost() { // the leader leaves and the phone of the next in line is off: somebody awake takes over
    const s = make('horses', 4, {}, i => ['Anna', 'Bea', 'Carlo', 'Dino'][i]); step.horses(s, 'race', 2); const first = C.successor(s, C.seats(s).filter(p => p.id !== id(0))), i = [1, 2, 3].find(i => id(i) !== first);
    const a = await phone('horses', s, 0), z = await phone('horses', s, i); await a.waitForTimeout(1500); await tap(a, 'menu'); await tap(a, 'askleave'); await tap(a, 'leave'); ok(await until(async () => await z.locator('[data-do=step]').count() === 1, 25000), 'a phone that is awake becomes the leader'); await shut(a); await shut(z);
  },
  async flat() {
    const cases = [['bus', 'guess'], ['bus', 'pyramid'], ['bus', 'bus'], ['horses', 'bet'], ['horses', 'race'], ['horses', 'over'], ['likely', 'vote'], ['likely', 'show']];
    for (const [g, to] of cases) for (const n of [20]) {
      const s = step[g](make(g, n, g === 'horses' ? { len: 8 } : g === 'bus' ? { stops: 5 } : {}), to), p = await phone(g, s, 0); await p.waitForTimeout(300); await fits(p, `flat ${g} ${to}`);
      await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(200); await fits(p, `flat ${g} ${to} wide`); await shut(p);
    }
  },
  async spread() { // horses far apart: all four stay in the picture
    for (const pos of [[0, 8, 4, 2], [8, 0, 7, 0], [1, 1, 1, 9]]) {
      const s = step.horses(make('horses', 3, { len: 8 }), 'race', 5); Object.assign(s.table.st, { pos, links: [], last: { c: 6, back: [] } }, pos[3] > 8 ? { ph: 'over', win: 3 } : {});
      for (const [w, h] of [[360, 640], [844, 390]]) {
        const p = await phone('horses', s, 1, { in3d: true, w, h }); await p.waitForTimeout(5000); await shot(p, `spread-${pos.join('')}-${w}`);
        const out = await p.evaluate(() => { const top = innerHeight < 500 ? 0 : document.querySelector('.hud').offsetHeight, low = innerHeight < 500 ? innerHeight : document.querySelector('.dock').getBoundingClientRect().top, W = document.querySelector('#t3').clientWidth; return [...document.querySelectorAll('.tag3')].filter(e => { const r = e.getBoundingClientRect(); return e.style.visibility === 'hidden' || r.left < -9 || r.right > W + 9 || r.top < top - 12 || r.bottom > low; }).length; });
        ok(pos[3] > 8 ? out < 4 : !out, `${pos} on ${w}x${h}: the horses are in the picture (${out} out)`); await shut(p);
      }
    }
  },
  async '3d'() {
    for (const [g, to, n] of [['bus', 'guess', 20], ['bus', 'pyramid', 5], ['bus', 'bus', 20], ['horses', 'bet', 20], ['horses', 'race', 20], ['horses', 'over', 3]]) {
      const s = step[g](make(g, n, g === 'horses' ? { len: 8 } : { stops: 5 }), to), p = await phone(g, s, 0, { in3d: true }); await p.waitForTimeout(4500); await fits(p, `3d ${g} ${to}`);
      await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(2500); await fits(p, `3d ${g} ${to} wide`); await shut(p);
    }
  },
};
for (const k of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(T)) { console.log('--- ' + k); await T[k]().catch(e => ok(false, `${k}: ${e.message.slice(0, 300)}`)); }
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b?.close();
