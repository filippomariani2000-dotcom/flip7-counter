import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/scopa/game.js'), { bot } = await import('../../docs/scopa/bot.js'), { open, seal } = await import('../../docs/table/common.js');
test('bots play whole rounds', () => seeded(1, () => {
  for (const [n, opts] of [[2], [3], [4], [4, { teams: 0 }], [6, { seven: 0, king: 0 }], [7], [13]]) for (const l of [1, 2]) {
    const { s } = table(G, Array(n).fill(l), opts);
    for (let k = 0; k < 3; k++) { round(G, bot, s); assert.equal(s.table.st.ph, 'over'); }
  }
}));
/** Everything the seat can't see (the other hands and the deck), dealt again. */
function reshuffled(s, id) {
  const t = structuredClone(s), st = t.table.st, others = st.order.filter(p => p !== id);
  const all = C.shuffle([...others.flatMap(p => open(t, st.hands[p]) || []), ...(open(t, st.deck) || [])]);
  for (const p of others) st.hands[p] = seal(t, all.splice(0, (open(t, st.hands[p]) || []).length));
  st.deck = seal(t, all); return t;
}
test('a bot does not look at what it can not see', () => {
  for (let seed = 1; seed <= 40; seed++) for (const l of [1, 2]) {
    const { s } = table(G, [l, l, l]);
    seeded(seed, () => { G.start(s); for (let k = seed % 20; k; k--) C.botStep(s, bot); });
    const id = G.turn(s); if (!id) continue;
    const other = seeded(seed + 100, () => reshuffled(s, id));
    const move = t => seeded(seed, () => { t.auto = 1; const d = bot(structuredClone(t), id, l); return [d.st.ev.c, d.st.ev.k, d.st.ev.got]; });
    assert.deepEqual(move(other), move(s));
  }
});
test('normal beats easy', () => seeded(7, () => {
  const points = [0, 0, 0];
  for (let k = 0; k < 120; k++) { const { s, ids } = table(G, k % 2 ? [1, 2] : [2, 1]); round(G, bot, s); ids.forEach(id => { points[C.isBot(s, id)] += s.table.score[id] || 0; }); }
  console.log(`scopa points: normal ${points[2]}, easy ${points[1]}`); assert.ok(points[2] > 1.3 * points[1]);
}));
