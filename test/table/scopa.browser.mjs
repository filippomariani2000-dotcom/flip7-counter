// Scopa (and, with argument `ruba`, Rubamazzo) on three phones: a round through the real buttons, undo, the round's end and the 3D table.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. Two phones run with lang=check and list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
export async function run(game) {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
  const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
  const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'];
  async function phone(lang) {
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
  }
  const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click();
  const shot = (p, n) => p.screenshot({ path: `/tmp/shots/${game}-${n}.png` });
  const state = p => p.evaluate(g => JSON.parse(localStorage[g + '.game']), game);
  const table = async p => (await state(p)).table;
  const a = await phone('check'); await a.goto(`http://localhost:8080/${game}/`); await a.fill('#me', NAMES[0]); await shot(a, 'home');
  await a.evaluate(() => { const o = document.querySelector('#o-goal'); o.value = o.options[o.options.length - 1].value; }); // three rounds must not end the game
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (const [i, n] of NAMES.slice(1).entries()) { const p = await phone(['check', 'en'][i]); await p.goto(link); await p.fill('#me', n); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 3)), 'three phones are seated'); await tap(a, 'begin');
  const ids = await Promise.all(ps.map(async p => (await state(p)).me)); await until(async () => (await table(a)).st);
  const same = () => until(async () => new Set((await Promise.all(ps.map(table))).map(t => t.rev)).size === 1);
  let chose = false, moves = 0, stolen = false;
  /** One move on the phone of whoever has the turn. */
  async function move() {
    await same(); const t = await table(a), st = t.st, p = ps[ids.indexOf(st.order[st.i])], bar = p.locator('#actions');
    await p.waitForTimeout(400);
    // Prefer a card that gives a choice, to see the buttons.
    const n = await p.evaluate(async ([g]) => { const C = await import('/party/core.js'), G = await import(`/${g}/game.js`), s = JSON.parse(localStorage[g + '.game']); const c = G.handOf(s, G.turn(s)).map((_, i) => G.ways(s, i).length), many = c.findIndex(x => x > 1), one = c.findIndex(x => x === 1); return { i: many >= 0 ? many : one >= 0 ? one : 0, many: many >= 0 }; }, [game]);
    await bar.locator(`[data-do=play][data-arg="${n.i}"]`).click();
    if (n.many) { await bar.locator('[data-do=take]').first().waitFor(); if (!chose) { chose = true; await shot(p, 'choice'); } // quick fingers: put the card back, then card and choice within a tenth of a second
      await p.waitForTimeout(400); await p.evaluate(async i => { const wait = ms => new Promise(r => setTimeout(r, ms)), card = () => document.querySelector(`#actions [data-do=play][data-arg="${i}"]`); card().click(); await wait(400); card().click(); await wait(80); [...document.querySelectorAll('#actions [data-do=take]')].at(-1).click(); }, n.i); }
    ok(await until(async () => (await table(a)).rev !== t.rev, 6000) || false, `move ${++moves} arrives`);
  }
  await same(); if (game === 'ruba') ok(await until(async () => (await a.locator('.piles .own').count()) === 2), 'the piles of the others carry their names'); await shot(ps[0], 'start'); await shot(ps[ids.indexOf((await table(a)).st.order[0])], 'turn');
  { // undo by the player who moved
    const st = (await table(a)).st, p = ps[ids.indexOf(st.order[st.i])]; await move(); await p.waitForTimeout(400);
    await p.locator('[data-do=undo]').click(); ok(await until(async () => (await Promise.all(ps.map(table))).every(t => JSON.stringify(t.st) === JSON.stringify(st))), 'undo puts the card back on every phone'); await p.waitForTimeout(400);
  }
  let shots = 0;
  while ((await table(a)).st.ph === 'play' && moves < 45) { await move(); const t = await table(a); if (t.st.ev?.got.length && shots < 1 && moves > 3) { shots++; await same(); await a.waitForTimeout(500); await shot(a, 'taken'); } if (t.st.ev?.k === 'steal' && !stolen) { stolen = true; await same(); await shot(ps[1], 'steal'); } }
  await same(); await a.waitForTimeout(600);
  ok((await table(a)).st.ph === 'over', 'the round ends');
  ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#body table.scores').count()))).every(n => n > 0)), 'the summary is on every phone');
  await shot(a, 'over'); await a.evaluate(() => scrollTo(0, 9999)); await shot(a, 'over-bottom'); await shot(ps[2], 'over-guest');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 5, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await a.waitForTimeout(400); await tap(a, 'begin'); await until(async () => (await table(a)).st.n === 2); await same();
  // 3D: the leader's phone and the others
  for (const p of ps) await tap(p, 'view');
  for (const p of ps) await p.locator('#t3 canvas').waitFor();
  await a.waitForTimeout(4000); const turnPhone = async () => ps[ids.indexOf((await table(a)).st.order[(await table(a)).st.i])];
  { // a tap on my own card at the 3D table plays it, or asks which way
    const p = await turnPhone(), rev = (await table(a)).rev; await shot(p, '3d-turn'); await shot(a, '3d-leader'); ok((await p.locator('.tag3').count()) === 2, 'the 3D table shows the others');
    if (game === 'ruba') { const own = async () => { const t = await table(p); return t.st.order.filter(id => t.st.piles[id].length).length; }; ok(await until(async () => (await p.locator('.heap3').count()) === await own()), 'every pile on the 3D table has its label'); }
    const top = await p.evaluate(() => document.querySelector('.dock')?.getBoundingClientRect().top ?? null); // null: the 3D table did not open
    let done = false; for (const dy of top === null ? [] : [70, 110, 40]) { await p.mouse.click(195, top - dy); if (done = await until(async () => (await table(a)).rev !== rev || await p.locator('#actions [data-do=take]').count(), 2000)) break; }
    ok(done, 'a tap on a 3D card plays it');
    if (await p.locator('#actions [data-do=take]').count()) { await p.locator('#actions [data-do=take]').first().click(); await until(async () => (await table(a)).rev !== rev); }
    await p.waitForTimeout(2500); await shot(p, '3d-mid');
  }
  for (const p of ps) await tap(p, 'view');
  let k = 0; while ((await table(a)).st.ph === 'play' && k++ < 45) await move();
  await tap(a, 'view'); await a.waitForTimeout(3500); await shot(a, '3d-over'); await tap(a, 'view');
  // somebody leaves: the leader's phone plays for them
  await a.waitForTimeout(400); await tap(a, 'begin'); await until(async () => (await table(a)).st.n === 3); await same();
  const z = ps[2]; await tap(z, 'menu'); await tap(z, 'askleave'); await tap(z, 'leave'); ps.pop(); const left = ids.pop();
  let g = 0; while ((await table(a)).st.ph === 'play' && g++ < 60) { const st = (await table(a)).st; if (st.order[st.i] === left) { const rev = (await table(a)).rev; await until(async () => (await table(a)).rev !== rev, 5000); } else await move(); }
  ok((await table(a)).st.ph === 'over', 'a player who leaves does not stop the round');
  for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME'));
  ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
}
if (process.argv[1].endsWith('scopa.browser.mjs')) await run('scopa');
