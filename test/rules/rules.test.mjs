// Every game has a rule book, whole in both languages.
import test from 'node:test'; import assert from 'node:assert/strict'; import { IDS } from '../../docs/shared/games.js';
const root = new URL('../../docs/', import.meta.url), books = [...IDS.map(g => `${g}/rules.js`), 'chips/sette-rules.js'];
for (const g of books) test(g, async () => {
  const { en, it } = (await import(new URL(g, root))).default;
  const shape = r => [r.parts.map(p => p[1].length), r.doubts.map(d => d.length)];
  assert.deepEqual(shape(en), shape(it)); assert.ok(en.doubts.length >= 6);
  for (const r of [en, it]) for (const t of [r.goal, ...r.parts.flat(2), ...r.doubts.flat()]) assert.ok(typeof t === 'string' && t.trim() && !/[<>—]/.test(t), t);
});
