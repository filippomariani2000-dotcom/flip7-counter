import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table } from './lib.mjs';
const G = await import('../../docs/rather/game.js'), { bot } = await import('../../docs/rather/bot.js');
test('every bot answers as people do, and answers count', () => seeded(1, () => {
  for (const n of [2, 3, 12, 30]) for (const opts of [{}, { set: 2, names: 0, why: 0 }]) {
    const { s, ids } = table(G, Array.from({ length: n }, (_, i) => 1 + i % 2), opts);
    for (let k = 0; k < 4; k++) {
      assert.ok(G.start(s)); while (C.botStep(s, bot)); assert.equal(G.voted(s).length, n);
      assert.ok(ids.every(id => [0, 1].includes(G.vote(s, id))));
      assert.ok(G.show(s)); assert.equal(s.table.st.count[0] + s.table.st.count[1], n); assert.equal(C.botStep(s, bot), null);
    }
  }
}));
test('both answers come up', () => seeded(2, () => {
  const { s } = table(G, Array(20).fill(2)); G.start(s); while (C.botStep(s, bot)); G.show(s);
  assert.ok(s.table.st.count[0] > 2 && s.table.st.count[1] > 2);
}));
