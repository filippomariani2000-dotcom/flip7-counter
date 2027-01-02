import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js'), G = await import('../../docs/bestia/game.js'), { seal, open } = await import('../../docs/table/common.js');
const id = i => 'pl' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31] + 'aaaa';
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) if (i < 20) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i));
    else s.players[id(i)] = { id: id(i), rev: 1, name: 'P' + i, at: 1000 + i, left: 0 };
  s.me = id(0); C.claim(s); return s;
}
const card = (r, k) => k * 10 + r; // r: 0 ace, 1 two, 2 three … 9 king
function rig(s, by, br) { const st = s.table.st; st.order.forEach((p, i) => { st.hands[p] = seal(s, by[i]); }); st.br = br; return st.order; }
const total = s => Object.values(s.table.score).reduce((a, b) => a + b, 0);
const knockAll = s => { while (s.table.st.ph === 'knock') assert.ok(G.decide(s, [], G.turn(s))); };
const playCards = (s, cards) => { for (const c of cards) { const p = G.turn(s); assert.ok(G.play(s, G.handOf(s, p).indexOf(c), p), `play ${c}`); } };

test('the deal: three cards, a turned briscola, the dealer pays', () => {
  const s = table(4); assert.ok(G.start(s)); const st = s.table.st;
  assert.equal(st.ph, 'knock'); assert.equal(st.pot, 3); assert.equal(s.table.score[st.dealer], -3); assert.equal(st.br, Math.floor(st.top / 10)); assert.equal(st.dealer, st.order.at(-1));
  assert.ok(st.order.every(p => G.handOf(s, p).length === 3)); assert.equal(st.n, 40 - 13);
  const t = table(4, { ante: 1, stake: 6 }); G.start(t); assert.equal(t.table.st.pot, 24); assert.equal(total(t), -24);
  assert.equal(G.start(table(2)), null, 'three at least');
});
test('packs for any table', () => { for (let n = 3; n <= 60; n++) assert.ok(G.deckFor(n).length >= 3 * n + 4, `${n}`); assert.equal(G.deckFor(12).length, 40); assert.equal(G.deckFor(13).length, 80); });
test('knock, pass, change cards', () => {
  const s = table(3); G.start(s); const [a, b, c] = s.table.st.order, was = G.handOf(s, b);
  assert.equal(G.decide(s, [], b), null, 'not their turn'); assert.ok(G.decide(s, null, a)); assert.equal(G.handOf(s, a).length, 0);
  assert.equal(G.decide(s, [0, 0], b), null); assert.equal(G.decide(s, [3], b), null);
  assert.ok(G.decide(s, [0, 1], b)); const now = G.handOf(s, b); assert.equal(now.length, 3); assert.ok(now.includes(was[2]) && !now.includes(was[0]) || was[0] === was[2]); assert.equal(s.table.st.swapped[b], 2);
  assert.ok(G.decide(s, [], c)); assert.ok(G.buy(s, false, a)); assert.equal(s.table.st.ph, 'play'); assert.equal(s.table.st.turn, b, 'nobody bought: the first who knocked leads'); assert.deepEqual(s.table.st.in, [b, c]); assert.equal(G.turn(s), b);
  const t = table(3, { change: 0 }); G.start(t); assert.equal(G.decide(t, [0], G.turn(t)), null);
});
test('the discards are shuffled again when the pack runs out', () => {
  const s = table(12); G.start(s); assert.equal(s.table.st.n, 3); // 24 cards are changed
  while (s.table.st.ph === 'knock') { assert.ok(G.decide(s, [0, 1], G.turn(s))); }
  const st = s.table.st, all = [...st.order.flatMap(p => G.handOf(s, p)), ...open(s, st.deck), ...open(s, st.muck), st.top];
  assert.equal(new Set(all).size, 40); assert.equal(all.length, 40); assert.ok(st.order.every(p => G.handOf(s, p).length === 3));
  assert.equal(st.pot, 27);
});
test('alone takes the pot, nobody leaves it', () => {
  const s = table(3, { buy: 0 }); G.start(s); const [a, b, c] = s.table.st.order; G.decide(s, null, a); G.decide(s, null, b); G.decide(s, [], c);
  assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.score[c], 0); assert.equal(s.table.st.res.carry, 0);
  assert.ok(G.start(s)); for (let i = 0; i < 3; i++) G.decide(s, null, G.turn(s)); assert.equal(s.table.st.res.carry, 3);
  assert.ok(G.start(s)); assert.equal(s.table.st.pot, 6);
});
test('changed cards are paid, then who passed may buy three', () => {
  const s = table(4, { stake: 6, ante: 1 }); G.start(s); const [a, b, c, d] = s.table.st.order, pot = s.table.st.pot;
  assert.equal(G.decide(s, [0, 1, 2], a), null, 'two at most');
  G.decide(s, null, a); assert.ok(G.decide(s, [0, 1], b)); assert.equal(s.table.st.pot, pot + 4); G.decide(s, null, c); G.decide(s, [], d);
  assert.equal(s.table.st.ph, 'buy'); assert.equal(G.turn(s), a); assert.equal(G.play(s, 0, a), null); assert.equal(G.decide(s, [], a), null);
  assert.ok(G.buy(s, true, a)); assert.equal(s.table.st.pot, pot + 10); assert.equal(G.handOf(s, a).length, 3); assert.equal(s.table.score[a], -12);
  assert.ok(G.buy(s, false, c)); const st = s.table.st;
  assert.equal(st.ph, 'play'); assert.deepEqual(st.in, [a, b, d]); assert.equal(st.turn, a, 'the last to buy leads'); assert.equal(total(s) + st.pot, 0);
  const t = table(3); G.start(t); const [x, y, z] = t.table.st.order; G.decide(t, [], x); G.decide(t, null, y); G.decide(t, null, z);
  G.buy(t, false, y); G.buy(t, false, z); assert.equal(t.table.st.res.alone, x);
  const u = table(3); G.start(u); for (let i = 0; i < 3; i++) G.decide(u, null, G.turn(u)); assert.equal(u.table.st.ph, 'over', 'nothing to buy into');
});
test('what may be played', () => {
  const O = { beat: 0, ace: 1 }, st = (trick, took = {}) => ({ br: 1, trick, took }), ok = (t, h, o = O) => G.legal(t, h, o).ok.map(i => h[i]);
  assert.deepEqual(ok(st([]), [card(0, 1), card(4, 1), card(9, 0)]), [card(0, 1)], 'the ace of briscola leads');
  assert.deepEqual(ok(st([], { x: 1 }), [card(0, 1), card(9, 0)]), [card(0, 1)], 'at every trick');
  assert.equal(ok(st([], { x: 1 }), [card(4, 1), card(9, 0)]).length, 2, 'any card otherwise');
  assert.deepEqual(ok(st([['x', card(7, 0)]]), [card(9, 0), card(3, 0), card(0, 1)]), [card(9, 0), card(3, 0)], 'follow, no need to beat');
  assert.deepEqual(ok(st([['x', card(0, 0)]]), [card(9, 2), card(3, 1)]), [card(3, 1)], 'must trump');
  assert.equal(ok(st([['x', card(0, 0)], ['y', card(5, 1)]]), [card(3, 1), card(0, 1), card(9, 2)]).length, 2, 'any briscola');
  assert.equal(ok(st([['x', card(0, 0)]]), [card(9, 2), card(8, 3)]).length, 2);
  assert.deepEqual(ok(st([['x', card(7, 0)]]), [card(9, 0), card(3, 0)], { beat: 1, ace: 1 }), [card(9, 0)], 'the option to beat');
  assert.deepEqual(ok(st([], { x: 1 }), [card(4, 1), card(9, 0)], { beat: 0, ace: 2 }), [card(4, 1)], 'the option to lead briscole');
  assert.equal(ok(st([]), [card(0, 1), card(9, 0)], { beat: 0, ace: 0 }).length, 2);
});
test('tricks pay a third, the bestia pays the pot into the next hand', () => {
  const s = table(3, { ante: 1 }); G.start(s); knockAll(s);
  const [a, b, c] = rig(s, [[card(0, 1), card(2, 1), card(9, 1)], [card(3, 0), card(4, 0), card(5, 0)], [card(3, 2), card(4, 2), card(5, 2)]], 1);
  assert.equal(G.play(s, 1, a), null, 'the ace first'); playCards(s, [card(0, 1), card(3, 0), card(3, 2), card(2, 1), card(4, 0), card(4, 2), card(9, 1), card(5, 0), card(5, 2)]);
  const st = s.table.st; assert.equal(st.ph, 'over'); assert.deepEqual(st.res.bestia, [b, c]); assert.equal(st.res.won[a], 9); assert.equal(st.res.carry, 18);
  assert.deepEqual([s.table.score[a], s.table.score[b], s.table.score[c]], [6, -12, -12]); assert.equal(total(s) + st.res.carry, 0);
  G.start(s); assert.equal(s.table.st.pot, 27);
});
test('a limit on what a bestia pays, and the forced hand', () => {
  const s = table(3, { stake: 30, cap: 30, ante: 1, force: 1 }); G.start(s); knockAll(s);
  rig(s, [[card(0, 1), card(2, 1), card(9, 1)], [card(3, 0), card(4, 0), card(5, 0)], [card(3, 2), card(4, 2), card(5, 2)]], 1);
  while (s.table.st.ph === 'play') assert.ok(G.auto(s));
  assert.deepEqual(Object.values(s.table.st.res.pays), [30, 30]);
  const t = table(3, { force: 1 }); G.start(t); knockAll(t);
  rig(t, [[card(0, 1), card(3, 0), card(3, 2)], [card(2, 1), card(4, 0), card(4, 2)], [card(9, 1), card(5, 0), card(5, 2)]], 1);
  while (t.table.st.ph === 'play') assert.ok(G.auto(t));
  if (!t.table.st.res.bestia.length) { G.start(t); assert.equal(t.table.st.forced, 1); assert.equal(G.decide(t, null, G.turn(t)), null); assert.ok(!G.moves(t).some(m => m[1] === null)); }
});
test('undo takes a move back', () => {
  const s = table(3); G.start(s); assert.equal(C.canUndo(s), false); const p = G.turn(s); G.decide(s, null, p); assert.ok(C.undo(s)); assert.equal(G.turn(s), p); assert.equal(G.handOf(s, p).length, 3);
});
test('simple players finish many games, every move is a legal one, chips add up', () => {
  for (let g = 0; g < 300; g++) {
    const n = 3 + (g % 14), s = table(n, { ante: g % 2, change: [2, 3, 1, 0][g % 4], price: g % 9 ? 1 : 0, buy: g % 8 ? 1 : 0, beat: g % 5 ? 0 : 1, ace: g % 3, force: g % 4 ? 0 : 1, cap: g % 6 ? 0 : 30 });
    for (let r = 0; r < 6; r++) {
      assert.ok(G.start(s), 'deal');
      for (let k = 0; k < 200 && s.table.st.ph !== 'over'; k++) {
        const list = G.moves(s); assert.ok(list.length);
        if (k % 2) assert.ok(G.auto(s)); else { const [what, arg] = C.oneOf(list); assert.ok(G[what](s, arg, G.turn(s)), `${what} ${JSON.stringify(arg)}`); }
      }
      assert.equal(s.table.st.ph, 'over'); assert.equal(total(s) + s.table.st.res.carry, 0);
    }
    assert.ok(JSON.stringify(s.table).length < 60000);
  }
});
