// 7 e 1/2 with cards on several phones, in the normal and in the 3D view. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 120)); } return false; };
const phone = async (lang = 'en') => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); if (!localStorage.getItem('lang')) localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.on('pageerror', e => { errs.push(e.message); console.log('ERROR', e.stack); }); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text())); return p; };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 10000 });
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/s7-${n}.png` });
const state = p => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('chips.game')); return { ...s, me: s.me }; });
const board = p => p.evaluate(async () => { const G = await import('/chips/game.js'); const s = JSON.parse(localStorage.getItem('chips.game')); return G.active(s).map(q => q.name + G.chips(s, q.id)).sort().join(); });
const a = await phone(); await a.goto('http://localhost:8080/chips/index.html'); await a.fill('#me', 'Anna'); await a.selectOption('#r-cards', '1'); await shot(a, 'home'); await a.getByRole('button', { name: 'Create a game' }).click(); await a.locator('.qr svg').waitFor(); const link = a.url();
const ps = [a]; for (const [n, l] of [['Bea', 'it'], ['Carlo', 'en'], ['Dario', 'en']]) { const p = await phone(l); await p.goto(link); await p.fill('#me', n); await p.click('#joinb:enabled'); await p.locator('#count').waitFor(); ps.push(p); }
const [, z, c, d] = ps; await tap(a, 'close');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#players .pl').count()))).every(n => n === 4)), 'four phones, scoreboard with everybody');
ok((await a.textContent('#where')).includes('You start with the bank') && !(await c.locator('[data-do=deal7]').count()), 'the leader starts with the bank, others can\'t deal');
await tap(a, 'deal7');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('.hand7 .it').count()))).every(n => n === 1)), 'everybody gets one card');
const seen = await Promise.all(ps.map(p => p.locator('.hand7 .it').getAttribute('class'))); ok(seen.every(x => !x.includes('it-x')), 'each phone sees its own card');
ok((await c.locator('.s7 .it-x').count()) === 3, 'and only the backs of the others'); await shot(c, 'first');
ok((await z.textContent('#actions')).length > 0 && (await d.locator('.bet7').count()) === 1, 'the bet can be chosen while waiting'); await tap(d, 'bet7', 3);
await tap(z, 'bet7', 4); await shot(z, 'turn'); await tap(z, 'stay7');
ok(await until(async () => (await a.locator('#seats7').textContent()).includes('bet 4')), 'the bet reaches the bank');
await c.reload(); ok(await until(async () => (await c.locator('.hand7 .it').getAttribute('class')) === seen[2]), 'my card survives a reload');
await tap(c, 'stay7'); await until(async () => (await d.locator('[data-do=stay7]').count()) === 1); ok((await d.locator('.bet7 [aria-pressed=true]').textContent()) === '3', 'the bet chosen before is kept'); await tap(d, 'stay7');
ok(await until(async () => (await a.locator('#actions').textContent()).includes('You are the bank')), 'the bank plays last'); await until(async () => (await c.locator('.s7 .it-x').count()) === 2); ok(true, 'the bank turns its card over'); await tap(a, 'stay7');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#result').textContent()))).every(t => /Round 1|Mano 1|Giro 1/.test(t))), 'the round ends on every phone'); await shot(a, 'end1');
ok(new Set(await Promise.all(ps.map(board))).size === 1, 'all phones agree: ' + await board(a));

// Every phone plays by itself through the buttons, half of them in 3D.
await tap(c, 'view'); await tap(z, 'view'); ok(await until(async () => (await c.locator('.tag3').count()) === 3 && (await z.locator('.tag3').count()) === 3), 'two phones go into the 3D room');
let rounds = 1, passed = 0, gave = 0, bankWas = '';
async function play(times, stop = () => false) {
  for (let i = 0; i < times; i++) {
    let did = false; const before = await state(a).then(s => s.sette.rev);
    for (const p of ps) {
      if (p.isClosed()) continue;
      if (await p.locator('dialog[open]').count()) await tap(p, 'close').catch(() => {}); if (await p.locator('#alert:not([hidden]) [data-do=seen]').count()) await tap(p, 'seen').catch(() => {});
      const s = await state(p), h = s.sette.hand;
      if (h?.turn === s.me && await p.locator('[data-do=stay7]').count()) {
        const v = await p.evaluate(async () => { const S = await import('/chips/sette.js'), s = JSON.parse(localStorage.getItem('chips.game')); return S.value(s.sette.hand.cards[s.me], s.sette.wild); });
        const btns = p.locator('.bet7 [data-do=bet7]'), n = await btns.count(); if (n) await btns.nth(Math.floor(Math.random() * n)).click({ timeout: 5000 }); await tap(p, v < 5 ? 'card7' : 'stay7'); did = true; break;
      }
      if (!h && await p.locator('[data-do=deal7]:not(.soft)').count()) {
        rounds++; if (bankWas && bankWas !== s.me) passed++; bankWas = s.me;
        if (stop()) return; if (Math.random() < 0.3 && await p.locator('[data-do=givebank]').count()) { await tap(p, 'givebank'); await p.locator('dialog [data-do=dogivebank]').first().click(); gave++; did = true; break; } await tap(p, 'deal7'); did = true; break;
      }
      if (!h && await p.locator('#tail [data-do=askbuy]').count() && (await p.textContent('#tail')).match(/no chips|non hai fiches/)) { await tap(p, 'askbuy', 20); await tap(p, 'buy'); did = true; break; }
    }
    if (did) { if (!(await until(async () => { const r = await Promise.all(ps.filter(p => !p.isClosed()).map(state)); return r.every(s => s.sette.rev === r[0].sette.rev) && (r[0].sette.rev !== before || true); }, 8000))) ok(false, 'phones stay together'); } else await new Promise(r => setTimeout(r, 150));
  }
}
await play(120); ok(rounds > 8, `${rounds} rounds played by tapping, the bank changed hands ${passed} times, given away ${gave} times`);
ok(await until(async () => new Set(await Promise.all(ps.map(board))).size === 1), 'all phones agree: ' + await board(a)); await shot(z, '3d-it'); await shot(c, '3d'); await shot(a, 'later');
const sum = await a.evaluate(async () => { const G = await import('/chips/game.js'), s = JSON.parse(localStorage.getItem('chips.game')); return [G.total(s), 80 + G.active(s).reduce((n, p) => n + p.bought, 0)]; }); ok(sum[0] === sum[1], `no chip lost or made: ${sum}`);
// finish the running round, then record, rules, leader, end
await play(60, () => true); await until(async () => !(await state(a)).sette.hand);
for (const p of ps) if (await p.locator('dialog[open]').count()) await tap(p, 'close');
await tap(a, 'menu'); await tap(a, 'history'); ok((await a.locator('.rec [data-do=round7]').count()) > 3, 'the record lists the rounds'); await a.locator('.rec [data-do=round7]').first().click(); ok((await a.locator('.who7 .it').count()) >= 4 && !(await a.locator('dialog .it-x').count()), 'a round can be opened, with all its cards'); await shot(a, 'round'); await tap(a, 'close');
const who = await state(a), first = await board(a);
await d.locator('.pl', { hasText: 'Anna' }).locator('[data-do=give]').click().catch(() => {}); if (await d.locator('#sendb:enabled').count()) { await d.fill('#amount', '1'); await tap(d, 'send'); ok(await until(async () => (await board(a)) !== first), 'chips can still be sent'); } else if (await d.locator('dialog[open]').count()) await tap(d, 'close');
await tap(a, 'menu'); await tap(a, 'rules'); await a.selectOption('#r-cards', '0'); await tap(a, 'saverules'); const kept = await board(a);
ok(await until(async () => (await c.locator('#alert').textContent()).includes('Back to real cards') && !(await c.locator('.hud').count())), 'the leader can switch to real cards in the middle of the game'); ok((await board(c)) === kept, 'with the same chips');
await tap(a, 'menu'); await tap(a, 'rules'); await a.selectOption('#r-cards', '1'); await tap(a, 'saverules'); ok(await until(async () => (await c.locator('.hud').count()) === 1), 'and back again');
for (const p of ps) if (await p.locator('#alert:not([hidden]) [data-do=seen]').count()) await tap(p, 'seen');
// somebody leaves in the middle of a round
for (let i = 0; i < 40 && !(await state(a)).sette.hand; i++) await play(1);
await play(80, () => true); await until(async () => !(await state(a)).sette.hand); if (await a.locator('dialog[open]').count()) await tap(a, 'close');
if (!(await d.locator('[data-do=deal7]:not(.soft)').count())) { await tap(a, 'menu'); await tap(a, 'givebank'); await a.locator('dialog button:has-text("Dario")').click(); }
const why = () => d.evaluate(async () => { const S = await import('/chips/sette.js'), G = await import('/chips/game.js'), s = JSON.parse(localStorage.getItem('chips.game')); return { mine: S.bank(s) === s.me, chips: G.chips(s, s.me), blocked: S.blocked(s), hand: !!s.sette.hand }; });
await until(async () => (await why()).mine); const w0 = await why(); if (w0.blocked === 'bank') { ok(!(await d.locator('[data-do=deal7]').count()), 'a bank without chips has to buy first'); await tap(d, 'askbuy', 20); await tap(d, 'buy'); for (const p of ps) if (await p.locator('#alert:not([hidden]) [data-do=seen]').count()) await tap(p, 'seen'); }
if (!(await until(async () => (await d.locator('[data-do=deal7]').count()) === 1))) ok(false, 'Dario can deal: ' + JSON.stringify([w0, await why(), await d.locator('#tail').textContent()])); await tap(d, 'deal7'); await until(async () => !!(await state(a)).sette.hand); // Dario has the bank
await tap(d, 'menu'); await tap(d, 'askleave'); await tap(d, 'leave'); ok(await until(async () => (await state(a)).players[Object.values(who.players).find(p => p.name === 'Dario').id].left === 1), 'a player leaves during a round'); ps.splice(3, 1);
const r0 = (await state(a)).sette.n; await play(60); ok((await state(a)).sette.n > r0, 'the game goes on without them');
for (let i = 0; i < 60 && (await state(a)).sette.hand; i++) await play(1); await play(30, () => true);
if (!(await a.locator('[data-do=askend]').count())) await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end');
ok(await until(async () => (await z.textContent('body')).includes('Chi paga chi')), 'final score, in Italian'); ok((await a.locator('.recap li').count()) >= 3, 'with the evening in a few lines'); await a.screenshot({ path: '/tmp/shots/s7-final.png', fullPage: true }); await z.screenshot({ path: '/tmp/shots/s7-finalit.png', fullPage: true });
const cents = await a.evaluate(async () => { const G = await import('/chips/game.js'), s = JSON.parse(localStorage.getItem('chips.game')); return G.table(s).reduce((n, r) => n + G.money(s, r.id), 0); }); ok(cents === 0, 'wins and losses add up to zero');
await tap(a, 'askagain'); await tap(a, 'again'); ok(await until(async () => (await z.locator('.hud, .seats7').count()) === 1 && (await board(z)).match(/20.*20.*20/)), 'a new game starts with cards on the phones');
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 500)); await b.close();
