// Liar's dice on three phones: a whole game through the real buttons, undo, and the 3D table.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. Phones with lang=check list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  // While the three.js build has no Raycaster, the 3D room cannot open: a stand-in lets the pictures be checked.
  if (!/\bRaycaster\b/.test(await (await fetch('http://localhost:8080/room3d/three-r180.js')).text())) await c.route('**/room3d/room.js', async r => { console.log('WARN three-r180.js lacks Raycaster, using a stand-in'); const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace('new T.Raycaster()', '{ setFromCamera() {}, intersectObjects: () => [] }').replace('new T.Vector2()', '{ set() {} }') }); });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(380); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/dice-${n}.png` });
const state = p => p.evaluate(() => JSON.parse(localStorage['dice.game']));
const table = async p => (await state(p)).table;
const same = ps => until(async () => { const r = (await Promise.all(ps.map(table))).map(t => t.rev); return r.every(x => x === r[0]); });
async function seat(langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/dice/'); await a.fill('#me', NAMES[0]); await a.selectOption('#o-dice', '3'); await shot(a, 'home');
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (const [i, n] of NAMES.slice(1).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', n); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 3)), 'three phones are seated'); await tap(a, 'begin');
  const ids = await Promise.all(ps.map(async p => (await state(p)).me)); await until(async () => (await Promise.all(ps.map(table))).every(t => t.st)); return [ps, ids];
}
const mover = async (ps, ids) => { await same(ps); const st = (await table(ps[0])).st; return ps[ids.indexOf(st.ph === 'show' ? st.res.lost : st.turn)] || ps[0]; };
async function game(langs) {
  const [ps, ids] = await seat(langs), a = ps[0];
  let p = await mover(ps, ids); await shot(p, 'bid-first'); await tap(p, 'face', 5); await tap(p, 'qty', 1); await tap(p, 'bidit');
  ok(await until(async () => (await table(a)).st.bid?.[0] === 2), 'a bid through the buttons');
  { const before = (await table(a)).st.bid; const q = await mover(ps, ids); await shot(q, 'bid-second'); await tap(q, 'bidit'); await until(async () => (await table(a)).st.bid.join() !== before.join()); await tap(q, 'undo');
    ok(await until(async () => (await Promise.all(ps.map(table))).every(t => t.st.bid.join() === before.join())), 'undo takes the bid back on every phone'); }
  p = await mover(ps, ids); await tap(p, 'liar'); ok(await until(async () => (await Promise.all(ps.map(table))).every(t => t.st.ph === 'show')), 'Liar shows the dice on every phone');
  await a.waitForTimeout(400); await shot(ps[1], 'show'); await shot(ps[2], 'show-it');
  const shown = (await table(a)).st; p = await mover(ps, ids); await tap(p, 'roll'); await until(async () => (await table(a)).st.n === 2);
  const dice = await p.locator('.dice.mine').innerHTML(); await tap(p, 'undo'); await until(async () => (await table(a)).st.ph === 'show'); await tap(p, 'roll'); await until(async () => (await table(a)).st.n === 2);
  ok(dice === await p.locator('.dice.mine').innerHTML(), 'rolling again after undo gives the same dice'); ok(shown.n === 1, 'first roll');
  for (let n = 0; n < 40 && (await table(a)).st.ph !== 'over'; n++) {
    const t = await table(a), q = await mover(ps, ids); if (t.st.ph === 'show') await tap(q, 'roll'); else if (t.st.bid) await tap(q, 'liar'); else { await tap(q, 'face', 6); for (let i = 0; i < 3 && !await q.waitForTimeout(200) && await q.locator('[data-do=qty][data-arg="1"]:enabled').count(); i++) await tap(q, 'qty', 1); await tap(q, 'bidit'); }
    await until(async () => (await table(a)).rev !== t.rev);
  }
  ok((await table(a)).st.ph === 'over', 'the game ends'); await same(ps); await a.waitForTimeout(400); await shot(a, 'over'); await shot(ps[1], 'over-b');
  ok((await Promise.all(ps.map(table))).every(t => Object.values(t.score).join() === '1'), 'one point on every phone');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 5, 'the record has lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(a, 'begin'); ok(await until(async () => (await Promise.all(ps.map(table))).every(t => t.st.ph === 'bid' && t.st.n === 1)), 'the next game');
  const z = ps[2]; await tap(z, 'menu'); await tap(z, 'askleave'); await tap(z, 'leave'); ps.pop(); ids.pop(); await a.waitForTimeout(3000);
  const t = await table(a); ok(t.st.ph !== 'over', 'the others go on after somebody leaves'); await shot(a, 'left');
  await Promise.all(ps.map(x => x.context().close()));
}
async function room(langs) {
  const [ps, ids] = await seat(langs), a = ps[0];
  await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3500); await shot(a, '3d-start');
  for (let i = 0; i < 2; i++) { const t = await table(a), q = await mover(ps, ids); await tap(q, 'bidit'); await until(async () => (await table(a)).rev !== t.rev); }
  await a.waitForTimeout(2000); await shot(a, '3d-bid');
  let q = await mover(ps, ids); for (let i = 0; i < 3 && q !== a; i++) { const t = await table(a); await tap(q, 'bidit'); await until(async () => (await table(a)).rev !== t.rev); q = await mover(ps, ids); }
  await a.waitForTimeout(1500); await shot(a, '3d-mine'); await tap(q, 'liar'); await until(async () => (await table(a)).st.ph === 'show'); await a.waitForTimeout(2500); await shot(a, '3d-show');
  ok((await a.locator('.tag3').count()) === 2, 'the 3D table shows the others');
}
await game(['check', 'check', 'it']).catch(e => ok(false, e.message.slice(0, 1500)));
await room(['en', 'en', 'en']).catch(e => ok(false, e.message.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
