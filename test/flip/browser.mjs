// Virtual Flip 7 on four phones: whole games in every version, undo, somebody leaving, and the 3D table.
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
const tapped = new Map();
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click().then(() => tapped.set(p, Date.now()));
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/flip-${n}.png` });
const state = p => p.evaluate(() => JSON.parse(localStorage['flip.game']));
const table_ = async p => (await state(p)).table;
async function table(v, goal, langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/flip/'); await a.fill('#me', NAMES[0]); await a.selectOption('#o-v', String(v)); await a.selectOption('#o-goal', String(goal)); await shot(a, 'home');
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(), ps = [a];
  for (const [i, n] of NAMES.slice(1).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', n); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(n => n === 4)), `version ${v}: four phones are seated`); await tap(a, 'begin'); return ps;
}
const same = ps => until(async () => { const r = (await Promise.all(ps.map(table_))).map(t => t.rev); return r.every(x => x === r[0]); });
/** One move by whoever has to act, on their own phone, with the buttons they see. */
const seen = new Set();
async function move(ps, ids, bold = 22) {
  const a = ps[0], t = await table_(a), st = t.st, q = st.q[0], id = q ? q.id : st.turn, p = ps[ids.indexOf(id)], rev = t.rev, name = q ? `${q.k}${q.c || ''}${st.v}` : 'turn';
  await until(async () => (await table_(p)).rev === rev); await p.waitForTimeout(Math.max(40, 400 - Date.now() + (tapped.get(p) || 0))); // a second tap right after the first is taken for a slip
  if (!seen.has(name)) { seen.add(name); await p.waitForTimeout(350); await shot(p, name); }
  const bar = p.locator('#actions');
  if (!q) { const pts = +(await p.locator('.mine strong, #count').first().textContent().then(s => s.replace('−', '-'))) || 0, stay = bar.locator('[data-do=stay]'); (await stay.count()) && pts >= bold ? await stay.click() : await bar.locator('[data-do=hit]').click(); }
  else if (q.k === 'flip') await bar.locator('[data-do=flip]').click();
  else if (q.c === 'SW') { await bar.locator('[data-do=swap]').first().click(); await p.waitForTimeout(60); const o = bar.locator('[data-do=swap]:enabled'); await o.last().click(); } else { const o = bar.locator('[data-do=use]'); await o.nth(Math.floor(Math.random() * await o.count())).click(); }
  tapped.set(p, Date.now());
  if (!await until(async () => (await table_(a)).rev !== rev, 5000)) { await shot(p, 'stuck'); const u = (await table_(p)); throw Error(`the move did not arrive: ${name} ${p === a} rev ${rev} ${u.rev} ${JSON.stringify({ ...u.st, deck: 0, trash: 0 })}`); }
}
async function round(ps, ids, bold) { let n = 0; while ((await table_(ps[0])).st.ph === 'play' && n++ < 150) await move(ps, ids, bold); }
async function game(v, goal, langs) {
  const ps = await table(v, goal, langs), a = ps[0], ids = await Promise.all(ps.map(async p => (await state(p)).me)); await until(async () => (await table_(a)).st);
  while ((await table_(a)).st.q.length) await move(ps, ids);
  { // undo by the player who moved
    const st = (await table_(a)).st, p = ps[ids.indexOf(st.turn)]; await until(async () => (await table_(p)).st?.turn === st.turn); await p.waitForTimeout(400); await p.locator('#actions [data-do=hit]').click(); await until(async () => (await table_(a)).st.deck.length < st.deck.length); await p.waitForTimeout(400);
    await p.locator('[data-do=undo]').click(); ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => JSON.stringify(t.st) === JSON.stringify(st))), 'undo puts the card back on every phone'); await p.waitForTimeout(400);
  }
  let n = 0; for (;;) { await round(ps, ids, [22, 60, 30][n % 3]); await same(ps); const t = await table_(a); if (n < 2) { await a.waitForTimeout(300); await shot(ps[1], `over${v}${n}`); } if (t.st.win || n++ > 25) break; await a.waitForTimeout(360); await tap(a, 'begin'); await until(async () => (await table_(a)).st.n > t.st.n); }
  const t = await table_(a); ok(!!t.st.win && Math.max(...Object.values(t.score)) >= goal, `version ${v}: a whole game, ${t.st.n} rounds, ${Object.values(t.score).join(' ')}`); await shot(ps[1], `win${v}`);
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) > 5, 'the record has lines'); await shot(a, `record${v}`); await tap(a, 'close');
  await a.waitForTimeout(360); await tap(a, 'finish'); ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#won').textContent()))).every(Boolean)), 'the final score on every phone'); await shot(ps[2], `end${v}`);
  await tap(a, 'askagain'); await tap(a, 'again'); await a.waitForTimeout(300); await tap(a, 'begin'); await until(async () => (await table_(a)).st?.ph === 'play'); // leaving in the middle of a round
  const st = (await table_(a)).st, z = ps[3]; await tap(z, 'menu'); await tap(z, 'askleave'); await tap(z, 'leave'); ps.pop(); ids.pop(); let k = 0; while ((await table_(a)).st.ph === 'play' && k++ < 80) { const s = (await table_(a)).st, w = s.q[0]?.id || s.turn; if (ids.includes(w)) await move(ps, ids, 15); else await a.waitForTimeout(250); }
  ok((await table_(a)).st.ph === 'over', 'a player who leaves does not stop the round'); await Promise.all(ps.map(p => p.context().close()));
}
async function room() {
  const ps = await table(1, 200, ['en', 'en', 'en', 'it']), a = ps[0], ids = await Promise.all(ps.map(async p => (await state(p)).me)); await until(async () => (await table_(a)).st);
  await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3000); await shot(a, '3d-start');
  let shots = 0; for (let i = 0; i < 26 && (await table_(a)).st.ph === 'play'; i++) { const st = (await table_(a)).st; await move(ps, ids, 45); if ([7, 14].includes(i) || st.q[0]?.id === ids[0] && shots++ < 3) { await a.waitForTimeout(1800); await shot(a, `3d-${i}`); } }
  await round(ps, ids, 10); await a.waitForTimeout(1500); await shot(a, '3d-over'); ok((await a.locator('.tag3').count()) === 3, 'the 3D table shows the others'); await Promise.all(ps.map(p => p.context().close()));
}
const what = process.argv.slice(2);
if (!what.length || what.includes('0')) await game(0, 200, ['check', 'check', 'en', 'it']).catch(e => ok(false, e.message.slice(0, 1500)));
if (!what.length || what.includes('1')) await game(1, 100, ['check', 'check', 'en', 'it']).catch(e => ok(false, e.message.slice(0, 1500)));
if (!what.length || what.includes('2')) await game(2, 100, ['check', 'check', 'en', 'it']).catch(e => ok(false, e.message.slice(0, 1500)));
if (!what.length || what.includes('3d')) await room().catch(e => ok(false, e.message.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq|Dinoqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
