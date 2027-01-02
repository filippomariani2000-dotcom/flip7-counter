// Bots in impostor only vote.
import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table } from './lib.mjs';
const G = await import('../../docs/impostor/game.js'), { bot } = await import('../../docs/impostor/bot.js');
test('every bot votes validly and the round ends', () => seeded(1, () => {
  for (const [n, level, opts] of [[3, 1, {}], [4, 2, {}], [7, 2, { imps: 2 }], [13, 1, { hint: 0 }], [20, 2, {}]]) {
    const { s, ids } = table(G, Array(n).fill(level), opts);
    for (let r = 0; r < 3; r++) {
      assert.ok(G.start(s)); assert.equal(C.botStep(s, bot), null, 'nothing while talking'); G.openVote(s);
      for (let i = 0; i < n; i++) assert.ok(C.botStep(s, bot)); assert.equal(C.botStep(s, bot), null);
      assert.equal(Object.keys(G.votes(s)).length, ids.length); assert.ok(G.close(s)); if (s.table.st.ph === 'last') G.lastGuess(s, 0); assert.equal(s.table.st.ph, 'over');
    }
  }
}));
test('a vote does not depend on the word or on who the impostor is', () => seeded(2, () => {
  const { s, ids } = table(G, Array(6).fill(2)); G.start(s); G.openVote(s);
  for (const id of ids) for (let k = 0; k < 10; k++) {
    const pick = (x, i) => seeded(i, () => bot(structuredClone(x), id, 2).put.v), other = structuredClone(s);
    other.table.st.x = C.hide(s, { w: k, imp: [ids[k % 6]] });
    assert.equal(pick(other, k), pick(s, k));
  }
}));
