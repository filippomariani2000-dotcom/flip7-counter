// Secret code on simulated phones: making codes, cracking at the same time, the limit, reload, leaving, the result and the board in 3D.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. One phone runs with lang=check and lists phrases without Italian.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
if (process.argv.length < 3) { // the three parts side by side, each with its own browser
  const all = await Promise.all(['flat', 'big', '3d'].map(k => new Promise(r => { let out = ''; const c = spawn(process.execPath, [process.argv[1], k]); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => { console.log(out.trim()); r(code); }); })));
  process.exit(all.some(Boolean) ? 1 : 0);
}
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Darioqq', 'Elenaqq', 'Fabioqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(370); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n, full = false) => p.screenshot({ path: `/tmp/shots/code-${n}.png`, fullPage: full });
const state = p => p.evaluate(() => JSON.parse(localStorage['code.game']));
const st_ = async p => (await state(p)).table.st;
let ps = [], ids = [];
async function setup(opts, langs) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/code/'); await a.fill('#me', NAMES[0]);
  for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v));
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, lang] of langs.slice(1).entries()) { const p = await phone(lang); await p.goto(link); await p.fill('#me', NAMES[i + 1]); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(c => c === langs.length));
  ids = await Promise.all(ps.map(async p => (await state(p)).me)); await tap(a, 'begin'); await Promise.all(ps.map(p => p.locator('.pal').waitFor()));
}
const fill = async (p, pegs) => { for (const c of pegs) { await p.locator(`[data-do=color][data-arg="${c}"]:enabled`).click(); await p.waitForTimeout(40); } };
/** Taps the slots to take their pegs out. */
const empty = async (p, ...at) => { for (const i of at) { await p.locator('[data-do=slot]').nth(i).click(); await p.waitForTimeout(40); } };
const made = p => p.evaluate(async () => { const G = await import('./game.js'), s = JSON.parse(localStorage['code.game']), b = G.boards(s).by[s.me]; return b.list.length; });
const guess = async (p, pegs) => { const n = await made(p); await fill(p, pegs); await tap(p, 'check'); if (!await until(async () => await made(p) === n + 1)) throw Error('the guess did not count'); };
const phase = (p, ph) => until(async () => (await st_(p)).ph === ph);
/** Everything needed for a turn is in sight without scrolling. */
const fits = p => p.evaluate(() => { const bar = document.querySelector('#bar').getBoundingClientRect(), bd = document.querySelector('.code-b').getBoundingClientRect(); return { board: Math.round(bd.bottom), bar: Math.round(bar.top), end: Math.round(bar.bottom), small: Math.round(Math.min(...[...document.querySelectorAll('.pal .peg,.slots button')].map(e => e.getBoundingClientRect().width))) }; });
const A = [0, 1, 2, 3], close = () => Promise.all(ps.map(p => p.context().close()));
async function flat() {
  await setup({}, ['check', 'check', 'it']); let [a, z, it] = ps; await shot(a, 'make');
  await fill(a, [0, 1]); await empty(a, 0); await fill(a, [0, 2, 3]); ok((await a.locator('.slots').textContent()) === '1234', 'a tapped peg goes out and the next color takes its place');
  await shot(a, 'make2'); await tap(a, 'ready'); ok(await until(async () => (await a.locator('#actions').textContent()).includes('1 of 3')), 'one of three is ready'); await shot(a, 'made');
  await tap(a, 'unready'); ok(await until(async () => (await a.locator('.slots').textContent()) === '1234'), 'the code can be changed'); await tap(a, 'ready');
  await fill(z, A); await tap(z, 'ready'); await tap(it, 'random'); await it.waitForTimeout(100); await shot(it, 'it-make'); await empty(it, 3, 2, 1, 0); await fill(it, A); await tap(it, 'ready');
  ok((await Promise.all(ps.map(p => phase(p, 'crack')))).every(Boolean), 'the cracking starts when all are ready'); await a.locator('.code-b').waitFor();
  await shot(a, 'crack0'); await Promise.all([guess(a, [0, 0, 1, 1]), guess(z, [3, 2, 1, 0]), guess(it, [4, 4, 4, 0])]);
  ok(await a.locator('.ans').first().getAttribute('aria-label') === '1 right place, 1 wrong place', 'the answer is right');
  await fill(a, [5, 5]); await a.reload(); await a.locator('.code-b').waitFor(); ok(await made(a) === 1 && (await a.locator('.slots').textContent()) === '66', 'a reload keeps the guesses and the open row');
  await empty(a, 0, 1);
  ok(await until(async () => (await a.locator('.strip').textContent()).includes('1 guess')) && await a.locator('.strip .peg').count() === 0, 'the others: counts, no colors');
  for (let i = 0; i < 8; i++) await guess(a, [5, 4, i % 4, 5]); let f = await fits(a); ok(f.board <= f.bar && f.end <= 780 && f.small >= 44, `the last of 10 rows fits: board ends at ${f.board}, buttons from ${f.bar} to ${f.end}, taps ${f.small} px`); await shot(a, 'crack9');
  await guess(z, [0, 0, 0, 0]); await guess(it, [0, 1, 4, 4]); await guess(z, A); await until(async () => (await it.locator('#head').textContent()).includes('ultimo')); await shot(it, 'it-crack');
  ok(await until(async () => await a.locator('.slots').count() === 0), 'past the limit: finished'); await a.waitForTimeout(400); await shot(a, 'done');
  await tap(a, 'watch', ids[1]); await a.waitForTimeout(100); ok((await a.locator('.code-b .pegs').last().textContent()) === '1234', 'who has finished may watch a board'); await shot(a, 'watch');
  await guess(it, [0, 1, 2, 4]); // the limit is 3
  ok((await Promise.all(ps.map(p => phase(p, 'over')))).every(Boolean), 'the round ends by itself'); const s = await state(a); ok(s.table.st.won.join() === ids[1] && s.table.score[ids[1]] === 1, 'the fewest guesses win a point');
  await a.waitForTimeout(300); await shot(a, 'over', true); await shot(it, 'it-over', true); await shot(z, 'over-top');
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok(await a.locator('#rec .rec-c').count() === 3, 'the record shows the codes and guesses'); await shot(a, 'record'); await tap(a, 'close');
  // next round: two late ones, one leaves, the leader ends the round
  await tap(a, 'begin'); await a.locator('.pal').waitFor(); await fill(a, A); await tap(a, 'ready'); await tap(a, 'force'); ok(await phase(z, 'crack'), 'start without the others');
  await z.locator('.code-b').waitFor(); await guess(z, [5, 5, 5, 5]); await tap(it, 'menu'); await tap(it, 'askleave'); await tap(it, 'leave');
  for (let i = 0; i < 10 && await a.locator('.slots').count(); i++) await guess(a, [i % 6, i % 5, i % 4, 5]);
  await until(async () => await a.locator('[data-do=askfinish]').count() === 1); await shot(a, 'wait'); await tap(a, 'askfinish'); await a.waitForTimeout(200); await shot(a, 'askfinish'); await tap(a, 'finish'); ok(await phase(z, 'over'), 'the leader ends the round for somebody away');
  await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3500); await shot(a, '3d-two');
  await close();
}
async function big() {
  await setup({ who: 1, level: 1, tries: 12, rep: 0 }, ['check', 'en', 'en', 'en', 'en', 'it']); const [a, z] = ps; ok(await a.locator('.code-b').count() === 1, 'one code for all: straight to the cracking');
  await fill(a, [0]); ok(await a.locator('[data-do=color]:disabled').count() === 1, 'no color twice'); await empty(a, 0);
  const code = await a.evaluate(async () => { const G = await import('./game.js'), s = JSON.parse(localStorage['code.game']); return G.boards(s).by[s.me].code; }), wrong = i => { const l = [0, 1, 2, 3, 4, 5, 6, 7].map(c => (c + i) % 8).slice(0, 5); return l.join() === code.join() ? [...l].reverse() : l; };
  for (let i = 0; i < 11; i++) await guess(a, wrong(i)); const f = await fits(a); ok(f.small >= 43, `taps ${f.small} px with 8 colors`); console.log(`     12 rows of 5, six players: board ends at ${f.board}, buttons start at ${f.bar}`); await shot(a, 'big');
  await tap(a, 'view'); await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3500); await fill(a, [7, 6]); await a.waitForTimeout(900); await shot(a, '3d-big'); await tap(a, 'view'); await a.locator('.code-b').waitFor();
  for (const p of ps.slice(1)) await guess(p, wrong(3)); for (const p of ps.slice(1, 4)) await guess(p, code); await guess(ps[4], wrong(5)); await guess(ps[5], wrong(6));
  ok(await phase(a, 'over'), 'six players, a tie of three'); await a.waitForTimeout(300); ok((await st_(a)).won.length === 3, 'each of them gets the point'); await shot(a, 'big-over', true); await close();
}
async function three() {
  await setup({}, ['check', 'en', 'it']); const [a, z, it] = ps; for (const p of ps) { await fill(p, [2, 2, 5, 1]); await tap(p, 'ready'); } await tap(a, 'view');
  await a.locator('#t3 canvas').waitFor(); await a.waitForTimeout(3000); await shot(a, '3d-start');
  const still = async i => { let was = null; for (let k = 0; k < 40; k++) { const q = await a.evaluate(i => document.querySelector('#t3 canvas').propPoint?.(i), i); if (q && was && Math.hypot(q.x - was.x, q.y - was.y) < 1) return q; was = q; await a.waitForTimeout(200); } return was; };
  await fill(a, [0, 1, 2, 3]); let good = 0; for (const i of [2, 0, 3, 1]) { const q = await still(i); await a.touchscreen.tap(q.x, q.y); if (await until(async () => JSON.parse(await a.evaluate(() => localStorage['code.row'])).pegs[i] === null, 2500)) good++; await fill(a, [4]); }
  ok(good === 4, `a tap on a slot of the 3D board empties it (${good} of 4)`); await a.waitForTimeout(500); await shot(a, '3d-row');
  await tap(a, 'check'); await until(async () => await made(a) === 1); for (const g of [[0, 2, 1, 1], [2, 2, 3, 3], [5, 2, 3, 1], [1, 5, 2, 2], [0, 3, 5, 1], [2, 4, 5, 0], [3, 2, 5, 5]]) await guess(a, g);
  await fill(a, [2, 2]); await guess(z, [2, 5, 5, 1]); await a.waitForTimeout(1500); await shot(a, '3d-many'); const dock = await a.locator('.dock').boundingBox(); ok(dock.height < 190, `the dock is ${dock.height} px high`);
  for (let i = 0; i < 2; i++) { const q = await still(i); await a.touchscreen.tap(q.x, q.y); await a.waitForTimeout(150); }
  await fill(a, [2, 2, 5, 1]); await tap(a, 'check'); await a.waitForTimeout(1500); await shot(a, '3d-done'); await guess(z, [2, 2, 5, 1]); await a.waitForTimeout(600); await shot(a, '3d-shout'); await guess(it, [2, 2, 5, 0]); await guess(it, [2, 2, 5, 3]);
  ok(await phase(a, 'over'), 'a whole round in 3D'); await a.waitForTimeout(3000); await shot(a, '3d-over'); await tap(it, 'view'); await it.waitForTimeout(4000); await shot(it, '3d-it'); await tap(a, 'watch', ids[1]); await a.waitForTimeout(1200); await shot(a, '3d-watch');
  await tap(a, 'view'); await a.locator('.all').waitFor(); ok(true, 'back to the normal view'); await close();
}
const what = process.argv.slice(2);
for (const [k, f] of Object.entries({ flat, big, '3d': three })) if (what.includes(k)) await f().catch(e => ok(false, e.stack.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(/(Anna|Bea|Carlo|Dario|Elena|Fabio)qq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
