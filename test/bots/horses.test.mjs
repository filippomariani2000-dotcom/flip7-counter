import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table } from './lib.mjs';
const G = await import('../../docs/horses/game.js'), { bot } = await import('../../docs/horses/bot.js');
test('bots bet, and races run to the end', () => seeded(1, () => {
  const seen = new Set();
  for (const n of [1, 2, 5, 12, 30]) for (const len of [4, 8]) {
    const { s, ids } = table(G, ids_(n), { len });
    for (let k = 0; k < 4; k++) {
      assert.ok(G.start(s)); while (C.botStep(s, bot)); assert.equal(Object.keys(G.bets(s)).length, n);
      for (const id of ids) { const b = G.bet(s, id); assert.ok(b.n <= 5); seen.add(`${b.h}.${b.n}`); }
      assert.ok(G.go(s)); assert.equal(C.botStep(s, bot), null); while (s.table.st.ph === 'race') assert.ok(G.step(s));
    }
  }
  assert.equal(seen.size, 20, 'every horse and every stake comes up');
}));
function ids_(n) { return Array.from({ length: n }, (_, i) => 1 + i % 2); }
