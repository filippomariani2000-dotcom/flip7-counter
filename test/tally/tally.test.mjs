import test from 'node:test'; import assert from 'node:assert/strict';
const mem = {}; const ls = new Proxy({ getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } }, { ownKeys: () => Object.keys(mem), getOwnPropertyDescriptor: (t, k) => ({ value: mem[k], enumerable: true, configurable: true }) });
Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true });
const T = await import('../../docs/tally/tally.js');
const g = (id, rows, t = 1, rev = 1) => ({ id: 'poker.' + id, rev, k: 'game', t, game: 'poker', rows });
const bal = d => Object.fromEntries(T.balances(d).map(b => [b.name, b.cents]));
test('balances follow each person, whoever comes', () => {
  const d = {}; for (const n of [g('AAAA', [['Anna', -500], ['Marco', 500]]), g('BBBB', [['marco ', 400], ['Luca', -400]], 2)]) assert(T.merge(d, T.clean(n)));
  assert.deepEqual(bal(d), { marco: 900, Luca: -400, Anna: -500 });
  assert.deepEqual(T.settle(d).map(p => [p.from, p.cents]), [['Anna', 500], ['Luca', 400]]);
});
test('payments, skipped games and joined names can all be undone', () => {
  const d = {}, put = n => { assert(T.merge(d, T.clean(n))); return n; };
  put(g('AAAA', [['Anna', -500], ['Marco', 500]])); const p = put(T.note('paid', { from: 'Anna', to: 'Marco', cents: 500 }));
  assert.deepEqual(T.settle(d), []); put(T.toggled(p)); assert.equal(T.settle(d)[0].cents, 500);
  const k = put(T.note('skip', { ref: 'poker.AAAA' })); assert.deepEqual(bal(d), {}); put(T.toggled(k)); assert.equal(bal(d).Anna, -500);
  put(g('BBBB', [['Ana', 200], ['Marco', -200]], 2)); const s = put(T.note('same', { from: 'Ana', to: 'Anna' }));
  assert.deepEqual(bal(d), { Marco: 300, Anna: -300 }); put(T.toggled(s)); assert.equal(bal(d).Ana, 200);
});
test('bad, old and unbalanced notes change nothing', () => {
  const d = {}; assert(T.merge(d, T.clean(g('AAAA', [['A', 1], ['B', -1]], 1, 5)))); assert(!T.merge(d, T.clean(g('AAAA', [['A', 9], ['B', -9]], 1, 4)))); assert(!T.merge(d, T.clean(g('AAAA', [['A', 1], ['B', -1]], 1, 5))));
  for (const x of [null, {}, g('AAAA', [['A', 1]]), g('AAAA', [['A', 0.5], ['B', -0.5]]), { ...g('A/#+', [['A', 0]]) }, { id: 'paid.x', rev: 1, t: 1, k: 'paid', from: 'A', to: 'B', cents: -5 }]) assert.equal(T.clean(x), null);
  assert.deepEqual(T.gameNote('chips.X.1', 1, 1, 'chips', [{ id: 'b', name: 'Leo', money: 5 }, { id: 'a', name: 'leo', money: -5 }]).rows, [['leo', -5], ['Leo 2', 5]]);
});
test('a wiped phone gets everything back from a backup, and a backup never undoes newer notes', async () => {
  const v = T.create('Friends'); for (let i = 0; i < 60; i++) T.store(v.id, [g('G' + i + 'xxx', [['Anna', i], ['Marco', -i], ['Giulia', 0], ['Luca', 0], ['Sara', 0]], i + 1)]);
  const link = await T.pack(T.get(v.id)), was = bal(T.get(v.id).docs); console.log('60 games make a backup of', link.length, 'characters');
  T.store(v.id, [T.note('paid', { from: 'Marco', to: 'Anna', cents: 70 })]); await T.unpack(link); assert.equal(Object.keys(T.get(v.id).docs).length, 61);
  for (const k in mem) delete mem[k]; assert.equal(T.list().length, 0); const r = await T.unpack(link); assert.equal(r.name, 'Friends'); assert.deepEqual(bal(r.docs), was);
  assert.equal(await T.unpack('zgarbage'), null); assert.equal(T.list().length, 1);
});
test('two phones with any order of notes agree', () => {
  const n = []; for (let i = 0; i < 40; i++) n.push(g('R' + i % 15 + 'xxx', [['A', i], ['B', -i]], 1 + i % 15, 1 + (i * 7) % 5)); for (let i = 0; i < 10; i++) { const p = { ...T.note('paid', { from: 'A', to: 'B', cents: i + 1 }), id: 'paid.p' + i }; n.push(p, T.toggled(p)); }
  const run = o => { const d = {}; for (const x of o) { const c = T.clean(x); if (c) T.merge(d, c); } return JSON.stringify(T.balances(d)); }, a = run(n);
  for (let i = 0; i < 50; i++) assert.equal(run([...n].sort(() => Math.random() - 0.5)), a);
});
