// Majority wins and Secret missions on simulated phones. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// node test/crowd/browser.mjs [majority|missions] [phones] ; two phones run with lang=check and list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set(), N = +process.argv[3] || 5;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const NAMES = Array.from({ length: N }, (_, i) => ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq', 'Elenaqq'][i] || `Ospite${i}qq`);
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(360); return p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/${n}.png` }), text = (p, q = '#app') => p.locator(q).textContent();
const all = (ps, f, m) => until(async () => (await Promise.all(ps.map(f))).every(Boolean)).then(v => ok(v, m));
const state = (p, g) => p.evaluate(k => JSON.parse(localStorage[k + '.game']), g);
async function table(game, opts = {}) {
  console.log(`--- ${game}, ${N} phones`); const a = await phone('check'); await a.goto(`http://localhost:8080/${game}/`); await a.fill('#me', NAMES[0]);
  for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v)); await shot(a, `${game}-home`); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor();
  const link = a.url(), rest = []; for (const [i, name] of NAMES.slice(1).entries()) { const p = await phone(['it', 'check'][i] || 'en'); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); rest.push(p); }
  await tap(a, 'close'); const ps = [a, ...rest]; await all(ps, async p => (await p.locator('#players li').count()) === N, 'everybody is seated'); await tap(a, 'begin'); return ps;
}
async function close(ps, game) {
  const a = ps[0]; await tap(a, 'menu'); await tap(a, 'rules'); await tap(a, 'close'); await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(150); ok((await a.locator('#rec li').count()) > 0, 'the record has lines'); await shot(a, `${game}-record`); await tap(a, 'close');
  await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); await all(ps, async p => (await p.locator('#won').count()) === 1, 'the final score on every phone'); await shot(ps[1], `${game}-end`);
  const t = await Promise.all(ps.map(p => p.locator('#table td:nth-child(3)').allTextContents())); ok(new Set(t.map(String)).size === 1, 'the same score everywhere: ' + t[0]); await Promise.all(ps.map(p => p.context().close()));
}
const G = {
  async majority() {
    const g = 'majority', ps = await table(g, { secs: 10 }), a = ps[0], z = ps[1], ph = p => state(p, g).then(s => s.table.st);
    await all(ps, async p => (await p.locator('.duel button').count()) === 2, 'two choices on every phone'); await tap(ps[1], 'dry'); for (const [i, p] of ps.entries()) await p.locator('.duel button').nth(i === 1 ? 1 : 0).click(); await z.waitForTimeout(100); await shot(z, 'majority-vote');
    await all(ps, async p => (await ph(p)).ph === 'show', 'the result comes when all have chosen'); await shot(z, 'majority-lose'); await shot(a, 'majority-safe'); ok(/penitenza/.test(await text(z)), 'no alcohol means a dare'); ok(/You are safe/.test(await text(a)), 'the others are safe');
    await tap(a, 'undo'); await all(ps, async p => (await ph(p)).ph === 'vote', 'Undo goes back to the question'); await a.waitForTimeout(2500); ok((await ph(a)).ph === 'vote', 'and it waits for the leader'); await tap(a, 'show'); await all(ps, async p => (await ph(p)).ph === 'show', 'the leader shows it again');
    const q = (await ph(a)).q; await tap(a, 'next'); await all(ps, async p => { const s = await ph(p); return s.ph === 'vote' && s.q !== q && !(await p.locator('.duel [aria-pressed=true]').count()); }, 'a new question');
    await a.locator('.duel button').nth(0).click(); await ps[2].locator('.duel button').nth(1).click(); await a.waitForTimeout(1500); ok(+(await text(a, '#left')) > 0, 'the time runs: ' + await text(a, '#left')); ok(await until(async () => (await ph(z)).ph === 'show', 14000), 'the time ends the question'); ok(/A tie/.test(await text(a)) && /Stavolta/.test(await text(z)), 'a tie, and somebody who did not choose'); await close(ps, g);
  },
  async missions() {
    const g = 'missions', ps = await table(g), a = ps[0], z = ps[1], own = async p => { const s = await state(p, g); return s.players[s.me].put?.v; }, ids = {}; for (const [i, p] of ps.entries()) ids[(await state(p, g)).me] = i;
    await all(ps, async p => (await p.locator('.mission').count()) === 1 && !!(await own(p)), 'everybody has a mission'); const v = await Promise.all(ps.map(own)); ok(new Set(v.map(x => x.to)).size === N, 'everybody has a different target'); ok(new Set(v.map(x => x.m)).size === N, 'and a different mission');
    ok(!(await text(a, '.mission')).includes('qq'), 'the card is face down'); await tap(z, 'peek'); await shot(z, 'missions-card'); ok((await text(z, '.mission')).includes(NAMES[ids[v[1].to]]), 'the card names the target');
    await tap(a, 'peek'); await tap(a, 'askdone'); await tap(a, 'done'); await a.waitForTimeout(200); await shot(a, 'missions-done'); await tap(a, 'close'); const t = ps[ids[v[0].to]]; ok(await until(async () => (await t.locator('[data-do=ack]').count()) === 1), 'the target hears about it'); await shot(t, 'missions-hit'); await tap(t, 'ack'); ok(await until(async () => !(await t.locator('[data-do=ack]').count())), 'and can close it');
    await all(ps, async p => (await p.locator('#players li').first().locator('.f').textContent()) === '1', 'the point shows everywhere'); ok((await own(a)).lv === 2, 'the next mission is harder'); await tap(a, 'takeback'); await all(ps, async p => (await p.locator('#players li').first().locator('.f').textContent()) === '0', 'a wrong tap can be taken back'); ok((await own(a)).m === v[0].m, 'the old mission is back');
    await tap(z, 'dry'); await tap(z, 'askcaught'); await shot(z, 'missions-who'); await z.locator('dialog [data-do=caughtby]', { hasText: NAMES[2] }).click(); await z.waitForTimeout(200); await shot(z, 'missions-caught'); ok(/penitenza/.test(await text(z, '#dlg')), 'caught without alcohol means a dare'); await tap(z, 'close'); await all(ps, async p => (await p.locator('#players li').nth(2).locator('.f').textContent()) === '1', 'the catcher gets the point');
    await tap(a, 'peek'); await tap(a, 'askswap'); await tap(a, 'swap'); await tap(a, 'askswap'); await tap(a, 'swap'); await a.waitForTimeout(200); ok(/You drink 1 sip/.test(await text(a, '#dlg')), 'the second change costs a sip'); await tap(a, 'close'); const m = (await own(a)).m; await a.reload(); await a.locator('.mission').waitFor(); ok((await own(a)).m === m, 'a reload keeps the mission');
    await tap(a, 'askdone'); await tap(a, 'done'); await tap(a, 'close'); await z.waitForTimeout(500); await shot(z, 'missions-latest'); await close(ps, g);
  },
};
const only = process.argv[2]; for (const g of only ? [only] : Object.keys(G)) await G[g]().catch(e => { ok(false, `${g}: ${e.message.slice(0, 300)}`); });
for (const m of missing) if (/^([A-Z0-9]{6}|Italiano|[\d: APM]+|(\d+\. )?\w+qq( \d+)?)$/.test(m)) missing.delete(m); for (const m of missing) console.log('MISSING ' + m.replace(/\w+qq/g, 'NAME')); ok(!missing.size, 'every phrase has its Italian');
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
