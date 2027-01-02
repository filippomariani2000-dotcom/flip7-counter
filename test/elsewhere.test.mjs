// The games played elsewhere: the pasted table link, and that their tiles do not look like ours.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ELSEWHERE, tableLink } from '../docs/elsewhere/list.js';
Object.assign(globalThis, { document: { addEventListener() {}, documentElement: {}, title: '' } });
const { GAMES } = await import('../docs/shared/games.js');
test('a Board Game Arena link is taken from what was pasted', () => {
  const t = 'https://boardgamearena.com/table?table=123';
  for (const s of [t, `  ${t}\n`, `Join my table: ${t}`, 'http://boardgamearena.com/table?table=123', 'boardgamearena.com/table?table=123']) assert.equal(tableLink(s), t, s);
  assert.equal(tableLink('https://en.boardgamearena.com/3/agricola?table=5'), 'https://en.boardgamearena.com/3/agricola?table=5');
});
test('anything else is refused', () => {
  for (const s of ['', 'hello', '123456', 'https://example.com/table?table=1', 'https://boardgamearena.com.evil.com/x', 'https://evilboardgamearena.com/x',
    'https://boardgamearena.com@evil.com/x', 'https://evil.com/boardgamearena.com/x', 'javascript:alert(1)', 'https://boardgamearena.com']) assert.equal(tableLink(s), null, s);
});
test('every tile has its own color and an https page', () => {
  const colors = [...Object.entries(GAMES).filter(([id]) => id !== 'flip').map(([, g]) => g.color), ...Object.values(ELSEWHERE).map(g => g.color)];
  assert.equal(new Set(colors).size, colors.length);
  for (const g of Object.values(ELSEWHERE)) assert.ok(g.url.startsWith('https://') && g.name && g.icon);
});
