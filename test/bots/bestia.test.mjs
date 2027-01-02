import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/bestia/game.js'), { bot } = await import('../../docs/bestia/bot.js'), { open, seal, suit } = await import('../../docs/table/common.js');
let slowest = 0;
const timed = (s, id, l) => { const t = performance.now(), d = bot(s, id, l); slowest = Math.max(slowest, performance.now() - t); return d; };
test('bots play whole hands', () => seeded(1, () => {
  for (const [n, opts] of [[3], [4, { change: 1, beat: 1, ace: 0, price: 0 }], [6, { change: 0, force: 1, cap: 30, ante: 1 }], [13], [40]]) for (const l of [1, 2]) {
    const { s } = table(G, Array(n).fill(l), opts);
    for (let k = 0; k < (n > 12 ? 2 : 5); k++) { round(G, timed, s); assert.equal(s.table.st.ph, 'over'); }
  }
  console.log(`bestia slowest decision ${slowest.toFixed(1)} ms`);
}));
/** Everything the seat can't see (the other hands, the deck, the discards), dealt again. */
function reshuffled(s, id) {
  const t = structuredClone(s), st = t.table.st, others = st.order.filter(p => p !== id);
  const all = C.shuffle([...others.flatMap(p => open(t, st.hands[p]) || []), ...open(t, st.deck), ...open(t, st.muck)]);
  for (const p of others) st.hands[p] = seal(t, all.splice(0, open(t, st.hands[p]).length));
  st.muck = seal(t, all.splice(0, open(t, st.muck).length)); st.deck = seal(t, all); return t;
}
test('a bot does not look at what it can not see', () => {
  const done = { knock: 0, play: 0 };
  for (let seed = 1; seed <= 60; seed++) for (const l of [1, 2]) {
    const { s } = table(G, [l, l, l, l], { force: seed % 2 });
    seeded(seed, () => { G.start(s); for (let k = seed % 12; k && G.turn(s); k--) C.botStep(s, bot); });
    const id = G.turn(s); if (!id) continue;
    const other = seeded(seed + 100, () => reshuffled(s, id)), st = s.table.st; done[st.ph]++;
    // what the move did to the seat's own cards and to the table
    const move = t => seeded(seed, () => { t.auto = 1; const u = structuredClone(t), d = bot(u, id, l).st; return [d.in, d.out, d.swapped, d.played, st.ph === 'knock' && open(u, d.hands[id]).length]; });
    assert.deepEqual(move(other), move(s));
  }
  assert.ok(done.knock > 20 && done.play > 20, JSON.stringify(done));
});
test('normal beats easy', () => seeded(7, () => {
  const chips = [0, 0, 0], seats = [0, 0, 0];
  for (let k = 0; k < 90; k++) {
    const { s, ids } = table(G, k % 2 ? [1, 2, 1, 2] : [2, 1, 2, 1]);
    for (let h = 0; h < 5; h++) round(G, bot, s);
    ids.forEach(id => { chips[C.isBot(s, id)] += s.table.score[id] || 0; seats[C.isBot(s, id)] += 5; });
  }
  const avg = l => chips[l] / seats[l];
  console.log(`bestia chips per hand: normal ${avg(2).toFixed(2)}, easy ${avg(1).toFixed(2)}`); assert.ok(avg(2) > avg(1) + 0.6);
}));
