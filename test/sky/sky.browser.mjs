// Sky Marvels: a whole game on three phones through real taps, then pictures of a table of seven in the middle of a game.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
// node test/sky/sky.browser.mjs [play] [shots] ; pictures go to /tmp/shots/sky-*.png
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js'), G = await import('../../docs/sky/game.js');
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
mkdirSync('/tmp/shots', { recursive: true });
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq', 'Elsaqq', 'Fabioqq', 'Giannaqq'];
function watch(p) { p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p; }
async function phone(lang, w = 390, h = 780, relays = '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]', extra = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700, serviceWorkers: 'block' });
  await c.addInitScript(([l, r, x]) => { localStorage.setItem('chips.relays', r); localStorage.setItem('lang', l); for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v); }, [lang, relays, extra]);
  return watch(await c.newPage());
}
const tap = async (p, act, arg) => { await p.waitForTimeout(370); await p.locator(`[data-do="${act}"]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/sky-${n}.png`, fullPage: full });
/** Nothing sticks out sideways, every control is big enough to touch and no text is tiny. */
const layout = p => p.evaluate(() => {
  const d = document.querySelector('dialog[open]'), root = d || document.querySelector('#app'), out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push(`page ${document.documentElement.scrollWidth} wide`);
  if (d && d.scrollWidth > d.clientWidth) out.push('sheet scrolls sideways');
  for (const e of root.querySelectorAll('button,a.btn,summary')) { const r = e.getBoundingClientRect(); if (r.width && (r.height < 43.5 || r.width < 43.5)) out.push(`${e.dataset.do || e.textContent.trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const t = w.currentNode, e = t.parentElement; if (/[a-z]{2}/i.test(t.data) && e.getBoundingClientRect().width && parseFloat(getComputedStyle(e).fontSize) < 12) out.push(`small text ${t.data.slice(0, 20)}`); }
  return [...new Set(out)].join('; ');
});
const fits = async (p, name) => { const bad = await layout(p); ok(!bad, `${name}: layout ${bad}`); };
/** How much of the hand is on the screen, and how tall the bar is. */
const seen = p => p.evaluate(() => {
  const bar = document.querySelector('.bar'), top = bar && !bar.hidden ? bar.getBoundingClientRect().top : innerHeight;
  const cards = [...document.querySelectorAll('.sk-card')].map(e => e.getBoundingClientRect().bottom);
  return { n: cards.length, low: Math.round(Math.max(...cards) + scrollY), top: Math.round(top), bar: Math.round(innerHeight - top), h: innerHeight };
});

/* ---------- a whole game on three phones ---------- */
async function play() {
  const a = await phone('en'); await a.goto('http://localhost:8080/sky/'); await a.fill('#me', NAMES[0]);
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (const [i, name] of NAMES.slice(1, 3).entries()) { const p = await phone(i ? 'check' : 'en'); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(c => c === 3));
  const state = p => p.evaluate(() => JSON.parse(localStorage['sky.game'])), table = async p => (await state(p)).table;
  const ids = await Promise.all(ps.map(async p => (await state(p)).me));
  const same = () => until(async () => { const r = (await Promise.all(ps.map(table))).map(t => t.rev); return r.every(x => x === r[0]); });
  await tap(a, 'begin'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('.sk-card').count()))).every(n => n === 6)), 'six cards on every phone');
  await same(); const [, z, c] = ps;
  let s = await seen(a); ok(s.low <= s.top, `all six cards are on the screen, nothing selected (cards end ${s.low}, bar at ${s.top})`); await shot(a, '3p-start'); await fits(a, 'start');
  await tap(a, 'pick', 0); await a.waitForTimeout(200); s = await seen(a); ok(s.bar <= s.h * .381, `bar ${s.bar} of ${s.h}`); ok(s.low <= s.top, `all six cards stay visible with a card selected (cards end ${s.low}, bar at ${s.top})`); await shot(a, '3p-selected'); await fits(a, 'selected');

  const did = { build: 0, part: 0, sell: 0, buy: 0 };
  /** One choice with real taps: what = 'build' | 'part' | 'sell'. Falls back to selling. */
  async function choose(p, what) {
    await p.locator('.sk-card').first().waitFor();
    if (what === 'part') {
      await tap(p, 'pick', 0); const go = p.locator('#dlg [data-do=part]');
      await p.locator('.sk-acts').waitFor(); if (await p.locator('[data-do=parts]:disabled').count()) return choose(p, 'build');
      await tap(p, 'parts');
      if (await go.count()) { await p.waitForTimeout(250); if (!did.part) { await shot(p, '3p-parts'); await fits(p, 'parts sheet'); } await p.waitForTimeout(370); await go.first().click(); did.part++; return; }
      await tap(p, 'close'); what = 'build';
    }
    if (what === 'build') {
      const order = await p.locator('.sk-card').evaluateAll(l => l.map((e, i) => [i, e.className]).sort((a, b) => /is-(free|own)/.test(a[1]) - /is-(free|own)/.test(b[1])).filter(x => !/is-no/.test(x[1])).map(x => x[0]));
      if (order.length) {
        await tap(p, 'pick', order[0]); await p.waitForTimeout(100);
        if (await p.locator('.bar .sk-ways button, .bar .sk-oneway').count()) did.buy++;
        const n = await p.locator('.bar .sk-ways button').count(); if (n > 1) { await shot(p, '3p-ways'); await tap(p, 'way', 1); ok(await until(async () => await p.locator('.bar .sk-ways [data-arg="1"][aria-pressed=true]').count() === 1, 3000), 'another way of paying can be chosen'); }
        await tap(p, 'build'); did.build++; return;
      }
    }
    await tap(p, 'pick', 0); await tap(p, 'sell'); did.sell++;
  }
  const turnKey = async () => { const st = (await table(a)).st; return `${st.ph}.${st.e}.${st.i}.${st.k || ''}`; };
  const moved = async was => ok(await until(async () => (await turnKey()) !== was), `the table moves on from ${was.split('.').slice(0, 3).join(' ')}`);

  // first turn: choose, change the choice, choose again
  let was = await turnKey(); await tap(a, 'sell'); await a.locator('[data-do=unchoose]').waitFor(); await shot(a, '3p-waiting'); await fits(a, 'waiting');
  ok(/Waiting for/.test(await a.locator('#actions').textContent()) && await a.locator('[data-do=forceask]').count() === 1, 'the leader sees who is missing');
  await tap(a, 'unchoose'); await a.locator('.sk-hint').waitFor(); ok(true, 'the choice can be changed');
  await choose(a, 'build'); await choose(z, 'sell'); await choose(c, 'build'); await moved(was); await same();
  ok(await until(async () => await a.locator('.sk-last li').count() === 3), 'the last turn shows what everybody did');
  // undo takes the turn back and asks again
  was = await turnKey(); await a.locator('#undo2 button').click();
  ok(await until(async () => { const st = (await table(a)).st; return st.i === 0 && (await Promise.all(ps.map(table))).every(t => t.st.k === st.k) && await z.locator('.sk-card').count() === 6; }), 'undo gives the turn back');
  await a.waitForTimeout(600); ok((await table(a)).st.i === 0 && await a.locator('[data-do=unchoose]').count() === 0, 'after an undo everybody chooses again');

  let turns = 0, races = 0;
  while (turns < 30) {
    await same(); const st = (await table(a)).st;
    if (st.ph === 'over') break;
    if (st.ph === 'race') {
      races++; await a.waitForTimeout(300); await shot(a, `3p-race${races}`); await shot(z, `3p-race${races}-other`); await fits(a, 'race'); ok(await z.locator('[data-do=next]').count() === 0, 'only the leader goes on');
      was = await turnKey(); await tap(a, 'next'); await moved(was); continue;
    }
    was = await turnKey(); turns++;
    if (turns === 4) { await choose(a, 'build'); await tap(a, 'forceask').catch(() => {}); await tap(a, 'force'); ok(true, 'the leader chooses for the missing ones'); await moved(was); continue; }
    const plan = [['part', 'build', 'build'], ['build', 'part', 'sell'], ['build', 'build', 'part'], ['sell', 'build', 'build']][turns % 4];
    for (const [i, p] of ps.entries()) await choose(p, plan[i]);
    await moved(was);
    if (turns === 7) { await same(); await a.waitForTimeout(500); await shot(a, '3p-mid-full', true); await fits(a, 'mid game'); await tap(a, 'city', ids[1]); await a.waitForTimeout(300); await shot(a, '3p-neighbour'); await fits(a, 'city sheet'); await tap(a, 'close'); }
  }
  await same(); await a.waitForTimeout(500);
  const end = (await table(a)); ok(end.st.ph === 'over' && races === 3, `a whole game: ${turns} turns, ${races} races`);
  ok(did.build > 5 && did.part > 0 && did.sell > 0, `built ${did.build}, marvel parts ${did.part}, sold ${did.sell}, bought ${did.buy}`);
  ok(ids.every(id => end.score[id] === G.points(end.st, id).all), 'the points go to the score');
  await shot(a, '3p-over'); await shot(z, '3p-over-full', true); await fits(a, 'over');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(300); ok(await a.locator('#rec li').count() > 10, 'the record has lines'); await shot(a, '3p-record'); await fits(a, 'record'); await tap(a, 'close');
  await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); await a.locator('#won').waitFor(); await shot(a, '3p-final'); ok(await until(async () => /win/.test(await a.locator('#won').textContent())), 'the shell ends with a winner');
  await Promise.all(ps.map(p => p.context().close()));
}

/* ---------- seven players, in the middle of a game ---------- */
function made(upto) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, {});
  NAMES.forEach((name, i) => { const id = 'abcdefg'[i].repeat(8); s.players[id] = { id, rev: 1, dev: i ? 'x' : 'dev', name, at: i + 1, left: 0, look: null, put: null }; });
  s.me = s.table.host = 'aaaaaaaa'; G.start(s);
  for (let i = 0; i < 40 && !upto(s.table.st); i++) G.auto(s);
  return s;
}
async function shots() {
  const AT = { early: st => st.e === 0 && st.i === 1, late: st => st.e === 2 && st.i === 4, race: st => st.ph === 'race' && st.e === 1, over: st => st.ph === 'over' };
  for (const [name, upto] of Object.entries(AT)) {
    const s = made(upto);
    for (const [w, h] of [[390, 780], [360, 640], [1000, 800]]) {
      const p = await phone('en', w, h, '[]', { 'sky.dev': '"dev"', 'sky.game': JSON.stringify({ ...s, t: Date.now() }) }), tag = `${name}-${w}`;
      await p.goto('http://localhost:8080/sky/#ABC234'); await p.locator('.sk-head').waitFor(); await p.waitForTimeout(400);
      await shot(p, tag); await shot(p, `${tag}-full`, true); await fits(p, tag);
      if (name === 'early' || name === 'late') {
        let v = await seen(p); if (h >= 780) ok(v.low <= v.top, `${tag}: six cards on the screen (end ${v.low}, bar ${v.top})`);
        const i = await p.locator('.sk-card').evaluateAll(l => Math.max(0, l.findIndex(e => /is-pay/.test(e.className))));
        await tap(p, 'pick', i); await p.waitForTimeout(250); v = await seen(p); ok(v.bar <= v.h * .381, `${tag}: bar ${v.bar} of ${v.h}`); await shot(p, `${tag}-selected`); await fits(p, `${tag} selected`);
        const scrolls = await p.evaluate(() => { const e = document.querySelector('.bar'); return e.scrollHeight - e.clientHeight; }); ok(scrolls <= 1, `${tag}: the whole bar is visible (${scrolls})`);
        if (w === 390) {
          if (await p.locator('[data-do=parts]:enabled').count()) { await tap(p, 'parts'); await p.waitForTimeout(300); await shot(p, `${tag}-parts`); await fits(p, `${tag} parts`); await tap(p, 'close'); }
          await tap(p, 'city', 'bbbbbbbb'); await p.waitForTimeout(300); await shot(p, `${tag}-city`); await fits(p, `${tag} city`); await tap(p, 'close');
          if (await p.locator('.sk-chip').count()) { await p.locator('.sk-chip').first().click(); await p.waitForTimeout(250); await shot(p, `${tag}-card`); await tap(p, 'close'); }
        }
      }
      await p.context().close();
    }
  }
}
const what = process.argv.slice(2);
if (!what.length || what.includes('play')) await play().catch(e => ok(false, e.stack.slice(0, 1500)));
if (!what.length || what.includes('shots')) await shots().catch(e => ok(false, e.stack.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/[A-Z][a-z]+qq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
