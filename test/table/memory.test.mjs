import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../../docs/party/core.js';
import * as T from '../../docs/table/common.js';
import * as G from '../../docs/memory/game.js';
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + 'abcdefgh'[Math.floor(i / 32)];
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev', i + 1); s.me = id(0); C.claim(s); return s;
}
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network'); };
const layout = s => T.open(s, s.table.st.deck);
const pairAt = (d, skip = []) => { const i = d.findIndex((v, k) => !skip.includes(k)); return [i, d.lastIndexOf(d[i])]; };

test('the pictures are enough and all different', () => {
  for (const p of G.PICTURES) { assert.ok(p.length >= 30); assert.equal(new Set(p).size, p.length); assert.ok(p.every(e => !e.includes('\uFE0F'))); }
});
test('the grid grows with the players, or is as chosen', () => {
  for (const [n, pairs] of [[2, 12], [3, 12], [4, 18], [6, 18], [7, 24], [9, 24], [10, 30], [40, 30]]) { const s = table(n); G.start(s); assert.equal(s.table.st.size, pairs * 2); }
  for (const set of [0, 1, 2, 3]) { const s = table(2, { size: 30, set }); G.start(s); const d = layout(s), c = {}; for (const v of d) c[v] = (c[v] || 0) + 1; assert.equal(Object.keys(c).length, 30); assert.ok(Object.values(c).every(n => n === 2)); assert.ok(d.every(v => Math.floor(v / 100) === set)); }
  assert.equal(G.start(table(1)), null);
});
test('a pair scores and plays on, a miss passes and stays visible', () => {
  const s = table(3, { size: 8 }); G.start(s); const d = layout(s), first = G.turn(s), [i, j] = pairAt(d);
  assert.ok(G.flip(s, i)); assert.equal(G.flip(s, i), null, 'the same card'); assert.ok(G.flip(s, j));
  assert.equal(G.turn(s), first); assert.equal(s.table.score[first], 1); assert.equal(G.pairsOf(s.table.st, first), 1); assert.equal(G.flip(s, i), null, 'taken');
  const a = d.findIndex((v, k) => k !== i && k !== j), b = d.findIndex((v, k) => k !== i && k !== j && v !== d[a]);
  G.flip(s, a); G.flip(s, b); const second = G.turn(s); assert.notEqual(second, first); assert.deepEqual(s.table.st.up.map(u => u[0]), [a, b]); assert.equal(s.table.score[second], undefined);
  s.me = first === id(0) ? id(1) : id(0); if (s.me !== second && C.leader(s) !== s.me) assert.equal(G.flip(s, a), null, 'not their turn'); s.me = id(0);
  assert.ok(G.flip(s, a)); assert.deepEqual(s.table.st.up, [[a, d[a]]]);
  assert.ok(C.undo(s)); assert.deepEqual(s.table.st.up.map(u => u[0]), [a, b]); assert.equal(G.turn(s), second); wire(s);
});
test('somebody leaving after one card does not block, and their card goes down', () => {
  const s = table(3, { size: 8 }); G.start(s); let who = G.turn(s);
  if (who === id(0)) { const d = layout(s), a = 0, b = d.findIndex(v => v !== d[0]); G.flip(s, a); G.flip(s, b); who = G.turn(s); }
  G.flip(s, 3); s.players[who].left = 1; assert.notEqual(G.turn(s), who); assert.ok(G.flip(s, 4)); assert.equal(s.table.st.up.length, 1);
});
test('whole games by auto, 2 to 12 players and 40', () => {
  let games = 0;
  for (const n of [...Array.from({ length: 110 }, (_, i) => 2 + i % 11), 40]) {
    const s = table(n, { set: games % 4, size: games % 5 === 0 ? 30 : 0 }); assert.ok(G.start(s)); const d = layout(s); let moves = 0;
    while (s.table.st.ph === 'play') {
      assert.ok(++moves < 3000, 'ends');
      if (moves === 5 && games % 3 === 0 && n > 2) s.players[id(1 + games % (n - 1))].left = 1;
      const was = JSON.stringify([s.table.st, s.table.score]), who = G.turn(s); assert.ok(who && C.here(s, who)); assert.ok(G.auto(s), 'a move');
      const st = s.table.st, out = G.found(st); assert.ok(st.up.every(([i, v]) => d[i] === v && !out[i]));
      assert.equal(Object.keys(out).length, st.got.length * 2); assert.equal(Object.values(s.table.score).reduce((a, b) => a + b, 0), st.got.length);
      if (moves % 11 === 0 && st.ph === 'play') { const now = structuredClone({ st, score: s.table.score }); assert.ok(C.undo(s)); assert.equal(JSON.stringify([s.table.st, s.table.score]), was); Object.assign(s.table, now); }
    }
    assert.equal(s.table.st.got.length * 2, d.length); wire(s); assert.ok(JSON.stringify(s.table.past.at(-1)).length < 2400 || n > 12, 'ten snapshots fit'); games++;
    const score = structuredClone(s.table.score); if (games % 20 === 0) { assert.ok(G.start(s)); assert.equal(s.table.st.n, 2); assert.deepEqual(s.table.score, score); }
  }
  assert.ok(games > 100);
});
