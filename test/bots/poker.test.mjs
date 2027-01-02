// Bots at poker: whole games of bots, honesty, and the normal one against the easy one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { seeded } from './lib.mjs';
const G = await import('../../docs/poker/game.js'), K = await import('../../docs/poker/cards.js'), B = await import('../../docs/shared/bots.js'), { bot, rank, chen } = await import('../../docs/poker/bot.js');
const ids = Array.from({ length: 30 }, (_, i) => 'botseat' + 'abcdefghijklmnopqrstuvwxyz2345'[i]);
/** One person who leads, and a bot for each level. */
function table(levels, rules = {}) {
  const s = G.newState('ABC234'); s.table = G.newTable({ cards: 1, ...rules }); G.join(s, 'aaaaaaaa', 'Anna', 'dev', 1); G.claim(s);
  levels.forEach((l, i) => assert.ok(G.addBot(s, ids[i], l))); return s;
}
function deal(s) {
  const ps = G.playing(s), d = K.shuffle(K.packsFor(ps.length)), hole = {}, own = {};
  ps.forEach((id, i) => { own[id] = d.slice(2 * i, 2 * i + 2); hole[id] = 'locked'; });
  return G.deal(s, { board: d.slice(2 * ps.length, 2 * ps.length + 5), hole }) && own;
}
/** Plays one hand to the end; `who(id)` is the level of a seat, 0 for a person who only calls. */
function hand(s, own, who, seen = () => {}) {
  for (let i = 0; s.table.hand; i++) {
    assert.ok(i < 2000, 'endless'); const h = s.table.hand, id = h.turn;
    if (h.show) { for (const x of G.contenders(h)) if (!G.botShow(s, x, own[x])) G.reveal(s, own[x], 'dev'); assert.ok(G.award(s, G.winners(s))); return; }
    seen(s, id, own[id]); const lv = who(id);
    assert.ok(lv ? G.auto(s, () => bot(s, id, lv, own[id])) : G.act(s, G.toCall(s, id) ? 'call' : 'check'), 'refused');
  }
}
const total = s => G.seats(s).reduce((n, p) => n + G.stack(s, p.id), 0), paid = s => G.seats(s).reduce((n, p) => n + G.bought(s, p.id), 0);
const buy = s => { for (const p of G.bots(s)) if (G.stack(s, p.id) <= 0) assert.ok(G.botBuy(s, p.id)); };

test('the quick count puts hands in the same order as the one of the game', () => seeded(5, () => {
  for (let i = 0; i < 4000; i++) { const d = K.shuffle(), a = d.slice(0, 7), b = i % 2 ? d.slice(7, 14) : [...d.slice(7, 9), ...a.slice(0, 5)]; assert.equal(Math.sign(rank(a) - rank(b)), Math.sign(K.score(a) - K.score(b)), `${a} / ${b}`); }
  for (let i = 0; i < 3000; i++) { const a = K.shuffle().slice(0, 5); assert.equal(Math.floor(rank(a) / 371293), Math.floor(K.score(a) / 15 ** 5)); }
  assert.equal(chen([48, 49]), 20); assert.ok(chen([0, 21]) < 1);
}));
test('hands of 2 to 9 players and a big table end, and no chip is lost', () => seeded(7, () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 25]) for (const mix of [() => 1, () => 2, i => 1 + i % 2]) {
    const s = table(Array.from({ length: n - 1 }, (_, i) => mix(i)), n % 2 ? {} : { start: 30, sb: 1, bb: 3 }), me = s.me;
    for (let k = 0; k < (n > 9 ? 3 : 25); k++) {
      buy(s); if (G.stack(s, me) <= 0) assert.ok(G.rebuy(s, 'dev')); const own = deal(s); assert.ok(own); hand(s, own, id => B.level(s.players[id])); assert.equal(total(s), paid(s));
    }
    assert.equal(G.leader(s), me);
  }
}));
test('a bot decides the same whatever the others hold and whatever comes next', () => {
  const spots = []; seeded(11, () => {
    for (const lv of [1, 2]) for (let k = 0; k < 40; k++) { const s = table(Array(2 + k % 5).fill(lv)); hand(s, deal(s), id => B.level(s.players[id]), (_, id, cards) => { if (B.level(s.players[id])) spots.push([structuredClone(s), id, lv, cards]); }); }
  });
  assert.ok(spots.length > 200);
  spots.forEach(([a, id, lv, cards], i) => {
    const b = structuredClone(a), h = b.table.hand, up = G.faceUp(h), known = [...cards, ...h.board.slice(0, up)];
    h.board = [...known.slice(2), ...K.shuffle().filter(c => !known.includes(c))].slice(0, 5); for (const x in h.hole) h.hole[x] = 'other';
    const act = s => { const t = seeded(1000 + i, () => bot(s, id, lv, cards)); return [t.hand?.put, t.hand?.folded, t.hand?.log, t.past[0]?.won]; }; assert.deepEqual(act(a), act(b));
  });
});
test('without its cards a bot checks or folds', () => {
  const s = table([2, 2]); deal(s); let n = 0;
  while (s.table.hand && !s.table.hand.show && n++ < 50) { const id = s.table.hand.turn, was = s.table.hand.put[id] || 0; if (id === s.me) G.act(s, G.toCall(s, id) ? 'call' : 'check'); else { assert.ok(bot(s, id, 2, null)); if (s.table.hand) assert.equal(s.table.hand.put[id] || 0, was); } }
});
test('a decision is quick', () => seeded(3, () => {
  const s = table(Array(9).fill(2)), own = deal(s); let most = 0; for (let k = 0; k < 60; k++) { const t = performance.now(), c = structuredClone(s); bot(c, s.table.hand.turn, 2, own[s.table.hand.turn]); if (k > 5) most = Math.max(most, performance.now() - t); } assert.ok(most < 100, `${most} ms`);
}));
test('seats, leader and undo', () => {
  const s = table([1, 2]), [x, y] = G.bots(s).map(p => p.id); assert.equal(G.nominate(s, x), null);
  for (const p of G.bots(s)) assert.deepEqual(G.clean(structuredClone(p)), p);
  assert.ok(G.botKey(s, x, 'key')); assert.equal(s.players[x].pub, 'key'); assert.equal(s.players[x].dev, 'bot1'); assert.ok(G.setBot(s, x, 2)); assert.equal(B.level(s.players[x]), 2); assert.equal(G.botBuy(s, s.me), null);
  const own = deal(s), play = () => { while (s.table.hand && !s.table.hand.show && s.table.hand.turn !== s.me) assert.ok(G.auto(s, () => bot(s, s.table.hand.turn, 1, own[s.table.hand.turn]))); };
  play(); assert.ok(s.table.hand); const before = structuredClone(s.table.hand); assert.ok(G.act(s, G.toCall(s, s.me) ? 'call' : 'check')); play(); assert.ok(G.undo(s)); assert.deepEqual(s.table.hand, before); assert.equal(s.auto, undefined);
  while (s.table.hand) G.drop(s, G.contenders(s.table.hand)[0]);
  assert.equal(G.bringBots(s, [['🤖 Bip', 1, null]], () => 'newseata').length, 3); assert.deepEqual(G.bots(s).map(p => p.name), ['🤖 Bip']); G.leave(s, 'dev'); assert.equal(G.leader(s), null);
  const real = table([]); real.table.rules.cards = 0; assert.equal(G.addBot(real, x, 1), null);
});
test('normal beats easy', t => {
  for (const levels of [[2, 1], [2, 1, 2, 1, 2, 1]]) {
    let sum = 0, hands = 0;
    for (let g = 0; g < 6; g++) seeded(100 + g, () => {
      const s = table(levels), me = s.me;
      s.table.bal[me] = -100; s.table.bal[ids[0]] = 100; // the person has no chips and only looks on
      for (let k = 0; k < (levels.length > 2 ? 120 : 250); k++) { buy(s); hand(s, deal(s), id => B.level(s.players[id])); hands++; }
      for (const p of G.bots(s)) if (B.level(p) === 2) sum += G.money(s, p.id) / 10; sum -= 100;
    });
    t.diagnostic(`${levels.length} players: the normal ones win ${(sum / hands).toFixed(2)} chips a hand (big blind 2), ${hands} hands`); assert.ok(sum > 0);
  }
});
