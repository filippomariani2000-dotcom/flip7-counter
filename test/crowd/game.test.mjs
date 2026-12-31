// Majority wins and Secret missions: rules, fair targets, levels, no repeats, big tables.
import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, documentElement: {}, title: '' } });
const C = await import('../../docs/party/core.js'), J = await import('../../docs/majority/game.js'), M = await import('../../docs/missions/game.js');
const { PAIRS } = await import('../../docs/majority/pairs.js'), { MISSIONS } = await import('../../docs/missions/missions.js'), { DARES, dare } = await import('../../docs/party/dares.js');
const ABC = 'abcdefghijklmnopqrstuvwxyz234567', id = i => 'player' + ABC[i >> 5] + ABC[i & 31];
function table(G, n, opts = {}) { const s = C.newState('ABCDEF'); s.table = C.newTable(G.OPTS, opts); for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'd' + i, 1000 + i); s.me = id(0); C.claim(s); return s; }
const as = (s, i, f) => { const me = s.me; s.me = id(i); const r = f(); s.me = me; return r; };
const put = (s, i, v) => as(s, i, () => C.put(s, v, 'd' + i));

test('majority: who drinks and how much', () => {
  assert.deepEqual([[3, 1], [1, 3], [2, 2], [4, 0], [0, 4]].map(([a, b]) => J.loser(a, b, 0)), [1, 0, 2, -1, -1]);
  assert.deepEqual([[3, 1], [1, 3], [2, 2], [4, 0], [0, 4]].map(([a, b]) => J.loser(a, b, 1)), [0, 1, 2, 0, 1]);
  assert.deepEqual([[3, 40], [4, 40], [10, 40], [11, 40], [1, 4], [1, 3]].map(([n, all]) => J.sipsFor(n, all, true)), [3, 2, 2, 1, 2, 1]);
});
test('majority: a round, undo, late votes', () => {
  const s = table(J, 5); assert.ok(J.start(s)); const q = s.table.st.q; put(s, 0, { c: 0 }); assert.equal(J.show(s), null, 'one vote is not enough');
  put(s, 1, { c: 0 }); put(s, 2, { c: 0 }); put(s, 3, { c: 1, dry: 1 }); put(s, 4, { c: 7 }); assert.equal(J.voted(s).length, 4); assert.ok(J.show(s));
  const st = s.table.st; assert.equal(st.lose, 1); assert.equal(st.sips, 2); assert.deepEqual(st.dry, [id(3)]); assert.ok(J.drinks(st, id(3)) && !J.drinks(st, id(0)) && !J.drinks(st, id(4)));
  assert.deepEqual(s.table.score, { [id(0)]: 1, [id(1)]: 1, [id(2)]: 1 }); C.undo(s); assert.deepEqual(s.table.score, {}); assert.equal(s.table.st.q, q); assert.equal(J.voted(s).length, 4);
  put(s, 0, { c: 1 }); J.show(s); assert.equal(s.table.st.lose, 2); assert.deepEqual(s.table.score, {}); J.start(s); assert.equal(J.voted(s).length, 0); assert.equal(s.table.st.n, 2);
});
test('majority: no question twice, also not from earlier parties', () => {
  const s = table(J, 3, { set: 2 }), old = PAIRS.map((_, i) => i).slice(-60), seen = new Set();
  for (let i = 0; i < 40; i++) { J.start(s, old); const q = s.table.st.q; assert.ok(!seen.has(q) && !old.includes(q) && PAIRS[q].set === 2); seen.add(q); } assert.ok(J.start(s, old));
});
const begin = n => { const s = table(M, n); assert.ok(M.start(s)); for (let i = 0; i < n; i++) as(s, i, () => C.put(s, M.first(s, 0, []), 'd' + i)); return s; };
/** All phones deal at the same moment, before hearing from each other. */
const together = n => { const s = table(M, n); M.start(s); const v = Array.from({ length: n }, (_, i) => as(s, i, () => M.first(s, 0, []))); v.forEach((x, i) => put(s, i, x)); return s; };
test('missions: at the start everybody has a different target and mission, also when all phones deal at once', () => {
  for (const n of [3, 5, 12, 40, 60]) for (const s of [begin(n), together(n)]) {
    const v = C.seats(s).map(p => M.mine(s, p.id)); v.forEach((x, i) => { assert.notEqual(x.to, id(i)); assert.equal(x.lv, 1); });
    assert.equal(new Set(v.map(x => x.m)).size, n); if (s) assert.ok(Math.max(...v.map(x => v.filter(y => y.to === x.to).length)) <= 2);
  }
  const s = together(40); assert.equal(new Set(C.seats(s).map(p => M.mine(s, p.id).to)).size, 40);
});
test('missions: a long evening with 40 players', () => {
  const s = begin(40), end = (i, kind, who) => as(s, i, () => C.put(s, M.finish(s, kind, who, []), 'd' + i)), aimed = {};
  for (let r = 0; r < 9; r++) for (let i = 0; i < 40; i++) { const v = M.mine(s, id(i)); assert.equal(v.lv, 1 + r % 3); aimed[v.to] = (aimed[v.to] || 0) + 1; end(i, (i + r) % 4 ? 'done' : 'caught', id((i + 1) % 40)); }
  for (let i = 0; i < 40; i++) { const u = M.mine(s, id(i)).u; assert.equal(new Set(u).size, 10, 'nobody sees a mission twice'); }
  const all = C.seats(s).flatMap(p => M.mine(s, p.id).ev.map(e => e[2])), times = {}; for (const m of all) times[m] = (times[m] || 0) + 1; assert.ok(Math.max(...Object.values(times)) <= 3);
  assert.equal(new Set(all.slice().filter(m => MISSIONS[m].lv === 1)).size, 110, 'every mission is used before they come back');
  const n = Object.values(aimed); console.log('aimed at', Math.min(...n), 'to', Math.max(...n)); assert.ok(Math.min(...n) >= 5 && Math.max(...n) <= 14);
  assert.ok(M.settle(s)); assert.ok(!M.settle(s)); assert.equal(s.table.log.length, 200); const size = Math.max(...Object.values(s.players).map(p => JSON.stringify(p).length)); assert.ok(size < 4000, 'documents stay small: ' + size);
  assert.deepEqual(C.clean(JSON.parse(JSON.stringify(s.players[id(3)])), M.OPTS), s.players[id(3)]);
});
test('missions: points, catching, taking back, changing', () => {
  const s = begin(4), v = M.mine(s); C.put(s, M.finish(s, 'done', '', []), 'd0'); let n = M.mine(s); assert.equal(n.lv, 2); assert.notEqual(n.to, v.to); assert.deepEqual(M.points(s), { [id(0)]: 1 }); assert.equal(M.hits(s, v.to).length, 1);
  C.put(s, M.takeBack(s), 'd0'); n = M.mine(s); assert.deepEqual([n.m, n.to, n.n, n.lv, n.ev.length], [v.m, v.to, 0, 1, 0]); assert.equal(M.takeBack(s), null); assert.deepEqual(M.points(s), {});
  C.put(s, M.finish(s, 'done', '', []), 'd0'); const two = M.mine(s); C.put(s, M.swap(s, []), 'd0'); n = M.mine(s); assert.equal(n.sw, 1); assert.equal(n.lv, two.lv); assert.notEqual(n.m, two.m); assert.equal(n.back, null);
  C.put(s, M.finish(s, 'caught', id(2), []), 'd0'); assert.deepEqual(M.points(s), { [id(0)]: 1, [id(2)]: 1 }); assert.equal(M.mine(s).sw, 0); assert.equal(M.mine(s).lv, 3);
  C.put(s, M.finish(s, 'caught', '', []), 'd0'); assert.deepEqual(M.points(s), { [id(0)]: 1, [id(2)]: 1 });
  M.settle(s); C.end(s); assert.equal(s.table.score[id(0)], 1); assert.equal(s.table.log.length, 3); assert.ok(C.undo(s)); assert.ok(!C.canUndo(s), 'the missions cannot be thrown away by Undo');
});
test('missions: a target who leaves, a player who joins, a chosen level', () => {
  const s = begin(4), v = M.mine(s), i = Number(C.seats(s).findIndex(p => p.id === v.to)); as(s, i, () => C.leave(s, 'd')); const r = M.retarget(s); assert.equal(r.m, v.m); assert.notEqual(r.to, v.to); C.put(s, r, 'd0'); assert.equal(M.retarget(s), null);
  C.join(s, id(9), 'Late', 'd9', 9e3); assert.equal(M.mine(s), null); assert.equal(M.first(s, 1, []).lv, 1); s.me = id(0);
  C.setOpts(s, M.OPTS, { level: 3 }); assert.equal(M.swap(s, []).lv, 1, 'a change keeps the level'); assert.equal(M.finish(s, 'done', '', []).lv, 3);
  const old = MISSIONS.flatMap((m, k) => (m.lv === 3 ? [k] : [])).slice(0, 100); for (let k = 0; k < 5; k++) assert.ok(!old.includes(M.finish(s, 'done', '', old).m));
});
test('content: levels, both languages, one name in each mission', () => {
  assert.deepEqual([1, 2, 3].map(l => MISSIONS.filter(m => m.lv === l).length), [110, 110, 110]); assert.equal(PAIRS.length, 320); assert.equal(DARES.length, 90);
  for (const m of MISSIONS) for (const t of [m.en, m.it]) assert.equal(t.split('{}').length, 2, t); for (const p of PAIRS) assert.ok(p.en.length === 2 && p.it.length === 2 && [...p.en, ...p.it].every(Boolean));
  for (const l of ['en', 'it']) assert.equal(new Set(MISSIONS.map(m => m[l].toLowerCase())).size, 330); assert.equal(dare('x'), dare('x'));
});
