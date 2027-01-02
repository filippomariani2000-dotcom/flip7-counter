// Fever Isles on three phones (and a late fourth): moving, undo, the moves of a turn, help cards, overflow, winning, losing,
// leaving, joining late and the layout. Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check.
import { createRequire } from 'node:module';
import { VILLAGES, DIST, NEAR, MAPS } from '../../docs/fever/map.js';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set(), layout = new Set(), t0 = Date.now();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 40)); } return false; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Doraqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const sel = (act, arg) => `[data-do="${act}"]${arg != null ? `[data-arg="${arg}"]` : ''}`;
const tap = async (p, act, arg) => { await sleep(360); await p.locator(sel(act, arg) + ':not([disabled])').last().click(); };
const has = (p, act, arg) => p.locator(sel(act, arg)).count();
const pick = async (p, v) => { await p.locator(`.bar .mv, .bar [data-do=actfor], .bar .spot`).first().waitFor().catch(() => {}); if (!await p.locator(`.v.sel${sel('spot', v)}`).count()) await p.locator(`.v${sel('spot', v)} .home`).evaluate(e => e.scrollIntoView({ block: 'center' })), await p.locator(`.v${sel('spot', v)} .home`).click({ force: true }); await p.locator(`.v.sel${sel('spot', v)}`).waitFor(); };
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/fever-${n}.png`, fullPage: full });
const state = p => p.evaluate(() => JSON.parse(localStorage['fever.game']));
const tbl = async p => (await state(p)).table;
let ps, ids;
const of = id => ps[ids.indexOf(id)];
const same = () => until(async () => { const r = (await Promise.all(ps.map(tbl))).map(t => JSON.stringify([t.rev, t.st])); return r.every(x => x === r[0]); });
const all = async f => (await until(async () => (await Promise.all(ps.map(tbl))).every(f))) && same();
const st = async () => (await tbl(ps[0])).st;
/** Put a chosen position on the table, through the leader's phone. `turn` starts a fresh turn with that role. */
async function rig(turn, more = {}, role = 1) {
  await ps[0].evaluate(({ turn, more, role }) => {
    const s = JSON.parse(localStorage['fever.game']), t = s.table, st = t.st, { at, sick, ...rest } = more;
    Object.assign(st, { ph: 'play', turn, act: 5, free: 0, got: [], once: 0, alarm: 0, t: 2, done: [0, 0, 0], kit: [13], shelf: [0, 0, 0, 0], fc: [], help: [], ev: { t: 1, by: null, ill: [], spill: [], band: -1 }, sick: st.sick.map(() => [0, 0, 0]), beds: st.beds.map(() => 0) }, rest);
    st.role[turn] = role; if (at != null) st.at[turn] = at; for (const [v, q] of Object.entries(sick || {})) st.sick[v] = q;
    t.past = []; t.rev += 10000; localStorage['fever.game'] = JSON.stringify(s);
  }, { turn, more, role });
  await ps[0].reload(); if (!await same()) ok(false, 'the rigged table reaches every phone');
}
/** No sideways scroll; buttons at least 44px high with their text inside. */
async function fits(p, what, lang) {
  const size = p.viewportSize(), tag = `${lang} ${size.width}x${size.height} ${what}`;
  const r = await p.evaluate(() => {
    const out = [], root = document.querySelector('dialog[open]') || document.body;
    if (document.documentElement.scrollWidth > innerWidth) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
    if (root.scrollWidth > root.clientWidth + 1 && root !== document.body) out.push('sheet scrolls sideways');
    for (const e of root.querySelectorAll('button, a.btn, summary, select')) {
      const q = e.getBoundingClientRect(); if (!q.width) continue;
      const name = (e.dataset.do || e.tagName) + ' "' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) + '"';
      if (q.height < 43.5) out.push(`${name} is ${Math.round(q.height)}px high`);
      if (e.tagName !== 'SELECT' && e.scrollWidth > e.clientWidth + 1) out.push(`${name} text clipped ${e.scrollWidth}>${e.clientWidth}`);
      if (q.right > innerWidth + 1 || q.left < -1) out.push(`${name} outside the screen`);
    }
    return out;
  });
  for (const x of r) layout.add(`${tag}: ${x}`);
}
async function mapFits(p, lang, v, slack = .5) {
  await pick(p, v); await p.evaluate(() => scrollTo(0, 0)); await sleep(60);
  const r = await p.evaluate(() => ({ top: document.querySelector('.isles').getBoundingClientRect().top, bottom: document.querySelector('.isles').getBoundingClientRect().bottom, bar: document.querySelector('.bar').getBoundingClientRect().top, h: innerHeight }));
  const m = `${lang} ${p.viewportSize().width}x${p.viewportSize().height}: map ${Math.round(r.top)}-${Math.round(r.bottom)}, bar starts at ${Math.round(r.bar)}`;
  console.log('     ' + m); return r.bottom <= r.bar + slack;
}
const farFrom = v => DIST[v].indexOf(Math.max(...DIST[v]));
const endTurn = async () => { const s = await st(); await tap(of(s.turn), 'endturn'); ok(await all(t => t.st.ev?.by === s.turn && (t.st.ph === 'over' || t.st.turn !== s.turn)), 'end turn: the forecast happens and the turn passes on all phones'); return s; };

/** The middle of every house, as a finger or mouse finds it: names those that would select something else. */
const wrongTaps = (p, count) => p.evaluate(count => {
  const out = [];
  for (let v = 0; v < count; v++) {
    const h = document.querySelector(`.v[data-arg="${v}"] .home`); h.scrollIntoView({ block: 'center' });
    const r = h.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), got = hit?.closest('[data-do=spot]')?.dataset.arg;
    if (got !== String(v)) out.push(`${v} gives ${got ?? hit?.className?.baseVal ?? hit?.className ?? 'nothing'}`);
  }
  scrollTo(0, 0); return out;
}, count);
/** What of the recipe strip is cut off or covered. */
const cut = p => p.evaluate(() => {
  scrollTo(0, 0); const out = [], box = e => e.getBoundingClientRect();
  for (const [i, card] of [...document.querySelectorAll('.recipes>div')].entries()) {
    const c = box(card); if (c.left < 0 || c.right > innerWidth || card.scrollWidth > card.clientWidth + 1 || card.scrollHeight > card.clientHeight + 1) out.push(`card ${i} clipped`);
    for (const e of card.querySelectorAll('b, .need i, .need small')) { const r = box(e); if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(`card ${i}: ${e.tagName} "${e.textContent}" clipped`); }
    if (!card.contains(document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2))) out.push(`card ${i} covered`);
  }
  return out;
});
/** The big map, chosen in the options and played from the next start. */
async function bigMap() {
  let bad = await wrongTaps(ps[0], 18); ok(!bad.length, 'small map: the middle of each house selects its village ' + bad.join('; '));
  await rig(ids[0], { ph: 'over', why: 'time' });
  const a = ps[0], before = (await st()).n;
  await tap(a, 'menu'); await tap(a, 'options'); await a.selectOption('#o-map', '1'); await tap(a, 'saveopts'); ok(await all(t => t.opts.map === 1 && t.st.sick.length === 18), 'the big map is chosen, the old game stays');
  await tap(a, 'begin'); ok(await all(t => t.st.n === before + 1 && t.st.big === 1 && t.st.sick.length === 30), 'a new game on the big map');
  ok((await Promise.all(ps.map(p => until(async () => await p.locator('.isles [data-do=spot]').count() === 30)))).every(Boolean), '30 villages on every phone');
  for (const [i, p] of ps.entries()) { await fits(p, 'big start', 'big'); await shot(p, `big-start${i}`); const c = await cut(p); ok(!c.length, `phone ${i}: the recipe strip is whole ${c.join('; ')}`); }

  const { dist, home } = MAPS[1], far = dist[home].indexOf(4), who = ids[0];
  await rig(who, { at: home, kit: [home] }); await pick(a, far); await shot(a, 'big-far'); await tap(a, 'go', far); ok(await all(t => t.st.at[who] === far && t.st.act === 1), 'big map: off to a far village');
  await tap(a, 'undo'); ok(await all(t => t.st.at[who] === home && t.st.act === 5), 'big map: and back with undo');

  // Every button out, a far village selected: the map against the bar, and each house against a tap.
  for (const [i, p] of ps.slice(0, 2).entries()) {
    const lang = ['check', 'it'][i];
    await rig(ids[i], { at: home, kit: [home], sick: { [home]: [1, 1, 0] }, shelf: [3, 3, 3, 3], fc: [[home, 1], [0, 2]], help: [0, 1, 2, 3, 4, 5] }, 4); // the one measured has the turn, so all the moves are out
    for (const size of [{ width: 390, height: 700 }, { width: 360, height: 640 }]) {
      await p.setViewportSize(size); const w = size.width, fit = await mapFits(p, `big ${lang}`, 0, 12);
      await fits(p, 'big far village', lang); await shot(p, `big-${lang}-${w}-far`); await shot(p, `big-${lang}-${w}-full`, true);
      if (w === 390) ok(fit, `big ${lang}: the whole map is above the bar`); else if (!fit) console.log(`     big ${lang} 360x640: the bar overlaps the map (report only)`);
      const c = await cut(p); ok(!c.length, `big ${lang} ${w}: the recipe strip is whole ${c.join('; ')}`);
      bad = await wrongTaps(p, 30); ok(!bad.length, `big ${lang} ${w}: the middle of each house selects its village ${bad.join('; ')}`);
    }
    await p.setViewportSize({ width: 390, height: 700 });
  }
}

async function main() {
  const a = await phone('check'); await a.goto('http://localhost:8080/fever/'); await a.fill('#me', NAMES[0]); await shot(a, 'home', true);
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, lang] of ['it', 'en'].entries()) { const p = await phone(lang); await p.goto(link); await p.fill('#me', NAMES[i + 1]); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 3)); await shot(ps[1], 'lobby'); await tap(a, 'begin');
  ok(await all(t => t.st?.ph === 'play'), 'the same table on every phone');
  ids = await Promise.all(ps.map(async p => (await state(p)).me));
  await sleep(200); for (const [i, p] of ps.entries()) await shot(p, `start${i}`);

  // Move and undo.
  let s = await st(), who = s.turn, p = of(who); const from = s.at[who], free = s.free, v = NEAR[from][0];
  await pick(p, v); await tap(p, 'go', v); ok(await all(t => t.st.at[who] === v && t.st.act === (free ? 5 + (s.role[who] === 7) : 4 + (s.role[who] === 7))), 'a village is tapped and the piece goes there, paying the step');
  await tap(p, 'undo'); ok(await all(t => t.st.at[who] === from && t.st.act === s.act), 'undo brings it back');

  // Gather, heal, end turn.
  await rig(ids[0], { at: 0, sick: { 0: [2, 0, 0] }, fc: [[4, 1]] }, 6);
  await tap(a, 'gather'); ok(await all(t => t.st.bag[ids[0]][0] >= 1 && t.st.act === 4), 'gather');
  await tap(a, 'heal', 0); ok(await all(t => t.st.sick[0][0] === 1), 'heal');
  await endTurn(); ok((await st()).sick[4][0] === 1, 'the forecast village has its new sick'); await shot(ps[1], 'night');

  // Brew, kitchen, bed, turnaway, each on the phone of whoever has the turn.
  const rec = (await st()).rec;
  await rig(ids[0], { at: 13, shelf: [2, 2, 2, 2], fc: [[0, 1]] }); await tap(a, 'brew', 0); ok(await all(t => t.st.done[0] > 0), 'a remedy is brewed in the kitchen'); await shot(a, 'brewed');
  await rig(ids[0], { at: 0 }); await tap(a, 'kitchen'); ok(await all(t => t.st.kit.includes(0) && t.st.act === 3), 'a kitchen opens');
  await rig(ids[0], { at: 1 }, 6); await tap(a, 'bed'); ok(await all(t => t.st.beds[1] === 1), 'the carpenter adds a bed');
  await rig(ids[0], { at: 13, fc: [[5, 1]] }, 4); await pick(a, 5); await tap(a, 'turnaway', 5); ok(await all(t => t.st.fc.length === 1 && t.st.fc[0][0] !== 5 && t.st.once === 1), 'the lighthouse keeper moves the forecast');

  // The six help cards.
  await rig(ids[0], { at: 13, help: [0, 1, 2, 3, 4, 5], sick: { 0: [2, 0, 0], 7: [0, 3, 0] }, fc: [[4, 1]] });
  const q = a, card = async (k, arg) => { await tap(q, 'card', k); await q.locator('dialog[open]').waitFor(); await fits(q, `card ${k}`, 'en'); if (arg !== false) await tap(q, 'usecard', arg); };
  await card(1, false); ok(!await has(q, 'usecard'), 'fair wind asks for a village first'); await shot(q, 'card-wind'); await tap(q, 'close');
  await card(0, '0.'); ok(await all(t => t.st.sick[0][0] === 1 && t.st.sick[7][1] === 2 && !t.st.help.includes(0)), 'village feast');
  await pick(q, 7); await card(5, '5.7'); ok(await all(t => t.st.sick[7][1] === 0 && !t.st.help.includes(5)), 'fresh sheets');
  await pick(q, 17); await card(1, '1.17'); ok(await all(t => t.st.at[ids[0]] === 17), 'fair wind');
  await card(2, '2.'); ok(await all(t => t.st.fc.length === 0 && !t.st.help.includes(2)), 'clear sky');
  await tap(q, 'card', 3); await q.locator('dialog[open]').waitFor(); await fits(q, 'market', 'en'); await shot(q, 'card-market'); await tap(q, 'usecard', '3.2'); ok(await all(t => t.st.shelf[2] === 2), 'market day');
  await card(4, '4.'); ok(await all(t => t.st.act === 8 && t.st.help.length === 0), 'long day'); await shot(q, 'nocards', true);

  // What the other screens of the cards say: nothing to do, not your turn, too far.
  await rig(ids[0], { at: 13, help: [2], act: 1 }); await tap(a, 'card', 2); await a.locator('dialog[open]').waitFor(); ok(!await has(a, 'usecard'), 'clear sky with no forecast would do nothing'); await tap(a, 'close');
  await pick(a, 0); ok(await a.locator('.bar [data-do=go]:disabled').count() === 1, 'a village too far cannot be chosen');
  await rig(ids[1], { at: 13, help: [2], fc: [[13, 1]] }); await tap(a, 'card', 2); await a.locator('dialog[open]').waitFor(); ok(!await has(a, 'usecard'), 'only whoever has the turn uses a card'); await tap(a, 'close'); await pick(a, 0);

  // The layout, with every button out, on both languages and both sizes.
  for (const [i, lang] of [[1, 'it'], [2, 'en']]) {
    const x = ps[i];
    await rig(ids[i], { at: 13, sick: { 13: [1, 1, 0] }, shelf: [2, 2, 2, 2], fc: [[13, 1], [0, 2]], help: [0, 1, 2, 3, 4, 5], alarm: 5, done: [0, 0, 0] }, 4);
    await ps[0].waitForTimeout(100);
    for (const size of [{ width: 390, height: 700 }, { width: 360, height: 640 }]) {
      await x.setViewportSize(size); const w = size.width;
      await pick(x, 13); await x.locator('.v.sel[data-do=spot]').locator('.home').click({ force: true }); await x.evaluate(() => scrollTo(0, 0)); await sleep(80);
      await fits(x, 'own village', lang); await shot(x, `${lang}-${w}-own`); await shot(x, `${lang}-${w}-full`, true);
      const fit = await mapFits(x, lang, 0); await fits(x, 'far village', lang); await shot(x, `${lang}-${w}-far`);
      if (w === 390) ok(fit, `${lang}: the map is above the bar with a far village selected`);
      await tap(x, 'menu'); await x.locator('dialog[open]').waitFor(); await fits(x, 'menu', lang); await tap(x, 'close');
    }
    await x.setViewportSize({ width: 390, height: 700 });
  }

  // Overflow.
  await rig(ids[0], { at: 13, sick: { 0: [4, 0, 0] }, fc: [[0, 1]] });
  await endTurn(); s = await st(); ok(s.alarm === 1 && s.ev.spill.includes(0) && s.sick[1][0] === 1 && s.sick[3][0] === 1, 'overflow: alarm up, neighbours ill'); await shot(ps[1], 'overflow');

  // The third remedy wins, then again; then the alarm loses.
  await rig(ids[1], { at: 13, done: [1, 1, 0], shelf: [...rec[2]] }); await tap(ps[1], 'brew', 2);
  ok(await all(t => t.st.ph === 'over' && t.st.won === 1), 'the third remedy wins'); await sleep(100); await shot(ps[1], 'won'); await shot(ps[2], 'won-en');
  for (const [i, lang] of [[1, 'it'], [2, 'en']]) await fits(ps[i], 'won', lang);
  let n = (await st()).n; await tap(a, 'begin'); ok(await all(t => t.st.n === n + 1 && t.st.ph === 'play'), 'play again');
  await rig(ids[2], { at: 13, alarm: 5, sick: { 0: [4, 0, 0] }, fc: [[0, 1]] }); await tap(ps[2], 'endturn');
  ok(await all(t => t.st.ph === 'over' && t.st.why === 'alarm' && !t.st.won), 'the alarm loses'); await sleep(100); await shot(ps[1], 'lost');
  n++; await tap(a, 'begin'); ok(await all(t => t.st.n === n + 1 && t.st.ph === 'play'), 'play again after losing');

  // Record and rules.
  for (const [i, lang] of [[0, 'check'], [1, 'it']]) {
    const x = ps[i];
    await tap(x, 'menu'); await tap(x, 'record'); await x.locator('#rec li').first().waitFor(); await shot(x, `record-${lang}`); await tap(x, 'close');
    await tap(x, 'menu'); await tap(x, 'rules'); await x.locator('.rulebook h3').first().waitFor(); await fits(x, 'rules', lang); await shot(x, `rules-${lang}`); await tap(x, 'close');
  }
  ok(true, 'record and rules open');

  // The leader plays for someone.
  await rig(ids[1], { at: 13, fc: [[0, 1]] }); await tap(a, 'actfor'); await a.locator('dialog[open]').waitFor(); await shot(a, 'playfor'); await tap(a, 'autoplay');
  ok(await all(t => t.st.ev?.by === ids[1] && t.st.turn !== ids[1]), 'the leader plays for someone');

  // Somebody leaves in their own turn, and the game goes on.
  await rig(ids[2], { at: 13 }); await tap(ps[2], 'menu'); await tap(ps[2], 'askleave'); await tap(ps[2], 'leave');
  ps = ps.slice(0, 2); const gone = ids.pop();
  ok(await all(t => t.st.ph === 'play' && t.st.turn !== gone), 'a player leaves and the game goes on');

  // A fourth joins late and gets a role at the end of the turn.
  const d = await phone('check'); await d.goto(link); await d.fill('#me', NAMES[3]); await d.locator('#joinb:enabled').click(); await d.locator('#players').waitFor(); ps.push(d); ids.push((await state(d)).me);
  await same(); await shot(d, 'late'); ok((await st()).role[ids[2]] == null, 'no role before the turn ends');
  await endTurn(); ok((await st()).role[ids[2]] != null && (await st()).order.includes(ids[2]), 'the newcomer gets a role');
  await until(async () => await d.locator('.role').count()); await shot(d, 'joined', true);

  await tap(a, 'menu'); await tap(a, 'record'); await a.locator('#rec li').first().waitFor(); await tap(a, 'close');

  await bigMap();

  // The end of the game.
  await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); ok(await all(t => !!t.ended), 'the game is ended');
  for (const [i, x] of ps.entries()) { await x.locator('#won').waitFor(); await sleep(100); await shot(x, `final${i}`, true); await fits(x, 'final', ['check', 'it', 'check'][i]); }
}
await main().catch(e => ok(false, e.message.slice(0, 1500)));
const ignore = new RegExp([...NAMES, ...MAPS.flatMap(m => m.villages.map(v => v.name))].join('|'), 'g');
const lost = [...missing].filter(m => m !== 'Italiano' && !/^\d\d:\d\d( [AP]M)?$/.test(m) && /[A-Za-z]{2}/.test(m.replace(ignore, '')) && !/^[A-Z2-9]{6}$/.test(m));
for (const m of lost) console.log('MISSING ' + m);
ok(!lost.length, 'every phrase has Italian');
for (const l of layout) console.log('LAYOUT ' + l);
ok(!layout.size, 'layout');
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
