// Bots at 7 e 1/2 with cards on the phones: whole evenings of bots, honesty, and the normal one against the easy one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { seeded } from './lib.mjs';
const G = await import('../../docs/chips/game.js'), S = await import('../../docs/chips/sette.js'), B = await import('../../docs/shared/bots.js'), { bot, chores, add, worth } = await import('../../docs/chips/bot.js');
const ids = Array.from({ length: 30 }, (_, i) => 'botseat' + 'abcdefghijklmnopqrstuvwxyz2345'[i]), ME = 'aaaaaaaa';
function table(levels, { wild = 1, max = 4 } = {}) {
  const s = G.newState('ABC234'); s.room = G.roomDoc(); G.join(s, ME, 'Anna', 'dev', 1); G.claim(s, 'dev'); G.openRules(s, { ...G.DEFAULTS, max }, 'dev'); assert.ok(S.setup(s, { on: 1, wild, clock: 0 }));
  levels.forEach((l, i) => assert.ok(G.addBot(s, ids[i], l))); return s;
}
const level = (s, id) => B.level(s.players[id]), paid = s => G.active(s).reduce((n, p) => n + G.rules(s).start + G.bought(s, p.id), 0);
/** One round to the end. The person buys when needed, bets the least and stays. */
function round(s, seen = () => {}) {
  for (let i = 0; i < 200; i++) { let did = null; for (const p of G.bots(s)) did ||= chores(s, p.id); if (!did) break; }
  while (G.chips(s, ME) <= 0) assert.ok(G.buy(s, 20, 'dev'));
  const n = S.table(s).n, b = S.bank(s); assert.ok(level(s, b) ? S.auto(s, () => bot(s, b, level(s, b))) : S.deal(s), 'no deal');
  for (let i = 0; S.table(s).hand; i++) {
    assert.ok(i < 2000, 'endless'); const id = S.table(s).hand.turn; seen(s, id);
    assert.ok(level(s, id) ? S.auto(s, () => bot(s, id, level(s, id))) : S.act(s, 'stay', S.betRange(s, id).min), 'refused');
  }
  assert.equal(S.table(s).n, n + 1);
}
test('the worth of a hand is the one of the game', () => seeded(5, () => {
  for (const wild of [0, 1]) for (let i = 0; i < 20000; i++) { const cs = S.shuffle(i % 3 ? 1 : 3).slice(0, 1 + i % 6), h = cs.reduce((a, c) => add(a, c, wild), [0, 0]), v = S.value(cs, wild); assert.ok(worth(h) === v || (v > 7.5 && worth(h) > 7.5), `${cs} ${wild}`); }
}));
test('rounds of 2 to 9 players and a big table end, and no chip is lost', () => seeded(7, () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 25]) for (const mix of [() => 1, () => 2, i => 1 + i % 2]) for (const wild of [0, 1]) {
    const s = table(Array.from({ length: n - 1 }, (_, i) => mix(i)), { wild, max: n % 2 ? 4 : 20 });
    for (let k = 0; k < (n > 9 ? 5 : 25); k++) { round(s); assert.equal(G.total(s), paid(s)); assert.equal(Object.values(s.sette.bal).reduce((a, b) => a + b, 0), 0); }
    assert.equal(G.leader(s), ME);
  }
}));
test('a bot decides the same whatever lies face down', () => {
  const spots = []; seeded(11, () => { for (const lv of [1, 2]) for (let k = 0; k < 20; k++) { const s = table(Array(2 + k % 7).fill(lv)); for (let r = 0; r < 4; r++) round(s, (_, id) => { if (level(s, id)) spots.push([structuredClone(s), id, lv]); }); } });
  assert.ok(spots.length > 500 && spots.some(([s, id]) => s.sette.hand.bank === id));
  spots.forEach(([a, id, lv], i) => {
    const b = structuredClone(a), h = b.sette.hand, down = []; // every first card this seat can't see goes back to the deck, which is shuffled
    for (const x in h.cards) if (S.visible(h, x, id)[0] === null) down.push(x);
    const pool = [...h.deck, ...down.map(x => h.cards[x][0])]; for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    for (const x of down) h.cards[x][0] = pool.pop(); h.deck = pool;
    const act = s => { const n = s.sette.hand.cards[id].length; seeded(1000 + i, () => bot(s, id, lv)); const t = s.sette, q = t.hand || t.past[0]; return [q.bet[id], q.cards[id].length - n]; }; assert.deepEqual(act(a), act(b));
  });
});
test('seats, chores and undo', () => {
  const s = table([1, 2]), [x, y] = ids; assert.equal(G.nominate(s, x, 'dev'), null); for (const p of G.bots(s)) assert.deepEqual(G.clean(structuredClone(p)), p);
  assert.ok(G.setBot(s, x, 2)); assert.equal(level(s, x), 2);
  assert.ok(G.send(s, x, 5, 'dev')); assert.ok(G.ask(s, x, 4, 'dev')); assert.ok(chores(s, x)); assert.equal(G.chips(s, ME), 19); assert.equal(G.asked(s, ME, x), 0);
  assert.ok(G.send(s, y, 3, 'dev')); assert.ok(G.asBot(s, y, d => G.send(s, x, 20, d))); assert.ok(G.ask(s, y, 4, 'dev')); assert.ok(chores(s, y)); assert.equal(G.asked(s, ME, y), 0); assert.equal(G.chips(s, y), 3, 'it says no when it has little'); assert.equal(chores(s, y), null);
  // the person is not the bank: after a move of theirs the bots finish the round and deal the next one, and undo still goes back to it
  assert.ok(S.giveBank(s, x)); assert.ok(S.deal(s, [0, 1, 7, ...S.shuffle()].slice(0, 30)));
  const bots = () => { for (let i = 0; i < 50 && S.table(s).n < 2; i++) { const t = S.table(s), id = t.hand ? t.hand.turn : S.bank(s); if (id === ME) return; assert.ok(S.auto(s, () => bot(s, id, 2))); } };
  bots(); if (S.table(s).hand?.turn === ME) { const before = structuredClone(s.sette.hand); S.act(s, 'stay', 1); bots(); assert.ok(S.undo(s)); assert.deepEqual(s.sette.hand, before); } else assert.fail('the person never had the turn');
  for (const id of ids.slice(0, 2)) { S.drop(s, id); assert.ok(G.dropBot(s, id)); } assert.equal(G.bots(s).length, 0);
  assert.equal(G.bringBots(s, [['🤖 Bip', 1, null], ['🤖 Otto', 2, [1, 1, 1, 1, 1]]], () => 'newseat' + 'ab'[G.bots(s).length]).length, 2); G.leave(s, 'dev'); assert.equal(G.leader(s), null);
});
test('a decision is quick', () => seeded(3, () => { const s = table(Array(9).fill(2)); let most = 0, n = 0; for (let k = 0; k < 20; k++) round(s, () => { const c = structuredClone(s), t = performance.now(), id = c.sette.hand.turn; if (level(s, id)) bot(c, id, 2); if (n++ > 20) most = Math.max(most, performance.now() - t); }); assert.ok(most < 50, `${most} ms`); }));
test('normal beats easy', t => {
  for (const n of [2, 6]) {
    let sum = 0, hands = 0; for (let g = 0; g < 6; g++) seeded(100 + g, () => {
      const s = table(Array.from({ length: n }, (_, i) => 1 + (i + g) % 2));
      G.send(s, ids[0], 20, 'dev'); // the person gives the chips away and only looks on
      S.giveBank(s, ids[g % n]);
      for (let k = 0; k < 250; k++) { for (const id of ids.slice(0, n)) while (chores(s, id)); const b = S.bank(s); assert.ok(b !== ME && bot(s, b, level(s, b))); while (S.table(s).hand) { const id = s.sette.hand.turn; assert.ok(bot(s, id, level(s, id))); } hands++; }
      for (const id of ids.slice(0, n)) if (level(s, id) === 2) sum += s.sette.bal[id] || 0;
    });
    t.diagnostic(`${n} players: the normal ones win ${(sum / hands).toFixed(2)} chips a round, ${hands} rounds`); assert.ok(sum > hands / 10);
  }
});
