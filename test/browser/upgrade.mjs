// Games saved by the previous release survive the update, and an open page picks the update up by itself.
import { b, errs, phone } from './lib.mjs'; import { execSync } from 'node:child_process'; import assert from 'node:assert/strict'; const T = (p, s) => p.click(s, { timeout: 4000 });
const sh = c => execSync(c, { shell: '/bin/bash' }), R = '/home/user/flip7-counter'; sh(`rm -rf /tmp/up && mkdir -p /tmp/up && git -C ${R} archive 6ba16af docs | tar x -C /tmp/up`);
const p = await phone(); await p.goto('http://localhost:8090/'); await T(p, '[data-do=setup]'); await T(p, 'form .btn:not(.alt)'); await T(p, '.tile >> nth=0'); for (const v of [50, 40, 30]) { for (const k of String(v)) await T(p, `[data-do=key][data-arg="${k}"]`); await T(p, '[data-do=savepad]'); }
await T(p, '[data-do=menu]'); await T(p, '[data-do=home]'); await T(p, '[data-do=create]'); await p.fill('#me', 'Pippo'); await T(p, 'form .btn'); await T(p, '[data-do=close]'); for (const c of [0, 5, 7]) await T(p, `[data-do=num][data-arg="${c}"]`); await p.waitForTimeout(500);
assert.deepEqual(await p.evaluate(() => caches.keys()), ['flip7-v2']);
sh(`cp -r ${R}/docs/. /tmp/up/docs/`); await p.evaluate(() => { navigator.serviceWorker.getRegistration().then(r => r.update()); }); await p.waitForTimeout(3000);
assert.deepEqual(await p.evaluate(() => caches.keys()), ['flip7-v3']); await T(p, '[data-do=resume][data-arg=live]'); assert.equal(await p.textContent('.pl .lv'), '12'); await p.goto('http://localhost:8090/'); await p.waitForSelector('.pl'); /* same tab reopens the game even without the code in the address */ await p.waitForSelector('.pts svg');
await T(p, '[data-do=menu]'); await T(p, '[data-do=home]'); await T(p, '[data-do=resume][data-arg=solo]'); assert.deepEqual(await p.locator('.tile b').allTextContents(), ['50', '40', '30']); assert.match(await p.textContent('.bar h2'), /Round 2/);
console.log('upgrade ok', errs.filter(e => !/ERR_CONN/.test(e))); await b.close();
