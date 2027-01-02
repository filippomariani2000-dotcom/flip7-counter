import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/flip/game.js'), { bot } = await import('../../docs/flip/bot.js');

/** Rounds until somebody has won the game. */
function game(s) { let n = 0; do { round(G, bot, s); n++; } while (!s.table.st.win && n < 60); return s.table.st.win; }
test('bots alone finish games of every version', () => {
  for (const [levels, opts] of [[[1, 1], {}], [[2, 2, 1], { v: 1 }], [[1, 2, 2, 1], { v: 2 }], [[2, 2, 2, 2, 2, 2], { v: 1, goal: 100 }], [Array.from({ length: 20 }, (_, i) => 1 + i % 2), { v: 2, goal: 100 }]]) {
    seeded(levels.length, () => assert.ok(game(table(G, levels, opts).s)));
  }
});
test('a bot does not know the order of the pack', () => {
  let seen = 0;
  seeded(6, () => {
    for (let g = 0; g < 30; g++) {
      const { s } = table(G, [2, 1, 2], { v: g % 3 }); G.start(s);
      for (let k = 0; s.table.st.ph !== 'over'; k++) {
        const w = G.waiting(s.table.st), lv = C.isBot(s, w.id), x = structuredClone(s); x.table.st.deck = C.shuffle(x.table.st.deck);
        const a = seeded(k, () => bot(structuredClone(s), w.id, lv)), b = seeded(k, () => bot(x, w.id, lv));
        // what was chosen, before the card that came of it
        const did = d => d.st.ev.find(e => e[0] !== 'shuffle'), what = e => (e?.[0] === 'card' ? ['card', e[1]] : e?.slice(0, 4));
        assert.deepEqual(what(did(a)), what(did(b))); seen++; assert.ok(C.botStep(s, bot));
      }
    }
  });
  assert.ok(seen > 200);
});
test('normal beats easy', () => {
  for (const v of [0, 1, 2]) {
    let won = 0; const games = 40;
    seeded(12 + v, () => { for (let g = 0; g < games; g++) { const levels = g % 2 ? [2, 1] : [1, 2], { s, ids } = table(G, levels, { v }); if (game(s) === ids[levels.indexOf(2)]) won++; } });
    console.log(`flip v${v}: normal won ${won} of ${games}`); assert.ok(won >= games * 0.65);
  }
});
