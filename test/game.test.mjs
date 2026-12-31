import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../docs/flip7/game.js';
const e = (c, m = [], x = {}) => ({ ...G.emptyEntry(), c, m, ...x });
const game = (mode, rounds, round = 1, target = 200) => ({ mode, room: { g: 1, round, target }, players: Object.fromEntries(rounds.map((r, i) => ['p' + i, { id: 'p' + i, at: i, g: 1, rounds: r }])) });
test('scoring follows the official order', () => {
  assert.equal(G.score(e([5, 7])), 12);
  assert.equal(G.score(e([5, 7], ['x2', '+4'])), 28);
  assert.equal(G.score(e([], ['+10'])), 10);
  assert.equal(G.score(e([], ['x2'])), 0);
  assert.equal(G.score(e([0, 1, 2, 3, 4, 5, 6])), 36);
  assert.equal(G.score(e([6, 7, 8, 9, 10, 11, 12], G.deck(0).mods)), G.LIMITS[0][1]);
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
  assert.deepEqual(d.rounds, { 1: { c: [3], m: ['x2'], s: 'play', sc: 0, o: null, hit: null } });
  assert.equal(d.name.length, 14);
});
test('every phone picks the same winner of a conflict', () => {
  const a = { rev: 3, by: 'a' }, b = { rev: 3, by: 'b' };
  assert.notEqual(G.newer(a, b), G.newer(b, a));
});
test('codes and grid', () => {
  assert.match(G.newCode(), /^[2-9A-HJKMNP-Z]{6}$/);
  assert.equal(G.cleanCode(' ab-c 2o3x9'), 'ABC23X');
  for (const c of 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') assert.equal(G.cleanCode(c + 'BC234'), c + 'BC234'); // every code of the other games
  for (let n = 1; n <= 8; n++) assert.ok(G.bestGrid(n, 390, 700) <= 2, 'portrait ' + n);
  assert.equal(G.bestGrid(8, 844, 340), 4);
});
test('Vengeance scoring', () => {
  const V = G.VENGEANCE, B = G.BRUTAL;
  assert.equal(G.score(e([13, 11, 8], ['/2', '-6']), V), 10);
  assert.equal(G.score(e([5, 8], ['/2']), V), 6, 'half rounds down');
  assert.equal(G.score(e([3], ['-10']), V), 0);
  assert.equal(G.score(e([3], ['-10']), B), -7);
  assert.equal(G.score(e([0, 9, 10]), V), 0, 'The Zero');
  assert.equal(G.score(e([0, 1, 2, 3, 4, 5, 6]), V), 36, 'The Zero with Flip 7');
  assert.equal(G.score(e([0, 1, 2, 3, 4, 5, 6], ['/2', '-10', '-8']), V), 15, 'floor at zero before the bonus');
  assert.equal(G.score(e([13, 13, 12, 11, 10, 9, 8]), V), G.LIMITS[1][1]);
  assert.equal(G.score(e([9], ['-4'], { s: 'bust' }), V), 0);
  assert.equal(G.score(e([9], ['-4', '/2'], { s: 'bust' }), B), -4);
});
test('Brutal Flip 7 can take 15 from someone else', () => {
  const g = game('live', [{ 1: e([1, 2, 3, 4, 5, 6, 7], [], { hit: 'p1' }) }, { 1: e([9], [], { s: 'stop' }) }, {}]); g.room.v = G.BRUTAL;
  assert.deepEqual(G.seats(g).map(p => G.points(g, p)), [28, -6, 0]);
  g.room.round = 2; assert.equal(G.saved(g, g.players.p1), -6);
  g.players.p0.rounds[1].hit = 'p2'; assert.equal(G.saved(g, g.players.p2), -15);
});
test('games saved before Vengeance still load as the original', () => {
  const g = game('solo', [{ 1: { c: [0, 5], m: ['+4'], s: 'stop', sc: 0, o: null } }], 2);
  assert.equal(G.version(g), G.ORIGINAL); assert.equal(G.saved(g, g.players.p0), 9);
  assert.equal(G.cleanDoc({ id: 'room', rev: 1, by: 'a', g: 1, round: 2, target: 200 }).v, 0);
  const c = x => G.cleanDoc({ id: 'abcdefgh', rev: 1, by: 'a', g: 1, rounds: { 1: { c: x } } }).rounds[1].c;
  assert.deepEqual(c([13, 13, 13, 5, 5]), [13, 13, 5]);
});
