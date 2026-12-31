// The 3D views of the party games. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const NAMES = ['Anna', 'Bea', 'Carlo', 'Dino'], state = p => p.evaluate(() => JSON.parse(localStorage[Object.keys(localStorage).find(k => /^(bus|horses|impostor|werewolf|forehead)\.game$/.test(k))]));
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click({ timeout: 15000 }), shot = (p, n) => p.screenshot({ path: `/tmp/shots/3d-${n}.png` });
// Only one phone draws in 3D at a time: the computer that runs the test has no graphics card.
async function table(game, opts = {}, view = 1) {
  const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' }); await c.addInitScript(() => localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]')); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text())); return p; };
  const ps = [await phone()]; await ps[0].goto(`http://localhost:8080/${game}/`); await ps[0].fill('#me', NAMES[0]); for (const [k, v] of Object.entries(opts)) await ps[0].selectOption('#o-' + k, String(v)); await ps[0].click('form[data-form=create] button.btn'); await ps[0].locator('.qr svg').waitFor();
  for (const n of NAMES.slice(1)) { const p = await phone(); await p.goto(ps[0].url()); await p.fill('#me', n); await p.click('#joinb:enabled'); await p.locator('#players').waitFor(); ps.push(p); } await tap(ps[0], 'close'); await until(async () => (await ps[0].locator('#players li').count()) === 4); await tap(ps[0], 'begin');
  if (view != null) { await tap(ps[view], 'view'); await ps[view].locator('#t3 canvas').waitFor(); await ps[view].waitForTimeout(2500); } return ps;
}
const done = ps => Promise.all(ps.map(p => p.context().close()));
const G = {
  async bus() {
    const ps = await table('bus', {}, 0), a = ps[0]; for (let i = 0; i < 11; i++) { const st = (await state(a)).table.st, k = st.q + '.' + st.i; if (st.order[st.i] !== (await state(a)).me) { await tap(a, 'actfor'); await a.locator('dialog [data-do=guess]').first().click(); } else await a.locator('#actions [data-do=guess]').first().click(); await until(async () => { const s = (await state(a)).table.st; return s.q + '.' + s.i !== k; }); await a.waitForTimeout(400); }
    await a.waitForTimeout(1500); await shot(a, 'bus'); for (let i = 0; i < 5; i++) { const st = (await state(a)).table.st; if (st.ph !== 'guess') break; if (st.order[st.i] !== (await state(a)).me) { await tap(a, 'actfor'); await a.locator('dialog [data-do=guess]').first().click(); } else await a.locator('#actions [data-do=guess]').first().click(); await a.waitForTimeout(700); }
    for (let i = 0; i < 6; i++) { await tap(a, 'flip'); await a.waitForTimeout(500); } await a.waitForTimeout(1200); await shot(a, 'pyramid'); ok((await a.locator('.tag3').count()) === 3, 'bus: the others sit around the table'); await done(ps);
  },
  async horses() {
    const ps = await table('horses', { len: 4 }), [a, z] = ps; await tap(z, 'horse', 1); await tap(a, 'horse', 2); await z.waitForTimeout(800); await shot(z, 'bets'); await tap(a, 'go'); for (let i = 0; i < 9 && (await state(a)).table.st.ph === 'race'; i++) { await tap(a, 'step'); await a.waitForTimeout(450); } await z.waitForTimeout(2500); await shot(z, 'race');
    while ((await state(a)).table.st.ph === 'race') { await tap(a, 'step'); await a.waitForTimeout(450); } await z.waitForTimeout(4500); await shot(z, 'finish'); ok((await z.locator('.tag3').count()) === 4 && (await z.textContent('#count')).includes('wins the race'), 'horses: the race is drawn to the end'); await done(ps);
  },
  async impostor() {
    const ps = await table('impostor'), [a, z] = ps; await z.locator('#t3 canvas').click({ position: { x: 200, y: 250 } }); await z.waitForTimeout(1500); await shot(z, 'impostor'); await tap(a, 'tovote'); for (const p of ps) await p.locator('[data-do=vote]').first().click(); await a.waitForTimeout(600); await tap(a, 'closevote'); await a.waitForTimeout(400); if ((await state(a)).table.st.ph === 'last') await tap(a, 'last', 0); await z.waitForTimeout(2500); await shot(z, 'impostor-over'); ok((await z.locator('.tag3').count()) === 3, 'impostor: the table is drawn'); await done(ps);
  },
  async werewolf() {
    const ps = await table('werewolf', { nar: 0 }), [a, z] = ps; await z.locator('#t3 canvas').click({ position: { x: 200, y: 250 } }); await z.waitForTimeout(1500); await shot(z, 'role'); await tap(a, 'night'); await z.waitForTimeout(1500); await shot(z, 'night');
    for (const p of ps) { await p.locator('[data-do=target]:enabled').first().click(); if (await p.locator('dialog [data-do=check]').count()) await tap(p, 'check'); } await a.waitForTimeout(600); await tap(a, 'dawn'); await z.waitForTimeout(2500); await shot(z, 'dawn'); ok((await z.locator('.tag3').count()) === 3, 'werewolf: the table is drawn'); { const st = (await state(z)).table.st; ok((await z.locator('.ko').count()) === (st.dead.length ? 1 : 0), 'whoever died lies on the table'); await tap(a, 'undo'); ok(await until(async () => (await z.locator('.ko').count()) === 0), 'and gets up again'); } await done(ps);
  },
  async forehead() {
    const ps = await table('forehead', { apart: 1, secs: 30 }, null), [a, z] = ps; ok(await until(async () => (await a.locator('#t3 canvas').count()) && (await z.locator('#t3 canvas').count())), 'far apart: the 3D table opens by itself'); for (const p of ps.slice(2)) await tap(p, 'view');
    await z.waitForTimeout(1500); await tap(a, 'go'); await z.waitForTimeout(6500); await shot(z, 'brow'); const w = await z.locator('.dock [data-word]').textContent(); ok(!(await a.locator('#full').count()) && !(await a.textContent('body')).includes(w), `the guesser's phone hides the word (${w})`); await shot(a, 'brow-guesser');
    await tap(z, 'mark', 1); ok(await until(async () => (await state(a)).table.st.got.length === 1), 'a friend counts it'); await done(ps);
  },
};
for (const g of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(G)) await G[g]().catch(e => ok(false, `${g}: ${e.message.slice(0, 300)}`));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 500)); await b.close();
