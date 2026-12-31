import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/dama/game.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + (i < 32 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i);
  s.me = id(0); C.claim(s); return s;
}
const as = (s, p, f) => { const me = s.me; s.me = p; const r = f(); s.me = me; return r; };
const act = (s, f) => as(s, G.turn(s), f);
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };
const started = (n = 2, opts) => { const s = table(n, opts); assert.ok(G.start(s)); return s; };
/** A board from [x, y, piece] triples. */
const make = (rules, ...list) => { const n = G.size(rules), b = Array(n * n).fill('.'); for (const [x, y, p] of list) { assert.equal((x + y) % 2, rules ? 1 : 0, 'a playing cell'); b[y * n + x] = p; } return b; };
const C8 = (x, y) => y * 8 + x, C10 = (x, y) => y * 10 + x;
const perft = (b, side, d, rules) => (d ? G.legal(b, side, rules).moves.reduce((a, m) => a + perft(G.apply(b, m, rules), 1 - side, d - 1, rules), 0) : 1);
/** Puts a position on the table. */
function set(s, b, side = 0) { const st = s.table.st; st.b = b.join(''); st.side = side; st.hist = [G.hash(st.b, side)]; st.quiet = 0; }
const go = (s, ...path) => act(s, () => G.move(s, path));

test('perft of the international opening', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(d => perft([...G.opening(1)], 0, d, 1)), [9, 81, 658, 4265, 27117]);
});
test('the openings', () => {
  const a = G.opening(0), b = G.opening(1);
  assert.equal(G.pieces(a, 0), 12); assert.equal(G.pieces(a, 1), 12); assert.equal(G.pieces(b, 0), 20); assert.equal(G.pieces(b, 1), 20);
  assert.notEqual(a[C8(7, 7)], '.', 'Italian: my right corner is a playing cell'); assert.notEqual(b[C10(0, 9)], '.', 'international: my left corner');
  assert.equal(perft([...a], 0, 1, 0), 7); assert.equal(G.cellName(C8(0, 7), 8), 'A1'); assert.equal(G.cellName(C10(9, 0), 10), 'J10');
});
const ends = L => L.moves.map(m => m.path.at(-1));
test('Italian 1: take the most pieces', () => {
  const L = G.legal(make(0, [4, 6, 'w'], [6, 6, 'w'], [3, 5, 'b'], [1, 3, 'b'], [5, 5, 'b']), 0, 0);
  assert.equal(L.moves.length, 1); assert.deepEqual(L.moves[0].path, [C8(4, 6), C8(2, 4), C8(0, 2)]); assert.equal(L.why, 1); assert.ok(L.all.some(m => m.drop === 1));
});
test('Italian 2: capture with a king rather than a man', () => {
  const L = G.legal(make(0, [0, 6, 'w'], [1, 5, 'b'], [6, 6, 'W'], [5, 5, 'b']), 0, 0);
  assert.equal(L.moves.length, 1); assert.equal(L.moves[0].path[0], C8(6, 6)); assert.equal(L.why, 2); assert.equal(L.all.find(m => m.path[0] === C8(0, 6)).drop, 2);
});
test('Italian 3: take the most kings', () => {
  const L = G.legal(make(0, [4, 4, 'W'], [3, 3, 'b'], [1, 1, 'b'], [5, 3, 'b'], [5, 1, 'B']), 0, 0);
  assert.deepEqual(ends(L), [C8(4, 0)]); assert.equal(L.why, 3);
});
test('Italian 4: the line that meets a king first, else free choice', () => {
  const L = G.legal(make(0, [4, 4, 'W'], [3, 3, 'B'], [1, 1, 'b'], [5, 3, 'b'], [5, 1, 'B']), 0, 0);
  assert.deepEqual(ends(L), [C8(0, 0)]); assert.equal(L.why, 4);
  const free = G.legal(make(0, [4, 4, 'W'], [3, 3, 'B'], [1, 1, 'b'], [5, 3, 'B'], [5, 1, 'b']), 0, 0);
  assert.equal(free.moves.length, 2); assert.equal(free.why, 0);
});
test('Italian: men only forward, never a king; kings short', () => {
  assert.equal(G.legal(make(0, [2, 4, 'w'], [3, 3, 'B']), 0, 0).capture, false, 'a man cannot capture a king');
  assert.equal(G.legal(make(0, [2, 4, 'w'], [3, 5, 'b']), 0, 0).capture, false, 'not backward');
  assert.equal(G.legal(make(0, [2, 4, 'W'], [3, 5, 'b']), 0, 0).capture, true, 'a king does');
  const k = G.legal(make(0, [2, 4, 'W']), 0, 0); assert.equal(k.moves.length, 4, 'one step each way');
  assert.equal(G.legal(make(0, [0, 6, 'W'], [3, 3, 'b']), 0, 0).capture, false);
});
test('Italian: becoming a king ends the move', () => {
  const b = make(0, [2, 2, 'w'], [3, 1, 'b'], [5, 1, 'b']), L = G.legal(b, 0, 0);
  assert.equal(L.moves.length, 1); assert.deepEqual(L.moves[0].path, [C8(2, 2), C8(4, 0)]); assert.equal(G.apply(b, L.moves[0], 0)[C8(4, 0)], 'W');
});
test('international: flying king, backward capture, kings count like men', () => {
  const L = G.legal(make(1, [0, 9, 'W'], [3, 6, 'b']), 0, 1);
  assert.equal(L.capture, true); assert.deepEqual(ends(L).sort((a, b) => a - b), [[4, 5], [5, 4], [6, 3], [7, 2], [8, 1], [9, 0]].map(([x, y]) => C10(x, y)).sort((a, b) => a - b));
  assert.equal(G.legal(make(1, [0, 9, 'W']), 0, 1).moves.length, 9);
  assert.deepEqual(ends(G.legal(make(1, [3, 4, 'w'], [4, 5, 'b']), 0, 1)), [C10(5, 6)], 'a man captures backward');
  assert.equal(G.legal(make(1, [3, 4, 'w'], [4, 3, 'B']), 0, 1).capture, true, 'a man captures a king');
  const two = G.legal(make(1, [1, 8, 'w'], [2, 7, 'B'], [7, 8, 'w'], [6, 7, 'b']), 0, 1); assert.equal(two.moves.length, 2, 'a king is not worth more');
});
test('international: no piece is jumped twice, an empty cell may be crossed again', () => {
  const b = make(1, [4, 7, 'w'], [5, 6, 'b'], [5, 4, 'b'], [3, 4, 'b'], [3, 6, 'b']), L = G.legal(b, 0, 1);
  assert.equal(L.moves.length, 2, 'round either way');
  for (const m of L.moves) { assert.equal(m.taken.length, 4); assert.equal(new Set(m.taken).size, 4); assert.equal(m.path.at(-1), C10(4, 7)); assert.equal(G.pieces(G.apply(b, m, 1), 1), 0); }
  // the piece already jumped stays in the way until the end: a flying king cannot pass it again
  for (const m of G.legal(make(1, [0, 9, 'W'], [2, 7, 'b'], [5, 6, 'b'], [6, 3, 'b']), 0, 1).moves) assert.equal(new Set(m.taken).size, m.taken.length);
});
test('international: passing the last row does not make a king', () => {
  const b = make(1, [1, 2, 'w'], [2, 1, 'b'], [4, 1, 'b']), L = G.legal(b, 0, 1);
  assert.deepEqual(L.moves[0].path, [C10(1, 2), C10(3, 0), C10(5, 2)]); assert.equal(G.apply(b, L.moves[0], 1)[C10(5, 2)], 'w');
  const c = make(1, [1, 2, 'w'], [2, 1, 'b']); assert.equal(G.apply(c, G.legal(c, 0, 1).moves[0], 1)[C10(3, 0)], 'W');
});
test('a move: only the player to move, only a legal full path, with a log and undo', () => {
  const s = started(), st = s.table.st, first = G.turn(s), other = st.sides[1][0];
  assert.equal(first, st.sides[0][0]); if (other !== id(0)) assert.equal(as(s, other, () => G.move(s, [C8(0, 2), C8(1, 3)])), null);
  assert.equal(go(s, C8(0, 6), C8(2, 4)), null); assert.equal(go(s, C8(1, 5)), null); assert.equal(act(s, () => G.move(s, 'x')), null);
  const before = structuredClone(s.table); assert.ok(go(s, C8(3, 5), C8(2, 4)));
  assert.equal(G.turn(s), other); assert.deepEqual(s.table.log.at(-1).slice(1), ['move', first, 0, 'D3-C4', 0, 0]); wire(s);
  assert.ok(as(s, first, () => C.undo(s))); assert.deepEqual(s.table.st, before.st); assert.deepEqual(s.table.log, before.log);
});
test('winning: no pieces, or no move', () => {
  const s = started(), first = G.turn(s);
  set(s, make(0, [2, 4, 'w'], [3, 3, 'b'])); assert.ok(go(s, C8(2, 4), C8(4, 2)));
  assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.won, 0); assert.equal(s.table.st.why, 'pieces'); assert.equal(s.table.score[first], 1); assert.equal(G.turn(s), null);
  assert.equal(G.auto(s), null); wire(s);
  const t = started(); set(t, make(0, [7, 3, 'b'], [6, 4, 'w'], [5, 5, 'w'], [2, 6, 'w'])); assert.ok(go(t, C8(2, 6), C8(1, 5)));
  assert.equal(t.table.st.why, 'blocked'); assert.equal(t.table.st.won, 0);
});
test('draws: third time the same position, and the quiet moves', () => {
  const s = started(); set(s, make(0, [0, 6, 'W'], [7, 1, 'B']));
  const there = [[C8(0, 6), C8(1, 5)], [C8(7, 1), C8(6, 2)], [C8(1, 5), C8(0, 6)], [C8(6, 2), C8(7, 1)]];
  for (let i = 0; i < 8; i++) { assert.equal(s.table.st.ph, 'play'); assert.ok(go(s, ...there[i % 4])); }
  assert.equal(s.table.st.why, 'rep'); assert.equal(s.table.st.won, -1); assert.deepEqual(s.table.score, {});
  for (const rules of [0, 1]) {
    const t = started(2, { rules }), n = G.size(rules); set(t, rules ? make(1, [0, 9, 'W'], [9, 0, 'B']) : make(0, [0, 6, 'W'], [7, 1, 'B']));
    t.table.st.quiet = G.quietMax(rules) - 1; assert.equal(G.quietMax(rules), rules ? 50 : 80);
    assert.ok(act(t, () => G.move(t, G.legal(t.table.st.b, 0, rules).moves[0].path))); assert.equal(t.table.st.why, 'quiet'); assert.equal(t.table.st.n, n);
  }
  const u = started(); set(u, make(0, [0, 6, 'W'], [7, 1, 'B'], [2, 6, 'w'])); u.table.st.quiet = 30;
  assert.ok(go(u, C8(2, 6), C8(3, 5))); assert.equal(u.table.st.quiet, 0, 'a man moving starts again'); assert.equal(u.table.st.hist.length, 1);
});
test('offer a draw: accept, or move on; give up', () => {
  const s = started(), [a, b] = s.table.st.sides.map(l => l[0]);
  assert.equal(act(s, () => G.accept(s)), null); assert.ok(act(s, () => G.offer(s))); assert.equal(s.table.st.offer, 0); assert.equal(G.turn(s), a); assert.equal(act(s, () => G.offer(s)), null);
  assert.ok(go(s, C8(3, 5), C8(2, 4))); assert.equal(s.table.st.offer, 0, 'the other side sees it');
  assert.ok(go(s, C8(0, 2), C8(1, 3))); assert.equal(s.table.st.offer, -1, 'moving declines');
  assert.ok(act(s, () => G.offer(s))); assert.ok(go(s, ...G.legal(s.table.st.b, 0, 0).moves[0].path));
  assert.equal(G.turn(s), b); assert.ok(as(s, b, () => G.accept(s))); assert.equal(s.table.st.why, 'agreed'); assert.equal(s.table.st.won, -1); assert.deepEqual(s.table.score, {});
  const t = started(); assert.ok(act(t, () => G.giveUp(t))); assert.equal(t.table.st.won, 1); assert.equal(t.table.st.why, 'gave'); assert.equal(t.table.score[t.table.st.sides[1][0]], 1);
  assert.ok(C.undo(t)); assert.equal(t.table.st.ph, 'play');
});
test('rounds: colours change, and the options count from the next one', () => {
  const s = started(), first = G.turn(s); act(s, () => G.giveUp(s));
  C.setOpts(s, G.OPTS, { rules: 1 }); assert.equal(s.table.st.rules, 0); assert.ok(G.start(s));
  assert.notEqual(G.turn(s), first); assert.equal(s.table.st.r, 2); assert.equal(s.table.st.n, 10); assert.equal(s.table.st.b.length, 100);
  assert.equal(as(s, id(1), () => G.start(s)), null, 'only the leader'); assert.equal(G.start(table(1)), null);
});
test('four in two teams take turns; five and a newcomer', () => {
  const s = started(4), st = () => s.table.st, seen = [];
  assert.deepEqual(st().sides.map(l => l.length), [2, 2]);
  for (let i = 0; i < 8; i++) { seen.push(G.turn(s)); assert.ok(G.auto(s, 50)); }
  assert.equal(new Set(seen.slice(0, 4)).size, 4); assert.deepEqual(seen.slice(0, 4), seen.slice(4));
  C.join(s, id(4), 'P4', 'd', 2000); s.me = id(0); assert.ok(!st().sides.flat().includes(id(4)));
  act(s, () => G.giveUp(s)); assert.deepEqual(Object.values(s.table.score), [1, 1]); G.start(s);
  assert.equal(st().sides.flat().length, 5); assert.ok(st().sides.every(l => l.length >= 2));
});
test('winner stays on', () => {
  const s = started(3, { crowd: 1 }), st = () => s.table.st;
  assert.equal(st().stay, 1); assert.equal(st().queue.length, 1);
  const waiting = st().queue[0], winner = st().sides[1][0]; act(s, () => G.giveUp(s)); G.start(s);
  assert.ok(st().sides.flat().includes(winner) && st().sides.flat().includes(waiting)); wire(s);
});
test('leaving: a team goes on, an empty side loses', () => {
  const s = started(4), st = () => s.table.st, gone = G.turn(s), mate = st().sides[0].find(p => p !== gone);
  s.players[gone].left = 1; assert.equal(G.turn(s), mate); assert.equal(G.sweep(s), null);
  s.players[mate].left = 1; s.me = st().sides[1][0]; s.table.host = s.me;
  assert.ok(G.auto(s)); assert.equal(st().ph, 'over'); assert.equal(st().won, 1); assert.equal(st().why, '');
});
test('the auto player takes what it can and moves fast', () => {
  const b = make(0, [2, 4, 'w'], [4, 6, 'w'], [3, 3, 'b'], [7, 1, 'b']);
  assert.deepEqual(G.think(b, 0, 0).path, [C8(2, 4), C8(4, 2)]);
  for (const rules of [0, 1]) {
    let p = [...G.opening(rules)], worst = 0;
    for (let i = 0; i < 40; i++) { const t = performance.now(), m = G.think(p, i % 2, rules); worst = Math.max(worst, performance.now() - t); if (!m) break; p = G.apply(p, m, rules); }
    assert.ok(worst < 300, `${worst} ms`);
  }
});
test('60 whole games by auto() end, with undo and the network on the way', () => {
  const why = {};
  for (let g = 0; g < 60; g++) {
    const rules = g % 6 === 5 ? 1 : 0, s = started(2 + (g % 3), { rules, crowd: g % 2 }); let moves = 0;
    while (s.table.st.ph === 'play') {
      const was = structuredClone(s.table.st); assert.ok(G.auto(s, g % 2 ? 120 : 30)); assert.ok(++moves < 600, 'ends');
      if (moves % 37 === 5) { assert.ok(C.undo(s)); assert.deepEqual(s.table.st, was); }
      if (moves % 25 === 0) wire(s);
    }
    wire(s); why[s.table.st.why] = (why[s.table.st.why] || 0) + 1;
  }
  console.log(why);
});
