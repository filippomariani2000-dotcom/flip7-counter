import { createRequire } from 'node:module';
// Needs docs/chips served on port 8080 and local Mosquitto websocket brokers on ports 9001 and 9002.
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const errs = []; let step = '';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function phone(gone) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  await c.addInitScript(g => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); if (g) localStorage.setItem('chips.gone', g); }, gone);
  const p = await c.newPage(); p.on('pageerror', e => p.url().startsWith('http') && errs.push(step + ' ' + e.message)); return p;
}
const URL_ = 'http://localhost:8080/chips/', shot = (p, n) => p.screenshot({ path: `/tmp/shots/${n}.png` });
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}`).last().click();
const count = async p => +(await p.locator('#count strong').textContent());
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
async function create(gone) { const p = await phone(gone); await p.goto(URL_); await shot(p, 'home'); await p.fill('#me', 'Anna'); await p.fill('#r-max', '1000'); await tap2(p, 'Create a game'); await p.locator('.qr svg').waitFor(); return p; }
const tap2 = (p, t) => p.getByRole('button', { name: t }).click();
async function enter(link, name, gone) { const p = await phone(gone); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#count').waitFor(); return p; }

step = 'twenty';
const lead = await create(); await shot(lead, 'qr'); const link = lead.url();
const names = ['Marco','Giulia','Luca','Sara','Paolo','Elena','Matteo','Chiara','Davide','Francesca','Andrea','Martina','Simone','Valentina','Stefano','Laura','Roberto','Silvia','Alessandromar'];
const t0 = Date.now(), ps = [lead, ...await Promise.all(names.map(n => enter(link, n)))];
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#ptitle').textContent()))).every(t => t === 'Players (20)'), 30000), `20 phones see 20 players (${Date.now() - t0} ms)`);
const late = await phone(); await late.goto(link); ok(await until(async () => (await late.textContent('#found')).includes('full')), '21st phone is told the game is full'); await shot(late, 'full');
await tap(lead, 'close');
async function give(p, to, n) { await p.locator('.pl', { hasText: to }).locator('[data-do=give]').click(); await p.fill('#amount', String(n)); if (n === 7) await shot(p, 'send'); await p.locator('#sendb').click(); }
const t1 = Date.now(); await give(lead, 'Marco', 7);
ok(await until(async () => await count(ps[1]) === 27), `Marco has 27 (${Date.now() - t1} ms)`); await shot(ps[1], 'game'); ok(await count(lead) === 13, 'Anna has 13');
await lead.locator('.pl', { hasText: 'Marco' }).locator('[data-do=give]').click(); await lead.fill('#amount', '14'); ok(await lead.locator('#sendb').isDisabled(), 'cannot send more than you have'); await tap(lead, 'close');
await Promise.all(ps.slice(2).map((p, i) => give(p, ['Marco', 'Giulia', 'Luca'].find(n => n !== names[i + 1]), 5)));
await tap(ps[3], 'askbuy', 20); await shot(ps[3], 'buy'); await tap(ps[3], 'buy');
ok(await until(async () => (await Promise.all(ps.map(p => p.locator('#alert').textContent()))).every(t => t.includes('bought in 20 chips'))), 'every phone is warned about a buy-in');
await shot(ps[1], 'warning'); await new Promise(r => setTimeout(r, 4000));
ok(await ps[1].locator('#alert').isVisible(), 'the warning stays until tapped');
for (const p of ps) await tap(p, 'seen'); ok(!(await ps[1].locator('#alert').isVisible()), 'OK removes it');
const sum = async p => await count(p) + (await p.locator('.pl:not(.me) .f').allTextContents()).reduce((a, x) => a + +x, 0);
ok(await until(async () => (await Promise.all(ps.map(sum))).every(x => x === 420)), 'every phone counts 420 chips in total');
ok(await ps[1].locator('[data-do=askend]').count() === 0, 'only the leader can end');
ok(await until(async () => (await ps[1].textContent('#lead')).includes('Anna')), 'others see who leads');
await lead.evaluate(() => scrollTo(0, 9e9)); await shot(lead, 'leader');

step = 'ask';
const row = (p, n) => p.locator('li.pl', { hasText: n }), askFor = async (p, to, n) => { await row(p, to).locator('[data-do=want]').click(); await p.fill('#amount', String(n)); await p.locator('#askb').click(); };
const before = [await count(ps[5]), await count(ps[6])];
await askFor(ps[5], 'Elena', 4);
ok(await until(async () => (await ps[6].locator('.req').textContent()).includes('Paolo asks you for 4 chips')), 'the asked player sees the request'); await shot(ps[6], 'request');
ok(await count(ps[5]) === before[0] && await count(ps[6]) === before[1], 'no chips move before approval');
await ps[6].locator('.req [data-arg$=give]').click();
ok(await until(async () => await count(ps[5]) === before[0] + 4 && await count(ps[6]) === before[1] - 4 && !(await ps[6].locator('.req').count())), 'approving sends the chips once');
await askFor(ps[5], 'Elena', 3); await ps[6].locator('.req').waitFor(); await ps[6].locator('.req [data-arg$=no]').click();
ok(await until(async () => (await ps[5].textContent('#toast')).includes('said no') && !(await row(ps[5], 'Elena').textContent()).includes('you asked')), 'refusing tells the asker'); 
ok(await count(ps[5]) === before[0] + 4, 'refusing moves no chips');
await askFor(ps[5], 'Elena', 900); ok(await until(async () => await ps[6].locator('[data-arg$=give]').isDisabled()), 'cannot approve more than you have');
await row(ps[5], 'Elena').locator('[data-do=want]').click(); await tap(ps[5], 'unask');
await until(async () => !(await ps[6].locator('.req').count()));
const c5 = await count(ps[5]), c6 = await count(ps[6]);
await askFor(ps[5], 'Elena', 2); await ps[6].locator('.req').waitFor(); await shot(ps[6], 'request'); await ps[6].locator('[data-arg$=double]').click();
ok(await until(async () => await count(ps[5]) === c5 + 4 && await count(ps[6]) === c6 - 4), 'double gives twice the amount');
await askFor(ps[5], 'Elena', 3); await ps[6].locator('.req').waitFor(); await ps[6].locator('[data-arg$=back]').click();
ok(await until(async () => (await ps[5].locator('.req').textContent()).includes('asks you back for 3 chips') && !(await ps[6].locator('.req').count())), 'ask back turns the request round');
ok(await count(ps[5]) === c5 + 4 && await count(ps[6]) === c6 - 4, 'ask back moves no chips'); await shot(ps[5], 'askback');
await ps[5].locator('[data-arg$=give]').click();
ok(await until(async () => await count(ps[5]) === c5 + 1 && await count(ps[6]) === c6 - 1), 'the asked-back player can give');
ok(await until(async () => !(await ps[6].locator('.req').count())), 'cancelled request disappears'); await shot(ps[5], 'askrows');

step = 'rules';
const setRules = async (min, max) => { await tap(lead, 'menu'); await tap(lead, 'rules'); await lead.fill('#r-min', String(min)); await lead.fill('#r-max', String(max)); await tap(lead, 'saverules'); };
await setRules(2, 6);
ok(await until(async () => (await ps[1].textContent('#alert')).includes('changed the rules: ask for 2 to 6 chips')), 'everyone is told when the leader changes the rules'); await shot(ps[1], 'ruled'); await tap(ps[1], 'seen');
await ps[1].locator('.pl', { hasText: 'Anna' }).locator('[data-do=want]').click(); await ps[1].fill('#amount', '7');
ok(await ps[1].locator('#askb').isDisabled(), 'cannot ask above the most'); await ps[1].fill('#amount', '1'); ok(await ps[1].locator('#askb').isDisabled(), 'cannot ask below the least'); await tap(ps[1], 'close');
await ps[1].locator('.pl', { hasText: 'Anna' }).locator('[data-do=give]').click(); await ps[1].fill('#amount', '7');
ok(await ps[1].locator('#sendb').isEnabled(), 'sending is free of the range'); await tap(ps[1], 'close');
await tap(ps[1], 'menu'); await tap(ps[1], 'rules'); ok(!(await ps[1].locator('#r-max').count()), 'only the leader can change rules'); await tap(ps[1], 'close');
await setRules(1, 1000); for (const p of ps.slice(1)) { await until(async () => (await p.textContent('#limit')).includes('1000')); if (await p.locator('#alert').isVisible()) await tap(p, 'seen'); }

step = 'history';
ok(await ps[5].locator('#last li').count() === 4, 'own last 4 moves on screen'); await shot(ps[5], 'lastmoves');
ok((await ps[8].textContent('#total')) === '420 chips in the game, worth €42.00', 'total counter');
await tap(ps[8], 'menu'); await tap(ps[8], 'history');
const hl = async p => p.locator('#hlist li').count(), h8 = await hl(ps[8]);
ok(h8 >= 20 && (await ps[8].textContent('#htotal')) === '420 chips in the game', `history in the menu lists every movement (${h8})`); await shot(ps[8], 'history'); await tap(ps[8], 'close');

step = 'ranking';
const shownRanks = (await ps[8].locator('#players .f').allTextContents()).map(Number);
ok(shownRanks.length === 20 && shownRanks.every((v, i) => !i || v <= shownRanks[i - 1]), 'players are ranked by chips, me included'); await ps[8].locator('#players').scrollIntoViewIfNeeded(); await shot(ps[8], 'ranking');

step = 'offline'; await ps[4].context().setOffline(true); await ps[4].reload().catch(() => {}); await ps[4].context().setOffline(false); await ps[4].goto(link);
ok(await until(async () => await count(ps[4]) > 0), 'a phone that reloads is back in with its chips');
step = 'takeover'; const luca2 = await phone(); await luca2.goto(link); await luca2.locator('.pl', { hasText: 'Luca' }).click(); await tap(luca2, 'back');
ok(await until(async () => await count(luca2) === await count(ps[1]) || await count(luca2) > 20), 'Luca continues on another phone with his chips');
ok(await until(async () => (await ps[3].textContent('h1')).includes('another phone')), 'old phone stops'); ps[3] = luca2;

step = 'leave'; await tap(lead, 'menu'); await tap(lead, 'askleave'); await shot(lead, 'leave'); await tap(lead, 'leave');
const rest = ps.slice(1); let boss;
ok(await until(async () => { const n = await Promise.all(rest.map(p => p.locator('[data-do=askend]').count())); boss = rest[n.indexOf(1)]; return n.reduce((a, x) => a + x) === 1 && !(await rest[0].textContent('#lead')).includes('Anna'); }), 'leader quits: exactly one other player leads');
await new Promise(r => setTimeout(r, 5000));
ok((await Promise.all(rest.map(p => p.locator('[data-do=askend]').count()))).reduce((a, x) => a + x) === 1, 'still one leader later');
console.log('new leader:', await boss.textContent('#my'));
ok(await until(async () => (await rest[0].locator('#players em').count()) >= 19), 'every player line shows money');
await rest[1].locator('.pl.me').scrollIntoViewIfNeeded(); await shot(rest[1], 'money');
await tap(boss, 'askend'); await tap(boss, 'end');
ok(await until(async () => (await Promise.all(rest.map(p => p.locator('#table tbody tr').count()))).every(n => n === 20)), 'everyone sees the table (Anna listed as left)');
const tables = await Promise.all(rest.map(p => p.locator('#table tbody').textContent())); ok(new Set(tables.map(t => t.replace(' (you)', ''))).size === 1, 'same table everywhere'); await shot(rest[1], 'end');
const pays = await Promise.all(rest.map(p => p.locator('.pay li').allTextContents()));
ok(pays[0].length > 0 && new Set(pays.map(x => x.join('|'))).size === 1, `same payments on every phone (${pays[0].length})`);
await rest[1].locator('#pay').scrollIntoViewIfNeeded(); await shot(rest[1], 'pay'); await rest[1].evaluate(() => scrollTo(0, 0));
await tap(boss, 'askagain'); await tap(boss, 'again');
ok(await until(async () => (await Promise.all(rest.map(count))).every(n => n === 20)), 'new game: everyone back at 20');
await Promise.all([...ps, late].map(p => p.context().close()));

step = 'gone'; const a = await create('8000'), l2 = a.url(), x = await enter(l2, 'Bea', '8000'), y = await enter(l2, 'Carlo', '8000');
await new Promise(r => setTimeout(r, 12000));
ok(await a.locator('[data-do=askend]').count() === 1 && !(await x.locator('[data-do=askend]').count()), 'a present leader stays leader');
await a.context().close();
ok(await until(async () => (await x.locator('[data-do=askend]').count()) + (await y.locator('[data-do=askend]').count()) === 1, 25000), 'leader just closes the page: another takes over');
ok(!errs.length, 'no script errors ' + errs.join('; ')); await b.close();
