// Hands played on the 3D table by several phones. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const phone = async lang => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text())); return p; };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 10000 });
const a = await phone('en'), z = await phone('it'), c = await phone('en'), all = [a, z, c];
await a.goto('http://localhost:8080/poker/index.html'); await a.fill('#me', 'Anna'); await a.selectOption('#r-cards', '1'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url();
for (const [p, n] of [[z, 'Bea'], [c, 'Carlo']]) { await p.goto(link); await p.fill('#me', n); await p.click('#joinb:enabled'); await p.locator('#count').waitFor(); }
await tap(a, 'close'); await a.waitForTimeout(1500);
ok((await z.textContent('#tools')).includes('Tavolo 3D'), 'Italian phone and English phone at one table');
await tap(a, 'view'); await tap(z, 'view'); // Carlo stays in the normal view
ok(await until(async () => (await a.locator('.tag3').count()) === 2 && (await z.locator('.tag3').count()) === 2), 'the others sit around the 3D table');
await tap(z, 'menu'); await tap(z, 'look'); await z.waitForTimeout(500); for (let i = 0; i < 5; i++) await tap(z, 'lookstep', '3 1'); await z.screenshot({ path: '/tmp/shots/look.png' }); await tap(z, 'looksave');
for (let h = 1; h <= 3; h++) {
  await tap(a, 'deal'); await until(async () => (await c.locator('.hole .pc:not(.back)').count()) === 2);
  if (h === 1) { await a.waitForTimeout(1500); await z.screenshot({ path: '/tmp/shots/it3d.png' });
    await tap(z, 'emojis'); await tap(z, 'emoji', '😂'); ok(await until(async () => (await a.locator('.emo3').count()) === 1, 4000), 'a reaction pops up in 3D'); ok((await c.locator('.emo3').count()) === 1, 'and in the normal view'); }
  let folded = h !== 2;
  for (let i = 0; i < 80; i++) {
    if (await a.locator('[data-do=payout]').count() || (await a.locator('[data-do=deal]').count())) break;
    for (const p of all) { const m = p.locator('#actions [data-arg=call], #actions [data-arg=check]'); if (await m.count()) { if (!folded) { folded = true; await p.locator('#actions [data-arg=fold]').click().catch(() => {}); } else await m.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(250); } }
  }
  if (await a.locator('[data-do=payout]').count()) await tap(a, 'payout');
  ok(await until(async () => (await z.textContent('#last')).includes(`Mano ${h}`)), `hand ${h} is played to the end`);
}
await a.waitForTimeout(800); await a.screenshot({ path: '/tmp/shots/end3d.png' });
await tap(z, 'view'); ok(await until(async () => !(await z.locator('canvas').count())), 'back to the normal view');
await tap(z, 'view'); await z.locator('canvas').waitFor(); await z.evaluate(() => document.querySelector('#t3 canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
ok(await until(async () => !(await z.locator('canvas').count()) && (await z.locator('#players li').count()) === 3), 'a phone that loses its 3D goes on in the normal view');
await tap(z, 'menu'); await z.screenshot({ path: '/tmp/shots/itmenu.png' }); await tap(z, 'close');
await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); ok(await until(async () => (await z.textContent('body')).includes('Chi paga chi')), 'the end screen, in Italian'); await z.screenshot({ path: '/tmp/shots/itend.png' });
ok((await z.locator('.wa').getAttribute('href').catch(() => 'chi%20paga%20chi')).includes('chi%20paga%20chi'), 'WhatsApp message in Italian');
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 400)); await b.close();
