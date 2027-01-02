// Bots at reversi: everything is on the board, so there is no honesty to test.
import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/reversi/game.js'), { bot } = await import('../../docs/reversi/bot.js');
test('bots play whole rounds, both boards, teams and winner stays', () => seeded(1, () => {
  for (const [levels, opts] of [[[1, 1], {}], [[2, 2], {}], [[1, 2], { size: 6 }], [[1, 2, 1], { crowd: 1 }], [[1, 2, 1, 2], { size: 6 }], [[2, 1, 1, 1, 1], {}]]) {
    const { s } = table(G, levels, opts); round(G, bot, s); round(G, bot, s); assert.equal(s.table.st.ph, 'over');
  }
}));
test('normal beats easy', () => seeded(3, () => {
  let won = 0, lost = 0;
  for (let i = 0; i < 20; i++) {
    const { s } = table(G, i % 2 ? [2, 1] : [1, 2]); round(G, bot, s); const st = s.table.st; if (st.won < 0) continue;
    if (C.isBot(s, st.sides[st.won][0]) === 2) won++; else lost++;
  }
  console.log(`reversi: normal ${won}, easy ${lost} of 20`); assert.ok(won >= 16);
}));
