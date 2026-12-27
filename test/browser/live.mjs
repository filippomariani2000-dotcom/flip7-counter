import { b, errs, phone, shot } from './lib.mjs'; import { execSync } from 'node:child_process'; import assert from 'node:assert/strict';
const U = 'http://localhost:8080/', T = (p, s) => p.click(s, { timeout: 4000 });
const row = async (p, name) => (await p.locator('.pl', { hasText: name }).locator('.lv,.sv').allTextContents()).map(Number);
const until = async (f, m, ms = 9000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { try { v = await f(); if (v) return Date.now() - t; } catch {} await new Promise(r => setTimeout(r, 15)); } throw Error('timeout ' + m); };
const A = await phone(); await A.goto(U); await shot(A, 'home');
await T(A, '[data-do=create]'); await A.fill('#me', 'Pippo'); await T(A, 'form .btn'); await A.waitForSelector('.qr'); await A.waitForTimeout(500); await shot(A, 'invite');
const code = await A.textContent('.bigcode'); const names = ['Anna', 'Luca', 'Giulia', 'Marco', 'Sara', 'Matteo', '<b>Eve</b>'], P = [];
await Promise.all(names.map(async (n, i) => { const p = P[i] = await phone(i ? 375 : 844, i ? 553 : 340); await p.goto(U + '#' + code); await p.waitForSelector('#joinb:not([disabled])', { timeout: 9000 }); await p.fill('#me', n); await T(p, '#joinb'); }));
await until(async () => await A.locator('.pl').count() === 8, '8 rows'); await T(A, '[data-do=close]'); 
const [An, Lu, Gi] = P; for (const p of P) await until(async () => await p.locator('.pl').count() === 8, '8 on each');
await T(An, '[data-do=num][data-arg="7"]'); console.log('latency ms', await until(async () => (await row(Lu, 'Anna'))[0] === 7, 'live'));
await T(An, '[data-do=num][data-arg="12"]'); await T(An, '[data-arg=x2]'); await T(An, '[data-arg="+4"]'); await until(async () => (await row(A, 'Anna'))[0] === 42, '42');
// duplicate -> bust dialog; second chance
await T(Lu, '[data-do=num][data-arg="5"]'); await T(Lu, '[data-do=sc]'); await T(Lu, '[data-do=num][data-arg="5"]'); await until(async () => (await row(Lu, 'Luca'))[0] === 5, 'second chance');
await T(Lu, '[data-do=num][data-arg="5"]'); await shot(Lu, 'dupe'); await T(Lu, '[data-do=dupe]'); await until(async () => /Bust/.test(await A.locator('.pl', { hasText: 'Luca' }).textContent()), 'bust');
await T(An, '[data-do=stop]');
for (const n of [3, 9, 11]) await T(A, `[data-do=num][data-arg="${n}"]`); await A.waitForTimeout(400); await shot(A, 'live8'); await shot(Lu, 'live8-se-bust'); await shot(Gi, 'live8-se'); await shot(An, 'landscape');
// relay 1 dies mid-game, taps still arrive
execSync('kill $(cat /tmp/m1.pid)'); await T(Gi, '[data-do=num][data-arg="8"]'); await until(async () => (await row(A, 'Giulia'))[0] === 8, 'one relay');
// Giulia offline, keeps tapping, catches up
await Gi.context().setOffline(true); execSync('kill $(cat /tmp/m2.pid)'); await until(async () => /off/.test(await Gi.locator('.net').getAttribute('class')), 'off'); await T(Gi, '[data-do=num][data-arg="10"]'); await shot(Gi, 'offline');
execSync('mosquitto -c /tmp/m2.conf >/tmp/m2.log 2>&1 & echo $! >/tmp/m2.pid'); await Gi.context().setOffline(false);
console.log('catch-up after all relays restarted empty', await until(async () => (await row(A, 'Giulia'))[0] === 18 && (await row(P[3], 'Anna'))[0] === 42, 'catch up', 40000));
await until(async () => /net$/.test(await Gi.locator('.net').getAttribute('class')) , 'on', 40000);
// Flip 7 ends the round
for (const n of [0, 1, 2, 3, 4, 5, 6]) await T(Gi, `[data-do=focus] >> nth=0`).catch(() => {}); 
await T(P[3], '[data-do=menu]'); await T(P[3], '[data-do=close]');
for (const n of [0, 1, 2, 3, 4, 5, 6]) await T(P[3], `[data-do=num][data-arg="${n}"]`); await until(async () => (await row(A, 'Marco'))[0] === 36, 'flip7', 20000); await A.waitForSelector('[data-do=next]'); await A.waitForTimeout(300); await shot(A, 'flip7');
// two people press next together
await until(async () => /net$/.test(await An.locator('.net').getAttribute('class')), 'An on', 40000);
await Promise.all([T(A, '[data-do=next]'), T(An, '[data-do=next]')]); for (const p of [A, ...P]) await until(async () => /Round 2/.test(await p.textContent('.bar h2')) && (await row(p, 'Anna')).join() === '0,42' && (await row(p, 'Luca')).join() === '0,0', 'r2', 40000);
// back-edit round 1 from someone else's phone, with the table open on another
await T(Lu, '.bar [data-do=history]'); await T(A, '.bar [data-do=history]'); await A.waitForTimeout(300); await shot(A, 'rounds'); 
await T(A, 'td button[aria-label="Anna, round 1"]'); await T(A, '[data-do=key][data-arg="5"]'); await T(A, '[data-do=savepad]');
await until(async () => (await row(P[4], 'Anna')).join() === '0,5' && await Lu.textContent('td button[aria-label="Anna, round 1"]') === '5', 'back edit'); await T(A, '[data-do=close]'); await T(Lu, '[data-do=close]');
// reload keeps me; late joiner; typed total wins
await A.reload(); await until(async () => /Pippo \(you\)/.test(await A.textContent('.board')), 'reload');
const L = await phone(); await L.goto(U + '#' + code); await L.waitForSelector('[data-do=iam]', { timeout: 9000 }); await L.waitForTimeout(600); await shot(L, 'join');
await T(L, '[data-do=iam] >> nth=2'); await until(async () => await L.locator('.pl').count() === 8, 'takeover');
await T(A, '[data-do=type]'); for (const k of '171') await T(A, `[data-do=key][data-arg="${k}"]`); await A.waitForTimeout(300); await shot(A, 'keypad'); await T(A, '[data-do=savepad]');
await T(A, '[data-do=menu]'); await A.waitForTimeout(300); await shot(A, 'menu'); await T(A, '[data-do=askend]'); await T(A, '[data-do=end]');
await T(A, '[data-do=type]'); await T(A, '[data-do=key][data-arg="9"]'); await T(A, '[data-do=savepad]'); 
for (const n of [0, 1, 2, 3, 4, 5, 6]) await T(An, `[data-do=num][data-arg="${n}"]`);
for (const p of [A, An, P[5]]) await p.waitForSelector('dialog.win', { timeout: 9000 }); await A.waitForTimeout(400); await shot(A, 'win');
console.log((await A.textContent('.win .n')), await A.textContent('.win .p')); await T(A, '[data-do=new]'); for (const p of P) await until(async () => (await row(p, 'Pippo')).join() === '0,0' && /Round 1/.test(await p.textContent('.bar h2')), 'new');
console.log('injected tags', await A.locator('.pl b b').count(), 'errors', [...new Set(errs)]); await b.close();
