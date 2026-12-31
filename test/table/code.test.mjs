import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/code/game.js'), K = await import('../../docs/table/common.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + (i < 32 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i);
  s.me = id(0); C.claim(s); return s;
}
const as = (s, p, f) => { const me = s.me; s.me = p; const r = f(); s.me = me; return r; };
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); for (const p of Object.values(s.players)) { const q = JSON.parse(JSON.stringify(p)); assert.deepEqual(C.clean(q, G.OPTS), q); } };
const make = (s, p, pegs) => as(s, p, () => { const v = G.make(s, pegs); return v && C.put(s, v, 'dev'); });
const guess = (s, p, pegs) => as(s, p, () => { const v = G.guess(s, pegs); return v && C.put(s, v, 'dev'); });
const A = [0, 1, 2, 3], X = [5, 5, 5, 5];
/** A round at the cracking, where everybody has the code A. */
function cracking(n, opts = {}) { const s = table(n, opts); assert.ok(G.start(s)); for (let i = 0; i < n; i++) assert.ok(make(s, id(i), A)); assert.ok(G.crack(s)); return s; }
const times = (s, p, n, g = X) => { for (let i = 0; i < n; i++) assert.ok(guess(s, p, g), `guess ${i + 1}`); };

/** The count by its definition: the most pairs of equal colors in different places among the pegs that are left. */
function brute(code, g) {
  const black = code.filter((c, i) => c === g[i]).length, a = code.map((c, i) => i).filter(i => code[i] !== g[i]);
  const best = (k, used) => { if (k === a.length) return 0; let m = best(k + 1, used); for (const j of a) if (!used.includes(j) && code[a[k]] === g[j]) m = Math.max(m, 1 + best(k + 1, [...used, j])); return m; };
  return [black, best(0, [])];
}
test('answers: the standard count, also with repeated colors', () => {
  for (const [a, b, r] of [[[0, 0, 1, 1], [0, 1, 0, 0], [1, 2]], [[0, 1, 2, 3], [3, 2, 1, 0], [0, 4]], [[0, 0, 0, 1], [0, 0, 1, 1], [3, 0]], [[0, 1, 1, 1], [0, 0, 2, 2], [1, 0]], [[1, 0, 2, 2], [0, 0, 3, 3], [1, 0]], [[0, 1, 2, 3], [0, 1, 2, 3], [4, 0]]]) assert.deepEqual(G.marks(a, b), r);
  for (let k = 0; k < 6000; k++) { const n = 3 + k % 3, c = 2 + k % 7, r = () => Array.from({ length: n }, () => C.rand(c)), a = r(), b = r(); assert.deepEqual(G.marks(a, b), brute(a, b), `${a} / ${b}`); assert.deepEqual(G.marks(a, b), G.marks(b, a)); }
});
test('codes: valid, packed and random', () => {
  for (const [n, c] of [[4, 6], [5, 8], [3, 6]]) for (const rep of [0, 1]) for (let i = 0; i < 200; i++) { const st = { n, c, rep }, p = G.randomCode(st); assert.ok(G.valid(p, st)); assert.deepEqual(G.unpack(G.pack(p), st), p); }
  const st = { n: 4, c: 6, rep: 0 }; for (const v of [null, 'x', 123, 12345, 1127, 1720, 1123, 1.5, -123, [1, 2, 3, 4]]) assert.equal(G.unpack(v, st), null, String(v));
  for (const p of [[0, 0, 1, 2], [0, 1, 2], [0, 1, 2, 6], [0, 1, 2, null], 'abcd']) assert.ok(!G.valid(p, st));
});
test('making: each for the next, sealed; late ones get a random code', () => {
  const s = table(3); assert.equal(as(s, id(1), () => G.start(s)), null, 'only the leader'); assert.ok(G.start(s)); assert.equal(G.turn(s), null); assert.equal(G.late(s).length, 3);
  assert.equal(make(s, id(0), [0, 1, 2]), null); assert.equal(G.guess(s, A), null, 'no guess before the cracking'); assert.ok(make(s, id(0), A)); assert.ok(make(s, id(1), X));
  assert.ok(make(s, id(0), [1, 1, 1, 1]), 'may be changed'); assert.deepEqual(G.late(s), [id(2)]); assert.equal(G.crack(s), null); assert.equal(as(s, id(1), () => G.crack(s, true)), null);
  assert.ok(G.crack(s, true)); const st = s.table.st, { by } = G.boards(s);
  assert.deepEqual(by[id(1)].code, [1, 1, 1, 1]); assert.deepEqual(by[id(2)].code, X); assert.ok(G.valid(by[id(0)].code, st)); assert.deepEqual(st.made, { [id(1)]: id(0), [id(2)]: id(1) });
  assert.ok(!JSON.stringify(st).includes('2222'), 'sealed'); assert.ok(!C.canUndo(s)); wire(s);
  const t = table(2); G.start(t); make(t, id(0), A); make(t, id(1), X); G.crack(t); assert.deepEqual([G.boards(t).by[id(0)].code, G.boards(t).by[id(1)].code], [X, A], 'with two: each other\'s');
});
test('a code taken back, a broken one, and an answer of another phase', () => {
  const s = table(2); G.start(s); make(s, id(0), A); make(s, id(1), A); as(s, id(1), () => C.put(s, 0, 'dev')); assert.deepEqual(G.late(s), [id(1)]);
  as(s, id(1), () => C.put(s, K.seal(s, 9999), 'dev')); assert.deepEqual(G.late(s), [id(1)]); make(s, id(1), A); assert.ok(G.crack(s));
  assert.equal(G.boards(s).by[id(0)].list.length, 0, 'the answer to the making is no guess');
});
test('the phone makes one code for all', () => {
  const s = table(4, { who: 1, level: 1, rep: 0 }); G.start(s); const { by } = G.boards(s), st = s.table.st; assert.equal(st.ph, 'crack'); assert.equal(st.n, 5);
  assert.equal(new Set(st.order.map(p => by[p].code.join())).size, 1); assert.equal(new Set(by[id(0)].code).size, 5); assert.equal(guess(s, id(1), [1, 1, 2, 3, 4]), null, 'no repeats'); assert.ok(guess(s, id(1), [0, 1, 2, 3, 4])); assert.ok(!C.canUndo(s)); wire(s);
});
test('the first to crack sets the limit; ties and points', () => {
  const s = cracking(3); times(s, id(0), 1); times(s, id(2), 4); times(s, id(1), 2); assert.equal(G.finish(s), null, 'still guessing');
  assert.ok(guess(s, id(1), A)); assert.equal(G.boards(s).limit, 3); assert.equal(guess(s, id(1), X), null, 'cracked'); assert.equal(guess(s, id(2), A), null, 'already past the limit');
  assert.deepEqual(G.late(s), [id(0)]); times(s, id(0), 1); assert.equal(G.finish(s), null); assert.ok(guess(s, id(0), A)); assert.deepEqual(G.late(s), []);
  assert.equal(as(s, id(1), () => G.finish(s)), null); assert.ok(G.finish(s)); assert.deepEqual(s.table.st.won, [id(0), id(1)]); assert.deepEqual(s.table.score, { [id(0)]: 1, [id(1)]: 1 });
  assert.equal(guess(s, id(0), A), null); assert.ok(!C.canUndo(s)); assert.equal(s.table.log.filter(e => e[1] === 'res').length, 3); wire(s); assert.equal(G.finish(s), null, 'only once');
});
test('a better result later still wins', () => {
  const s = cracking(3); times(s, id(0), 5); guess(s, id(0), A); times(s, id(1), 3); guess(s, id(1), A); assert.equal(G.boards(s).limit, 4); times(s, id(2), 4); assert.ok(G.finish(s)); assert.deepEqual(s.table.st.won, [id(1)]); assert.equal(s.table.st.best, 4);
  assert.deepEqual(s.table.log.at(-3).slice(1, 3), ['res', id(0)]); assert.equal(s.table.log.at(-3)[5], 6);
});
test('nobody cracks it: no point', () => {
  for (const tries of [8, 10, 12]) { const s = cracking(2, { tries }); times(s, id(0), tries); assert.equal(guess(s, id(0), A), null); times(s, id(1), tries); assert.ok(G.finish(s)); assert.deepEqual(s.table.st.won, []); assert.deepEqual(s.table.score, {}); wire(s); }
});
test('leaving, coming back, and ending for somebody away', () => {
  const s = cracking(3); times(s, id(1), 2); as(s, id(1), () => C.leave(s, 'dev')); assert.deepEqual(G.late(s), [id(0), id(2)]); assert.equal(guess(s, id(1), A), null, 'has left');
  s.players[id(1)].left = 1; const me = s.me; C.takeOver(s, id(1), 'other'); s.me = me; assert.equal(G.boards(s).by[id(1)].list.length, 2, 'the guesses are still there on another phone'); assert.ok(guess(s, id(1), A));
  as(s, id(1), () => C.leave(s, 'dev')); assert.equal(G.boards(s).limit, 3, 'cracked before leaving still counts');
  guess(s, id(0), X); assert.equal(as(s, id(2), () => G.finish(s, true)), null); assert.ok(G.finish(s, true)); assert.deepEqual(s.table.st.won, [id(1)]);
  const t = cracking(2); as(t, id(1), () => C.leave(t, 'dev')); assert.deepEqual(G.late(t), [id(0)]); guess(t, id(0), A); assert.ok(G.finish(t)); assert.deepEqual(t.table.st.won, [id(0)]);
  const u = table(3); G.start(u); make(u, id(0), A); make(u, id(1), A); as(u, id(2), () => C.leave(u, 'dev')); assert.ok(G.crack(u), 'a maker who left is not waited for');
});
test('joining during a round: from the next one', () => {
  const s = cracking(2); as(s, 0, () => C.join(s, id(5), 'New', 'dev', 9000)); s.me = id(0); assert.equal(guess(s, id(5), A), null); assert.equal(G.boards(s).by[id(5)], undefined); guess(s, id(0), A); guess(s, id(1), A); assert.ok(G.finish(s)); assert.ok(G.start(s)); assert.ok(s.table.st.order.includes(id(5)));
});
test('undo: only where it does no harm', () => {
  const s = cracking(2); guess(s, id(0), A); guess(s, id(1), X); G.finish(s); const over = structuredClone(s.table.st);
  assert.equal(C.undo(s), null); assert.ok(G.start(s)); make(s, id(0), X); assert.ok(C.undo(s)); assert.deepEqual(s.table.st, over); assert.ok(G.start(s)); assert.equal(G.late(s).length, 2, 'the code made before the undo is void');
  make(s, id(0), A); make(s, id(1), A); G.crack(s); assert.equal(C.undo(s), null); times(s, id(0), 2);
  assert.ok(C.end(s)); assert.equal(guess(s, id(0), A), null); assert.ok(C.undo(s)); assert.equal(G.boards(s).by[id(0)].list.length, 2, 'ending the game and going back loses no guess'); assert.ok(guess(s, id(0), A));
  assert.ok(C.lobby(s)); assert.ok(C.undo(s)); assert.equal(G.boards(s).by[id(0)].hit, 3);
});
test('a broken list of guesses is cut, never trusted', () => {
  const s = cracking(2); for (const [v, n] of [['x', 0], [[1111, 99, 1234], 1], [[1234, 1111], 1], [Array(40).fill(1111), 10], [{ a: 1 }, 0]]) { as(s, id(1), () => C.put(s, v, 'dev')); assert.equal(G.boards(s).by[id(1)].list.length, n); }
});
test('phones in any order: every phone agrees and nothing is lost', () => {
  for (let g = 0; g < 150; g++) {
    const n = 2 + g % 4, first = table(n, { who: g % 2, level: g % 3, rep: g % 5 ? 1 : 0, tries: 8 }), docs0 = [first.table, ...Object.values(first.players)];
    const phones = Array.from({ length: n }, (_, i) => { const s = C.newState('ABC234'); for (const d of docs0) C.receive(s, structuredClone(d)); s.me = id(i); return s; }), line = phones.map(() => []);
    const send = (from, d) => { if (!d) return; const x = JSON.stringify(d); line.forEach((l, i) => { if (i !== from) l.push(x); }); };
    const pull = i => { const l = line[i]; if (l.length) C.receive(phones[i], C.clean(JSON.parse(l.splice(C.rand(l.length), 1)[0]), G.OPTS)); };
    send(0, G.start(phones[0])); let left = null, steps = 0; const count = {};
    while (phones[0].table.st.ph !== 'over') {
      assert.ok(++steps < 20000, 'ends'); const i = C.rand(n), s = phones[i], st = s.table.st; if (C.rand(3)) { pull(i); continue; }
      if (i === left) continue;
      if (i === 0) { send(0, G.crack(s) || G.finish(s)); if (s.table.st.ph === 'over') break; }
      if (g % 7 === 3 && left === null && i === n - 1 && n > 2 && st?.ph === 'crack' && count[i] > 1) { left = i; send(i, C.leave(s, 'dev')); continue; }
      if (st?.ph === 'make' && !G.ready(s, s.me)) { send(i, C.put(s, G.make(s, G.randomCode(st)), 'dev')); continue; }
      const b = st?.ph === 'crack' && G.boards(s).by[s.me], v = b && !b.done && G.guess(s, G.think(st, b)); if (v) { count[i] = v.length; send(i, C.put(s, v, 'dev')); }
    }
    for (let i = 0; i < n; i++) while (line[i].length) pull(i);
    const st = phones[0].table.st, { best } = G.boards(phones[0]); for (const s of phones) assert.deepEqual(s.table, phones[0].table);
    // the winners are the ones with the fewest guesses in everybody's own documents, whatever arrived first
    const hits = st.order.map(p => [p, (phones[st.order.indexOf(p)].players[p].put.v || []).findIndex(v => v === st.codes[p]) + 1]).filter(h => h[1]);
    assert.equal(best, hits.length ? Math.min(...hits.map(h => h[1])) : 0); assert.deepEqual(st.won, hits.filter(h => h[1] === best).map(h => h[0]));
    for (const p of st.order) assert.ok(phones[0].table.score[p] === (st.won.includes(p) ? 1 : undefined));
  }
});
test('eight players, and a very big table', () => {
  for (const n of [8, 60]) for (const who of [0, 1]) {
    const s = table(n, { who, level: 1, tries: 12 }); assert.ok(G.start(s)); wire(s);
    if (!who) { for (let i = 0; i < n; i++) assert.ok(make(s, id(i), [i % 8, 1, 2, 3, 4])); assert.ok(G.crack(s)); const { by } = G.boards(s); for (let i = 0; i < n; i++) assert.equal(by[id((i + 1) % n)].code[0], i % 8); }
    for (let k = 0; k < 12; k++) for (let i = 0; i < n; i++) guess(s, id(i), G.boards(s).by[id(i)].code[0] === 7 ? [6, 6, 6, 6, 6] : [7, 7, 7, 7, 7]);
    wire(s); assert.ok(G.finish(s)); wire(s); assert.deepEqual(s.table.st.won, []);
  }
});
test('eighty rounds of thinking players end by themselves', () => {
  let cracked = 0;
  for (let g = 0; g < 80; g++) {
    const n = 2 + g % 5, s = table(n, { who: g % 2, level: g % 3, rep: (g >> 1) % 2, tries: [8, 10, 12][g % 3] }); G.start(s); if (g % 2 === 0) { for (let i = 1; i < n; i++) make(s, id(i), G.randomCode(s.table.st)); G.auto(s); }
    for (let k = 0; G.late(s).length; k++) { assert.ok(k < 200); const p = C.oneOf(G.late(s)); assert.ok(guess(s, p, G.think(s.table.st, G.boards(s).by[p]))); }
    assert.ok(G.finish(s)); if (s.table.st.won.length) cracked++;
  }
  assert.ok(cracked > 70, `${cracked} cracked`);
});
test('auto ends any phase', () => { for (let g = 0; g < 60; g++) { const s = table(2 + g % 7, { who: g % 2, level: g % 3 }); assert.ok(G.start(s)); if (!s.table.opts.who) assert.ok(G.auto(s)); assert.ok(G.auto(s)); assert.equal(s.table.st.ph, 'over'); assert.equal(G.auto(s), null); wire(s); } });
