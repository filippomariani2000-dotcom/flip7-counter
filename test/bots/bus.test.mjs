import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/bus/game.js'), { bot } = await import('../../docs/bus/bot.js');
const lead = s => G.flip(s) || G.board(s);
const play = s => round(G, bot, s, { lead, max: 20000 });
test('bots play whole rounds', () => seeded(1, () => {
  for (const [n, opts] of [[1], [2], [4, { stops: 5 }], [8, { pyramid: 0 }], [12, { stops: 4 }]]) for (const l of [1, 2]) {
    const { s } = table(G, Array(n).fill(l), opts);
    for (let k = 0; k < 3; k++) { play(s); assert.equal(s.table.st.ph, 'over'); }
  }
}));
test('nothing is hidden: a normal bot guesses the same whatever comes next', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const { s } = table(G, [2, 2, 2]);
    seeded(seed, () => { G.start(s); for (let k = seed % 30; k; k--) C.botStep(s, bot) || lead(s); });
    const id = G.turn(s); if (!id) continue;
    s.table.log = [];
    const said = other => seeded(other, () => bot(structuredClone(s), id, 2).log.findLast(e => ['right', 'wrong', 'bus'].includes(e[1]))?.[6]); // the guess, as noted
    const a = said(seed), b = said(seed + 100); if (a != null && b != null) assert.equal(b, a); // a good stop on the bus notes nothing
  }
});
test('normal beats easy: it drinks less', () => seeded(7, () => {
  const sips = [0, 0, 0];
  for (let k = 0; k < 150; k++) { const { s, ids } = table(G, k % 2 ? [1, 2, 1, 2] : [2, 1, 2, 1]); play(s); ids.forEach(id => { sips[C.isBot(s, id)] += s.table.score[id] || 0; }); }
  console.log(`bus sips: normal ${sips[2]}, easy ${sips[1]}`); assert.ok(sips[2] * 1.15 < sips[1]);
}));
