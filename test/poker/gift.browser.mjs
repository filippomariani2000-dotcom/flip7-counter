import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
// Sending chips to another player in poker. Needs docs/ on port 8080 and brokers on 9001 and 9002.
const b = await chromium.launch(), errs = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 780 } }); await c.addInitScript(() => localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]')); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 8000 });
for (const cards of ['0', '1']) {
  const a = await phone(); await a.goto('http://localhost:8080/poker/index.html'); await a.fill('#me', 'Anna'); await a.selectOption('#r-cards', cards); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url();
  const ps = [a]; for (const n of ['Bea', 'Carlo']) { const p = await phone(); await p.goto(link); await p.fill('#me', n); await p.click('#joinb:enabled'); await p.locator('#count').waitFor(); ps.push(p); } await tap(a, 'close'); await a.waitForTimeout(1200);
  const st = async p => (await p.locator('#players .f').allTextContents()).join();
  await ps[1].locator('.pl:has-text("Carlo") [data-do=give]').click(); await tap(ps[1], 'set', '20'); await ps[1].screenshot({ path: '/tmp/shots/gift.png' }); await tap(ps[1], 'dogive');
  ok(await until(async () => (await Promise.all(ps.map(st))).every(x => x === '100,80,120')), 'a gift between hands ' + await st(a));
  await a.screenshot({ path: '/tmp/shots/gift2.png' }); await tap(a, 'deal'); await until(async () => (await a.locator('#actions [data-arg=fold]').count()) === 1);
  ok(!(await a.locator('[data-do=give]').count()), 'no gifts while holding cards'); await a.click('#actions [data-arg=fold]');
  await tap(a, 'menu'); await tap(a, 'givewho'); await a.locator('dialog button:has-text("Bea")').click(); await tap(a, 'set', '5'); ok((await a.textContent('#giveinfo')).includes('when this hand ends'), 'during a hand it says when'); await tap(a, 'dogive'); await a.waitForTimeout(700);
  const mid = await st(ps[1]); await ps[1].click('#actions [data-arg=fold]'); ok(await until(async () => (await st(ps[2])) === '95,84,121'), `moves at the end of the hand: ${mid} then ${await st(ps[2])}`);
  await tap(ps[2], 'menu'); await tap(ps[2], 'history'); ok((await ps[2].textContent('#rec')).includes('Bea sent 20 chips to Carlo'), 'gifts are in the record'); await tap(ps[2], 'close');
  // give everything away, then play on with a gift
  await ps[1].locator('.pl:has-text("Anna") [data-do=give]').click(); await ps[1].locator('dialog .chips button:has-text("All")').click(); await tap(ps[1], 'dogive'); ok(await until(async () => (await st(a)) === '179,0,121'), 'all chips can be given'); ok((await ps[1].locator('[data-do=give]').count()) === 0, 'nothing left to give');
  await ps[2].locator('.pl:has-text("Bea") [data-do=give]').click(); await ps[2].fill('#amount', '1000'); ok(await ps[2].locator('#giveb').isDisabled(), 'not more than one has'); await ps[2].fill('#amount', '21'); await tap(ps[2], 'dogive'); ok(await until(async () => (await st(a)) === '179,21,100'), 'a gift brings somebody back in'); await tap(a, 'deal'); ok(await until(async () => !(await a.textContent('#players')).includes('waiting for the next')), 'and they are dealt in');
  for (const p of ps) await p.context().close();
}
ok(!errs.length, 'no errors ' + errs.join()); await b.close();
