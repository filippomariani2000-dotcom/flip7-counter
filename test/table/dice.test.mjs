import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../../docs/party/core.js';
import * as G from '../../docs/dice/game.js';
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + 'abcdefgh'[Math.floor(i / 32)];
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev', i + 1); s.me = id(0); C.claim(s); return s;
}
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network'); };
const all = s => s.table.st.order.flatMap(i => G.dice(s, i));

test('start, bids and who may act', () => {
  assert.equal(G.start(table(1)), null); const s = table(3); assert.ok(G.start(s)); const st = s.table.st;
  assert.equal(G.total(st), 15); assert.equal(all(s).length, 15); assert.ok(all(s).every(v => v >= 1 && v <= 6));
  assert.equal(G.call(s), null, 'nothing to call yet'); assert.equal(G.bid(s, 16, 2), null); assert.equal(G.bid(s, 0, 2), null); assert.equal(G.bid(s, 1, 7), null);
  assert.ok(G.bid(s, 3, 4)); assert.equal(G.bid(s, 3, 4), null); assert.equal(G.bid(s, 3, 3), null); assert.equal(G.bid(s, 2, 6), null);
  assert.ok(G.bid(s, 3, 5)); assert.ok(G.bid(s, 4, 1)); assert.equal(G.least(s.table.st, 1), 5); assert.equal(G.least(s.table.st, 2), 4);
  const other = st.order.find(i => i !== G.turn(s) && i !== id(0)); s.me = other; assert.equal(G.bid(s, 9, 2), null, 'not their turn'); assert.equal(G.call(s), null);
});
for (const wild of [1, 0]) for (const face of [1, 4]) test(`calling Liar, wild ${wild}, face ${face}`, () => {
  for (const extra of [0, 1]) {
    const s = table(3, { wild }); G.start(s); const have = all(s).filter(v => v === face || (wild && v === 1)).length;
    const q = have + extra; if (!q) continue; const bidder = G.turn(s); assert.ok(G.bid(s, q, face)); const caller = G.turn(s);
    assert.ok(G.call(s)); const r = s.table.st.res; assert.deepEqual([r.have, r.lost], [have, extra ? bidder : caller]);
    assert.equal(G.count(s.table.st, r.lost), 5, 'still shown'); assert.equal(G.kept(s.table.st, r.lost), 4);
    assert.equal(G.turn(s), r.lost); assert.ok(G.roll(s)); assert.equal(G.count(s.table.st, r.lost), 4); assert.equal(G.total(s.table.st), 14); assert.equal(G.turn(s), r.lost, 'the loser starts');
  }
});
test('undo across a new roll gives the same dice again', () => {
  const s = table(3); G.start(s); G.bid(s, 1, 2); G.call(s); const before = structuredClone(s.table.st); G.roll(s); const rolled = all(s), after = structuredClone(s.table.st);
  assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); G.roll(s); assert.deepEqual(s.table.st, after); assert.deepEqual(all(s), rolled);
});
test('the last die, the point and the next game', () => {
  const s = table(2, { dice: 3 }); G.start(s); const first = s.table.st.first; let guard = 0;
  while (s.table.st.ph !== 'over' && guard++ < 50) { if (s.table.st.ph === 'bid') { G.bid(s, G.total(s.table.st), 6); if (s.table.st.ph === 'bid') G.call(s); } else G.roll(s); }
  const st = s.table.st; assert.equal(st.ph, 'over'); assert.equal(s.table.score[st.champ], 1); assert.equal(G.turn(s), null); assert.equal(G.auto(s), null);
  assert.ok(G.start(s)); assert.notEqual(s.table.st.first, first); assert.equal(G.total(s.table.st), 6); assert.equal(s.table.score[st.champ], 1);
});
test('players who leave are out and never block', () => {
  const s = table(3); G.start(s); const first = G.turn(s); G.bid(s, 1, 2); const gone = G.turn(s);
  if (gone !== s.me) {
    s.players[gone].left = 1; assert.notEqual(G.turn(s), gone); assert.equal(G.total(s.table.st), 15, 'dice stay until the next roll'); assert.ok(G.call(s)); assert.ok(G.roll(s));
    assert.equal(G.count(s.table.st, gone), 0);
  }
  const t = table(2); G.start(t); t.players[id(1)].left = 1; assert.ok(G.finish(t)); assert.equal(t.table.st.champ, id(0)); assert.equal(t.table.score[id(0)], 1); assert.ok(first);
});
test('whole games by auto, 2 to 12 players and 40', () => {
  let games = 0;
  for (const n of [...Array.from({ length: 110 }, (_, i) => 2 + i % 11), 40]) {
    const s = table(n, { wild: games % 2 ? 0 : 1, dice: 3 + games % 3 }); assert.ok(G.start(s)); let moves = 0, leaveAt = games % 3 === 0 && n > 2 ? 3 : -1;
    while (s.table.st.ph !== 'over') {
      assert.ok(++moves < 150 * n + 3000, 'ends');
      if (moves === leaveAt) s.players[id(1 + games % (n - 1))].left = 1;
      const was = JSON.stringify([s.table.st, s.table.score]), who = G.turn(s); assert.ok(who && C.here(s, who)); assert.ok(G.auto(s), 'a move');
      const st = s.table.st; assert.equal(st.c.length, Math.min(n, C.MAX_PLAYERS)); if (st.ph === 'bid') assert.ok(!st.bid || st.bid[0] <= G.total(st));
      if (moves % 7 === 0) { const now = structuredClone(s.table.st); assert.ok(C.undo(s)); assert.equal(JSON.stringify([s.table.st, s.table.score]), was); s.table.st = now; s.table.score = { ...s.table.score }; if (now.ph === 'over') s.table.score[now.champ] = 1; }
    }
    assert.equal(G.living(s).length, 1); assert.equal(Object.values(s.table.score).reduce((a, b) => a + b, 0), 1); wire(s);
    assert.ok(JSON.stringify(s.table.st).length < 2400 || n > 12, 'ten snapshots fit'); games++;
  }
  assert.ok(games > 100);
});
test('what a count is made of: the face itself and the wild ones', () => {
  const all = [1, 2, 2, 3, 5, 1, 1, 2, 3, 4]; // two 3s and three 1s, seen at a real table
  assert.deepEqual(G.parts(1, all, 3), [2, 3]); assert.deepEqual(G.parts(0, all, 3), [2, 0]); assert.deepEqual(G.parts(1, all, 1), [3, 0]);
  for (let f = 1; f <= 6; f++) for (const wild of [0, 1]) assert.equal(G.parts(wild, all, f).reduce((a, b) => a + b), all.filter(v => G.counts({ wild }, v, f)).length);
});
