// One phone with three bots at poker and at 7 e 1/2, in the normal and in the 3D view, then a second phone. Needs docs/ on port 8080 and brokers
// on 9001 and 9002. Screenshots in /tmp/shots.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; }, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await wait(100); } return false; };
async function phone(lang = 'check') {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { const t = m.text(); if (t.startsWith('MISSING')) missing.add(t.slice(8)); else if (m.type() === 'error' && !/404/.test(t)) errs.push(t); }); return p;
}
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}`).last().click();
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/cards-${n}.png` });
const state = (p, g) => p.evaluate(k => JSON.parse(localStorage.getItem(k + '.game')), g), isBot = p => /^bot/.test(p.dev);
const seated = async (p, g) => Object.values((await state(p, g)).players).filter(q => !q.left);
const done = s => (s.table ? s.table.past[0]?.n : s.sette.past[0]?.n) || 0;
async function open(g) {
  const a = await phone(); await a.goto(`http://localhost:8080/${g}/`); await a.fill('#me', 'Annaqq'); await a.selectOption('#r-cards', '1'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); await tap(a, 'close');
  await tap(a, 'bots'); for (const l of [1, 2, 2]) { await tap(a, 'addbot', l); await wait(100); } await a.locator('[data-do=botlevel]').nth(1).click(); await wait(200); await shot(a, `${g}-sheet`);
  const list = (await seated(a, g)).filter(isBot); ok(list.length === 3 && list.filter(q => q.dev === 'bot1').length === 2, `${g}: three bots, one changed to easy`); await tap(a, 'dropbot', list[0].id); await wait(100); await tap(a, 'addbot', 2); await wait(100);
  ok((await seated(a, g)).filter(isBot).length === 3, 'one taken off and another added'); await a.locator('dialog [data-do=close]').last().click(); ok(/bot/.test(await a.textContent('#players')), 'the scoreboard shows the levels'); return a;
}
/** Plays until `n` rounds are over, with the buttons of the phones in `ps`. */
async function play(ps, g, n, step) {
  const end = Date.now() + 200000;
  while (Date.now() < end) {
    const s = await state(ps[0], g); if (done(s) >= n) return true;
    for (const p of ps) { if (await p.locator('#alert:not([hidden]) [data-do=seen]').count()) await tap(p, 'seen').catch(() => {}); await step(p, await state(p, g)).catch(e => { if (!/Timeout|detached/.test(e.message)) throw e; }); }
    await wait(120);
  }
  return false;
}
let peeked = 0;
async function poker(p, s) {
  const h = s.table.hand;
  if (!h) { if (await p.locator('#tail [data-do=askbuy]').count() && /^0/.test(await p.textContent('#count'))) { await tap(p, 'askbuy'); await tap(p, 'buy'); } else if (await p.locator('[data-do=deal]').count()) await tap(p, 'deal'); return; }
  if (h.show) { if (await p.locator('[data-do=payout]').count()) await tap(p, 'payout'); return; }
  peeked += await p.locator('#players .show .pc').count(); // nobody's cards before the showdown
  if (h.turn === s.me && await p.locator('#actions .three').count()) await p.locator('#actions [data-arg=call], #actions [data-arg=check]').click(); else if (h.turn !== s.me && s.players[h.turn] && isBot(s.players[h.turn]) && await p.locator('[data-do=actfor]').count()) ok(!(await p.locator('[data-do=actfor]').textContent().catch(() => '')).includes('🤖'), 'no acting for a bot');
}
async function sette(p, s) {
  const h = s.sette.hand;
  if (!h) { if (await p.locator('#tail [data-do=askbuy]').count() && /no chips/.test(await p.textContent('#tail') + await p.textContent('#seats7').catch(() => ''))) { await tap(p, 'askbuy', 20); await tap(p, 'buy'); } else if (await p.locator('[data-do=deal7]:not(.soft)').count()) await tap(p, 'deal7'); return; }
  if (h.turn === s.me) await tap(p, h.cards[s.me].reduce((n, c) => n + (c % 10 < 7 ? c % 10 + 1 : 0.5), 0) < 5 ? 'card7' : 'stay7');
}
for (const [g, step, more] of [['poker', poker, 3], ['chips', sette, 5]]) {
  const a = await open(g); const t = Date.now();
  ok(await play([a], g, more, step), `${g}: ${more} rounds with the bots, ${Math.round((Date.now() - t) / 1000)} s`); await shot(a, `${g}-flat`);
  await tap(a, 'menu'); await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); const d0 = done(await state(a, g));
  ok(await play([a], g, d0 + 2, step), `${g}: two more in 3D`); await wait(1500); await shot(a, `${g}-3d`);
  const c = await phone('it'); await c.goto(a.url()); await c.fill('#me', 'Beaqq'); await c.locator('#joinb:enabled').waitFor(); await wait(1500); ok(!/🤖/.test(await c.textContent('#known')), 'the seats of the bots are not offered'); await c.click('#joinb'); await c.locator('#count').waitFor();
  ok(await until(async () => (await seated(a, g)).length === 5), 'a second phone joins'); const d1 = done(await state(a, g));
  ok(await play([a, c], g, d1 + 3, step), `${g}: and plays along`); await shot(c, `${g}-second`);
  ok(await until(async () => { const [x, y] = [await state(a, g), await state(c, g)], r = s => (s.table || s.sette).rev; return r(x) === r(y); }), 'both phones agree');
  ok(/bot (facile|normale)/.test(await c.textContent('body')), 'the other phone sees who is a bot, in Italian');
  // finish what is running: then the leader goes to real cards, and the bots leave
  for (let i = 0; i < 900; i++) { const s = await state(a, g), h = g === 'poker' ? s.table.hand : s.sette.hand; if (!h) { if (g === 'chips') { await tap(a, 'menu'); if (!(await state(a, g)).sette.hand) break; await tap(a, 'close'); } else break; } for (const p of [a, c]) if (h) await step(p, await state(p, g)).catch(() => {}); await wait(100); }
  if (g === 'poker') await tap(a, 'menu'); await tap(a, 'newleader'); ok((await a.locator('[data-do=nominate]').count()) === 1, 'a bot can\'t become the leader'); await a.locator('dialog [data-do=close]').last().click();
  await tap(a, 'menu'); await tap(a, 'rules'); await a.selectOption('#r-cards', '0'); await tap(a, 'saverules'); ok(await until(async () => (await seated(a, g)).length === 2 && (await seated(c, g)).length === 2), `${g}: with real cards the bots leave`); await tap(a, 'menu'); ok(!(await a.locator('[data-do=bots]').count()), 'and so does the button'); await tap(a, 'close');
  await shot(a, `${g}-real`); await a.context().close(); await c.context().close();
}
ok(!peeked, 'no cards of a bot were shown before the showdown'); ok(!errs.length, 'no script errors ' + [...new Set(errs)].slice(0, 4).join(' / '));
const odd = [...missing].filter(t => !/Annaqq|Beaqq|🤖/.test(t)); if (odd.length) console.log(`     no Italian: ${odd.slice(0, 10).join(' | ')}`); await b.close();
