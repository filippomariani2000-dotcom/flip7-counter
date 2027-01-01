// The record of every game: plays by itself in memory, opens the record on one phone and lists phrases without Italian.
// Needs docs/ on port 8080. node test/record.browser.mjs [game…] ; pictures go to /tmp/shots/rec-*.png
import { createRequire } from 'node:module';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../docs/party/core.js'), { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq', 'Elsaqq'], ID = NAMES.map((_, i) => 'abcde'[i].repeat(8)), rnd = a => a[C.rand(a.length)];
const player = i => ({ id: ID[i], rev: 1, dev: 'dev', name: NAMES[i], at: i + 1, left: 0, look: null, put: null, g: 1, extra: 0, buys: [], gifts: [], bought: 20, sent: {}, log: [] });
const table = (G, n, o) => { const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, o); for (let i = 0; i < n; i++) s.players[ID[i]] = player(i); s.me = s.table.host = ID[0]; return s; };
const auto = (G, steps) => s => { for (let k = 0; k < steps; k++) if (!G.turn(s) || !G.auto(s)) { if (s.table.st?.win || !G.start(s)) break; } };
const PLAY = {
  tressette: [4, {}, auto, 60], maraffone: [4, {}, auto, 60],
  // one player takes everything: the biggest win, and its texts
  tressette2: [4, {}, G => s => { G.start(s); const st = s.table.st; [[2, 13], [0, 14], [4, 15], [3, 16]].forEach((h, i) => { st.hands[st.order[i]] = C.hide(s, h); }); while (G.turn(s)) G.auto(s); }],
  scopa: [4, {}, auto, 45], ruba: [3, {}, auto, 45], briscola: [5, {}, auto, 60], scala: [3, {}, auto, 400], dice: [3, {}, auto, 60], lagoon: [4, {}, auto, 400], battleship: [2, {}, G => s => { G.start(s); for (let k = 0; k < 400 && s.table.st.ph !== 'over'; k++) G.auto(s) || G.battle?.(s, true); }],
  dama: [2, {}, auto, 400], reversi: [4, {}, auto, 130], gin: [3, {}, auto, 300], malga: [4, {}, auto, 400], malga1: [4, { big: 1 }, auto, 400], ripalta: [3, {}, auto, 400],
  code: [3, { who: 1 }, G => s => { for (let r = 0; r < 3; r++) { G.start(s); for (let k = 0; k < 40 && G.late(s).length; k++) for (const id of G.late(s)) { s.me = id; C.put(s, G.guess(s, G.think(s.table.st, G.boards(s).by[id])), 'dev'); } s.me = ID[0]; G.finish(s, true); } }],
  sky: [4, {}, G => s => { G.start(s); for (let k = 0; k < 100 && s.table.st.ph !== 'over'; k++) G.auto(s); }],
  bus: [4, {}, G => s => { G.start(s); for (let k = 0; k < 150 && s.table.st.ph !== 'over'; k++) s.table.st.ph === 'pyramid' ? G.flip(s) || G.board(s) : G.guess(s, rnd(G.CHOICES[s.table.st.ph === 'guess' ? s.table.st.q : G.busAsk(s.table.st.row.length)])); }],
  horses: [4, {}, G => s => { G.start(s); for (let i = 0; i < 4; i++) s.players[ID[i]].put = { k: s.table.st.k, v: { h: i, n: i + 1 } }; G.go(s); while (G.step(s)); }],
  memory: [3, {}, G => s => { G.start(s); for (let k = 0; k < 4000 && s.table.st.ph !== 'over'; k++) G.flip(s, C.rand(s.table.st.size)); }],
  ...Object.fromEntries([0, 1, 2].map(v => [`flip${v || ''}`, [4, { v }, G => s => { for (let k = 0; k < 160; k++) { const w = G.waiting(s.table.st); if (!w) { if (!G.start(s)) break; continue; } if (w.k === 'turn') { (C.rand(4) || !G.stay(s)) && G.hit(s); } else if (w.k === 'flip') G.flip(s); else { const o = G.options(s.table.st, w); for (let j = 0; j < 90 && !G.use(s, w.c === 'SW' && !o[0].includes(' ') ? `${rnd(o)} ${rnd(o)}` : rnd(o)); j++); } } }]])),
};
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const save = {};
for (const [k, [n, o, how, steps]] of Object.entries(PLAY)) save[k] = async () => { const G = await import(`../docs/${k.replace(/\d/, '')}/game.js`), s = table(G, n, o); how(G, steps)(s); return s; };
save.poker = async () => {
  const G = await import('../docs/poker/game.js'), P = await import('../docs/poker/cards.js'), s = G.newState('ABC234'); s.table = { ...G.newTable({ cards: 1, start: 60 }), host: ID[0], order: ID.slice(0, 4) }; s.me = ID[0]; for (let i = 0; i < 4; i++) s.players[ID[i]] = player(i);
  for (let h = 0; h < 14; h++) {
    const d = P.shuffle(), two = Object.fromEntries(ID.slice(0, 4).map(id => [id, d.splice(0, 2)])); if (!G.deal(s, { board: d.splice(0, 5), hole: {} })) break;
    for (let k = 0; k < 60 && s.table.hand && !s.table.hand.show; k++) { const r = C.rand(12), x = G.raiseRange(s, s.table.hand.turn); (r === 0 && G.act(s, 'fold')) || (r === 1 && G.act(s, 'raise', rnd([x.min, x.max]))) || G.act(s, 'check') || G.act(s, 'call'); }
    if (s.table.hand) { for (const id of s.table.hand.in) s.players[id].shown = { g: 1, n: s.table.n, c: two[id] }; if (!G.award(s, G.winners(s))) { ok(false, 'poker: the showdown pays'); break; } }
    G.archive(s);
  }
  return s;
};
save.chips = async () => {
  const G = await import('../docs/chips/game.js'), S = await import('../docs/chips/sette.js'), s = G.newState('ABC234'); s.room = G.roomDoc(); for (let i = 0; i < 4; i++) G.join(s, ID[i], NAMES[i], 'dev', i + 1); s.me = ID[0]; G.claim(s, 'dev');
  ok(S.setup(s, { on: 1, wild: 1, clock: 0 }), 'chips: cards on the phones');
  for (let r = 0; r < 14; r++) { if (!S.deal(s)) break; for (let k = 0; k < 80 && s.sette.hand; k++) { const t = s.sette.hand, v = S.value(t.cards[t.turn], 1); S.act(s, v < 5 ? 'card' : 'stay', 1 + C.rand(3)); } S.archive(s); }
  return s;
};
const pages = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(save);
await Promise.all(pages.map(async name => {
  const game = name.replace(/\d/, ''), s = await save[name](), size = JSON.stringify(s.table || s.sette).length; ok(size < 60000, `${name}: ${size} bytes`);
  for (const lang of ['check', 'it']) {
    const c = await b.newContext({ viewport: { width: 390, height: 1500 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(9000);
    await c.addInitScript(([g, l, st]) => { localStorage.setItem('chips.relays', '[]'); localStorage.setItem('lang', l); localStorage.setItem(`${g}.dev`, '"dev"'); localStorage.setItem(`${g}.game`, JSON.stringify({ ...st, t: Date.now() })); }, [game, lang, s]);
    p.on('pageerror', e => errs.push(`${name}: ${e.message}`)); p.on('console', m => { if (m.text().startsWith('MISSING')) { const w = m.text().slice(8).replace(/[A-Z][a-z]+qq/g, '').trim(); if (/[a-z]{2}/.test(w) && w !== 'Italiano') missing.add(`${name}: ${w}`); } });
    try {
      await p.goto(`http://localhost:8080/${game}/#ABC234`); await p.locator('[data-do=menu]').first().click(); await p.locator('#dlg [data-do=record], #dlg [data-do=history]').first().click();
      const li = p.locator('#rec li, #hlist li'); await li.first().waitFor(); await p.waitForTimeout(300);
      if (lang === 'it') ok((await p.locator('#dlg .why').count()) > 0, `${name}: ${await li.count()} lines, ${await p.locator('#dlg .why').count()} reasons`);
      const wide = await p.evaluate(() => { const d = document.querySelector('#dlg'); return d.scrollWidth - d.clientWidth; }); ok(wide <= 0, `${name}: fits the width (${wide})`);
      if (lang === 'it') await p.screenshot({ path: `/tmp/shots/rec-${name}.png` });
      if (/poker|chips/.test(name)) { const all = p.locator('#dlg [data-do=hand]:not([data-arg=now]), #dlg [data-do=round7]'); for (let i = 0; i < Math.min(8, await all.count()); i++) { await all.nth(i).click(); await p.waitForTimeout(120); if (lang === 'it' && i < 3) await p.screenshot({ path: `/tmp/shots/rec-${name}-${i}.png` }); await p.locator('#dlg [data-do=history]').click(); } }
    } catch (e) { ok(false, `${name} ${lang}: ${e.message.slice(0, 200)}`); await p.screenshot({ path: `/tmp/shots/rec-${name}-fail.png` }); }
    await c.close();
  }
}));
for (const m of missing) console.log('MISSING ' + m);
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
