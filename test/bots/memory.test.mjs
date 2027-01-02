import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/memory/game.js'), { bot } = await import('../../docs/memory/bot.js');
const { seal, open } = await import('../../docs/table/common.js');

test('bots alone clear every kind of table', () => {
  for (const [levels, opts] of [[[1, 1], { size: 8 }], [[2, 2], {}], [[1, 2, 2], { set: 3 }], [[2, 1, 2, 1, 2, 1, 2], { set: 2 }]]) {
    seeded(levels.length, () => { const { s } = table(G, levels, opts); for (let r = 0; r < 2; r++) round(G, bot, s); });
  }
});
/** Every card never shown lies somewhere else. */
function reseal(s) {
  const x = structuredClone(s), st = x.table.st, deck = open(x, st.deck), shown = new Set([...st.seen.map(c => c[0]), ...st.up.map(c => c[0]), ...Object.keys(G.found(st)).map(Number)]);
  const hidden = deck.map((_, i) => i).filter(i => !shown.has(i)), other = C.shuffle(hidden.map(i => deck[i]));
  hidden.forEach((i, k) => (deck[i] = other[k])); st.deck = seal(x, deck); return x;
}
test('a bot knows only what has been shown', () => {
  let seen = 0;
  seeded(9, () => {
    for (let g = 0; g < 4; g++) {
      const { s } = table(G, [2, 1, 2]); G.start(s);
      for (let k = 0; s.table.st.ph !== 'over'; k++) {
        const id = G.turn(s), lv = C.isBot(s, id), x = reseal(s), a = seeded(k, () => bot(structuredClone(s), id, lv)), b = seeded(k, () => bot(x, id, lv));
        assert.equal(a.st.last, b.st.last); seen++; assert.ok(C.botStep(s, bot));
      }
    }
  });
  assert.ok(seen > 100);
});
test('normal beats easy', () => {
  let won = 0; const games = 100;
  seeded(4, () => { for (let g = 0; g < games; g++) { const levels = g % 2 ? [2, 1] : [1, 2], { s, ids } = table(G, levels); round(G, bot, s); const w = G.winners(s.table.st); if (w.length === 1 && w[0] === ids[levels.indexOf(2)]) won++; } });
  console.log(`memory: normal won ${won} of ${games}`); assert.ok(won >= games * 0.75);
});
