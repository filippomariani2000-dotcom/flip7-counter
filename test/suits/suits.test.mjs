// Suits show as symbols: no text on screen may name one.
import test from 'node:test'; import assert from 'node:assert/strict'; import { IDS } from '../../docs/shared/games.js';
import { bare, italian, suitWords } from '../../docs/shared/suits.js';
test('cards as text and as words', () => {
  assert.equal(italian(16), '7[coins]'); assert.equal(italian(19), 'R[coins]'); assert.equal(italian(0), '1[cups]'); assert.equal(italian(38), 'C[clubs]');
  assert.equal(suitWords('Il R[coins] e 7[cups]', 'it'), 'Il re di denari e 7 di coppe'); assert.equal(suitWords('most [coins]', 'en'), 'most coins'); assert.equal(bare('7[coins]'), '');
});
test('the rules pages name a suit only right beside its symbol', async () => {
  const it = /\b(picche|cuori|quadri|fiori|coppe|denari|spade|bastoni)\b/, en = /\b(spades|hearts|diamonds|clubs|cups|coins|swords)\b/;
  // In Malga and Sky Marvels coins are money and flowers are flowers, not suits.
  for (const f of [...IDS.filter(g => !['malga', 'sky', 'ripalta'].includes(g)).map(g => `${g}/rules.js`), 'chips/sette-rules.js']) {
    const r = (await import(`../../docs/${f}`)).default;
    for (const [l, no] of [['it', it], ['en', en]]) for (const t of [r[l].goal, ...r[l].parts.flat(2), ...r[l].doubts.flat()]) assert.ok(!no.test(t.replace(/\[(\w+)\] \w+/g, '').replace(/\[\w+\]( \((king of coins|re di denari)\))?/g, '')), `${f}: ${t}`);
  }
});
