// One phone and bots, in every game that has them: `node test/bots/browser.mjs [game ...]`. The phone taps at random for its player.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. Screenshots in /tmp/shots.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {}, documentElement: {} } });
const { GAMES } = await import('../../docs/shared/games.js');
const SHELL = Object.keys(GAMES).filter(g => GAMES[g].bots && !['poker', 'chips'].includes(g)), want = process.argv.slice(2), games = want.length ? want : SHELL;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), wait = ms => new Promise(r => setTimeout(r, ms));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function play(g) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), errs = [], missing = new Set();
  await c.addInitScript(() => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', 'check'); });
  const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (t.startsWith('MISSING')) missing.add(t.slice(8)); else if (m.type() === 'error' && !/404/.test(t)) errs.push(t); });
  const state = () => p.evaluate(k => JSON.parse(localStorage[`${k}.game`]), g), shot = n => p.screenshot({ path: `/tmp/shots/bots-${g}-${n}.png` });
  await p.goto(`http://localhost:8080/${g}/`); await p.fill('#me', 'Annaqq'); await p.click('form[data-form=create] button.btn'); await p.locator('.qr svg').waitFor(); await p.click('[data-do=close]');
  await p.click('[data-do=bots]'); const G = await import(`../../docs/${g}/game.js`), need = G.MIN, n = Math.max(2, need + 1); // the leader may only narrate
  for (let i = 0; i < n; i++) { await p.locator('[data-do=addbot]').nth(i % await p.locator('[data-do=addbot]').count()).click(); await wait(80); }
  await wait(200); await shot('sheet'); await p.locator('dialog [data-do=close]').last().click(); await p.click('[data-do=begin]');
  const revs = new Set(), acted = new Set(), end = Date.now() + 40000; let over = false, was = '', since = 0;
  while (Date.now() < end) {
    const s = await state(), st = s.table.st; revs.add(s.table.rev);
    for (const [id, q] of Object.entries(s.players)) if (/^bot/.test(q.dev) && (q.put || (st && id === (G.turn?.(s) ?? st.turn)))) acted.add(id);
    const now = s.table.rev + Object.values(s.players).map(q => q.rev).join(); if (now !== was) { was = now; since = Date.now(); revs.add(now); }
    if (st?.ph === 'over') { over = true; break; }
    // whatever this player can tap, by chance; menus and what belongs to the leader alone are left out
    await p.evaluate(calm => { const no = [...(calm ? [] : ['show', 'next', 'go', 'begin', 'vote_', 'battle', 'crack', 'finish', 'night', 'dawn', 'openvote', 'closevote', 'openVote', 'closeVote', 'step', 'flip_']), 'menu', 'invite', 'undo', 'emojis', 'view', 'bots', 'bigtable', 'close', 'actfor', 'rules', 'reset', 'skip', 'resign', 'giveup', 'offer', 'mercy'], l = [...document.querySelectorAll(document.querySelector('dialog[open]') ? 'dialog [data-do]' : '#actions [data-do], #body [data-do]')].filter(e => !e.disabled && !no.includes(e.dataset.do)); if (l.length) l[Math.floor(Math.random() * l.length)].click(); else document.querySelector('dialog[open] [data-do=close]')?.click(); }, Date.now() - since > 3500);
    if (g === 'scala' && st?.turn === s.me && Math.random() < 0.3) { const on = p.locator('[aria-pressed=true][data-do=pick]'); while (await on.count()) await on.first().click({ timeout: 500 }).catch(() => {}); await p.locator('[data-do=pick]').first().click({ timeout: 500 }).catch(() => {}); await p.locator('[data-do=drop]:enabled').first().click({ timeout: 500 }).catch(() => {}); } // one card, to end the turn
    await wait(150);
  }
  await wait(300); await shot('end'); const bots = Object.values((await state()).players).filter(q => /^bot/.test(q.dev)).length;
  ok(bots === n && acted.size > 0 && revs.size > 2 && !errs.length, `${g}: ${acted.size} of ${bots} bots played, ${revs.size} changes${over ? ', round over' : ''}${errs.length ? ` ERRORS ${[...new Set(errs)].slice(0, 3).join(' / ')}` : ''}`);
  const odd = [...missing].filter(t => !/Annaqq|🤖/.test(t)); if (odd.length) console.log(`     no Italian: ${odd.slice(0, 8).join(' | ')}`);
  await c.close();
}
for (let i = 0; i < games.length; i += 4) await Promise.all(games.slice(i, i + 4).map(g => play(g).catch(e => ok(false, `${g}: ${e.message.split('\n')[0]}`))));
await b.close();
