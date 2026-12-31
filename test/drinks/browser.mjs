// The drink counter on simulated phones. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// node test/drinks/browser.mjs ; the first phone runs with lang=check and lists phrases without Italian. Pictures go to /tmp/shots.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(380); return p.locator(`[data-do=${act}]${arg != null ? `[data-arg='${arg}']` : ''}:enabled`).last().click(); };
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/drinks-${n}.png` }), text = (p, q) => p.locator(q).textContent(), all = async (ps, f, m) => ok(await until(async () => (await Promise.all(ps.map(f))).every(Boolean)), m);
try {
  const a = await phone('check'); await a.goto('http://localhost:8080/drinks/'); await a.fill('#me', 'Annaqq'); await shot(a, 'home'); await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor();
  const join = async (lang, name) => { const p = await phone(lang); await p.goto(a.url()); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); return p; };
  const z = await join('it', 'Beaqq'), c = await join('en', 'Carloqq'); await tap(a, 'close'); await all([a, z, c], async p => (await p.locator('#players li').count()) === 3, 'everybody is in the lobby'); await tap(a, 'begin');
  await all([a, z, c], async p => (await p.locator('.dks .dk').count()) === 6, 'six quick buttons');
  await tap(z, 'quick', '["beer"]'); ok(await until(async () => (await z.locator('#cheer.mine b').textContent()).length > 5), 'a compliment: ' + await text(z, '#cheer b')); await z.waitForTimeout(700); await shot(z, 'cheer'); ok(await until(async () => (await a.locator('#cheer').count()) === 1), 'the others see it too'); await shot(a, 'cheer-other');
  await tap(z, 'quick', '["beer"]'); await tap(z, 'quick', '["beer"]'); await tap(a, 'quick', '["water"]'); await tap(a, 'quick', '["spritz"]'); await tap(a, 'quick', '["beer"]'); await tap(a, 'quick', '["water"]');
  await tap(z, 'all'); await z.fill('#q', 'ananas'); ok((await z.locator('#found .dk').count()) === 1, 'the search finds one'); await z.fill('#q', ''); await shot(z, 'list'); await z.fill('#q', 'Bomba della zia'); ok(/Aggiungilo/.test(await text(z, '#found')), 'nothing found: add your own');
  await tap(z, 'own'); ok((await z.inputValue('#own-n')) === 'Bomba della zia', 'the words are already there'); await shot(z, 'own'); await tap(z, 'ownsave'); await tap(c, 'all'); ok(await until(async () => /Bomba della zia/.test(await text(c, '#found'))), 'everybody finds the new drink'); await c.locator('#found .dk', { hasText: 'Bomba della' }).click();
  await all([a, z, c], async p => (await p.locator('.race tbody tr').count()) === 3 && (await p.locator('.race td:nth-child(3)').allTextContents()).join(' ').replace(',', '.') === '4 1.5 1', 'the same ranking everywhere');
  ok((await z.locator('.race td.max').count()) > 0, 'the best of each column stands out'); await z.waitForTimeout(3500); await shot(z, 'table');
  await tap(z, 'takeback'); ok(await until(async () => (await text(z, '.tot strong')) === '3'), 'take back'); await tap(z, 'putback'); ok(await until(async () => (await text(z, '.tot strong')) === '4'), 'put back');
  await tap(z, 'mine'); await shot(z, 'mine'); await z.locator('dialog [data-do=one]').last().click(); await shot(z, 'one'); await z.locator('dialog [data-do=size]').nth(2).click(); await tap(z, 'swap'); await z.fill('#q', 'negroni'); await z.locator('#found .dk').first().click(); await z.locator('#mine').waitFor(); ok(/Negroni/.test(await text(z, '#mine')) && /Grande, 1[34]0 ml/.test(await text(z, '#mine')), 'changed into a large Negroni'); await z.locator('dialog [data-do=one]').first().click(); await tap(z, 'del'); await tap(z, 'close');
  ok(await until(async () => (await text(z, '.tot strong')) === '3'), 'deleted');
  await tap(z, 'mode', 'u'); await shot(z, 'units'); await tap(z, 'wide'); await tap(z, 'mode', 'd'); await z.locator('[data-do=pick]').first().click(); await z.waitForTimeout(200); await shot(z, 'perdrink'); await z.reload(); await z.locator('.tot').waitFor(); ok((await text(z, '.tot strong')) === '3', 'a reload keeps everything'); await tap(z, 'mode', 'n');
  for (const k of ['mode/u', 'mode/d', 'mode/n', 'wide', 'wide', 'all']) { const [q, r] = k.split('/'); await tap(a, q, r); } await tap(a, 'own'); await tap(a, 'close'); await tap(a, 'mine'); await a.locator('dialog [data-do=one]').first().click(); await tap(a, 'close'); await tap(a, 'menu'); await tap(a, 'rules'); await tap(a, 'close'); await tap(a, 'menu'); await tap(a, 'record'); await shot(a, 'record'); ok((await a.locator('#rec li').count()) >= 7, 'the record'); await tap(a, 'close');
  // Ninety-seven more people, sent through the relays from one page.
  await a.evaluate(async code => {
    const { joinRoom } = await import('../shared/net.js'), { DRINKS } = await import('./drinks.js'), keys = Object.keys(DRINKS), k = JSON.parse(localStorage['drinks.game']).table.st.k, abc = 'abcdefghijklmnopqrstuvwxyz234567', t = Date.now() - 4e6;
    const docs = Array.from({ length: 97 }, (_, i) => ({ id: 'guests' + abc[i >> 5] + abc[i & 31], rev: 1, dev: 'x', name: 'Guest ' + i, at: t + i, left: 0, look: null, put: { k, v: { e: Array.from({ length: i % 9 + (i === 50 ? 4 : 0) }, (_, j) => [t + 1000 * i + j * 60000, keys[(i * 5 + j * 11) % keys.length], j % 3]) } } }));
    window.guests = { docs, net: await joinRoom('DRINKS-' + code, { docs: () => docs, onDoc() {}, onBeat() {}, onStatus() {} }) };
  }, new URL(a.url()).hash.slice(1));
  const time = Date.now(); await all([a, z, c], async p => (await p.locator('.race tbody tr').count()) === 100, 'a hundred people on every phone'); console.log('     after', Date.now() - time, 'ms'); await shot(z, 'hundred');
  const late = await phone('en'); await late.goto(a.url()); ok(await until(async () => /full/.test(await text(late, '#found')) || (await late.locator('#joinb').isDisabled()) && /100/.test(await text(late, '#found'))), 'number 101 is told: ' + await text(late, '#found')); await late.context().close();
  const cost = await z.evaluate(async () => { const t = performance.now(); document.querySelector('[data-do=quick]').click(); await new Promise(r => setTimeout(r, 20)); await new Promise(requestAnimationFrame); return Math.round(performance.now() - t); }); ok(cost < 400, `a tap with a hundred people takes ${cost} ms`);
  await z.waitForTimeout(3600); await tap(z, 'view'); await z.locator('#t3 .tag3').first().waitFor({ state: 'attached' }); await z.waitForTimeout(2500); await shot(z, '3d-crowd'); ok(await until(async () => (await z.locator('#t3 .tag3').count()) >= 5), 'the podium has its names');
  await tap(z, 'quick', '["prosecco"]'); await z.waitForTimeout(1300); await shot(z, '3d-drink'); for (let i = 0; i < 9; i++) await tap(z, 'quick', '["beer"]'); await z.waitForTimeout(5000); await shot(z, '3d-first'); await tap(z, 'scores'); await z.waitForTimeout(400); await shot(z, '3d-scores'); await tap(z, 'close');
  await z.setViewportSize({ width: 800, height: 380 }); await z.waitForTimeout(1500); await shot(z, '3d-land'); await z.setViewportSize({ width: 390, height: 780 }); await tap(z, 'view');
  await tap(c, 'menu'); await tap(c, 'askleave'); await tap(c, 'leave'); await all([a, z], async p => /\((left|via)\)/.test(await text(p, '#players .race')), 'whoever leaves keeps their place');
  await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); await all([a, z], async p => (await p.locator('#won').count()) === 1, 'the final score'); await z.waitForTimeout(300); await shot(z, 'end'); ok(/Beaqq/.test(await text(z, '#won')), await text(z, '#won'));
} catch (e) { ok(false, e.message.slice(0, 500)); }
for (const m of missing) if (/^([A-Z0-9]{6}|Italiano|[\d:., APM]+|.*qq.*|.*Guest \d+.*|.*Bomba.*)$/.test(m)) missing.delete(m); for (const m of missing) console.log('MISSING ' + m); ok(!missing.size, 'every phrase has its Italian');
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
