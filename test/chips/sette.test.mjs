import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../docs/chips/game.js';
import * as S from '../../docs/chips/sette.js';
const [A, B, C, D] = ['aaaaaaaa', 'bbbbbbbb', 'cccccccc', 'dddddddd'];
// cards by suit letter and number: 'c7' seven of cups, 'dk' king of coins (wild), 'sf' a figure
const k = t => 'cdsb'.indexOf(t[0]) * 10 + ({ f: 7, h: 8, k: 9 }[t[1]] ?? +t[1] - 1);
const deck = t => t.split(' ').map(k);
function game(n = 3) {
  const s = G.newState('ABCDEF'); s.room = G.roomDoc();
  [A, B, C, D].slice(0, n).forEach((id, i) => G.join(s, id, id[0].toUpperCase(), 'dev', i + 1));
  s.me = A; G.claim(s, 'dev'); G.openRules(s, { chip: 10, start: 20, min: 1, max: 4 }, 'dev'); assert.ok(S.setup(s, { on: 1, wild: 1, clock: 0 })); return s;
}
const all = s => Object.keys(s.players).map(id => G.chips(s, id));
const as = (s, id, f) => { const me = s.me; s.me = id; try { return f(); } finally { s.me = me; } };

test('values, with the wild king', () => {
  const v = t => S.value(deck(t));
  assert.equal(v('c7'), 7); assert.equal(v('c7 sf'), 7.5); assert.equal(v('dk'), 0.5); assert.equal(v('dk c7'), 7.5); assert.equal(v('dk sf'), 7.5);
  assert.equal(v('dk c5'), 7); assert.equal(v('c6 s3'), 9); assert.equal(v('dk c4 s4'), 8.5); assert.equal(S.value(deck('dk c5'), 0), 5.5);
  assert.equal(S.say(0.5), '½'); assert.equal(S.say(7.5), '7½'); assert.equal(S.say(4), '4');
  assert.deepEqual([...S.shuffle()].sort((a, b) => a - b), Array.from({ length: 40 }, (_, i) => i));
});
test('a round: win, lose, tie goes to the bank, chips are conserved', () => {
  const s = game(4); assert.equal(S.bank(s), A);
  assert.ok(S.deal(s, deck('c6 c5 c4 s5 b7')));
  assert.deepEqual(S.table(s).hand.order, [B, C, D]);
  assert.equal(as(s, C, () => S.act(s, 'stay', 2)), null, 'not their turn');
  assert.equal(as(s, B, () => S.act(s, 'stay', 5)), null, 'above the limit');
  assert.ok(as(s, B, () => S.act(s, 'stay', 4))); assert.ok(as(s, C, () => S.act(s, 'stay', 2)));
  assert.ok(as(s, D, () => S.act(s, 'card', 3))); // 4 + 7: bust
  assert.equal(S.table(s).hand.done[D], 'bust'); assert.equal(S.table(s).hand.turn, A);
  assert.ok(S.act(s, 'stay')); assert.equal(S.table(s).hand, null);
  assert.deepEqual(all(s), [20 - 4 + 2 + 3, 24, 18, 17]); assert.equal(G.total(s), 80);
  assert.equal(S.bank(s), A); assert.equal(S.table(s).held, 1); assert.equal(G.money(s, B), 40);
});
test('seven and a half pays double and takes the bank, fewest cards first', () => {
  const s = game(4);
  S.deal(s, deck('c7 c7 sf s6 cf sh ch b7'));       // B 7, C 7, D figure, A 6
  as(s, B, () => S.act(s, 'card', 2));               // 7½ with two cards
  assert.equal(S.table(s).hand.done[B], 'mezzo');
  as(s, C, () => S.act(s, 'card', 1));
  as(s, D, () => { S.act(s, 'card', 3); S.act(s, 'stay'); });
  S.act(s, 'stay');
  assert.equal(S.table(s).past[0].won[B], 4); assert.equal(S.table(s).past[0].won[C], 2); assert.equal(S.table(s).past[0].won[D], -3);
  assert.equal(S.bank(s), B, 'same number of cards: the first after the bank'); assert.equal(S.table(s).held, 0);
  assert.equal(as(s, B, () => S.giveBank(s, C)), null, 'not before a round as bank');
  s.me = B; S.deal(s, deck('c4 c4 c4 c7')); as(s, C, () => S.act(s, 'stay', 1)); as(s, D, () => S.act(s, 'stay', 1)); s.me = A; S.act(s, 'stay', 1); s.me = B; S.act(s, 'stay');
  assert.equal(S.table(s).held, 1); assert.ok(S.giveBank(s, D)); assert.equal(S.bank(s), D); assert.equal(G.total(s), 80);
});
test('three cards lose the bank to two; bank ties seven and a half', () => {
  const s = game(3);
  S.deal(s, deck('c3 c7 c7 s4 sf sh ch'));
  as(s, B, () => { S.act(s, 'card', 1); S.act(s, 'card'); }); as(s, C, () => S.act(s, 'card', 4));
  assert.equal(S.table(s).hand.turn, A); S.act(s, 'card'); // 7 + figure
  const p = S.table(s).past[0]; assert.deepEqual([p.won[B], p.won[C]], [-1, -4]); assert.equal(p.next, C); assert.equal(S.bank(s), C);
});
test('the bank busts and pays; everybody bust means the bank need not play', () => {
  const s = game(3);
  S.deal(s, deck('c2 c7 c5 s6 b3')); as(s, B, () => S.act(s, 'stay', 1)); as(s, C, () => S.act(s, 'card', 2)); assert.equal(S.table(s).hand.turn, A);
  S.act(s, 'card'); assert.deepEqual(all(s), [21, 21, 18]);
  S.deal(s, deck('c7 c7 c5 s6 b3')); as(s, B, () => S.act(s, 'card', 1)); as(s, C, () => S.act(s, 'card', 2));
  assert.equal(S.table(s).hand, null); assert.deepEqual(all(s), [24, 20, 16]);
});
test('hidden cards stay hidden, an empty pack is refilled, undo works', () => {
  const s = game(3); S.deal(s, deck('c2 c3 c4')); const h = () => S.table(s).hand;
  assert.deepEqual(S.visible(h(), B, A), [null]); assert.deepEqual(S.visible(h(), B, B), [k('c2')]); assert.deepEqual(S.visible(h(), A, B), [null]);
  as(s, B, () => S.act(s, 'card', 1)); assert.equal((h()?.cards[B] || S.table(s).past[0].cards[B]).length, 2); assert.ok(S.undo(s)); assert.equal(h().cards[B].length, 1); assert.equal(h().bet[B], undefined);
  s.me = B; assert.equal(S.undo(s), null, 'leader only');
});
test('leaving, sending a bet away, no chips', () => {
  const s = game(3); S.deal(s, deck('c6 c5 c7'));
  as(s, B, () => S.act(s, 'stay', 4)); assert.equal(G.spare(s, B), 16); assert.equal(as(s, B, () => G.send(s, A, 17, 'dev')), null); assert.ok(as(s, B, () => G.send(s, A, 16, 'dev')));
  as(s, C, () => { S.drop(s, C); G.leave(s, 'dev'); }); assert.equal(S.table(s).hand.turn, A); S.act(s, 'stay');
  assert.deepEqual(all(s), [40, 0, 20]); assert.equal(S.blocked(s), 'players'); assert.equal(S.deal(s), null);
  as(s, B, () => G.buy(s, 10, 'dev')); assert.equal(S.blocked(s), '');
  assert.ok(S.giveBank(s, B)); as(s, B, () => G.leave(s, 'dev')); assert.equal(S.bank(s), A);
});
test('the bank leaves during a round: they stand on their cards and the round still ends', () => {
  const late = game(3); S.deal(late, deck('c6 c5 c7')); as(late, B, () => S.act(late, 'stay', 4)); as(late, C, () => S.act(late, 'stay', 2));
  assert.equal(S.table(late).hand.turn, A); S.drop(late, A); G.leave(late, 'dev');
  assert.equal(S.table(late).hand, null, 'in their own turn'); assert.deepEqual(S.table(late).past[0].won, { [B]: -4, [C]: -2, [A]: 6 }); assert.equal(S.bank(late), B);
  const early = game(3); S.deal(early, deck('c6 c5 c4')); S.drop(early, A); G.leave(early, 'dev');
  assert.equal(S.table(early).hand.turn, B, 'before it: the others play on'); as(early, B, () => S.act(early, 'stay', 4)); as(early, C, () => S.act(early, 'stay', 2));
  assert.equal(S.table(early).hand, null); assert.deepEqual(S.table(early).past[0].won, { [B]: 4, [C]: 2, [A]: -6 });
});
test('documents travel safely; a new game keeps the settings and clears the rest', () => {
  const s = game(3); S.deal(s, deck('c6 c5 c7')); as(s, B, () => S.act(s, 'stay', 1)); as(s, C, () => S.act(s, 'stay', 1)); S.act(s, 'stay');
  const copy = JSON.parse(JSON.stringify(s.sette)); assert.deepEqual(S.clean(copy), s.sette);
  assert.equal(S.clean({ ...copy, bal: { [A]: 5 } }), null, 'chips out of nothing'); assert.equal(S.clean({ id: 'room' }), null);
  const pages = S.archive(s); assert.equal(pages.length, 1); assert.deepEqual(S.clean(JSON.parse(JSON.stringify(pages[0]))), pages[0]); assert.equal(S.record(s).length, 1);
  assert.equal(S.recap(s)[0].v, 1);
  G.finish(s); G.again(s); assert.deepEqual(all(s), [20, 20, 20]); assert.ok(S.isOn(s)); assert.equal(S.record(s).length, 0); assert.ok(S.deal(s)); assert.equal(S.table(s).n, 1);
});
test('random rounds with twenty players never lose a chip', () => {
  const s = G.newState('ABCDEF'); s.room = G.roomDoc(); const abc = 'abcdefghijklmnopqrst';
  for (let i = 0; i < 20; i++) G.join(s, abc[i].repeat(8), 'P' + i, 'dev', i + 1);
  s.me = A; G.claim(s, 'dev'); S.setup(s, { on: 1, wild: 1, clock: 0 }); let rounds = 0, passed = 0;
  for (let r = 0; r < 200; r++) {
    if (S.blocked(s) === 'bank') { const rich = S.seats(s).find(p => G.chips(s, p.id) > 0 && p.id !== S.bank(s)); assert.ok(S.giveBank(s, rich.id)); }
    const b = S.bank(s); if (!S.deal(s)) break; rounds++;
    for (let i = 0; i < 400 && S.table(s).hand; i++) { const h = S.table(s).hand, id = h.turn; assert.ok(S.act(s, S.value(h.cards[id]) < 5 ? 'card' : 'stay', S.betRange(s, id).max)); }
    assert.equal(S.table(s).hand, null); assert.equal(G.total(s), 400); if (S.bank(s) !== b) passed++; S.archive(s);
  }
  assert.ok(rounds > 20 && passed > 5); assert.ok(JSON.stringify(s.sette).length < 20000);
});
test('big tables: a pack for every ten, everybody plays, the document still fits through the relays', () => {
  const abc = 'abcdefghijklmnopqrstuvwxyz234567', pid = i => 'player' + abc[i >> 5] + abc[i & 31];
  for (const [n, size] of [[10, 1], [11, 2], [21, 3], [60, 6]]) {
    const s = G.newState('ABCDEF'); s.room = G.roomDoc();
    for (let i = 0; i < n; i++) G.join(s, pid(i), 'P' + i, 'dev', i + 1);
    s.me = pid(0); G.claim(s, 'dev'); S.setup(s, { on: 1, wild: 1, clock: 0 }); let most = 0;
    const check = () => { const json = JSON.stringify(s.sette); most = Math.max(most, json.length); assert.deepEqual(S.clean(JSON.parse(json)), s.sette); };
    for (let r = 0; r < 8; r++) {
      if (S.blocked(s) === 'bank') assert.ok(S.giveBank(s, S.seats(s).find(p => G.chips(s, p.id) > 0 && p.id !== S.bank(s)).id));
      assert.ok(S.deal(s)); const h0 = S.table(s).hand, playing = h0.order.length + 1;
      assert.equal(h0.deck.length + playing, 40 * Math.max(1, Math.ceil(playing / 10))); if (r === 0) assert.equal(h0.deck.length + n, 40 * size);
      assert.equal(Object.keys(h0.cards).length, playing); check();
      for (let i = 0; i < 2000 && S.table(s).hand; i++) { const h = S.table(s).hand, id = h.turn; assert.ok(S.act(s, S.value(h.cards[id]) < 6 ? 'card' : 'stay', S.betRange(s, id).max)); check(); }
      assert.equal(S.table(s).hand, null); assert.equal(G.total(s), 20 * n); S.archive(s);
    }
    assert.equal(S.record(s).length, 8); assert.ok(most < 55000, `${n} players: ${most}`);
    console.log(`sette ${n} players: largest ${most} bytes, ${S.table(s).past.length} past rounds kept, prev ${S.table(s).prev ? 'kept' : 'left out'}`);
  }
});
