import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../../docs/party/core.js';
import * as G from '../../docs/flip/game.js';
const ID = ['', 'a', 'b'].flatMap(e => 'abcdefghijklmnopqrstuvwxyz'.split('').map(c => c.repeat(e ? 7 : 8) + (e && (c === e ? 'z' : e))));
function table(n, v = 0, goal = 200) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, { v, goal });
  for (let i = 0; i < n; i++) C.join(s, ID[i], 'P' + i, 'dev', i + 1); s.me = ID[0]; C.claim(s); return s;
}
/** A round with known cards: they are drawn in this order. Player b is first, a (the dealer) last. */
function deal(n, v, cards, goal) {
  const s = table(n, v, goal), real = crypto.getRandomValues; G.start(s); const st = s.table.st, ids = ID.slice(0, n);
  s.table = { ...s.table, score: {}, st: { ...st, n: 0, ph: 'over', win: null, hist: {}, hands: {}, dealer: ids.at(-1), order: ids, trash: [], deck: [...cards].reverse() } };
  assert.ok(G.start(s)); return s;
}
const a = ID[0], b = ID[1], c = ID[2], is = (s, id) => s.table.st.is[id], hand = (s, id) => s.table.st.hands[id].join(' '), pts = (s, id) => G.points(s.table.st, id), w = s => G.waiting(s.table.st);

test('the packs are complete', () => {
  const o = G.packOf(0), v = G.packOf(1), n = (p, x) => p.filter(y => y === x).length;
  assert.equal(o.length, 94); assert.equal(v.length, 108);
  assert.deepEqual([n(o, '0'), n(o, '1'), n(o, '12'), n(o, 'SC'), n(o, 'X2')], [1, 1, 12, 3, 1]);
  assert.deepEqual([n(v, '0'), n(v, '7'), n(v, 'U7'), n(v, '13'), n(v, 'L13'), n(v, 'SW'), v.filter(x => /^\d|^U7|^L13/.test(x)).length], [1, 6, 1, 12, 1, 2, 92]);
});
test('deal, hit, stay, bust and score', () => {
  const s = deal(3, 0, ['5', '6', '7', '5', 'X2', 'P4', '6']);
  assert.deepEqual([hand(s, b), hand(s, c), hand(s, a), w(s).id], ['5', '6', '7', b]);
  G.hit(s); assert.equal(is(s, b), 'bust'); assert.equal(w(s).id, c);
  G.hit(s); G.hit(s); assert.equal(hand(s, a), '7 P4'); assert.equal(w(s).id, c);
  s.me = b; assert.equal(G.hit(s), null, 'not their turn'); s.me = a;
  G.stay(s); G.stay(s); const st = s.table.st;
  assert.equal(st.ph, 'over'); assert.deepEqual(s.table.score, { [c]: 12, [a]: 11 }); assert.deepEqual(st.hist[b], [0]);
  G.start(s); assert.equal(s.table.st.dealer, b); assert.equal(s.table.st.order[0], c);
});
test('undo puts the card back on top of the pack', () => {
  const s = deal(3, 0, ['5', '6', '7', '5', '9', '8']); G.hit(s); assert.equal(is(s, b), 'bust');
  C.undo(s); assert.equal(is(s, b), 'in'); G.stay(s); G.hit(s); assert.equal(hand(s, c), '6 5');
});
test('second chance saves once, a second one is given away', () => {
  const s = deal(3, 0, ['SC', '6', '7', 'SC', '8', '1', '6', '6', '3', '4', '6']);
  assert.equal(hand(s, b), 'SC'); assert.ok(G.canStay(s.table.st, b)); G.hit(s);
  assert.equal(w(s).k, 'use'); assert.deepEqual(G.options(s.table.st, w(s)), [c, a]); G.use(s, c); assert.equal(hand(s, c), '6 SC');
  G.hit(s); G.hit(s); G.hit(s); assert.equal(hand(s, b), 'SC 6'); G.hit(s); assert.equal(hand(s, c), '6 8'); assert.equal(is(s, c), 'in'); assert.equal(w(s).id, a);
});
test('freeze banks the points, and the last player must take it', () => {
  const s = deal(3, 0, ['5', '6', '7', 'FZ', '9', 'FZ']); G.hit(s); assert.equal(G.use(s, 'nobody'), null); G.use(s, c);
  assert.equal(is(s, c), 'ice'); assert.equal(w(s).id, a); G.stay(s); G.hit(s); assert.equal(w(s).id, b); G.hit(s);
  assert.equal(s.table.st.ph, 'over'); assert.deepEqual(s.table.score, { [b]: 14, [c]: 6, [a]: 7 });
});
test('flip three: actions wait until the end, bust drops them', () => {
  let s = deal(3, 0, ['5', '6', '7', 'F3', 'FZ', 'P2', '9']); G.hit(s); G.use(s, c); assert.deepEqual([w(s).k, w(s).id, w(s).n], ['flip', c, 3]);
  G.flip(s); assert.equal(w(s).k, 'flip'); G.flip(s); G.flip(s); assert.deepEqual([w(s).k, w(s).id, w(s).c], ['use', c, 'FZ']); assert.equal(hand(s, c), '6 P2 9');
  G.use(s, c); assert.equal(w(s).id, a);
  s = deal(3, 0, ['5', '6', '7', 'F3', 'FZ', '6', '9']); G.hit(s); G.use(s, c); G.flip(s); G.flip(s); assert.equal(is(s, c), 'bust'); assert.equal(w(s).k, 'turn'); assert.equal(w(s).id, a);
  s = deal(3, 0, ['F3', '6', '7', '8', '9', '1', '2']); assert.equal(w(s).k, 'use'); G.use(s, a); for (let i = 0; i < 3; i++) G.flip(s);
  assert.deepEqual([hand(s, c), hand(s, a), hand(s, b)], ['9', '6 7 8 1', '']); assert.equal(w(s).id, b); assert.equal(G.stay(s), null, 'no cards, no stay');
});
test('seven numbers end the round with 15 more, even in the middle of a flip three', () => {
  const s = deal(3, 0, ['1', '6', '7', '2', '8', '9', '3', '9', '10', '4', '10', '11', 'F3', '1', '2', '5', '0', 'X2']);
  for (let i = 0; i < 10; i++) if (w(s).k === 'turn') G.hit(s);
  G.use(s, b); G.flip(s); assert.equal(is(s, b), 'bust');
  const z = deal(2, 0, ['1', '12', '2', '12', '3', '4', '5', 'F3', '6', '7', '8']); G.hit(z); G.hit(z); for (let i = 0; i < 4; i++) G.hit(z);
  assert.equal(z.table.st.flip, null); G.flip(z); G.flip(z); assert.equal(z.table.st.flip, b); assert.equal(z.table.score[b], 28 + 15); assert.equal(z.table.st.ph, 'over');
});
test('the pack is made again from the cards laid aside', () => {
  const s = deal(2, 0, ['1', '2', '3']); s.table.st.trash = ['11']; G.hit(s); G.hit(s); assert.equal(hand(s, a), '2 11'); assert.equal(s.table.st.trash.length, 0);
});
test('200 points win, a tie plays on', () => {
  const s = deal(2, 0, ['5', '6']); s.table.score = { [a]: 194, [b]: 195 }; G.stay(s); G.stay(s); assert.equal(s.table.st.win, null); assert.ok(G.start(s));
  const z = deal(2, 0, ['5', '6']); z.table.score = { [a]: 195, [b]: 195 }; G.stay(z); G.stay(z); assert.equal(z.table.st.win, a); assert.equal(G.start(z), null); C.undo(z); assert.equal(z.table.st.win, null);
});
test('Vengeance: zero, unlucky 7, lucky 13', () => {
  const s = deal(3, 1, ['0', '7', '13', '5', 'U7', 'L13', '6', '7', '13']);
  assert.equal(G.stay(s), null, 'the zero keeps you in'); G.hit(s); assert.equal(pts(s, b), 0);
  G.hit(s); assert.equal(hand(s, c), 'U7'); assert.equal(is(s, c), 'in'); G.hit(s); assert.equal(hand(s, a), '13 L13'); assert.equal(pts(s, a), 26);
  G.hit(s); G.hit(s); assert.equal(is(s, c), 'bust'); G.hit(s); assert.equal(is(s, a), 'bust', 'a third 13');
  const z = deal(2, 1, ['13', '1', '13']); G.hit(z); assert.equal(is(z, b), 'bust', 'two ordinary 13');
});
test('Vengeance: minus cards go to anyone who has not bust, stayed players too', () => {
  const s = deal(3, 1, ['9', '10', '3', 'M10', 'H2', 'M4']); G.stay(s); G.hit(s); assert.deepEqual(G.options(s.table.st, w(s)), [b, c, a]); G.use(s, b); assert.equal(pts(s, b), 0);
  G.hit(s); G.use(s, c); assert.equal(pts(s, c), 5); G.hit(s); G.use(s, c); assert.equal(pts(s, c), 1);
});
test('Vengeance: just one more, then stay; its action still counts', () => {
  const s = deal(3, 1, ['9', '10', '3', 'J1', 'DI']); G.hit(s); G.use(s, c); assert.equal(w(s).id, c); G.flip(s);
  assert.deepEqual([w(s).k, w(s).c, w(s).id], ['use', 'DI', c]); G.use(s, `${a}.3`); assert.equal(hand(s, a), ''); assert.equal(is(s, c), 'stay'); assert.equal(w(s).id, a);
});
test('Vengeance: flip four keeps its actions for the end; unlucky 7 clears at once', () => {
  const s = deal(3, 1, ['9', '10', '3', 'F4', 'M2', 'ST', 'U7', '12']); G.hit(s); G.use(s, c); for (let i = 0; i < 4; i++) G.flip(s);
  assert.equal(hand(s, c), 'U7 12'); assert.deepEqual([w(s).k, w(s).c], ['use', 'ST']);
  G.use(s, b); assert.deepEqual([w(s).k, w(s).id], ['take', b]); assert.ok(!G.options(s.table.st, w(s)).includes(`${b}.9`)); G.use(s, `${c}.12`); assert.equal(hand(s, b), '9 12'); assert.equal(hand(s, c), 'U7');
});
test('Vengeance: a swap can bust both, a steal can bust the thief or make seven', () => {
  const s = deal(3, 1, ['10', '10', '1', '11', '11', '2', 'SW']); G.hit(s); G.hit(s); G.hit(s); G.hit(s);
  assert.equal(G.use(s, `${b}.10 ${b}.11`), null); G.use(s, `${b}.10 ${c}.11`); assert.deepEqual([is(s, b), is(s, c), is(s, a)], ['bust', 'bust', 'in']);
  const z = deal(3, 1, ['ST', '13', '12', '13']); assert.equal(hand(z, b), ''); // nothing to steal yet: laid aside
  const q = deal(3, 1, ['13', '13', 'ST']); assert.deepEqual(G.options(q.table.st, w(q)), [b, c, a]); G.use(q, b); assert.equal(is(q, b), 'bust', 'only one card to take');
  const y = deal(2, 1, ['1', '7', '2', '8', '3', '9', '4', '10', '5', '11', '6', '12', 'ST']); for (let i = 0; i < 11; i++) if (w(y)?.k === 'turn') G.hit(y);
  G.use(y, b); G.use(y, `${a}.12`); assert.equal(y.table.st.flip, b); assert.equal(y.table.score[b], 33 + 15);
});
test('Brutal Mode: below zero, minus cards for busted players, the bonus as a weapon', () => {
  const s = deal(2, 2, ['5', '6', '5', 'M10']); G.hit(s); G.hit(s); assert.deepEqual(G.options(s.table.st, w(s)), [b, a]); G.use(s, b); assert.equal(pts(s, b), -10); G.stay(s); assert.equal(s.table.score[b], -10);
  const z = deal(2, 2, ['1', '12', '2', '3', '4', '5', '6', '7']); G.hit(z); G.stay(z); for (let i = 0; i < 5; i++) if (w(z).k === 'turn') G.hit(z);
  assert.equal(w(z).k, 'bonus'); G.use(z, a); assert.deepEqual(z.table.score, { [b]: 28, [a]: -3 });
});
test('a player who leaves does not block the table', () => {
  const s = deal(3, 0, ['5', '6', '7', 'F3', '9', '8', '1']); s.players[c].left = 1; G.hit(s); G.use(s, c); assert.ok(G.drop(s)); assert.equal(is(s, c), 'stay'); assert.equal(w(s).id, a);
});
test('hundreds of whole games: no card is lost, everything ends, documents stay small', () => {
  let big = 0, rounds = 0, brutalLow = 0;
  for (let g = 0; g < 48; g++) {
    const v = g % 3, n = [2, 3, 5, 9, 18, 20, 40, 60][(g + Math.floor(g / 24)) % 8], s = table(n, v); let guard = 6000;
    while (!s.table.st?.win && guard--) {
      const st = s.table.st, q = G.waiting(st); let d;
      if (!q) { d = G.start(s); rounds++; } else if (q.k === 'turn') d = G.canStay(st, q.id) && G.points(st, q.id) > 15 + C.rand(20) ? G.stay(s) : G.hit(s); else if (q.k === 'flip') d = G.flip(s);
      else if (q.c === 'SW') { const all = G.loose(st), x = C.oneOf(all), y = C.oneOf(all.filter(e => e.slice(0, 8) !== x.slice(0, 8))); d = G.use(s, `${x} ${y}`); } else d = G.use(s, C.oneOf(G.options(st, q)));
      assert.ok(d, 'there is always a move');
      if (C.rand(25) === 0) { const x = JSON.stringify(s.table.st.deck); C.undo(s); assert.ok(x); }
      const t = s.table.st; if (!t) continue;
      const all = [...t.deck, ...t.trash, ...Object.values(t.hands).flat(), ...t.q.flatMap(e => (e.k === 'use' ? [e.c] : e.held || []))].sort().join();
      assert.equal(all, Array.from({ length: t.packs }, () => G.packOf(v)).flat().sort().join(), 'all cards are there');
      if (Object.values(s.table.score).some(x => x < 0)) { assert.equal(v, 2); brutalLow++; }
      if (guard % 40 === 0) { const j = JSON.stringify(s.table); big = Math.max(big, j.length); assert.deepEqual(C.clean(JSON.parse(j), G.OPTS).st, s.table.st, 'survives the trip to another phone'); }
    }
    assert.ok(guard > 0, 'the game ends');
  }
  assert.ok(brutalLow > 0); assert.ok(big < 55000, 'size ' + big); console.log({ big, rounds });
});
