// Needs docs/ served on port 8080 and local Mosquitto brokers with websockets on ports 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
async function phone() {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  await c.addInitScript(() => localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'));
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p;
}
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/poker-${n}.png` });
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 8000 });
const stacks = p => p.locator('#players .f').allTextContents().then(a => a.map(Number));
async function table(cards, names) {
  const a = await phone(); await a.goto('http://localhost:8080/poker/'); await shot(a, 'home');
  await a.fill('#me', 'Anna'); await a.selectOption('#r-cards', String(cards)); await a.getByRole('button', { name: 'Create a table' }).click();
  await a.locator('.qr svg').waitFor(); const link = a.url();
  const rest = await Promise.all(names.map(async n => { const p = await phone(); await p.goto(link); await p.fill('#me', n); await p.locator('#joinb:enabled').click(); await p.locator('#count').waitFor(); return p; }));
  await tap(a, 'close');
  const ps = [a, ...rest];
  ok(await until(async () => (await Promise.all(ps.map(stacks))).every(x => x.length === ps.length)), `${ps.length} phones are seated`);
  return ps;
}
// Play the hand: everybody calls or checks until the showdown.
async function toShowdown(ps) {
  for (let i = 0; i < 60; i++) {
    if (await ps[0].locator('.pick').count()) return true;
    let moved = false;
    for (const p of ps) {
      const bar = p.locator('#actions .three');
      if (await bar.count() && (await p.locator('#actions p').textContent()).startsWith('Your turn')) {
        const before = await p.locator('#actions').innerHTML() + await p.locator('#where').textContent();
        await p.locator('#actions [data-arg=call], #actions [data-arg=check]').click();
        await until(async () => !(await p.locator('#actions .three').count()) || (await p.locator('#actions').innerHTML() + await p.locator('#where').textContent()) !== before);
        moved = true; break;
      }
    }
    if (!moved) await new Promise(r => setTimeout(r, 150));
  }
  return false;
}
const total = async p => (await stacks(p)).reduce((x, y) => x + y, 0);

// Real cards
let ps = await table(0, ['Marco', 'Giulia', 'Luca']);
await tap(ps[0], 'deal');
ok(await until(async () => (await ps[2].textContent('#pot')) === 'Pot 3'), 'blinds are posted');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#actions .three').count()))).filter(Boolean).length === 1), 'exactly one player has the turn');
const turns = await Promise.all(ps.map(p => p.locator('#actions .three').count())), actor = ps[turns.indexOf(1)];
ok((await actor.textContent('#actions')).includes('Your turn') && actor !== ps[0], 'the player after the big blind starts'); await shot(actor, 'turn');
await tap(actor, 'raise'); await actor.fill('#amount', '10'); await shot(actor, 'raise'); await tap(actor, 'doraise');
ok(await until(async () => (await ps[1].textContent('#pot')) === 'Pot 13'), 'a raise reaches everyone');
ok(await toShowdown(ps), 'the hand reaches the showdown');
ok((await ps[0].textContent('#where')).includes('Showdown'), 'showdown shown'); await shot(ps[0], 'pick');
ok(await ps[0].locator('[data-do=payout]').isDisabled(), 'no payout before a winner is picked');
await ps[0].locator('[data-do=choose]', { hasText: 'Marco' }).click(); await tap(ps[0], 'payout');
ok(await until(async () => (await ps[2].textContent('#last')).includes('Marco won 40')), 'the winner is paid on every phone');
ok(await until(async () => (await Promise.all(ps.map(total))).every(x => x === 400)), 'chips are conserved');
await tap(ps[2], 'askbuy'); await tap(ps[2], 'buy');
ok(await until(async () => (await ps[0].textContent('#alert')).includes('Giulia bought in 100')), 'a buy-in warns everyone'); await tap(ps[0], 'seen');
await tap(ps[0], 'menu'); await tap(ps[0], 'askend'); await tap(ps[0], 'end');
ok(await until(async () => (await ps[1].locator('.pay li').count()) > 0), 'final score with who pays whom'); await shot(ps[1], 'end');
await tap(ps[0], 'byplace'); await ps[0].locator('.pct').first().fill('90'); ok(await ps[0].locator('#splitb').isDisabled(), 'percentages must add up to 100'); await ps[0].locator('#places').fill('2');
ok(await until(async () => (await ps[0].locator('.pct').count()) === 2), 'one box per paid place'); await shot(ps[0], 'split'); await ps[0].locator('.pct').first().fill('70'); await ps[0].locator('.pct').nth(1).fill('30'); await tap(ps[0], 'savesplit');
ok(await until(async () => (await ps[1].textContent('#how')).includes('1. 70%, 2. 30%')), 'everyone sees the prize split'); await shot(ps[1], 'prizes');
ok(!(await ps[1].locator('[data-do=byplace]').count()), 'only the leader chooses');
await tap(ps[0], 'menu'); await tap(ps[0], 'newleader'); await ps[0].locator('dialog button', { hasText: 'Luca' }).click();
ok(await until(async () => (await ps[3].locator('[data-do=byplace]').count()) + (await ps[1].locator('[data-do=byplace]').count()) + (await ps[2].locator('[data-do=byplace]').count()) === 1 && !(await ps[0].locator('[data-do=byplace]').count())), 'the leader role is handed over');
await Promise.all(ps.map(p => p.context().close()));

// Virtual cards
ps = await table(1, ['Marco', 'Giulia']);
await new Promise(r => setTimeout(r, 1500));
await tap(ps[0], 'deal');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('.hole .pc:not(.back)').count()))).every(n => n === 2)), 'every phone sees its own two cards');
const mine = await Promise.all(ps.map(p => p.locator('.hole').textContent()));
ok(new Set(mine).size === 3, 'all hands differ');
ok((await ps[1].locator('#players .show .pc').count()) === 0, 'other hands stay hidden'); await shot(ps[1], 'cards');
await tap(ps[1], 'peek'); ok(await until(async () => (await ps[1].locator('.hole .pc.back').count()) === 2), 'tap hides my cards'); await tap(ps[1], 'peek');
await ps[2].reload(); ok(await until(async () => (await ps[2].locator('.hole').textContent()) === mine[2]), 'my cards survive a reload');
ok(await toShowdown(ps), 'virtual hand reaches the showdown');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players .show .pc').count()))).every(n => n === 6)), 'all cards are turned over');
ok(await until(async () => /with /.test(await ps[1].textContent('.pick'))), 'winner worked out: ' + (await ps[1].textContent('.pick')).trim()); await shot(ps[1], 'virtual');
ok((await ps[0].locator('#board .pc:not(.gap)').count()) === 5, 'five cards on the board');
await tap(ps[0], 'payout');
ok(await until(async () => (await ps[2].locator('#last').textContent()).includes('won')), 'paid out');
ok(await until(async () => (await Promise.all(ps.map(total))).every(x => x === 300)), 'chips are conserved');
await tap(ps[0], 'deal'); ok(await until(async () => (await ps[1].locator('.hole .pc:not(.back)').count()) === 2 && (await ps[1].textContent('#where')).includes('Hand 2')), 'the next hand deals new cards');
ok(!errs.length, 'no script errors ' + errs.join('; ')); await b.close();
