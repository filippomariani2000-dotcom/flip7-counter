// No label, chip or hand of mine lies on a card in 3D: each game with bots, at small and big tables, phone upright and sideways.
// `node test/covered.browser.mjs [game ...]`. Needs docs/ on port 8080 and brokers on 9001 and 9002. Screenshots in /tmp/shots.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), wait = ms => new Promise(r => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ALL = ['bestia', 'briscola', 'scopa', 'ruba', 'gin', 'scala', 'tressette', 'dice', 'flip', 'bus', 'memory'], games = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const SIZES = { tall: { width: 390, height: 780 }, wide: { width: 780, height: 390 } };
async function play(g, bots, size) {
  const c = await b.newContext({ viewport: SIZES[size], hasTouch: true, isMobile: true, serviceWorkers: 'block' }), errs = [];
  await c.addInitScript(() => localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'));
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:8080/${g}/`); await p.fill('#me', 'Annaqq'); await p.click('form[data-form=create] button.btn'); await p.locator('.qr svg').waitFor(); await p.click('[data-do=close]');
  await p.click('[data-do=bots]'); for (let i = 0; i < bots; i++) { await p.locator('[data-do=addbot]').last().click(); await wait(60); }
  await p.locator('dialog [data-do=close]').last().click(); await p.evaluate(k => localStorage.setItem(k + '.view3d', 'true'), g); await p.reload(); await p.click('[data-do=begin]');
  const seen = new Map(); let looks = 0, shot = false; const end = Date.now() + 25000;
  while (Date.now() < end) {
    await wait(700);
    const got = await p.evaluate(() => document.querySelector('#t3 canvas')?.covered?.() ?? null).catch(() => null);
    if (got) { looks++; for (const t of new Set(got)) seen.set(t, (seen.get(t) || 0) + 1); if (looks === 6 || got.length && !shot) { shot = got.length > 0; await p.screenshot({ path: `/tmp/shots/covered-${g}-${bots + 1}-${size}.png` }); } }
    // whatever this player can tap, by chance
    await p.evaluate(() => { const no = ['menu', 'invite', 'undo', 'emojis', 'view', 'bots', 'bigtable', 'close', 'actfor', 'rules', 'reset', 'skip', 'resign', 'giveup', 'offer', 'mercy', 'scores', 'finish'], l = [...document.querySelectorAll(document.querySelector('dialog[open]') ? 'dialog [data-do]' : '.dock [data-do]')].filter(e => !e.disabled && !no.includes(e.dataset.do)); if (l.length) l[Math.floor(Math.random() * l.length)].click(); else document.querySelector('dialog[open] [data-do=close]')?.click(); });
    for (const x of [0.5, 0.35, 0.65]) await p.mouse.click(SIZES[size].width * x, SIZES[size].height * (size === 'tall' ? 0.72 : 0.7)).catch(() => {});
  }
  // something seen on a card in more than one look in ten is a fault; a passing one is a card still in the air
  const bad = [...seen].filter(([, n]) => n > Math.max(1, looks / 10));
  ok(looks > 5 && !bad.length && !errs.length, `${g}, ${bots + 1} players, ${size}: ${looks} looks${bad.length ? ' COVERED ' + bad.slice(0, 5).map(([t, n]) => `${t} ×${n}`).join(' | ') : ''}${errs.length ? ' ERRORS ' + errs[0] : ''}`);
  await c.close();
}
const runs = games.flatMap(g => [[g, 2, 'tall'], [g, 6, 'tall'], [g, 2, 'wide'], [g, 6, 'wide']]);
for (let i = 0; i < runs.length; i += 3) await Promise.all(runs.slice(i, i + 3).map(r => play(...r).catch(e => ok(false, `${r.join(' ')}: ${e.message.split('\n')[0]}`))));
await b.close();
