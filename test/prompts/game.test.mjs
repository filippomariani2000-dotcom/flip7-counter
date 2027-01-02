// Never have I ever and Would you rather: a round, secrets, Undo, no repeats, content in both languages.
import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, documentElement: {}, title: '' } });
const C = await import('../../docs/party/core.js'), N = await import('../../docs/never/game.js'), W = await import('../../docs/rather/game.js');
const S = await import('../../docs/never/statements.js'), Q = await import('../../docs/rather/questions.js');
const id = i => 'playerab'.slice(0, 7) + 'abcdefgh'[i];
function table(G, n, opts = {}) { const s = C.newState('ABCDEF'); s.table = C.newTable(G.OPTS, opts); for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'd' + i, 1000 + i); s.me = id(0); C.claim(s); return s; }
const put = (s, i, v) => { const me = s.me; s.me = id(i); C.put(s, v, 'd' + i); s.me = me; };

test('never: who has done it gets a sip, Undo takes it back', () => {
  const s = table(N, 4); assert.ok(N.start(s)); const q = s.table.st.q; assert.equal(N.show(s), null);
  put(s, 0, { c: 1 }); put(s, 1, { c: 0 }); put(s, 2, { c: 1, dry: 1 }); put(s, 3, { c: 9 }); assert.ok(N.show(s));
  const st = s.table.st; assert.deepEqual([st.count, st.of, st.yes, st.dry], [2, 3, [id(0), id(2)], [id(2)]]); assert.deepEqual(s.table.score, { [id(0)]: 1, [id(2)]: 1 });
  C.undo(s); assert.deepEqual(s.table.score, {}); assert.equal(s.table.st.q, q); assert.equal(N.voted(s).length, 3);
});
test('never: secret answers leave no names and no score', () => {
  const s = table(N, 3, { names: 0 }); N.start(s); put(s, 0, { c: 1 }); put(s, 1, { c: 0 }); N.show(s);
  assert.deepEqual([s.table.st.count, s.table.st.yes, s.table.st.dry], [1, null, null]); assert.deepEqual(s.table.score, {}); assert.ok(!JSON.stringify(s.table.log).includes(id(0)));
});
test('never: the spicy mode has only spicy sentences and repeats none', () => {
  const s = table(N, 3, { set: 1 }), seen = new Set();
  for (let i = 0; i < S.statementsFor(1).length; i++) { N.start(s); const q = s.table.st.q; assert.ok(!seen.has(q) && S.LIST[q].spicy === 1); seen.add(q); }
  assert.ok(N.start(s)); assert.ok(S.statementsFor(0).every(i => !S.LIST[i].spicy));
});
test('rather: one of the smaller side says why', () => {
  const s = table(W, 4); W.start(s); for (const [i, c] of [0, 0, 0, 1].entries()) put(s, i, c); W.show(s);
  assert.deepEqual([s.table.st.count, s.table.st.why], [[3, 1], id(3)]); assert.deepEqual(s.table.score, {}); C.undo(s); assert.equal(s.table.st.ph, 'vote');
  put(s, 3, 0); W.show(s); assert.ok(s.table.st.why, 'everybody agrees: somebody still says why');
});
test('rather: secret choices or nobody picked', () => {
  for (const opts of [{ names: 0 }, { why: 0 }]) { const s = table(W, 3, opts); W.start(s); put(s, 0, 0); put(s, 1, 1); W.show(s); assert.equal(s.table.st.why, ''); if (opts.names === 0) assert.equal(s.table.st.side, null); }
});
test('content: both languages, nothing twice', () => {
  for (const l of ['en', 'it']) { assert.equal(new Set(S.LIST.map(p => p[l].toLowerCase())).size, S.LIST.length); assert.ok(S.LIST.every(p => p[l])); assert.equal(new Set(Q.LIST.map(p => p[l].join('/').toLowerCase())).size, Q.LIST.length); assert.ok(Q.LIST.every(p => p[l].length === 2 && p[l].every(Boolean))); }
});
