// Every game has a rule book, whole in both languages.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, existsSync } from 'node:fs';
const root = new URL('../../docs/', import.meta.url), games = readdirSync(new URL('rules/', root)).map(f => f.replace('.js', ''));
test('every game page has its rules', () => {
  const shell = readdirSync(root).filter(d => existsSync(new URL(`${d}/view.js`, root)) && existsSync(new URL(`${d}/index.html`, root)));
  for (const g of [...shell, 'flip7', 'chips', 'sette', 'poker']) assert.ok(games.includes(g), g);
});
for (const g of games) test(g, async () => {
  const { en, it } = (await import(new URL(`rules/${g}.js`, root))).default;
  const shape = r => [r.parts.map(p => p[1].length), r.doubts.map(d => d.length)];
  assert.deepEqual(shape(en), shape(it)); assert.ok(en.doubts.length >= 6);
  for (const r of [en, it]) for (const t of [r.goal, ...r.parts.flat(2), ...r.doubts.flat()]) assert.ok(typeof t === 'string' && t.trim() && !/[<>—]/.test(t), t);
});
