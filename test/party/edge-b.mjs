// Hard cases of Impostor, Werewolf and Forehead. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// node test/party/edge-b.mjs [scenario…]. Big tables are made here and opened on one phone at a time.
import { createRequire } from 'node:module';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js');
const I = await import('../../docs/impostor/game.js');
const W = await import('../../docs/werewolf/game.js');
const F = await import('../../docs/forehead/game.js');
const { WORDS, word } = await import('../../docs/party/words.js');
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const G = { impostor: I, werewolf: W, forehead: F }, id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz'[i] + 'a', WIDE = i => 'WWMMWWMMWWMM' + String(10 + i);
const SMALL = { width: 360, height: 640 }, FLAT = { width: 844, height: 390 };
/** A table with n players, seen by player 0, who leads it. */
function table(game, n, opts = {}, name = WIDE) {
  const s = C.newState(Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[C.rand(24)]).join('')); s.table = C.newTable(G[game].OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), name(i), 'dev' + i, 1000 + i);
  s.me = id(0); C.claim(s); s.game = game; return s;
}
const as = (s, i, f) => { const me = s.me; s.me = id(i); const r = f(); s.me = me; return r; };
const say = (s, i, v) => as(s, i, () => C.put(s, v, 'dev' + i));
/** Opens the table on a phone as player i. */
async function phone(s, i, { size = SMALL, lang = 'en', view = null, page = null } = {}) {
  const doc = JSON.stringify({ code: s.code, me: id(i), table: s.table, players: s.players, t: Date.now() });
  if (!page) {
    const c = await b.newContext({ viewport: size, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page = await c.newPage(); page.setDefaultTimeout(9000);
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
    await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '' }));
  } else await page.setViewportSize(size);
  await page.goto('http://localhost:8080/blank');
  await page.evaluate(([g, doc, dev, lang, view]) => { localStorage.clear(); localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', lang); localStorage.setItem(g + '.game', doc); localStorage.setItem(g + '.dev', JSON.stringify(dev)); if (view != null) localStorage.setItem(g + '.view3d', view); }, [s.game, doc, 'dev' + i, lang, view]);
  await page.goto(`http://localhost:8080/${s.game}/#${s.code}`); await page.locator('#bar, #full').first().waitFor({ state: 'attached' }); await page.waitForTimeout(200); return page;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(360); return p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const text = (p, q = '#app') => p.locator(q).first().innerText();
const state = (p, g) => p.evaluate(g => JSON.parse(localStorage[g + '.game']).table.st, g);
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/b-${n}.png` });
/** Nothing wider than the screen or its own box, and the bottom bar in reach. */
const fits = async (p, m) => { const bad = await p.evaluate(() => {
  const out = []; if (document.documentElement.scrollWidth > innerWidth) out.push('page too wide');
  for (const e of document.querySelectorAll('#app button,#app p,#app h1,#app li,#app .pl span')) if (e.getClientRects().length && !e.matches('.info') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(e.className + ':' + e.textContent.slice(0, 20));
  const r = document.querySelector('#bar:not([hidden])')?.getBoundingClientRect(); if (r && r.bottom > innerHeight + 1) out.push('bar out of reach'); return out; }); ok(!bad.length, `${m} fits ${bad.slice(0, 4).join('; ')}`); };
const S = {
  async looks() {
    let p; const see = async (s, i, n, o) => { p = await phone(s, i, { ...o, page: p }); await shot(p, n); await fits(p, n); };
    const imp = table('impostor', 20, { imps: 3 }); I.start(imp); await see(imp, 0, 'imp-talk'); I.openVote(imp); await see(imp, 0, 'imp-vote'); await see(imp, 0, 'imp-vote-land', { size: FLAT });
    for (let i = 1; i < 20; i++) say(imp, i, id(i % 3 ? 0 : i === 3 ? 4 : 3)); I.close(imp); if (imp.table.st.ph === 'last') { await see(imp, 1, 'imp-last'); I.lastGuess(imp, 0); } await see(imp, 1, 'imp-over'); await see(imp, 1, 'imp-over-land', { size: FLAT });
    const w = table('werewolf', 20); W.start(w); await see(w, 0, 'ww-nar'); await see(w, 1, 'ww-cards'); await see(w, 1, 'ww-cards-land', { size: FLAT }); W.night(w); await see(w, 0, 'ww-nar-night');
    const r = W.roles(w), of = k => Object.keys(r).filter(i => r[i] === k).map(i => [...Array(20).keys()].find(n => id(n) === i)); for (const k of 'wsdv') await see(w, of(k)[0], 'ww-night-' + k, { lang: 'it' });
    for (const i of of('w')) say(w, i, id(of('v')[0])); say(w, of('s')[0], id(of('w')[0])); say(w, of('w')[1], id(of('v')[1])); await see(w, of('s')[0], 'ww-seer'); await see(w, of('w')[0], 'ww-mates'); await see(w, of('v')[2], 'ww-night-land', { size: FLAT });
    W.dawn(w); await see(w, 1, 'ww-dawn'); W.openVote(w); await see(w, of('v')[2], 'ww-vote'); for (let i = 1; i < 20; i++) say(w, i, id(i % 4 + 1 === i ? 6 : i % 4 + 1)); W.closeVote(w); await see(w, 0, 'ww-dusk');
    await p.context().close();
  },
  async big3d() {
    let p; const see = async (s, i, n, o) => { p = await phone(s, i, { ...o, view: true, page: p }); await p.locator('#t3 canvas').waitFor(); await p.waitForTimeout(4000); await shot(p, n); await fits(p, n); };
    const w = table('werewolf', 20, { nar: 0 }); W.start(w); await see(w, 0, '3d-ww-cards'); W.night(w); await see(w, 0, '3d-ww-night'); await see(w, 0, '3d-ww-night-land', { size: FLAT });
    const imp = table('impostor', 20); I.start(imp); await see(imp, 0, '3d-imp-talk'); I.openVote(imp); await see(imp, 0, '3d-imp-vote-land', { size: FLAT });
    const f = table('forehead', 20, { apart: 1, secs: 120 }); F.start(f); await see(f, 0, '3d-fh-ready'); F.begin(f); f.table.st.t0 = Date.now() - 1000; f.table.st.w = WORDS.findIndex((_, i) => word(i) === 'Bermuda Triangle'); await see(f, 1, '3d-fh-friend'); await see(f, 1, '3d-fh-friend-land', { size: FLAT }); await see(f, 0, '3d-fh-guesser');
    await p.context().close();
  },
  async words() { // the phone on the forehead
    let p; const f = table('forehead', 3, { secs: 120 }); F.start(f); F.begin(f);
    for (const [lang, w] of [['en', 'Bermuda Triangle'], ['it', 'Bermuda Triangle'], ['it', 'Air traffic controller'], ['it', 'Dog'], ['en', 'Ice cream']]) for (const [k, size] of [['port', SMALL], ['land', FLAT]]) {
      const i = WORDS.findIndex((_, n) => word(n) === w); if (i < 0) { ok(false, 'no word ' + w); continue; } f.table.st.w = i; f.table.st.t0 = Date.now() - 1000; p = await phone(f, 0, { size, lang, page: p }); await p.locator('#full b').waitFor(); await p.waitForTimeout(200); ok(await p.evaluate(() => { const r = document.querySelector('#full b').getBoundingClientRect(), t = document.querySelector('#full small').getBoundingClientRect(), hit = r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom; return !hit && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && Math.abs(r.left + r.right - innerWidth) < 4 && Math.abs(r.top + r.bottom - innerHeight) < 4; }), `${w} (${lang}, ${k}) is whole and in the middle`); await shot(p, `full-${k}-${lang}-${w.split(' ')[0]}`);
    }
    await p.context().close();
  },
  async rules() { // every step can be taken back and taken again
    const back = (s, f, m) => { const was = JSON.stringify([s.table.st, s.table.score, s.table.L]); f(); C.undo(s); const now = JSON.stringify([s.table.st, s.table.score, s.table.L]); if (was !== now) ok(false, 'undo ' + m); f(); };
    const w = table('werewolf', 8, { nar: 0 }); W.start(w); let n = 0; while (w.table.st.ph !== 'over' && n++ < 60) { const ph = w.table.st.ph; if (['night', 'vote'].includes(ph)) for (let i = 0; i < 8; i++) { const can = w.table.st.in.filter(v => W.canPick(w, id(i), v)); if (W.isAlive(w, id(i)) && can.length) say(w, i, C.oneOf(can)); }
      if (ph === 'dawn' || ph === 'dusk') { back(w, () => (ph === 'dawn' ? W.openVote : W.night)(w), ph); } else if (ph === 'cards') back(w, () => W.night(w), ph); else { (ph === 'night' ? W.dawn : W.closeVote)(w); C.undo(w); ok(w.table.st.ph === ph && W.waiting(w).length === 0, `back to the ${ph}, the choices are still there`); (ph === 'night' ? W.dawn : W.closeVote)(w); } } ok(w.table.st.ph === 'over', 'the game still ends');
    const f = table('forehead', 3); F.start(f); for (let k = 0; k < 6; k++) { F.begin(f); as(f, 1, () => F.mark(f, 1)) || as(f, 0, () => F.mark(f, 1)); F.stop(f); F.done(f); } C.join(f, id(3), 'New', 'dev3', 5000); f.me = id(0); const who = []; for (let k = 0; k < 4; k++) { F.begin(f); F.stop(f); F.done(f); who.push(f.table.st.who); } ok(new Set(who).size === 4, 'a newcomer takes one turn like everyone else');
    const e = table('forehead', 2); F.start(e); F.begin(e); as(e, 1, () => F.mark(e, 1)); as(e, 1, () => F.mark(e, 1)); F.stop(e); F.flip(e, 0); C.end(e); ok(e.table.score[id(0)] === 1, 'ending the game on the word list keeps the points');
  },
  async people() { // real phones: somebody goes away in the middle
    const all = async (ps, f, m) => ok(await until(async () => (await Promise.all(ps.map(f))).every(Boolean)), m), sees = (ps, t) => all(ps, async p => (await text(p)).includes(t), `sees "${t}"`), go = async p => { await tap(p, 'menu'); await tap(p, 'askleave'); await tap(p, 'leave'); }, done = ps => Promise.all(ps.map(p => p.context().close())), N = i => ['Anna', 'Bea', 'Carlo', 'Dino', 'Elsa'][i], num = i => 'abcde'.indexOf(i[6]);
    let s; do { s = table('impostor', 4, {}, N); I.start(s); } while (I.secret(s).imp[0] === id(0)); const z = num(I.secret(s).imp[0]), k = z % 3 + 1; let ps = [await phone(s, 0), await phone(s, z), await phone(s, k)];
    await tap(ps[2], 'peek'); await ps[2].locator('.secret.open').waitFor(); await ps[2].reload(); await ps[2].locator('#bar').waitFor({ state: 'attached' }); ok(!(await ps[2].locator('.secret.open').count()) && !(await text(ps[2])).includes(word(I.secret(s).w)), 'after a reload the card is face down');
    await ps[0].waitForTimeout(1500); await go(ps[1]); await sees([ps[0], ps[2]], 'The impostor has left'); await shot(ps[0], 'imp-left'); await tap(ps[0], 'begin'); await all([ps[0], ps[2]], async p => /starts|You start/.test(await text(p)), 'the next word starts'); await done(ps);
    s = table('werewolf', 5, {}, N); W.start(s); W.night(s); const r = W.roles(s), wolf = num(Object.keys(r).find(i => r[i] === 'w')), rest = [1, 2, 3, 4].filter(i => i !== wolf); ps = [await phone(s, 0), await phone(s, wolf), await phone(s, rest[0]), await phone(s, rest[1])]; await ps[0].waitForTimeout(1500);
    for (const p of ps.slice(2)) ok(!/🐺|🔮|💊|🧑|Villager|Doctor/.test(await text(p, '#body') + await text(p, '#players')), 'a night screen names no role'); ok(/What only you see/.test(await text(ps[0])), 'the narrator sees all');
    await tap(ps[0], 'menu'); await tap(ps[0], 'newleader'); await tap(ps[0], 'nominate', id(rest[0])); await all([ps[2]], async p => p.locator('#bar [data-do=dawn]').isVisible(), 'the new leader runs the night'); ok(!/What only you see/.test(await text(ps[2])), 'but learns nothing'); await shot(ps[2], 'ww-handover'); await go(ps[0]);
    await go(ps[1]); await all([ps[2]], async p => (await p.locator('#players li').count()) === 3, 'the narrator and the werewolf are gone'); await tap(ps[2], 'dawn'); await sees([ps[2], ps[3]], 'The village wins'); await done(ps);
    s = table('forehead', 4, { secs: 60 }, N); s.me = id(1); C.change(s, t => { t.host = id(1); }, false); F.start(s); ps = [await phone(s, 0), await phone(s, 1), await phone(s, 2)]; await ps[0].waitForTimeout(1500); await tap(ps[0], 'go'); await ps[0].locator('#full').waitFor(); await ps[0].waitForTimeout(6000);
    const left = async p => +(await text(p, '#full small')), was = await left(ps[0]); await ps[0].reload(); await ps[0].locator('#full b').waitFor(); const now = await left(ps[0]); ok(was - now >= 0 && was - now < 6 && now > 45, `a reload keeps the time (${was}, ${now})`); await Promise.all([1, 2].map(i => ps[i].evaluate(() => document.querySelector('[data-do=mark][data-arg="1"]').click()))); await ps[1].waitForTimeout(700); ok((await state(ps[1], 'forehead')).got.length === 1, 'two friends tapping together count once');
    await tap(ps[1], 'undo'); await all(ps, async p => (await state(p, 'forehead')).got.length === 0, 'undo in the turn'); await ps[0].evaluate(() => { document.querySelector('[data-do=menu]').click(); }); await tap(ps[0], 'askleave'); await tap(ps[0], 'leave'); await sees([ps[1], ps[2]], 'Time is over'); await ps[1].waitForTimeout(800); await tap(ps[1], 'done'); await all([ps[1], ps[2]], async p => (await state(p, 'forehead')).who === id(1), 'the next player follows');
    await tap(ps[1], 'go'); await ps[1].locator('#full').waitFor(); await ps[1].evaluate(() => document.querySelector('[data-do=menu]').click()); await tap(ps[1], 'askleave'); await tap(ps[1], 'leave'); await all([ps[2]], async p => (await state(p, 'forehead')).ph !== 'go', 'guesser and leader leave during the countdown: the game goes on'); await done(ps);
  },
  async twice() { // a double tap does one thing
    const twice = async (p, a) => { const h = await p.locator(`#bar [data-do=${a}]:enabled`).last().boundingBox(); for (let i = 0; i < 2; i++) { await p.touchscreen.tap(h.x + h.width / 2, h.y + h.height / 2); await p.waitForTimeout(110); } await p.waitForTimeout(500); };
    const w = table('werewolf', 6, { nar: 0 }); W.start(w); W.night(w); W.dawn(w); W.openVote(w); for (let i = 0; i < 6; i++) say(w, i, 'none'); const p = await phone(w, 0); await twice(p, 'closevote'); ok((await state(p, 'werewolf')).ph === 'dusk', 'a double tap closes the vote and does not start the night');
    const i = table('impostor', 4); await phone(i, 0, { page: p }); await twice(p, 'begin'); ok((await state(p, 'impostor')).ph === 'talk', 'a double tap deals the words and does not open the vote'); await p.context().close();
  },
};
for (const g of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) { console.log('--- ' + g); await S[g]().catch(e => ok(false, `${g}: ${e.message.slice(0, 300)}`)); }
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 500)); await b.close();
