// What all bots share: seats, the leader, undo, moving to another game.
import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } }, document: { addEventListener() {}, documentElement: {} } });
const C = await import('../../docs/party/core.js'), B = await import('../../docs/shared/bots.js'), G = await import('../../docs/briscola/game.js'), { bot } = await import('../../docs/briscola/bot.js');
function table(...levels) { const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, {}); C.join(s, 'aaaaaaaa', 'Anna', 'dev', 1000); C.claim(s); for (const l of levels) assert.ok(C.addBot(s, l)); return s; }
test('a bot sits like a player, never leads, and goes through the network whole', () => {
  const s = table(1, 2, 2), ps = C.seats(s); assert.deepEqual(ps.map(B.level), [0, 1, 2, 2]); assert.equal(new Set(ps.map(p => p.name)).size, 4);
  const b = ps[1]; assert.deepEqual(C.clean(structuredClone(b), G.OPTS), b); assert.equal(C.nominate(s, b.id), null);
  C.leave(s, 'dev'); assert.equal(C.successor(s), null); assert.equal(C.isLeader(s), false);
  s.players.aaaaaaaa.left = 0; assert.ok(C.setBot(s, b.id, 2)); assert.equal(C.isBot(s, b.id), 2); assert.ok(C.dropBot(s, b.id)); assert.equal(C.seats(s).length, 3); assert.equal(C.dropBot(s, 'aaaaaaaa'), null);
  assert.equal(new Set(Array.from({ length: 45 }, () => C.addBot(s, 1).name)).size, 45);
});
test('undo goes back to the last move of a person, never past the deal', () => {
  for (let k = 0; k < 20; k++) {
    const s = table(1, 2, 1); G.start(s); while (G.turn(s) !== s.me) assert.ok(C.botStep(s, bot)); assert.equal(C.botStep(s, bot), null, 'bots wait for people');
    assert.equal(C.canUndo(s), false, 'the deal stays'); const before = structuredClone(s.table.st); assert.ok(G.play(s, 0)); while (C.botStep(s, bot));
    assert.equal(G.turn(s), s.me); assert.ok(C.canUndo(s)); C.undo(s); assert.deepEqual(s.table.st, before); assert.equal(s.auto, undefined);
  }
});
test('bots come along to another game', () => {
  const s = table(1, 2); B.carry('ABC234', C.seats(s)); const to = table(); C.addBot(to, 1, 'old');
  C.bringBots(to, B.carried('ABC234')); const list = x => C.seats(x).filter(B.level).map(p => [p.name, B.level(p)]); assert.deepEqual(list(to), list(s)); assert.deepEqual(C.bringBots(to, B.carried('ABC234')), []); assert.deepEqual(B.carried('XXXXXX'), []);
});
