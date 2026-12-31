// The shared helper of the two-sided board games: who plays, whose turn, how a round ends.
import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), D = await import('../../docs/table/duel.js');
const SPEC = { crowd: D.CROWD };
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz'[i] + 'a';
function table(n) {
  const s = C.newState('ABC234'); s.table = C.newTable(SPEC, {});
  for (let i = 0; i < n; i++) join(s, i);
  s.me = id(0); C.claim(s); return s;
}
const join = (s, i) => C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i);
const leave = (s, p) => { s.players[p].left = 1; };
const round = (s, was, crowd, won) => ({ ph: 'over', side: 0, ...D.pairUp(s, was, crowd), won });
const all = st => [...st.sides.flat(), ...st.queue].sort();

test('first round: two teams sit alternately, or two play and the others queue', () => {
  for (const n of [2, 3, 4, 5, 6]) {
    const s = table(n), t = D.pairUp(s, null, 0);
    assert.equal(t.stay, 0); assert.deepEqual(t.queue, []); assert.deepEqual(all(t), C.seats(s).map(p => p.id).sort());
    assert.equal(t.sides[0].length, Math.ceil(n / 2)); assert.equal(t.sides[1].length, Math.floor(n / 2));
    const w = D.pairUp(s, null, 1); assert.equal(w.stay, n > 2 ? 1 : 0);
    if (n > 2) { assert.deepEqual(w.sides.map(l => l.length), [1, 1]); assert.equal(w.queue.length, n - 2); assert.deepEqual(all(w), C.seats(s).map(p => p.id).sort()); }
  }
});
test('teams change colour each round; new players join the smaller team; leavers rebalance', () => {
  const s = table(4); let was = round(s, null, 0, 0);
  const next = round(s, was, 0, 1); assert.deepEqual(next.sides, [was.sides[1], was.sides[0]]);
  join(s, 4); join(s, 5); join(s, 6); const more = round(s, next, 0, 0);
  assert.deepEqual(more.sides.map(l => l.length).sort(), [3, 4]); assert.deepEqual(all(more), C.seats(s).map(p => p.id).sort());
  for (const p of more.sides[0]) leave(s, p); const even = round(s, more, 0, 0);
  assert.ok(Math.abs(even.sides[0].length - even.sides[1].length) <= 1); assert.deepEqual(all(even), C.seats(s).map(p => p.id).sort());
});
test('winner stays on: the queue keeps its order, newcomers go to its end', () => {
  const s = table(4); let st = round(s, null, 1, 1); // white wins
  const [a, b] = st.sides.map(l => l[0]), [c, d] = st.queue;
  st = round(s, st, 1, 1); assert.equal(st.champ, b); assert.deepEqual(st.sides, [[b], [c]], 'the winner changes colour'); assert.deepEqual(st.queue, [d, a]);
  join(s, 4); const e = id(4);
  st = round(s, st, 1, 0); assert.equal(st.champ, c); assert.deepEqual(st.sides, [[c], [d]]); assert.deepEqual(st.queue, [a, e, b]);
  st = round(s, st, 1, 0); assert.equal(st.champ, c); assert.deepEqual(st.sides, [[a], [c]]); assert.deepEqual(st.queue, [e, b, d]);
});
test('winner stays on: a draw keeps the champion, round after round; a champion who leaves makes room', () => {
  const s = table(3); let st = round(s, null, 1, -1); const first = st.sides[0][0];
  for (let i = 0; i < 4; i++) { const q = st.queue[0]; st = round(s, st, 1, -1); assert.equal(st.champ, first); assert.ok(st.sides.flat().includes(q)); }
  join(s, 3); st = round(s, st, 1, -1); const champ = st.champ; leave(s, champ);
  st = round(s, st, 1, -1); assert.ok(!all(st).includes(champ)); assert.equal(all(st).length, 3);
});
test('from winner stays on back to two players, and to teams', () => {
  const s = table(3); let st = round(s, null, 1, 0);
  leave(s, st.queue[0]); st = round(s, st, 1, 0); assert.equal(st.stay, 0); assert.deepEqual(st.sides.map(l => l.length), [1, 1]); assert.deepEqual(st.queue, []);
  join(s, 3); join(s, 4); st = round(s, st, 0, 0); assert.deepEqual(st.sides.map(l => l.length).sort(), [2, 2]);
});
test('pass and mover: sides alternate, team members in turn, "again" stays, leavers are skipped', () => {
  const s = table(6); s.table.st = { ph: 'play', side: 0, won: null, ...D.pairUp(s, null, 0) };
  const st = s.table.st, [A, B] = st.sides, who = () => D.mover(s);
  assert.equal(who(), A[0]); D.pass(s, st); assert.equal(who(), B[0]); D.pass(s, st); assert.equal(who(), A[1]);
  D.pass(s, st, true); assert.equal(st.side, 0); assert.equal(who(), A[2]); D.pass(s, st); assert.equal(who(), B[1]);
  D.pass(s, st); assert.equal(who(), A[0]); leave(s, A[0]); assert.equal(who(), A[1]); D.pass(s, st); D.pass(s, st); assert.equal(who(), A[2]);
  assert.equal(D.sideOf(st, B[2]), 1); assert.equal(D.sideOf(st, id(20)), -1);
});
test('finish, empty and sweep', () => {
  const s = table(4); s.table.st = { ph: 'play', side: 0, won: null, ...D.pairUp(s, null, 0) };
  const [A, B] = s.table.st.sides; s.me = B[0]; C.claim(s);
  assert.equal(D.empty(s), -1); assert.equal(D.sweep(s), null);
  for (const p of A) leave(s, p); assert.equal(D.empty(s), 0); assert.equal(D.mover(s), null);
  s.me = B[1]; assert.equal(D.sweep(s), null, 'only the leader'); s.me = B[0];
  assert.ok(D.sweep(s)); assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.won, 1); assert.equal(D.mover(s), null);
  assert.deepEqual(B.map(p => s.table.score[p]), [1, 1]); assert.deepEqual(s.table.log.at(-1).slice(1), ['left', 0]); assert.equal(D.sweep(s), null);
  const t = { st: { sides: [['x'], ['y']] }, score: {} }; D.finish(t, -1); assert.equal(t.st.won, -1); assert.deepEqual(t.score, {});
});
