// The leader moves the table between the games. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' });
  await c.addInitScript(() => { for (const k of ['chips.relays', 'f7.relays']) localStorage.setItem(k, '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 8000 });
const a = await phone(), z = await phone();
await a.goto('http://localhost:8080/chips/index.html'); await a.fill('#me', 'Anna'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor();
const link = a.url(), code = link.split('#')[1]; await tap(a, 'close');
await z.goto(link); await z.fill('#me', 'Bea'); await z.click('#joinb:enabled'); await z.locator('#count').waitFor();
const move = async to => { await tap(a, 'menu'); await tap(a, 'newgame'); await tap(a, 'hop', to); };
// chips -> poker, with the leader choosing the rules
await a.waitForTimeout(800); await move('poker');
ok(await until(async () => (await z.textContent('dialog')).includes('moved to Poker')), 'the other phone is asked to follow to poker');
await a.locator('form[data-form=create]').waitFor(); ok(a.url().includes('/poker/'), 'the leader lands on the poker rules');
await a.selectOption('#r-cards', '1'); await a.fill('#r-clock', '8'); await a.click('form[data-form=create] button.btn'); await a.locator('#count').waitFor();
ok(a.url().endsWith('#' + code), 'same table code');
await tap(z, 'follow', 'poker');
ok(await until(async () => (await z.textContent('#players')).includes('Bea (you)')), 'the follower is seated without typing anything');
await a.waitForTimeout(1500); await tap(a, 'deal');
ok(await until(async () => (await z.locator('.hole .pc:not(.back)').count()) === 2), 'cards are dealt');
ok(await until(async () => /\d+s/.test(await a.textContent('#actions'))), 'the turn clock counts down');
ok(await until(async () => (await a.locator('#last').textContent()).includes('won'), 20000), 'time up folds and the hand ends');
// poker -> flip 7
await move('flip7');
ok(await until(async () => (await z.textContent('dialog')).includes('moved to Flip 7')), 'asked to follow to Flip 7');
ok(await until(async () => (await a.locator('form[data-form=create]').count()) > 0), 'the leader lands on the Flip 7 form');
await a.click('form[data-form=create] button.btn'); await a.locator('.board .pl').first().waitFor();
await tap(z, 'follow', 'flip7');
ok(await until(async () => (await a.locator('.board .pl').count()) === 2), 'both are in the Flip 7 game');
// flip 7 -> chips: the old game is still there
await a.locator('[data-do=menu]').click(); await tap(a, 'newgame'); await tap(a, 'hop', 'chips');
ok(await until(async () => (await z.textContent('dialog')).includes('moved to Poker chips')), 'asked to go back to chips');
await tap(z, 'follow', 'chips');
ok(await until(async () => (await z.textContent('#players')).includes('Anna') && (await a.textContent('#players')).includes('Bea')), 'the chips game is resumed');
await a.waitForTimeout(3000);
ok(!(await a.locator('dialog[open]').count()) && !(await z.locator('dialog[open]').count()), 'no stray prompts afterwards');
// chips -> a party game and back
await move('impostor'); ok(await until(async () => (await z.textContent('dialog')).includes('moved to Impostor')), 'asked to follow to a party game');
await a.locator('form[data-form=create]').waitFor(); await a.click('form[data-form=create] button.btn'); await a.locator('#players').waitFor(); await tap(z, 'follow', 'impostor');
ok(await until(async () => (await a.locator('#players li').count()) === 2 && (await z.locator('#players li').count()) === 2), 'both are at the party table'); await a.waitForTimeout(1500);
await move('chips'); ok(await until(async () => (await z.textContent('dialog')).includes('moved to Poker chips')), 'and asked back'); await tap(z, 'follow', 'chips'); await until(async () => (await a.textContent('#players')).includes('Bea') && (await z.textContent('#players')).includes('Anna')); await a.waitForTimeout(3000);
// one character for each phone, in every game
const look = p => p.evaluate(() => localStorage.getItem('look')), sent = (p, g) => p.evaluate(g => { const s = JSON.parse(localStorage.getItem(g + '.game')); return JSON.stringify(s.players[s.me].look); }, g);
const face_ = await look(z); ok(!!face_ && face_ === await sent(z, 'impostor') && face_ === await sent(z, 'poker') && face_ !== await look(a), 'the same character in poker and in the party game');
// end screen offers WhatsApp
await tap(a, 'askend'); await tap(a, 'end');
ok(await until(async () => (await z.locator('#count, .pay-t').count()) > 0), 'the chips game ends');
ok(!errs.length, 'no script errors ' + errs.join('; ')); await b.close();
