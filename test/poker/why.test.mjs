import test from 'node:test'; import assert from 'node:assert/strict';
import { bestFive, compare, explain, sentence } from '../../docs/poker/why.js';
// 'As' ace of spades, 'Th' ten of hearts
const c = t => '23456789TJQKA'.indexOf(t[0]) * 4 + 'shdc'.indexOf(t[1]), d = t => t.split(' ').map(c);
const say = p => explain(p).reasons.map(sentence);
const log = (...e) => e.map(([id, k]) => [id, k, 0, 0]);

test('best five, the important cards first', () => {
  assert.deepEqual(bestFive(d('2s Kh 9d 9c As 3h 4d')), d('9d 9c As Kh 4d'));
  assert.deepEqual(bestFive(d('As 2h 3d 4c 5s Kh Kd')), d('5s 4c 3d 2h As'));
  assert.equal(bestFive(d('2s 2h 2d 7c 7s')).length, 5);
});
test('what decides', () => {
  assert.equal(sentence(compare(d('As Ah Kd Kc 2s'), d('As Ah Kd 3c 2s'))), 'Two pair beats Pair');
  assert.equal(sentence(compare(d('As Ah Kd 4c 2s'), d('As Ah Qd 4c 2s'))), 'Same hand, the higher kicker wins: K');
  assert.equal(sentence(compare(d('As Ah Kd 4c 2s'), d('Qs Qh Kd 4c 2s'))), 'Same hand, the higher cards win: A');
});
test('a fold, also before the flop on the phones', () => {
  const p = { won: { a: 5 }, put: { a: 4, b: 1 }, log: log(['b', 's'], ['a', 'r'], ['b', 'f']), board: [], hands: {} };
  assert.deepEqual(say(p), ['Everybody else folded']); assert.deepEqual(explain(p).winners, ['a']);
  assert.deepEqual(say({ ...p, board: null }), ['Everybody else folded']);
});
test('showdown, tie, folded cards are never read', () => {
  const p = { won: { a: 20 }, put: { a: 10, b: 10 }, log: log(['a', 'r'], ['b', 'c']), board: d('Ks 9d 5c 3h 2s'), hands: { a: d('Kh 9h'), b: d('Kd 4d') } };
  assert.deepEqual(say(p), ['Two pair beats Pair']); assert.equal(explain(p).best.a.length, 5); assert.equal(explain(p).best.b, undefined);
  assert.deepEqual(say({ ...p, won: { a: 10, b: 10 }, hands: { a: d('Ah 7h'), b: d('Ad 7d') } }), ['A tie: the pot is split']);
});
test('side pots, and the uncalled chips are not a win', () => {
  const p = { won: { a: 30, b: 20, c: 25 }, put: { a: 10, b: 20, c: 45 }, log: log(['a', 'r'], ['b', 'c'], ['c', 'r']), board: d('Ks 9d 5c 3h 2s'), hands: { a: d('Kh 9h'), b: d('Kd 4d'), c: d('Ah 7h') } };
  const w = explain(p);
  assert.deepEqual(w.back, { c: 25 }); assert.deepEqual(w.winners, ['a', 'b']);
  assert.deepEqual(say(p), ['Two pair beats Pair', 'Side pots: an all-in player wins only what each other player matched']);
});
test('real cards: the leader chose; old pages never throw', () => {
  const p = { won: { a: 20 }, put: { a: 10, b: 10 }, log: log(['a', 'r'], ['b', 'c']), board: null, hands: {} };
  assert.deepEqual(say(p), ['The leader chose the winner']);
  assert.deepEqual(say({ ...p, won: { a: 10, b: 10 } }), ['The leader chose the winner', 'A tie: the pot is split']);
  assert.deepEqual(say({ won: { a: 1 } }), []); assert.deepEqual(say({}), []); assert.deepEqual(say(undefined), []);
});
