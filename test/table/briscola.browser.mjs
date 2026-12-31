// Briscola on real screens: three phones play a game, then five play the secret partner, flat and in 3D.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq', 'Elenaqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click();
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/briscola-${n}.png` });
const state = p => p.evaluate(() => JSON.parse(localStorage['briscola.game']));
const table_ = async p => (await state(p)).table;
const same = (ps, rev) => until(async () => (await Promise.all(ps.map(table_))).every(t => t.rev === rev));
async function table(n, goal, langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/briscola/'); await a.fill('#me', NAMES[0]); await a.selectOption('#o-goal', String(goal)); if (n === 3) await shot(a, 'home');
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (let i = 1; i < n; i++) { const p = await phone(langs[i] || 'en'); await p.goto(link); await p.fill('#me', NAMES[i]); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(k => k === n)), `${n} phones are seated`); await tap(a, 'begin');
  ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => t.st)), 'the deal reaches every phone');
  return [ps, await Promise.all(ps.map(async p => (await state(p)).me))];
}
/** One move by whoever has the turn, on their own phone, with the buttons they see. */
async function move(ps, ids) {
  const t = await table_(ps[0]), st = t.st, p = ps[ids.indexOf(st.turn)]; await same([p], t.rev); await p.waitForTimeout(400);
  if (st.ph === 'bid') await p.locator(st.bid.pos < 0 ? '#actions [data-do=bid][data-arg=r0]' : '#actions [data-do=bid][data-arg=pass]').click();
  else if (st.ph === 'suit') await p.locator('#actions [data-do=suit]').nth(1).click();
  else if (await p.locator('#t3').count()) { for (let y = 700; y > 420 && (await table_(p)).rev === t.rev; y -= 25) { await p.mouse.click(195, y); await p.waitForTimeout(250); } } // in 3D the card itself is tapped
  else await p.locator('#actions [data-do=play]').first().click();
  if (!await until(async () => (await table_(ps[0])).rev !== t.rev, 5000)) { await shot(p, 'stuck'); throw Error(`the move did not arrive: ${st.ph} ${JSON.stringify(st.trick)}`); }
}
async function finishRound(ps, ids, shots = {}) {
  for (let i = 0; i < 80; i++) { const t = await table_(ps[0]); if (t.st.ph === 'over') break; await move(ps, ids); if (shots[i]) { await ps[0].waitForTimeout(400); await shot(ps[0], shots[i]); await shot(ps[1], shots[i] + '-b'); } }
  await same(ps, (await table_(ps[0])).rev);
}
async function three() {
  const [ps, ids] = await table(3, 1, ['en', 'check', 'it']), a = ps[0];
  { // a tap out of turn does nothing, undo takes a card back everywhere
    let st = (await table_(a)).st; const other = ps[ids.indexOf(ids.find(i => i !== st.turn))]; await other.waitForTimeout(300); await other.locator('#actions [data-do=play]').first().click(); await other.waitForTimeout(300); ok((await table_(a)).st.trick.length === 0, 'out of turn nothing happens');
    const p = ps[ids.indexOf(st.turn)]; await shot(p, 'turn'); await move(ps, ids); st = (await table_(a)).st; ok(st.trick.length === 1, 'a tap plays the card');
    await p.waitForTimeout(400); await p.locator('[data-do=undo]').click(); ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => t.st.trick.length === 0)), 'undo takes it back on every phone'); await p.waitForTimeout(400);
  }
  await move(ps, ids); await move(ps, ids); await a.waitForTimeout(400); await shot(a, 'two'); await move(ps, ids); await same(ps, (await table_(a)).rev); await a.waitForTimeout(400);
  ok((await Promise.all(ps.map(p => p.locator('.played .win').count()))).every(k => k === 1), 'every phone sees the finished trick'); await shot(a, 'took'); await shot(ps[2], 'took-it');
  await finishRound(ps, ids); await a.waitForTimeout(500); const st = (await table_(a)).st;
  ok(st.ph === 'over' && (await Promise.all(ps.map(p => p.locator('.scores thead th').count()))).every(k => k === 3), 'the round ends with a summary on every phone'); await shot(a, 'over'); await shot(ps[2], 'over-it');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 10, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await a.waitForTimeout(400); await tap(a, st.win ? 'finish' : 'begin'); ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => (st.win ? t.ended : t.st.r === 2))), st.win ? 'the final score on every phone' : 'the next round after a tie');
  await Promise.all(ps.map(p => p.context().close()));
}
async function five() {
  const [ps, ids] = await table(5, 3, ['en', 'check', 'it']), a = ps[0];
  let t = await table_(a); const first = ps[ids.indexOf(t.st.turn)]; await first.waitForTimeout(500); await shot(first, 'bid');
  await move(ps, ids); for (let i = 0; i < 4; i++) await move(ps, ids);
  t = await table_(a); ok(t.st.ph === 'suit', 'the auction ends with one caller'); const c = ps[ids.indexOf(t.st.turn)]; await same([c], t.rev); await c.waitForTimeout(400); await shot(c, 'suit');
  await move(ps, ids); await same(ps, (await table_(a)).rev); await a.waitForTimeout(500);
  const roles = await Promise.all(ps.map(p => p.locator('.role').count())); ok(roles.reduce((x, y) => x + y) === 1, 'one phone alone knows about the partner'); await shot(ps[roles.indexOf(1)], 'partner');
  // 3D with eight cards: the one whose turn it is taps a card on the table
  t = await table_(a); const p = ps[ids.indexOf(t.st.turn)]; await tap(p, 'menu'); await tap(p, 'view'); await p.locator('#t3 canvas').waitFor(); await p.waitForTimeout(3500); await shot(p, '3d-hand');
  const in3d = await p.locator('#t3 canvas').count(); await move(ps, ids); ok(in3d && (await table_(p)).st.trick.length === 1, 'a tap on a card in 3D plays it'); await p.waitForTimeout(1500); await shot(p, '3d-one');
  await same(ps, (await table_(p)).rev);
  for (let i = 0; i < 4; i++) await move(ps, ids); await p.waitForTimeout(2500); await shot(p, '3d-trick'); await shot(ps[ids.indexOf(ids.find(i => i !== t.st.turn))], 'eight');
  await finishRound(ps, ids); await p.waitForTimeout(2000); await shot(p, '3d-over'); const st = (await table_(a)).st;
  ok(st.ph === 'over' && !st.win, 'the call game round ends'); await a.waitForTimeout(400); await shot(a, 'call-over'); await shot(ps[2], 'call-over-it');
  await Promise.all(ps.map(q => q.context().close()));
}
const what = process.argv.slice(2);
if (!what.length || what.includes('3')) await three().catch(e => ok(false, e.message.slice(0, 1500)));
if (!what.length || what.includes('5')) await five().catch(e => ok(false, e.message.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq|Dinoqq|Elenaqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
