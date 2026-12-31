// Only the leader changes game or table. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], U = 'http://localhost:8080/';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const page = async c => { const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' });
  await c.addInitScript(() => { if (location.protocol === 'http:') for (const k of ['chips.relays', 'f7.relays']) localStorage.setItem(k, '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); }); return page(c); };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 8000 });
const create = p => p.click('form[data-form=create] button.btn'), people = p => p.locator('#players li, .board .pl').count();
const url = (g, code = '') => U + (g === 'flip7' ? 'index.html' : `${g}/index.html`) + (code && '#' + code);
const lock = p => p.evaluate(() => JSON.parse(localStorage.getItem('hop.lock'))), held = p => until(async () => !!await lock(p)), free = p => until(async () => !await lock(p));
const still = p => until(async () => (await p.textContent('dialog[open]')).includes('still at this table'));
async function host(g, name = 'Anna') {
  const a = await phone(); let code;
  if (g === 'flip7') { code = 'ABC' + Array.from({ length: 3 }, () => 'DEFGHJKM'[Math.random() * 8 | 0]).join(''); await a.goto(url(g));
    await a.evaluate(code => localStorage.setItem('hop.in', JSON.stringify({ to: 'flip7', code, name: 'Anna', lead: true, n: 1, t: Date.now() })), code); await a.goto('about:blank'); await a.goto(url(g, code)); await create(a); }
  else { await a.goto(url(g)); await a.fill('#me', name); await create(a); await a.locator('.qr svg').waitFor(); await tap(a, 'close'); code = a.url().split('#')[1]; }
  return [a, code];
}
async function table(g) {
  const [a, code] = await host(g), z = await phone(); await z.goto(url(g, code)); await z.fill('#me', 'Bea'); await z.click('#joinb:enabled');
  if (!await until(async () => await people(a) === 2 && await people(z) === 2)) throw new Error('no table in ' + g);
  return [a, z, code];
}
const jobs = Object.fromEntries(['scopa', 'chips', 'poker', 'flip7'].map(g => [g, async () => {
  const [a, z, code] = await table(g), other = g === 'scopa' ? 'chips' : 'scopa', n = g + ': ';
  ok(await held(z) && !await lock(a), n + 'the guest is held, the leader is not');
  await z.goto(U); ok(await until(async () => (await z.textContent('h1')).includes('You are playing')) && await z.locator('.games .mode').count() === 2, n + 'the start screen shows the way back and the two games beside');
  await z.click('a.btn'); ok(await until(async () => await people(z) === 2), n + 'back to the table from there');
  await z.waitForTimeout(1000); ok(!await z.locator('dialog[open]').count(), n + 'without questions');
  await z.goto(url(other)); ok(await still(z) && z.url() === url(g, code), n + 'another game leads back to the table'); await z.locator('dialog .btn[data-do=close]').click();
  await z.goto(url('drinks')); await z.waitForTimeout(1200); ok(z.url().includes('/drinks/'), n + 'the drink counter opens'); await z.goto(url(g, code));
  // a second table of the same game, by its code
  const [c, two] = await host(g, 'Carl'), y = await page(z.context()); await z.close();
  await y.goto(url(g, two)); ok(await still(y) && y.url() === url(g, code), n + "another table's code leads back"); await y.click('dialog [data-do=goaway]');
  ok(await until(async () => y.url() === url(g, two) && await y.locator('#joinb:enabled').count() > 0), n + 'after leaving, the other table opens');
  await c.goto(url('memory')); await c.waitForTimeout(1200); ok(c.url() === url('memory'), n + 'the leader goes where they like');
  for (const p of [a, y, c]) await p.context().close();
}]));
jobs.end = async () => {
  for (const g of ['scopa', 'chips', 'poker']) { const [a, z] = await table(g); await held(z); if (!await a.locator('[data-do=askend]').count()) await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end');
    ok(await free(z), g + ': the end of the game frees the guest'); await z.goto(U); ok(await until(async () => await z.locator('.games .mode').count() > 10), g + ': and the start screen is whole'); await a.context().close(); await z.context().close(); }
};
jobs.leader = async () => {
  const [a, z, code] = await table('scopa'); await held(z);
  await tap(a, 'menu'); await tap(a, 'newleader'); await tap(a, 'nominate');
  ok(await free(z) && await held(a), 'a new leader is freed, the old one is held');
  // the new leader moves twice, the second time back to a table led by the other one
  await tap(z, 'menu'); await tap(z, 'newgame'); await tap(z, 'hop', 'dice'); await z.waitForURL(/dice/);
  ok(await until(async () => a.url().includes('/dice/') && (await a.textContent('#found')).includes('Waiting for the leader')), 'the guest follows and waits');
  await a.goBack(); ok(await until(async () => a.url() === url('dice', code) && !!await a.locator('#found').count()), 'Back does not get away from the wait'); await create(z);
  ok(await until(async () => await people(a) === 2 && await people(z) === 2) && await held(a), 'both are there, the guest is held again');
  await tap(z, 'menu'); await tap(z, 'nominate').catch(() => {}); await z.locator('dialog [data-do=newleader]').click(); await tap(z, 'nominate'); await held(z); await a.locator('dialog[open]').count();
  await tap(a, 'menu'); await tap(a, 'newgame'); await tap(a, 'hop', 'scopa');
  ok(await until(async () => a.url().includes('/scopa/') && z.url().includes('/scopa/') && (await a.textContent('#my')).includes('leader') && await people(z) === 2, 25000), 'whoever moves the table leads it there');
  ok(await free(a) && await held(z), 'and only the other one is held'); await a.context().close(); await z.context().close();
};
jobs.side = async () => {
  const [a, z, code] = await table('drinks'); await z.waitForTimeout(1500); ok(!await lock(z), 'the drink counter holds nobody');
  const [c, two] = await host('scopa', 'Carl'); await z.goto(url('scopa', two)); await z.fill('#me', 'Bea'); await z.click('#joinb:enabled'); await held(z);
  await z.goto(url('drinks', code)); await z.locator('[data-do=menu]').first().click(); await z.click('dialog a.btn');
  ok(await until(async () => z.url() === url('scopa', two) && await people(z) === 2), 'the menu of the drink counter leads back to the game');
  await z.goto(url('drinks', code)); await tap(a, 'menu'); await tap(a, 'newgame'); await tap(a, 'hop', 'dice'); await a.waitForURL(/dice/); await z.waitForTimeout(3000);
  ok(z.url().includes('/drinks/') && !await z.locator('dialog[open] [data-do=follow]').count(), 'the drink counter does not pull anybody out of a game');
  await z.goto(url('scopa', two)); await held(z); await z.evaluate(() => { const l = JSON.parse(localStorage.getItem('hop.lock')); l.t -= 7 * 36e5; localStorage.setItem('hop.lock', JSON.stringify(l)); });
  await z.goto(url('memory')); await z.waitForTimeout(1200); ok(z.url() === url('memory'), 'a table of hours ago holds nobody'); for (const p of [a, z, c]) await p.context().close();
};
const names = Object.keys(jobs).filter(k => !process.argv[2] || k === process.argv[2]);
await Promise.all([0, 1, 2].map(async () => { for (let k; (k = names.shift());) await jobs[k]().catch(e => ok(false, k + ': ' + e.message.split('\n')[0])); }));
ok(!errs.length, 'no script errors ' + errs.join('; ')); await b.close();
