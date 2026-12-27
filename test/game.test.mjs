import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../docs/game.js';
const e = (c, m = [], x = {}) => ({ ...G.emptyEntry(), c, m, ...x });
const game = (mode, rounds, round = 1, target = 200) => ({ mode, room: { g: 1, round, target }, players: Object.fromEntries(rounds.map((r, i) => ['p' + i, { id: 'p' + i, at: i, g: 1, rounds: r }])) });
test('scoring follows the official order', () => {
  assert.equal(G.score(e([5, 7])), 12);
  assert.equal(G.score(e([5, 7], ['x2', '+4'])), 28);
  assert.equal(G.score(e([], ['+10'])), 10);
  assert.equal(G.score(e([], ['x2'])), 0);
  assert.equal(G.score(e([0, 1, 2, 3, 4, 5, 6])), 36);
  assert.equal(G.score(e([6, 7, 8, 9, 10, 11, 12], G.MODS)), G.MAX_ROUND);
  assert.equal(G.score(e([5, 7], ['+4'], { s: 'bust' })), 0);
  assert.equal(G.score(e([5], [], { o: 44 })), 44);
});
test('round ends when all are done, or at once on Flip 7', () => {
  assert.equal(G.roundOver(game('live', [{ 1: e([1], [], { s: 'stop' }) }, { 1: e([2]) }])), false);
  assert.equal(G.roundOver(game('live', [{ 1: e([1], [], { s: 'stop' }) }, { 1: e([2], [], { s: 'bust' }) }])), true);
  assert.equal(G.roundOver(game('live', [{ 1: e([0, 1, 2, 3, 4, 5, 6]) }, { 1: e([2]) }])), true);
  assert.equal(G.roundOver(game('live', [{ 1: e([1], [], { s: 'stop' }) }, {}])), false);
});
test('winner needs the target and no tie', () => {
  const s = o => e([], [], { o });
  assert.equal(G.winner(game('solo', [{ 1: s(150), 2: s(50) }, { 1: s(100), 2: s(20) }], 3)).id, 'p0');
  assert.equal(G.winner(game('solo', [{ 1: s(150), 2: s(50) }, { 1: s(150), 2: s(50) }], 3)), null);
  assert.equal(G.winner(game('solo', [{ 1: s(150) }, { 1: s(150) }], 2)), null);
  assert.equal(G.winner(game('solo', [{ 1: s(150), 2: s(60) }, { 1: s(150) }], 2)), null);
});
test('saved excludes the current round; a new game starts from zero', () => {
  const g = game('live', [{ 1: e([10], [], { s: 'stop' }), 2: e([4]) }], 2), p = g.players.p0;
  assert.deepEqual([G.saved(g, p), G.live(g, p)], [10, 4]);
  g.room.g = 2; assert.equal(G.total(g, p), 0);
});
test('network data is cleaned', () => {
  assert.equal(G.cleanDoc({ id: '../x', rev: 1, by: 'a', g: 1 }), null);
  const d = G.cleanDoc({ id: 'abcdefgh', rev: 1, by: 'a', g: 1, name: 'x'.repeat(99), rounds: { 1: { c: [3, 3, '<b>', 99], m: ['x2', 'zz'], s: 'zzz', o: 9999 }, __proto__x: {} } });
  assert.deepEqual(d.rounds, { 1: { c: [3], m: ['x2'], s: 'play', sc: 0, o: null } });
  assert.equal(d.name.length, 14);
});
test('every phone picks the same winner of a conflict', () => {
  const a = { rev: 3, by: 'a' }, b = { rev: 3, by: 'b' };
  assert.notEqual(G.newer(a, b), G.newer(b, a));
});
test('codes and grid', () => {
  assert.match(G.newCode(), /^[2-9A-HJKMNP-Z]{6}$/);
  assert.equal(G.cleanCode(' ab-c 2o3x9'), 'ABC23X');
  for (let n = 1; n <= 8; n++) assert.ok(G.bestGrid(n, 390, 700) <= 2, 'portrait ' + n);
  assert.equal(G.bestGrid(8, 844, 340), 4);
});
