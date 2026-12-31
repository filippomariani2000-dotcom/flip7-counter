import test from 'node:test'; import assert from 'node:assert/strict';
import { reason, wildNote, summary } from '../../docs/chips/why.js';
const k = t => 'cdsb'.indexOf(t[0]) * 10 + ({ f: 7, h: 8, k: 9 }[t[1]] ?? +t[1] - 1), deck = t => t.split(' ').map(k);
const round = (bank, hands, done, won) => ({ bank: 'b', wild: 1, cards: { b: deck(bank), ...Object.fromEntries(Object.entries(hands).map(([i, t]) => [i, deck(t)])) }, done, won });

test('win, tie, bust, double and out', () => {
  const r = round('c5', { a: 'c6', t: 's5', x: 'c6 s3', m: 'c7 sf', o: 'c1' }, { b: 'stay', a: 'stay', t: 'stay', x: 'bust', m: 'mezzo', o: 'out' }, { a: 1, t: -1, x: -1, m: 2, b: -1 });
  assert.equal(reason(r, 'a'), "6 beats the bank's 5: wins the bet");
  assert.equal(reason(r, 't'), "5 against the bank's 5: a tie goes to the bank");
  assert.equal(reason(r, 'x'), 'Over 7½: loses the bet at once');
  assert.equal(reason(r, 'm'), '7½ is paid double');
  assert.equal(reason(r, 'o'), 'Out of the round: no chips move');
  assert.equal(reason(r, 'b'), 'The bank stopped at 5');
  assert.deepEqual(summary(r), { id: 'm', text: '7½ is paid double' });
});
test('bank bust, bank 7½, wild king', () => {
  const bust = round('c6 s3', { a: 'c2' }, { b: 'bust', a: 'stay' }, { a: 1, b: -1 });
  assert.equal(reason(bust, 'a'), 'The bank went over 7½: wins the bet');
  const half = round('dk c7', { a: 'c6' }, { b: 'mezzo', a: 'stay' }, { a: -1, b: 1 });
  assert.equal(reason(half, 'b'), 'The bank made 7½: players pay only their normal bet');
  assert.equal(wildNote(half, 'b'), 'The wild king of [coins] counts as ½');
  assert.equal(wildNote(round('dk c5', {}, {}, {}), 'b'), 'The wild king of [coins] counts as 2');
  assert.deepEqual(summary(half), { id: 'b', text: 'The bank made 7½: players pay only their normal bet' });
});
test('old pages never throw', () => {
  assert.equal(reason({}, 'a'), ''); assert.equal(summary({}).text, ''); assert.equal(wildNote({}, 'a'), '');
});
