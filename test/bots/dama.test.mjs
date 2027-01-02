// Bots at checkers: everything is on the board, so there is no honesty to test.
import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/dama/game.js'), { bot } = await import('../../docs/dama/bot.js');
test('bots play whole rounds, both rules, teams and winner stays', () => seeded(1, () => {
  for (const [levels, opts] of [[[1, 1], {}], [[2, 2], {}], [[1, 2], { rules: 1 }], [[1, 1, 1], { crowd: 1 }], [[1, 2, 1, 2], { rules: 1 }], [[2, 1, 1, 1, 1], {}]]) {
    const { s } = table(G, levels, opts); round(G, bot, s); round(G, bot, s); assert.equal(s.table.st.ph, 'over');
  }
}));
test('a draw offer is accepted only when not ahead', () => seeded(2, () => {
  const rows = (top, bottom) => top + '.'.repeat(48) + bottom; // white to move, red has offered
  for (const [board, agreed] of [[rows('b.......', 'w.w.....'), false], [rows('b.b.....', 'w.......'), true]]) {
    const { s } = table(G, [2, 2]); G.start(s); Object.assign(s.table.st, { b: board, offer: 1, hist: [] });
    assert.ok(C.botStep(s, bot)); assert.equal(s.table.st.why === 'agreed', agreed);
  }
}));
test('normal beats easy', () => seeded(3, () => {
  let won = 0, lost = 0;
  for (let i = 0; i < 20; i++) {
    const { s } = table(G, i % 2 ? [2, 1] : [1, 2]); round(G, bot, s); const st = s.table.st; if (st.won < 0) continue;
    if (C.isBot(s, st.sides[st.won][0]) === 2) won++; else lost++;
  }
  console.log(`dama: normal ${won}, easy ${lost} of 20`); assert.ok(won >= 15 && lost <= 2);
}));
