import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table } from './lib.mjs';
const G = await import('../../docs/likely/game.js'), { bot } = await import('../../docs/likely/bot.js');
test('every bot casts a vote the rules accept', () => seeded(1, () => {
  for (const n of [3, 4, 12, 30]) for (const opts of [{}, { sips: 2, names: 0 }]) {
    const { s, ids } = table(G, Array.from({ length: n }, (_, i) => 1 + i % 2), opts);
    for (let k = 0; k < 4; k++) {
      assert.ok(G.start(s)); while (C.botStep(s, bot)); assert.equal(Object.keys(G.votes(s)).length, n);
      assert.ok(G.show(s)); assert.equal(C.botStep(s, bot), null);
    }
    // somebody who was voted for leaves: the vote no longer counts, and is cast again
    G.start(s); while (C.botStep(s, bot)); C.dropBot(s, G.vote(s, ids[0]) === ids[0] ? ids[1] : G.vote(s, ids[0])); while (C.botStep(s, bot));
    assert.equal(Object.keys(G.votes(s)).length, n - 1);
  }
}));
