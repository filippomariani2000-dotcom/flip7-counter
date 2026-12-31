import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/reversi/game.js'), D = await import('../../docs/table/duel.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + (i < 32 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i);
  s.me = id(0); C.claim(s); return s;
}
const as = (s, p, f) => { const me = s.me; s.me = p; const r = f(); s.me = me; return r; };
const mv = (s, c) => as(s, G.turn(s), () => G.move(s, c));
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.ok(JSON.stringify(d.past).length <= 24000); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };
/** Puts a position on the board; rows of '.', '0', '1'. */
function put(s, rows, side = 0) { Object.assign(s.table.st, { n: rows.length, cells: rows.join(''), side }); }
const at = (x, y, n) => y * n + x;
const started = (n = 2, opts) => { const s = table(n, opts); assert.ok(G.start(s)); return s; };

test('the start position', () => {
  for (const n of [6, 8]) {
    const c = G.setup(n), m = n / 2;
    assert.equal(c[at(m - 1, m - 1, n)], '1'); assert.equal(c[at(m, m, n)], '1'); assert.equal(c[at(m, m - 1, n)], '0'); assert.equal(c[at(m - 1, m, n)], '0');
    assert.equal(G.count(c, 0), 2); assert.equal(G.count(c, 1), 2); assert.equal(G.moves(c, n, 0).length, 4);
  }
  assert.deepEqual(G.moves(G.setup(8), 8, 0).map(c => G.cellName(c, 8)), ['D3', 'C4', 'F5', 'E6']);
});
test('perft from the 8x8 start', () => {
  const perft = (cells, side, d) => {
    if (!d) return 1;
    const list = G.moves(cells, 8, side);
    if (!list.length) return G.moves(cells, 8, 1 - side).length ? perft(cells, 1 - side, d - 1) : 1;
    return list.reduce((a, c) => a + perft(G.play(cells, 8, c, side), 1 - side, d - 1), 0);
  };
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(d => perft(G.setup(8), 0, d)), [4, 12, 56, 244, 1396, 8200]);
});
test('flips in all eight lines, not over gaps or own discs; why a move is refused', () => {
  const b = ['0..0..0.', '.1.1.1..', '..111...', '011.110.', '..111...', '.1.1.1..', '0..0..0.', '........'].join('');
  assert.equal(G.flips(b, 8, at(3, 3, 8), 0).length, 16);
  assert.deepEqual(G.flips('.1.0' + '.'.repeat(12), 4, 0, 0), []);
  assert.deepEqual(G.flips('.101' + '.'.repeat(12), 4, 0, 0), [1], 'stops at the first own disc');
  assert.deepEqual(G.flips('.11.' + '.'.repeat(12), 4, 0, 0), [], 'not closed');
  const c = G.setup(8);
  assert.equal(G.whyNot(c, 8, 27, 0), 'taken'); assert.equal(G.whyNot(c, 8, 0, 0), 'apart'); assert.equal(G.whyNot(c, 8, at(2, 2, 8), 0), 'open'); assert.equal(G.whyNot(c, 8, at(3, 2, 8), 0), null);
});
test('moves, turns and who may play', () => {
  const s = started(2, {}), st = () => s.table.st;
  assert.equal(G.turn(s), st().sides[0][0]); const other = st().sides[1][0];
  if (other !== id(0)) assert.equal(as(s, other, () => G.move(s, 19)), null);
  for (const c of [0, 27, -1, 64, 1.5, '19', null]) assert.equal(mv(s, c), null, String(c));
  assert.ok(mv(s, 19)); assert.equal(G.count(st().cells, 0), 4); assert.equal(G.count(st().cells, 1), 1); assert.equal(st().last, 19); assert.deepEqual(st().turned, [27]);
  assert.equal(st().side, 1); assert.equal(G.turn(s), other); assert.equal(s.table.log.at(-1)[1], 'move'); wire(s);
});
test('no move: skipped automatically, and undo takes back the move with the pass', () => {
  const s = started(2), [a, b] = s.table.st.sides.map(l => l[0]);
  // black takes the one white disc on the top row; white then has no move, black has one more
  put(s, ['.10.....', '........', '01......', '........', '........', '........', '........', '........']);
  const before = structuredClone(s.table);
  assert.ok(mv(s, 0));
  assert.equal(s.table.st.ph, 'play'); assert.equal(s.table.st.side, 0); assert.equal(G.turn(s), a); assert.equal(s.table.st.skip, b);
  assert.deepEqual(s.table.log.at(-1).slice(1), ['pass', b, a]); assert.equal(s.table.L, before.L + 2);
  const me = s.table.by; assert.ok(as(s, me, () => C.undo(s)));
  for (const k of ['st', 'score', 'log', 'L']) assert.deepEqual(s.table[k], before[k]);
  assert.ok(mv(s, 0)); wire(s);
  assert.ok(mv(s, at(2, 2, 8))); assert.equal(s.table.st.skip, null, 'the message goes with the next move'); assert.equal(s.table.st.ph, 'over');
});
test('wipe-out ends the round before the board is full', () => {
  const s = started(2), [a] = s.table.st.sides[0];
  put(s, ['.10.....', ...Array(7).fill('........')]);
  assert.ok(mv(s, 0)); const st = s.table.st;
  assert.equal(st.ph, 'over'); assert.equal(st.won, 0); assert.equal(G.count(st.cells, 1), 0); assert.equal(s.table.score[a], 1); assert.equal(G.turn(s), null);
  assert.deepEqual(s.table.log.at(-1).slice(1), ['round', 0, 3, 0]);
  assert.ok(C.undo(s)); assert.equal(s.table.st.ph, 'play'); assert.equal(s.table.score[a] || 0, 0);
});
test('double pass with discs of both colours; white can win and a draw gives nothing', () => {
  const rows = (top, bottom) => [top, '........', '........', '........', '........', '........', '........', bottom];
  for (const [bottom, won] of [['1.......', 0], ['111111..', 1], ['111.....', -1]]) {
    const s = started(2); put(s, rows('.10.....', bottom));
    assert.ok(mv(s, 0)); assert.equal(s.table.st.ph, 'over', bottom); assert.equal(s.table.st.won, won);
    assert.equal(Object.values(s.table.score).reduce((x, y) => x + y, 0), won < 0 ? 0 : 1);
  }
});
test('teams of three: turns go round, and after a skip the next of the same team moves', () => {
  const s = started(6), [A, B] = s.table.st.sides; assert.equal(A.length, 3); assert.equal(B.length, 3);
  const seen = [];
  for (let i = 0; i < 6; i++) { seen.push(G.turn(s)); assert.ok(mv(s, G.moves(s.table.st.cells, 8, s.table.st.side)[0])); }
  assert.deepEqual(seen, [A[0], B[0], A[1], B[1], A[2], B[2]]);
  put(s, ['.10.....', '........', '01......', ...Array(5).fill('........')]);
  assert.equal(G.turn(s), A[0]); assert.ok(mv(s, 0)); assert.equal(G.turn(s), A[1]); assert.equal(s.table.st.skip, B[0]);
  assert.ok(mv(s, 16 + 2)); assert.equal(s.table.st.ph, 'over'); for (const p of A) assert.equal(s.table.score[p], 1); for (const p of B) assert.equal(s.table.score[p] || 0, 0);
});
test('someone leaves on their turn; a whole side leaves', () => {
  const s = started(6); const [A, B] = s.table.st.sides; s.me = B[0]; C.claim(s);
  assert.equal(G.turn(s), A[0]); s.players[A[0]].left = 1; assert.equal(G.turn(s), A[1]);
  assert.ok(as(s, A[1], () => G.move(s, 19))); assert.equal(G.turn(s), B[0]); assert.ok(mv(s, G.moves(s.table.st.cells, 8, 1)[0])); assert.equal(G.turn(s), A[2]);
  assert.equal(G.sweep(s), null);
  s.players[A[1]].left = s.players[A[2]].left = 1; assert.equal(G.turn(s), null);
  assert.ok(G.auto(s)); assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.won, 1); for (const p of B) assert.equal(s.table.score[p], 1);
  assert.deepEqual(s.table.log.at(-1).slice(1), ['left', 0]); wire(s);
  assert.ok(G.start(s)); assert.equal(s.table.st.sides.flat().length, 3); assert.ok(G.turn(s));
});
test('winner stays on with four players over several rounds, one leaving on their turn', () => {
  const s = started(4, { crowd: 1 }); let st = s.table.st;
  assert.equal(st.stay, 1); assert.equal(st.queue.length, 2); assert.deepEqual(st.sides.map(l => l.length), [1, 1]);
  const full = () => { for (let i = 0; i < 80 && s.table.st.ph === 'play'; i++) assert.ok(G.auto(s)); assert.equal(s.table.st.ph, 'over'); };
  for (let r = 1; r <= 4; r++) {
    full(); st = s.table.st; wire(s);
    const stays = st.won >= 0 ? st.sides[st.won][0] : st.champ || st.sides[0][0], next = st.queue[0], lost = st.sides.flat().find(p => p !== stays);
    assert.ok(G.start(s)); const now = s.table.st;
    assert.equal(now.r, r + 1); assert.equal(now.champ, stays); assert.deepEqual(now.sides.flat().sort(), [stays, next].sort()); assert.equal(now.queue.at(-1), lost);
    assert.equal(G.turn(s), now.sides[0][0]);
  }
  const out = G.turn(s), side = s.table.st.side; s.me = s.table.st.queue[0]; C.claim(s); s.players[out].left = 1;
  assert.equal(G.turn(s), null); assert.equal(G.move(s, 19), null); assert.ok(G.auto(s)); assert.equal(s.table.st.won, 1 - side);
  assert.ok(G.start(s)); assert.ok(!s.table.st.sides.flat().includes(out)); assert.equal(s.table.st.queue.length, 1);
});
test('only the leader starts, a joiner waits for the next round, options', () => {
  assert.equal(G.start(table(1)), null);
  const s = table(2); s.me = id(1); assert.equal(G.start(s), null); s.me = id(0);
  assert.ok(G.start(s)); C.join(s, id(2), 'late', 'd', 5000); s.me = id(0); assert.ok(!s.table.st.sides.flat().includes(id(2)));
  assert.ok(G.start(s)); assert.ok(s.table.st.sides.flat().includes(id(2)));
  const t = started(2, { size: 6, hints: 0, crowd: 7 }); assert.equal(t.table.st.cells.length, 36); assert.equal(t.table.st.hints, 0); assert.equal(t.table.opts.crowd, 0);
  assert.equal(G.auto(table(2)), null);
});
test('auto takes a corner, stays quick', () => {
  const s = started(2); put(s, ['.10.....', '........', '..10....', '...10...', ...Array(4).fill('........')]);
  assert.equal(G.best(s.table.st.cells, 8, 0), 0);
  let slow = 0;
  for (let g = 0; g < 3; g++) { const t = started(2); while (t.table.st.ph === 'play') { const a = performance.now(); assert.ok(G.auto(t)); slow = Math.max(slow, performance.now() - a); } }
  assert.ok(slow < 150, `${slow} ms`);
});
test('many whole games by auto(), both boards, up to big tables', () => {
  let games = 0, short = 0, skips = 0;
  for (const n of [2, 3, 4, 7, 20]) for (const crowd of [0, 1]) for (const size of [6, 8]) {
    const s = started(n, { size, crowd });
    for (let r = 0; r < (size === 6 ? 4 : 2); r++) {
      for (let i = 0; i < size * size && s.table.st.ph === 'play'; i++) { assert.ok(G.auto(s)); if (s.table.st.skip) skips++; if (i % 9 === 0) wire(s); }
      const st = s.table.st; assert.equal(st.ph, 'over'); games++; if (st.cells.includes('.')) short++;
      assert.ok(!G.moves(st.cells, size, 0).length && !G.moves(st.cells, size, 1).length);
      assert.equal(st.won, Math.sign(G.count(st.cells, 1) - G.count(st.cells, 0)) === 0 ? -1 : G.count(st.cells, 1) > G.count(st.cells, 0) ? 1 : 0);
      assert.ok(G.start(s));
    }
  }
  assert.ok(games >= 50, String(games)); console.log(`${games} games, ${skips} moves after a skip, ${short} ended with empty squares`);
});
