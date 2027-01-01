// The drink counter: adding, changing, totals, rankings, a hundred people.
import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, documentElement: { dataset: { game: 'drinks' } }, title: '' } });
const C = await import('../../docs/party/core.js'), G = await import('../../docs/drinks/game.js'), { DRINKS, TYPES } = await import('../../docs/drinks/drinks.js'), { PRAISE } = await import('../../docs/drinks/praise.js');
const ABC = 'abcdefghijklmnopqrstuvwxyz234567', id = i => 'player' + ABC[i >> 5] + ABC[i & 31];
function table(n, opts) { const s = C.newState('ABCDEF'); s.table = C.newTable(G.OPTS, opts); for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'd' + i, 1000 + i); s.me = id(0); C.claim(s); G.start(s); return s; }
const as = (s, i, f) => { const me = s.me; s.me = id(i); const v = f(); if (v) assert.ok(C.put(s, v, 'd' + i)); s.me = me; return v; };
let clock = 1e12; const has = (s, i, d, size, own) => as(s, i, () => G.add(s, d, size, own, clock += 1000));

test('the lists are sound', () => {
  assert.ok(Object.keys(DRINKS).length > 180); assert.ok(PRAISE.length >= 100);
  for (const [k, d] of Object.entries(DRINKS)) { assert.match(k, /^[a-z0-9]{2,12}$/); assert.ok(TYPES[d.t], k); assert.ok(d.ml >= 20 && d.ml <= 600 && d.a >= 0 && d.a <= 60 && d.i && d.g, k); assert.match(d.c, /^#[0-9a-f]{6}$/); for (const n of [d.n, d.it]) assert.ok(n.length <= 24 && !/[|<>&"'#{}]/.test(n), n); }
  for (const k of ['n', 'it']) assert.equal(new Set(Object.values(DRINKS).map(d => d[k].toLowerCase())).size, Object.keys(DRINKS).length);
  assert.equal(new Set(PRAISE.map(p => p[1])).size, PRAISE.length); assert.ok(PRAISE.length % 37, 'the steps of 37 reach every compliment');
});
test('add, take back, change, delete: only one\'s own', () => {
  const s = table(3); has(s, 0, 'beer'); has(s, 0, 'water', 2); has(s, 1, 'beer', 0); assert.equal(G.list(s, id(0)).length, 2); assert.equal(G.list(s, id(1)).length, 1);
  const t = G.list(s, id(0))[0][0]; as(s, 0, () => G.edit(s, t, { id: 'negroni' })); as(s, 0, () => G.edit(s, t, { size: 2 })); assert.deepEqual(G.list(s, id(0))[0], [t, 'negroni', 2]);
  assert.equal(as(s, 1, () => G.edit(s, t, { size: 1 })), null, 'not somebody else\'s'); assert.equal(as(s, 1, () => G.remove(s, t)), null);
  as(s, 0, () => G.remove(s, t)); assert.deepEqual(G.list(s, id(0)).map(e => e[1]), ['water']); assert.equal(G.add(s, 'nothing'), null); assert.equal(G.edit(s, t, { size: 9 }), null);
  assert.equal(C.canUndo(s), false, 'the undo of the table cannot wipe the evening');
});
test('two taps in the same instant are two drinks', () => { const s = table(1); for (let i = 0; i < 3; i++) as(s, 0, () => G.add(s, 'beer', 1, null, 5e11)); assert.equal(new Set(G.list(s).map(e => e[0])).size, 3); });
test('alcohol: size times strength', () => {
  assert.ok(Math.abs(G.info([1, 'beer', 1]).u - 330 * 0.05 * 0.789 / 12) < 1e-9); assert.equal(G.info([1, 'water', 1]).u, 0); assert.ok(G.info([1, 'beer', 2]).u > G.info([1, 'beer', 1]).u);
  const s = table(3); for (let i = 0; i < 3; i++) has(s, 0, 'radler'); has(s, 1, 'whisky'); has(s, 1, 'negroni'); has(s, 2, 'water');
  assert.deepEqual(G.ranking(G.totals(s), 'n').map(r => r.id), [id(0), id(1), id(2)]); assert.deepEqual(G.ranking(G.totals(s), 'u').map(r => r.id), [id(1), id(0), id(2)]);
});
test('water and alcohol-free drinks take off half a drink, never below zero', () => {
  const s = table(2), n = () => G.total(s, id(0)).n; has(s, 0, 'water'); has(s, 0, 'cola'); assert.equal(n(), 0); has(s, 0, 'beer'); assert.equal(n(), 1, 'no debt from before');
  has(s, 0, 'negroni'); has(s, 0, 'orangesoda'); assert.equal(n(), 1.5); has(s, 0, 'nabeer'); assert.equal(n(), 1); has(s, 0, 'x', 1, { n: 'Zero', ml: 200, a: 0 }); assert.equal(n(), 0.5); has(s, 0, 'x', 1, { n: 'Bomb', ml: 200, a: 20 }); assert.equal(n(), 1.5);
  const r = G.total(s, id(0)); assert.deepEqual([r.c, r.soft, r.by.water], [8, 5, 1]); const o = G.list(s, id(0)).find(e => e[1] === 'orangesoda')[0]; as(s, 0, () => G.edit(s, o, { id: 'beer' })); assert.equal(n(), 3); as(s, 0, () => G.remove(s, o)); assert.equal(n(), 2);
  G.settle(s); assert.equal(s.table.score[id(0)], 2);
});
test('places: ties are shared, the first to get there stands before', () => {
  const s = table(4); has(s, 2, 'beer'); has(s, 1, 'beer'); has(s, 0, 'beer'); has(s, 0, 'beer');
  assert.deepEqual(G.ranking(G.totals(s)).map(r => [r.id, r.v, r.place]), [[id(0), 2, 1], [id(2), 1, 2], [id(1), 1, 2], [id(3), 0, 4]]);
});
test('the podium: equal players share a step, the next place is skipped', () => {
  const tops = vs => G.stand(G.ranking(vs.map((n, i) => ({ id: id(i), n, at: {}, by: {}, last: [i + 1] })))).map(r => r.top);
  assert.deepEqual(tops([9, 8, 7, 7, 6, 5]), [1, 2, 3, 3, 5, 0]); assert.deepEqual(tops([5, 5, 5, 4, 3, 2]), [1, 1, 1, 4, 5, 0]); assert.deepEqual(tops([3, 2, 1, 1, 1, 1, 0]), [1, 2, 3, 3, 3, 3, 0]); assert.deepEqual(tops([0, 0]), [0, 0]);
  assert.equal(tops(Array(50).fill(1)).filter(Boolean).length, 20); assert.deepEqual(tops([9, 8, ...Array(40).fill(1)]).filter(Boolean), [1, 2], 'a tie that does not fit stays down together');
});
test('the record of a drink can belong to somebody low in the ranking', () => {
  const s = table(3); for (let i = 0; i < 5; i++) has(s, 0, 'water'); has(s, 1, 'beer'); has(s, 1, 'beer'); has(s, 0, 'beer');
  const o = G.popular(s, G.totals(s)).find(d => d.key === 'beer'); assert.deepEqual([o.n, o.max, o.best], [3, 2, [id(1)]]);
});
test('made-up drinks: harmless, shared, equal names are one drink', () => {
  const s = table(2); has(s, 0, 'x', 1, { n: ' <b>Zio\'s   bomb</b> ', ml: 200, a: 20 }); has(s, 1, 'x', 1, { n: 'bZio’s bomb/b', ml: 200, a: 20 });
  assert.equal(G.madeUp(s).length, 1); assert.doesNotMatch(G.madeUp(s)[0].n, /[<>'"&]/); assert.equal(G.popular(s, G.totals(s))[0].n, 2); assert.equal(G.add(s, 'x', 1, { n: '  ' }), null);
  const copy = C.clean(JSON.parse(JSON.stringify(s.players[id(0)])), G.OPTS); assert.deepEqual(copy.put, s.players[id(0)].put, 'it survives the trip to another phone');
});
test('spoiled documents do no harm', () => {
  const s = table(2); for (const v of [{ e: 5 }, { e: [null, [1], [1, 'constructor', 1], [1, 'beer', 7], ['a', 'beer', 1], [1, 'x', 1, 5e9, 'a', null]] }, 7, null]) { C.put(s, v, 'd0'); G.popular(s, G.totals(s)); G.settle(s); G.events(s); }
});
test('score and record follow the option; the end keeps them', () => {
  const s = table(2, { rank: 1 }); has(s, 0, 'water'); has(s, 1, 'beer'); assert.ok(G.settle(s)); assert.ok(!G.settle(s)); assert.deepEqual(s.table.score, { [id(0)]: 0, [id(1)]: 1.1 }); assert.equal(s.table.log.length, 2);
  C.end(s); assert.equal(G.totals(s)[1].n, 1); C.again(s); G.start(s); assert.equal(G.totals(s)[1].n, 0);
});
test('a hundred people, a long evening', () => {
  assert.equal(C.MAX_PLAYERS, 100); const s = table(100); assert.equal(C.seats(s).length, 100); assert.equal(C.join(s, id(100), 'late', 'd', 1), null); s.me = id(0);
  const keys = Object.keys(DRINKS); for (let k = 0; k < 20; k++) for (let i = 0; i < 100; i++) has(s, i, keys[(i * 7 + k * 13) % keys.length], k % 3);
  const t = performance.now(), all = G.totals(s); G.ranking(all); G.popular(s, all); G.settle(s); assert.ok(performance.now() - t < 400); assert.equal(all.reduce((a, r) => a + r.c, 0), 2000);
  assert.ok(JSON.stringify(s.table).length < 40000); assert.ok(JSON.stringify(s.players[id(5)]).length < 3000);
  for (let k = 0; k < 250; k++) has(s, 0, 'x', 1, { n: 'A name of twenty letters', ml: 200, a: 5 }); assert.equal(G.list(s, id(0)).length, G.MAX); assert.ok(JSON.stringify(s.players[id(0)]).length < 20000, 'fits through the relays');
});
