// Malga on three simulated phones: a whole short game through the buttons, undo, reload, somebody leaving, the final score.
// With the argument `big` the same on the grand farm. Needs docs/ on port 8080 and brokers on 9001 and 9002. Two phones run with lang=check and list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set(), done = {};
const BIG = process.argv.includes('big');
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 50)); } return false; };
async function phone(lang, width) {
  const c = await b.newContext({ viewport: { width, height: 760 }, serviceWorkers: 'block', hasTouch: true, isMobile: true });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'], a = await phone('check', 390), ps = [a]; await a.goto('http://localhost:8080/malga/'); await a.fill('#me', NAMES[0]); await a.selectOption('#o-years', '2');
if (BIG) await a.selectOption('#o-big', '1');
await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url();
for (const [i, l] of ['check', 'it'].entries()) { const p = await phone(l, 360); await p.goto(link); await p.fill('#me', NAMES[i + 1]); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
await a.locator('[data-do=close]').last().click(); await until(async () => (await a.locator('#players li').count()) === 3); await a.locator('[data-do=begin]').click();
const game = p => p.evaluate(() => JSON.parse(localStorage['malga.game'])), st = async p => (await game(p)).table.st, key = s => JSON.stringify([s.r, s.ph, s.turn, s.doing, s.at]);
await until(async () => (await Promise.all(ps.map(st))).every(s => s?.ph === 'play'));
const ids = {}; for (const p of ps) ids[(await game(p)).me] = p;
const any = async l => { const n = await l.count(); if (!n) return false; await l.nth(Math.floor(Math.random() * n)).click(); return true; };
const narrow = []; let moves = 0, left = null, undone = false;
/** One tap-through of whoever has the turn; true when the table changed. */
async function move() {
  const s = await st(a), k = key(s), p = ids[s.turn]; if (!p || p === left) return until(async () => key(await st(a)) !== k);
  await until(async () => key(await st(p)) === k); await p.waitForTimeout(370);
  if (await p.locator('[data-do=gotit]').count()) await p.locator('[data-do=gotit]').click();
  if (s.doing) {
    done[s.doing.a] = 1;
    if (s.doing.a === 'land') { await any(p.locator('.plot.pick')); await p.waitForTimeout(100); await any(p.locator('[data-do=shape]:enabled')); }
    else { // any button of the job; Done only when it is there (a feast needs two foods first)
      const end = p.locator('[data-do=done]'), buttons = p.locator('#body .do:enabled');
      if (s.doing.k > 0 && await end.count() && (Math.random() < 0.5 || !await buttons.count())) await end.click();
      else await any(buttons);
    }
  } else {
    if (!await p.locator('[data-do=pick]').count()) await p.locator('[data-do=tab][data-arg=village]').click();
    const free = (await p.locator('.tile:not(.off)').evaluateAll(l => l.map(e => e.dataset.arg))).filter(x => x !== 'work'), fresh = free.filter(x => !done[x]), to = (fresh.length ? fresh : free.length ? free : ['work']).sort(() => Math.random() - 0.5)[0];
    await p.locator(`[data-do=pick][data-arg=${to}]`).click(); await p.locator('[data-do=send]').click(); done[to] = 1;
  }
  const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 0) narrow.push(w);
  const good = await until(async () => key(await st(p)) !== k && key(await st(a)) === key(await st(p))); if (good) moves++; return good;
}
let fine = true;
while (fine && moves < (BIG ? 700 : 300) && (await st(a)).ph === 'play') {
  fine = await move();
  if (moves === 5 && !undone) {
    undone = true; const was = await st(a), n = (await game(a)).table.L; await a.waitForTimeout(400); await a.locator('[data-do=undo]:visible').first().click();
    ok(await until(async () => { const g = await game(ps[1]); return g.table.L < n && key(g.table.st) !== key(was); }), 'undo takes the last move back on every phone');
    await ps[1].reload(); await ps[1].locator('.tile,.plot').first().waitFor(); ok(key(await st(ps[1])) === key(await st(a)), 'after a reload the same farm and turn');
  }
  if (moves === 24 && !left) { left = ps[2]; await left.locator('[data-do=menu]').click(); await left.locator('[data-do=askleave]').click(); await left.locator('[data-do=leave]').click(); ok(await until(async () => Object.values((await game(a)).players).some(p => p.left)), 'one player leaves'); }
}
const end = await st(a); ok(end.ph === 'over', `the game ends by itself (${moves} moves, season ${end.r})`); ok(Object.keys(done).length >= 9, `places used: ${Object.keys(done).join(' ')}`);
ok(!narrow.length, 'nothing is wider than the screen');
ok(await until(async () => key(await st(ps[1])) === key(end)) && (await ps[1].locator('#body table').innerText()).includes(String(end.sum[end.won[0]].total)), 'both phones show the same score');
await a.locator('[data-do=menu]').first().click(); await a.locator('[data-do=rules]').click(); ok((await a.locator('.rulebook details').count()) > 10, 'the rule book opens'); await a.locator('[data-do=close]').last().click();
await a.waitForTimeout(400); await a.locator('[data-do=begin]').click(); ok(await until(async () => (await st(ps[1])).r === 0 && (await st(ps[1])).order.length === 2), 'a new game starts with those who are there');
await a.locator('[data-do=menu]').first().click(); await a.locator('[data-do=askend]').click(); await a.locator('[data-do=end]').click(); ok(await until(async () => !!(await ps[1].locator('#won').innerText())), 'ending early shows the final score');
const left_ = [...missing].map(m => m.replace(/\w+qq/g, '').trim()).filter(m => /[a-z]{2}/.test(m) && m !== 'Italiano'); ok(!left_.length, `Italian for every phrase ${left_.join(' / ')}`); ok(!errs.length, `no errors ${errs.slice(0, 3).join(' / ')}`);
await b.close();
