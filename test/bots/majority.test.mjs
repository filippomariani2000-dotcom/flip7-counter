import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table } from './lib.mjs';
const G = await import('../../docs/majority/game.js'), { bot } = await import('../../docs/majority/bot.js');
test('every bot chooses, and the result comes out', () => seeded(1, () => {
  const seen = new Set();
  for (const n of [3, 5, 12, 40]) for (const opts of [{}, { who: 1, sips: 1, secs: 0 }]) {
    const { s, ids } = table(G, Array.from({ length: Math.min(n, 39) }, (_, i) => 1 + i % 2), opts);
    for (let k = 0; k < 5; k++) {
      assert.ok(G.start(s)); while (C.botStep(s, bot)); assert.equal(G.voted(s).length, ids.length);
      for (const id of ids) { assert.equal(G.vote(s, id).dry, 0); seen.add(G.vote(s, id).c); }
      assert.ok(G.show(s)); assert.equal(C.botStep(s, bot), null);
    }
  }
  assert.equal(seen.size, 2);
}));
