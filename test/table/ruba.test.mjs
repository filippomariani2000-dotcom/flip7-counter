import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/ruba/game.js'), S = await import('../../docs/scopa/game.js'), T = await import('../../docs/table/common.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567abcdefghij'[i] + (i < 26 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < Math.min(n, C.MAX_PLAYERS); i++) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i));
  s.me = id(0); C.claim(s); return s;
}
const as = (s, who, f) => { const me = s.me; s.me = who; const r = f(); s.me = me; return r; };
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.deepEqual(C.clean(d, G.OPTS), d); };
const c = (r, u) => u * 10 + r - 1;
function fixed(hands, tableCards, { piles = [], opts = {} } = {}) {
  const s = table(hands.length, opts); assert.ok(G.start(s)); const st = s.table.st, order = hands.map((_, i) => id(i));
  Object.assign(st, { order, i: 0, table: [...tableCards], deck: T.seal(s, []), left: 0, piles: Object.fromEntries(order.map((p, i) => [p, [...(piles[i] || [])]])) });
  order.forEach((p, i) => { st.hands[p] = T.seal(s, hands[i]); }); return s;
}
const all = s => { const st = s.table.st; return [...st.table, ...Object.values(st.piles).flat(), ...st.order.flatMap(p => T.open(s, st.hands[p])), ...T.open(s, st.deck)]; };
function whole(s, packs) { const list = all(s), seen = Array(40).fill(0); for (const k of list) seen[k]++; assert.equal(list.length, 40 * packs); assert.ok(seen.every(v => v === packs)); }
function play(s, packs) {
  let guard = 2000;
  while (s.table.st.ph === 'play') { assert.ok(guard--, 'the round ends'); whole(s, packs); assert.ok(T.open(s, s.table.st.hands[G.turn(s)]).length, 'the turn has cards'); assert.ok(G.auto(s)); }
}

test('only one equal card is taken; with more the player chooses, the seven of coins first', () => {
  const s = fixed([[c(7, 0), c(2, 0)], [c(9, 0), c(9, 1)]], [c(7, 2), c(3, 0), c(7, 1)]);
  assert.deepEqual(G.ways(s, 0), [{ take: [2] }, { take: [0] }]); assert.equal(G.play(s, 0), null, 'a choice is needed');
  assert.ok(G.play(s, 0, 1)); const st = s.table.st; assert.deepEqual(st.piles[id(0)], [c(7, 2), c(7, 0)]); assert.deepEqual(st.table, [c(3, 0), c(7, 1)]);
  const one = fixed([[c(5, 0)], [c(9, 0)]], [c(5, 1), c(3, 0)]); assert.equal(G.ways(one, 0).length, 1); assert.ok(G.play(one, 0));
  const both = fixed([[c(5, 0)], [c(9, 0)]], [c(5, 1), c(5, 2)], { piles: [[], [c(5, 3)]] }); assert.equal(G.ways(both, 0).length, 3, 'either card or the pile');
});
test('the seven and the king of coins are worth a point each, set separately', () => {
  for (const [opts, a, b] of [[{}, 2, 1], [{ seven: 0 }, 1, 1], [{ king: 0 }, 2, 0], [{ seven: 0, king: 0 }, 1, 0]]) {
    const s = fixed([[c(2, 0)], [c(3, 0)]], [c(2, 1), c(3, 1)], { opts, piles: [[c(7, 1), c(4, 0), c(4, 1)], [c(10, 1)]] }); G.play(s, 0); G.play(s, 0);
    assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.score[id(0)] || 0, a); assert.equal(s.table.score[id(1)] || 0, b); assert.deepEqual(s.table.st.best, a > b ? [id(0)] : [id(0), id(1)]);
  }
  const s = fixed([[c(2, 0)], [c(3, 0)]], [], { piles: [[], [c(7, 1), c(10, 1), c(2, 1)]] }); G.play(s, 0); G.play(s, 0); assert.equal(s.table.score[id(0)], 3, 'the points go with a stolen pile');
});
test('a matching top card steals the whole pile; the player chooses', () => {
  const s = fixed([[c(5, 0), c(2, 0)], [c(9, 0)], [c(9, 1)]], [c(5, 1)], { piles: [[c(1, 0)], [c(8, 0), c(5, 2)], [c(5, 3)]] });
  assert.deepEqual(G.ways(s, 0), [{ take: [0] }, { from: id(1) }, { from: id(2) }]); assert.equal(G.play(s, 0), null);
  assert.ok(G.play(s, 0, 1)); const st = s.table.st; assert.deepEqual(st.piles[id(0)], [c(1, 0), c(8, 0), c(5, 2), c(5, 0)]); assert.deepEqual(st.piles[id(1)], []); assert.equal(st.table.length, 1); assert.equal(st.ev.n, 2);
});
test('nothing to take: the card stays; sums only with the option', () => {
  const off = fixed([[c(7, 0)], [c(9, 0)]], [c(3, 0), c(4, 0)]); assert.deepEqual(G.ways(off, 0), []); G.play(off, 0); assert.equal(off.table.st.table.length, 3);
  const on = fixed([[c(7, 0)], [c(9, 0)]], [c(3, 0), c(4, 0)], { opts: { sums: 1 } }); assert.equal(G.ways(on, 0).length, 1); G.play(on, 0); assert.equal(on.table.st.piles[id(0)].length, 3);
});
test('the leftovers go to whoever took last, most cards wins a point, a tie gives each one', () => {
  const s = fixed([[c(5, 0)], [c(9, 0)]], [c(5, 1), c(2, 0)]); G.play(s, 0); G.play(s, 0);
  const st = s.table.st; assert.equal(st.ph, 'over'); assert.equal(st.piles[id(0)].length, 4); assert.equal(st.piles[id(0)].at(-1), c(5, 0), 'the top stays'); assert.deepEqual(s.table.score, { [id(0)]: 1 });
  const t = fixed([[c(5, 0)], [c(9, 0)]], [c(5, 1), c(9, 1)], { opts: { goal: 1 } }); G.play(t, 0); G.play(t, 0);
  assert.deepEqual(t.table.score, { [id(0)]: 1, [id(1)]: 1 }); assert.equal(t.table.st.win, undefined, 'a tie for the lead plays on');
});
test('whole games for 2 to 12 players', () => {
  let games = 0;
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 11; k++, games++) {
    const s = table(n, { goal: k % 3 === 0 ? 1 : 3, sums: k % 2 }), packs = Math.ceil(n / 6);
    let rounds = 0; do { assert.ok(G.start(s)); play(s, packs); whole(s, packs); wire(s); assert.ok(rounds++ < 200); } while (!s.table.st.win);
    assert.equal(s.table.st.win.length, 1); assert.ok(s.table.score[s.table.st.win[0]] >= s.table.opts.goal);
  }
  assert.ok(games > 100);
});
test('forty players (dealt directly, the shell seats fewer)', () => {
  const s = table(20); G.start(s); const st = s.table.st, order = Array.from({ length: 40 }, (_, i) => id(i)), deck = T.pack40(7), mid = deck.splice(0, 4);
  Object.assign(st, { order, i: 0, hands: {}, table: mid, piles: Object.fromEntries(order.map(p => [p, []])) }); S.deal(s, st, deck);
  play(s, 7); whole(s, 7); wire(s);
});
test('undo restores exactly; somebody leaving does not block', () => {
  const s = table(4); G.start(s); const gone = G.turn(s) === id(0) ? id(1) : G.turn(s); as(s, gone, () => C.leave(s, 'x'));
  while (s.table.st.ph === 'play') { const before = structuredClone({ st: s.table.st, score: s.table.score, log: s.table.log }); G.auto(s); C.undo(s); assert.deepEqual({ st: s.table.st, score: s.table.score, log: s.table.log }, before); G.auto(s); }
  assert.ok(JSON.stringify(s.table.past).length <= 24000 && s.table.past.length >= 9);
});
