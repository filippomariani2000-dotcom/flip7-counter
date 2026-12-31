// Two games end up in one tally on every phone. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' });
  await c.addInitScript(() => localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'));
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 8000 });
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/${n}.png` });
const a = await phone(), z = await phone();
await a.goto('http://localhost:8080/chips/index.html'); await a.fill('#me', 'Anna'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor();
await z.goto(a.url()); await z.fill('#me', 'Bea'); await z.click('#joinb:enabled'); await z.locator('#count').waitFor(); await tap(a, 'close');
await z.click('.pl:has-text("Anna") [data-do=give]'); await z.fill('#amount', '6'); await z.click('#sendb');
ok(await until(async () => (await a.textContent('#count')).includes('26')), 'chips moved');
await tap(a, 'menu'); await tap(a, 'history'); ok((await a.textContent('#hlist')).includes('€0.60'), 'the chips record shows euros'); await tap(a, 'close');
await tap(a, 'askend'); await tap(a, 'end');
ok((await a.locator('.wa').getAttribute('href')).includes('Bea%20pays%20Anna%20%E2%82%AC0.60'), 'WhatsApp message says who pays');
await tap(a, 'addtally'); await a.fill('#tname', 'Friends'); await a.click('form[data-form=newtally] .btn');
ok(await until(async () => (await z.textContent('#tally')).includes('Friends')), 'the other phone knows the tally'); await shot(a, 'end-tally');
await a.waitForTimeout(1500);
// the same table goes on with poker
await tap(a, 'askagain'); await tap(a, 'again'); await a.locator('#count').waitFor(); await a.waitForTimeout(600);
await tap(a, 'menu'); await tap(a, 'newgame'); await tap(a, 'hop', 'poker'); await z.locator('[data-do=follow]').click({ timeout: 15000 });
await a.locator('form[data-form=create]').waitFor(); await a.selectOption('#r-cards', '1'); await a.click('form[data-form=create] button.btn'); await a.locator('#count').waitFor();
ok(await until(async () => (await z.textContent('#players')).includes('Bea (you)')), 'both sit at the poker table'); await a.waitForTimeout(1500);
for (let i = 0; i < 2; i++) {
  await tap(a, 'deal'); await until(async () => (await z.locator('.hole .pc:not(.back)').count()) === 2);
  ok(await until(async () => { for (const p of [a, z]) if ((await p.locator('#actions [data-arg=fold]').count())) { await p.locator('#actions [data-arg=fold]').click(); return true; } }), 'a fold ends hand ' + (i + 1));
  await until(async () => (await z.textContent('#last')).includes(`Hand ${i + 1}`));
}
await tap(z, 'menu'); await tap(z, 'history'); ok((await z.locator('.rec li').count()) === 2, 'every hand is in the record'); await shot(z, 'record');
await z.locator('.rec button').last().click(); const tale = await z.textContent('.tale'); ok(/small blind 1/.test(tale) && /folds/.test(tale) && /Only you see these cards/.test(tale), 'a hand tells its story, my folded cards only to me'); await shot(z, 'hand'); await tap(z, 'close');
await tap(a, 'deal'); await z.locator('.hole .pc:not(.back)').first().waitFor();
const [m, w] = (await a.locator('#actions [data-do=raise]').count()) ? [a, z] : [z, a];
await m.locator('#actions [data-do=raise]').click(); await m.fill('#amount', '30'); await tap(m, 'doraise'); await w.locator('#actions [data-arg=call]').click();
for (let i = 0; i < 8; i++) { for (const p of [a, z]) { const c = p.locator('#actions [data-arg=check]'); if (await c.count()) { await c.click().catch(() => {}); await p.waitForTimeout(300); } } if (await a.locator('[data-do=payout]').count()) break; await a.waitForTimeout(200); }
await a.locator('[data-do=payout]').click({ timeout: 10000 }); await until(async () => (await z.textContent('#last')).includes('Hand 3')); await a.waitForTimeout(500);
await tap(z, 'menu'); await tap(z, 'history'); await z.locator('.rec button').first().click(); await shot(z, 'hand3'); await tap(z, 'close');
await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end');
ok(await until(async () => (await z.textContent('#tally')).includes('Friends')), 'the poker game joins the same tally by itself');
await a.waitForTimeout(2500);
await tap(z, 'opentally'); await z.locator('.bal').waitFor();
ok(await until(async () => (await z.locator('.moves [data-do=skip]').count()) === 2), 'both games are counted'); await shot(z, 'tally');
const bal = p => p.textContent('.bal'), was = await bal(z);
await tap(a, 'opentally'); await a.locator('.bal').waitFor(); ok((await bal(a)) === was, 'both phones agree: ' + was);
if (await z.locator('[data-do=askpaid]').count()) {
  await z.locator('[data-do=askpaid]').first().click(); await tap(z, 'paid');
  ok(await until(async () => (await a.textContent('#app')).includes('Nobody owes anything')), 'a payment reaches the other phone');
  await z.locator('[data-do=undo]').first().click(); ok(await until(async () => (await bal(a)) === was), 'and can be undone');
}
await tap(z, 'backup'); const url = await z.locator('[data-do=copy]').getAttribute('data-arg'); await shot(z, 'backup');
const n = await phone(); await n.goto(url); await n.locator('.bal').waitFor(); ok((await bal(n)) === was, 'a new phone gets it all from the backup link');
ok(!errs.length, 'no script errors ' + errs.join('; ')); await b.close();
