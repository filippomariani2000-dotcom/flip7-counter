// Bestia on real screens: four phones play hands to the end, flat and in 3D.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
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
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/bestia-${n}.png` });
const state = p => p.evaluate(() => JSON.parse(localStorage['bestia.game']));
const table_ = async p => (await state(p)).table;
const same = (ps, rev) => until(async () => (await Promise.all(ps.map(table_))).every(t => t.rev === rev));
const [a, ...rest] = await Promise.all(['en', 'check', 'it', 'en'].map(phone)), ps = [a, ...rest];
try {
  await a.goto('http://localhost:8080/bestia/'); await a.fill('#me', NAMES[0]); await shot(a, 'home');
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url();
  for (let i = 1; i < 4; i++) { await ps[i].goto(link); await ps[i].fill('#me', NAMES[i]); await ps[i].locator('#joinb:enabled').click(); await ps[i].locator('#players').waitFor(); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(k => k === 4)), '4 phones are seated'); await tap(a, 'begin');
  ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => t.st)), 'the deal reaches every phone');
  const ids = await Promise.all(ps.map(async p => (await state(p)).me));
  const now = async () => { const t = await table_(a), p = ps[ids.indexOf(t.st.turn)]; await same([p], t.rev); await p.waitForTimeout(400); return [t, p]; };
  const moved = async (t, p, what) => { if (!await until(async () => (await table_(a)).rev !== t.rev, 5000)) { await shot(p, 'stuck'); throw Error(`the move did not arrive: ${what}`); } };
  let [t, p] = await now(); await shot(p, 'knock');
  await p.locator('#actions [data-do=mark]').first().click(); await p.waitForTimeout(200); ok((await p.locator('#actions [data-do=mark][aria-pressed=true]').count()) === 1, 'a tap marks a card to change'); await shot(p, 'marked');
  await tap(p, 'knock'); await moved(t, p, 'knock'); ok((await table_(a)).st.swapped[t.st.turn] === 1, 'the card is changed');
  await p.waitForTimeout(400); await p.locator('[data-do=undo]').click(); ok(await until(async () => (await table_(a)).st.in.length === 0), 'undo takes it back');
  { // one passes, the others knock, and the one who passed buys back in
    let [t, p] = await now(); await tap(p, 'pass'); await moved(t, p, 'pass');
    for (let i = 0; i < 3; i++) { [t, p] = await now(); await tap(p, 'knock'); await moved(t, p, 'knock'); }
    [t, p] = await now(); ok(t.st.ph === 'buy', 'who passed is asked to buy'); await shot(p, 'buy'); const pot = t.st.pot;
    await tap(p, 'buy'); await moved(t, p, 'buy'); const s2 = (await table_(a)).st; ok(s2.ph === 'play' && s2.pot === pot + 3 && s2.in.length === 4, 'bought in for the whole stake'); ok(s2.turn === t.st.turn, 'and leads the first trick'); await a.waitForTimeout(300); ok((await a.locator('.trick .pot b').textContent()) === String(s2.pot), 'the pot shows its number');
    await p.waitForTimeout(400); await p.locator('[data-do=undo]').click(); await until(async () => (await table_(a)).st.ph === 'buy');
    for (let i = 0; i < 4; i++) { await p.waitForTimeout(400); const b = (await table_(a)).st; if (b.ph === 'knock' && !b.in.length && !b.out.length) break; const u = await table_(a); const who = ps.find((q, k) => ids[k] === u.by) || p; await who.locator('[data-do=undo]').click().catch(() => a.locator('[data-do=undo]').click()); await until(async () => (await table_(a)).rev !== u.rev, 3000); }
  }
  /** One move with the buttons of whoever has the turn. */
  const move = async () => {
    const [t, p] = await now(), st = t.st, three = await p.locator('#t3').count();
    if (st.ph === 'knock') await tap(p, 'knock');
    else if (st.ph === 'buy') await tap(p, 'nobuy');
    else if (three) { for (let y = 720; y > 380 && (await table_(p)).rev === t.rev; y -= 22) for (const x of [195, 130, 260]) { await p.mouse.click(x, y); await p.waitForTimeout(120); if ((await table_(p)).rev !== t.rev) break; } }
    else await p.locator('#actions [data-do=play]:enabled').first().click();
    await moved(t, p, st.ph);
  };
  for (let i = 0; i < 6; i++) await move();
  await same(ps, (await table_(a)).rev); await a.waitForTimeout(500); await shot(a, 'playing'); await shot(ps[2], 'playing-it');
  for (let i = 0; i < 20 && (await table_(a)).st.ph !== 'over'; i++) await move();
  await same(ps, (await table_(a)).rev); await a.waitForTimeout(600); let st = (await table_(a)).st;
  ok(st.ph === 'over' && (await Promise.all(ps.map(q => q.locator('.scores').count()))).every(k => k === 2), 'the hand ends with a table of scores on every phone'); await shot(a, 'over'); await shot(ps[2], 'over-it');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 8, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(ps[1], 'menu'); await tap(ps[1], 'record'); await ps[1].waitForTimeout(200); await tap(ps[1], 'close');
  await a.waitForTimeout(400); await tap(a, 'begin'); ok(await until(async () => (await table_(a)).st.r === 2), 'the next hand');
  { const [, k] = await now(); await tap(k, 'menu'); await tap(k, 'view'); await k.locator('#t3 canvas').waitFor(); await k.waitForTimeout(3500); await shot(k, '3d-knock'); ok((await k.locator('#actions [data-do=mark]').first().isVisible()), 'in 3D the cards to change can be tapped'); await k.locator('.hud [data-do=view]').click(); await k.waitForTimeout(300); }
  for (let i = 0; i < 4; i++) await move();
  const [t2, q] = await now(); await tap(q, 'menu'); await tap(q, 'view'); await q.locator('#t3 canvas').waitFor(); await q.waitForTimeout(3500); ok((await q.locator('#t3 canvas').count()) === 1, 'the 3D table stays up'); await shot(q, '3d-hand');
  await move(); ok((await table_(q)).st.trick.length === 1, 'a tap on a card in 3D plays it'); await q.waitForTimeout(1500); await shot(q, '3d-one');
  for (let i = 0; i < 20 && (await table_(a)).st.ph !== 'over'; i++) await move(); await q.waitForTimeout(2500); await shot(q, '3d-over');
  if (await q.locator('.hud [data-do=view]').count()) await q.locator('.hud [data-do=view]').click(); await q.waitForTimeout(300); await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); ok(await until(async () => (await Promise.all(ps.map(x => x.locator('#table tbody tr').count()))).every(k => k === 4)), 'the final score on every phone'); await shot(a, 'final'); await shot(ps[2], 'final-it');
} catch (e) { ok(false, e.message.slice(0, 1500)); }
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq|Dinoqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
