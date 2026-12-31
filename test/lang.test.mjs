import test from 'node:test'; import assert from 'node:assert/strict';
const el = { nodeType: 3, data: '' };
Object.assign(globalThis, { localStorage: { getItem: () => 'it' }, document: { addEventListener() {}, documentElement: {}, body: el, title: 'Poker table' }, MutationObserver: class { observe() {} } });
const { tr, learn } = await import('../docs/shared/lang.js');
for (const g of ['chips', 'poker']) learn((await import(`../docs/${g}/it.js`)).default);
test('phrases, names, numbers and joined parts', () => {
  assert.equal(document.title, 'Tavolo da poker');
  for (const [en, it] of [['Blinds 1 and 2 · virtual cards', 'Bui 1 e 2 · carte virtuali'], [' · bet 1 · leader', ' · puntato 1 · leader'], ['Hand 3 · blinds 2/4 · Flop', 'Mano 3 · bui 2/4 · Flop'], ['Anna · leader', 'Anna · leader'],
    ['Bea pays Anna €0.60', 'Bea dà a Anna €0.60'], ['You asked Leo for 3 chips', 'Hai chiesto 3 fiches a Leo'], ['Anna won 6 chips with three of a kind', 'Anna vince 6 fiches con tris'], [' 100 ', ' 100 '], ['Zorro', 'Zorro']]) assert.equal(tr(en), it);
});
