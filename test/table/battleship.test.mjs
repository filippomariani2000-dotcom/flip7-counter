import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/battleship/game.js'), K = await import('../../docs/table/common.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + (i < 32 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i); // the shell seats at most C.MAX_PLAYERS
  s.me = id(0); C.claim(s); return s;
}
const as = (s, p, f) => { const me = s.me; s.me = p; const r = f(); s.me = me; return r; };
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };
const say = (s, p, fleet) => as(s, p, () => C.put(s, K.seal(s, fleet), 'dev'));
/** A started battle with given fleets, in order. */
function fixed(fleets, opts = {}) {
  const s = table(fleets.length, opts); assert.ok(G.start(s));
  fleets.forEach((f, i) => say(s, id(i), f)); assert.ok(G.battle(s)); return s;
}
const A = [0, 20, 40, 60, 80]; // ships lie flat in rows 1 to 5, from column A
const shoot = (s, cell, at) => as(s, G.turn(s), () => G.fire(s, cell, at));

test('fleets: what fits and what does not', () => {
  assert.deepEqual(G.cellsOf(1, 3, 10), [0, 10, 20]); assert.equal(G.cellsOf(16, 3, 10), null); assert.equal(G.cellsOf(200, 2, 10), null); assert.equal(G.cellsOf(1.5, 2, 10), null);
  assert.ok(G.valid([0, 20, 40, 60, 80], 10, 1)); assert.ok(!G.valid([0, 20, 40, 60, 80], 10, 0), 'rows next to each other touch');
  assert.ok(!G.valid([0, 0, 40, 60, 80], 10, 1)); assert.ok(!G.valid([0, 20, 40, 60], 10, 1)); assert.ok(!G.valid('x', 10, 1));
  assert.ok(!G.fits([0, null], 1, (0 * 10 + 5) * 2, 10, 0), 'end to end'); assert.ok(!G.fits([0, null], 1, (1 * 10 + 5) * 2, 10, 0), 'corner to corner'); assert.ok(G.fits([0, null], 1, (1 * 10 + 6) * 2, 10, 0));
  for (const n of [8, 10]) for (const gap of [0, 1]) for (let i = 0; i < 300; i++) assert.ok(G.valid(G.randomFleet(n, gap), n, gap));
  assert.deepEqual(G.sizes(10), [5, 4, 3, 3, 2]); assert.deepEqual(G.sizes(8), [4, 3, 3, 2]); assert.equal(G.cellName(16, 10), 'G2');
});
test('placing: ready, late ones and bad fleets', () => {
  const s = table(3); assert.equal(G.start(as(s, id(1), () => ({ ...s, me: id(1) }))), null); assert.ok(G.start(s));
  assert.equal(G.turn(s), null); assert.equal(G.battle(s), null); assert.equal(G.late(s).length, 3);
  say(s, id(0), A); say(s, id(1), [1, 1, 1, 1, 1]); as(s, id(2), () => C.put(s, 0, 'dev')); assert.deepEqual(G.late(s), [id(2)]);
  assert.equal(as(s, id(1), () => G.battle(s, true)), null, 'only the leader');
  assert.ok(G.battle(s, true)); const st = s.table.st; assert.equal(st.ph, 'battle'); assert.equal(C.canUndo(s), false);
  assert.deepEqual(K.open(s, st.fleets[id(0)]), A);
  for (const p of st.order) assert.ok(G.valid(K.open(s, st.fleets[p]), 10, 1));
  assert.ok(!JSON.stringify(st).includes('[0,20,40'), 'sealed'); wire(s);
});
test('hit, miss, sunk, undo and who may fire', () => {
  const s = fixed([A, A], { again: 1 }), first = G.turn(s), other = s.table.st.order.find(p => p !== first);
  if (other !== id(0)) assert.equal(as(s, other, () => G.fire(s, 0)), null, 'not your turn');
  assert.equal(shoot(s, 100), null); assert.equal(shoot(s, -1), null); assert.equal(shoot(s, 1.5), null);
  assert.ok(shoot(s, 40)); assert.equal(s.table.st.last.res, 1); const before = structuredClone(s.table);
  assert.ok(shoot(s, 41)); assert.equal(s.table.st.last.res, 2); assert.equal(s.table.st.last.kind, 4); assert.deepEqual(s.table.st.stat[first], [2, 2]);
  assert.ok(as(s, first, () => C.undo(s))); for (const k of ['st', 'score', 'log', 'L']) assert.deepEqual(s.table[k], before[k]);
  assert.ok(shoot(s, 99)); assert.equal(s.table.st.last.res, 0); assert.equal(G.turn(s), other);
});
test('turns pass after a hit, or not with "again"', () => {
  for (const again of [0, 1]) {
    const s = fixed([A, A], { again }), first = G.turn(s), before = structuredClone(s.table);
    assert.ok(shoot(s, 40)); assert.equal(s.table.st.last.res, 1); assert.equal(G.turn(s) === first, !!again);
    if (again) assert.equal(shoot(s, 40), null, 'a cell is fired at only once per sea');
    while (C.undo(s)); assert.deepEqual(s.table.st, before.st); assert.deepEqual(s.table.log, before.log);
    assert.ok(shoot(s, 99)); assert.equal(s.table.st.last.res, 0); assert.notEqual(G.turn(s), first);
  }
});
test('the last fleet afloat wins one point, and the next round rotates', () => {
  const s = fixed([A, A], { again: 1 }), first = G.turn(s);
  const cells = G.sizes(10).flatMap((len, i) => G.cellsOf(A[i], len, 10));
  for (const c of cells) assert.ok(shoot(s, c));
  assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.won, first); assert.equal(s.table.score[first], 1); assert.equal(G.turn(s), null);
  assert.equal(s.table.log.filter(e => e[1] === 'shot' && e[5] === 2).length, 5); assert.equal(s.table.st.win, undefined);
  assert.ok(C.undo(s)); assert.equal(s.table.st.ph, 'battle'); assert.equal(s.table.score[first] || 0, 0); assert.ok(shoot(s, cells.at(-1)));
  const order = s.table.st.order; assert.ok(G.start(s)); assert.equal(s.table.st.ph, 'place'); assert.equal(s.table.st.order[0], order[1]); assert.equal(s.table.st.r, 2); assert.equal(s.table.score[first], 1);
});
test('three players choose the sea; a sunk one is skipped; the aim is remembered', () => {
  const s = fixed([A, A, A], { again: 1 }), [a, b, c] = s.table.st.order;
  assert.equal(G.target(s, s.table.st, a), b); assert.ok(shoot(s, 99, c)); assert.equal(G.turn(s), b);
  assert.ok(shoot(s, 99, a)); assert.ok(shoot(s, 98, a)); assert.equal(G.turn(s), a); assert.equal(G.target(s, s.table.st, a), c);
  assert.equal(shoot(s, 0, a), null, 'not at yourself');
  for (const [i, len] of G.sizes(10).entries()) for (const cell of G.cellsOf(A[i], len, 10)) assert.ok(shoot(s, cell, b));
  assert.equal(s.table.st.ph, 'battle'); assert.ok(!G.live(s, s.table.st, b)); assert.equal(shoot(s, 98, b), null);
  assert.ok(shoot(s, 97, c)); assert.equal(G.turn(s), c, 'b is out');
});
test('who leaves is out at once', () => {
  for (const who of [0, 1]) {
    const s = fixed([A, A, A]), out = s.table.st.order[who], me = s.table.st.order.find(p => p !== out);
    s.me = me; C.claim(s); s.players[out].left = 1;
    assert.equal(shoot(s, 3, out), null); assert.ok(G.auto(s)); assert.ok(s.table.st.gone.includes(out)); assert.notEqual(G.turn(s), out);
    const rest = s.table.st.order.find(p => p !== out && p !== me); s.players[rest].left = 1;
    assert.ok(G.auto(s)); assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.won, me); assert.equal(s.table.score[me], 1); wire(s);
  }
});
test('somebody who left while placing does not stop the start', () => {
  const s = table(3); G.start(s); s.players[id(2)].left = 1; say(s, id(0), A); say(s, id(1), A); assert.ok(G.battle(s)); assert.deepEqual(s.table.st.gone, [id(2)]);
});
test('auto aims beside an open hit and finishes the line', () => {
  const s = fixed([A, A]), at = s.table.st.order[1];
  shoot(s, 1, at); const n1 = new Set(); for (let i = 0; i < 100; i++) n1.add(G.aimAt(s, s.table.st, at));
  assert.deepEqual([...n1].sort((a, b) => a - b), [0, 2, 11]);
  shoot(s, 99); shoot(s, 2, at); for (let i = 0; i < 30; i++) assert.ok([0, 3].includes(G.aimAt(s, s.table.st, at)));
});
function whole(n, opts, leaving) {
  const s = table(n, opts), seats = C.seats(s).length; let rounds = 0;
  assert.equal(seats, Math.min(n, C.MAX_PLAYERS));
  for (; rounds < 2; rounds++) {
    s.me = C.leader(s); if (C.seats(s).length < 2) break; assert.ok(G.start(s)); assert.ok(G.auto(s)); let moves = 0;
    while (s.table.st.ph === 'battle') {
      if (leaving && moves === 7) { const who = G.turn(s); s.players[who].left = 1; s.me = C.leader(s); if (who === s.table.host) C.claim(s); }
      const t = G.turn(s); s.me = leaving ? C.leader(s) : t;
      const before = moves % 37 === 3 && !leaving ? structuredClone(s.table) : null;
      assert.ok(G.auto(s), 'there is always a move');
      if (before && s.table.st.last?.by === t) { assert.ok(C.undo(s)); for (const k of ['st', 'score', 'L']) assert.deepEqual(s.table[k], before[k]); assert.deepEqual(s.table.log, before.log.slice(before.log.length - s.table.log.length)); /* a full record drops its oldest line */ assert.ok(G.auto(s)); }
      assert.ok(++moves <= seats * 101 + 10, 'the round ends');
      if (moves % 25 === 0) wire(s);
    }
    const st = s.table.st; wire(s);
    assert.equal(st.ph, 'over'); assert.ok(st.won);
    assert.deepEqual(st.order.filter(p => G.live(s, st, p)), [st.won]);
    for (const p of st.order) assert.ok(G.valid(K.open(s, st.fleets[p]), st.n, st.gap));
    if (n <= 12) assert.ok(JSON.stringify(st).length * 10 < 24000, '10 snapshots fit');
  }
  assert.equal(Object.values(s.table.score).reduce((a, b) => a + b, 0), rounds); assert.ok(rounds >= 1);
}
test('whole games with 2 to 12 players', () => {
  for (let i = 0; i < 132; i++) whole(2 + i % 11, { size: i % 2 ? 8 : 10, gap: (i >> 1) % 2, again: (i >> 2) % 2 }, i % 5 === 0);
});
test('a game with 40 who want to play', () => { whole(40, {}, false); whole(40, { size: 8, gap: 0 }, true); });
