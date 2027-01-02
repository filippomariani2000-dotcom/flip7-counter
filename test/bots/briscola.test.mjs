import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/briscola/game.js'), { bot } = await import('../../docs/briscola/bot.js'), T = await import('../../docs/table/common.js');

test('bots alone play whole rounds, every size, never stuck', () => {
  for (const [n, opts] of [[2], [3], [4], [4, { teams: 0 }], [5], [5, { call: 0 }], [6], [9]]) for (const level of [1, 2]) seeded(n * 10 + level, () => {
    const { s } = table(G, Array(n).fill(level), opts); for (let k = 0; k < 3; k++) { round(G, bot, s); if (s.table.st.win) break; }
  });
});
test('the choice does not depend on what the seat cannot see', () => {
  let looked = 0;
  for (const n of [2, 4, 5, 7]) for (let game = 0; game < 4; game++) seeded(n * 100 + game, () => {
    const { s } = table(G, Array(n).fill(2)); G.start(s);
    for (let i = 0; i < 300 && s.table.st.ph !== 'over'; i++) {
      const st = s.table.st, id = G.turn(s), other = structuredClone(s), o = other.table.st, mine = G.handOf(s, id), deck = T.open(s, st.deck);
      // the turned card stays at the bottom of the deck; the rest of what is hidden is dealt again
      const bottom = st.n && st.top != null ? deck.pop() : null, rest = st.order.filter(p => p !== id), pool = C.shuffle([...rest.flatMap(p => G.handOf(s, p)), ...deck]);
      for (const p of rest) o.hands[p] = T.seal(other, pool.splice(0, G.handOf(s, p).length));
      o.deck = T.seal(other, bottom == null ? pool : [...pool, bottom]);
      if (st.mate && !st.shown && !mine.includes(st.called)) o.mate = T.seal(other, rest.find(p => G.handOf(other, p).includes(st.called)));
      for (const level of [1, 2]) {
        const a = seeded(i, () => bot(structuredClone(s), id, level)), b = seeded(i, () => bot(structuredClone(other), id, level)); looked++;
        assert.deepEqual([a.st.trick, a.st.bid, a.st.br, a.st.last], [b.st.trick, b.st.bid, b.st.br, b.st.last]);
      }
      assert.ok(C.botStep(s, bot));
    }
  });
  assert.ok(looked > 500);
});
test('normal beats easy', () => {
  for (const [n, opts, rounds, least] of [[2, {}, 300, 0.7], [4, {}, 200, 0.65], [5, {}, 300, 0.52]]) seeded(n, () => {
    let won = 0, all = 0;
    for (let k = 0; k < rounds; k++) {
      const levels = Array.from({ length: n }, (_, i) => 1 + (i + k) % 2), { s, ids } = table(G, levels, { ...opts, goal: 5 }); round(G, bot, s);
      for (const id of ids) { const d = s.table.st.res.d?.[id] || 0; if (d > 0) { all++; if (levels[ids.indexOf(id)] === 2) won++; } }
    }
    console.log(`briscola ${n}: normal takes ${(won / all * 100).toFixed(0)}% of the points`); assert.ok(won / all > least);
  });
});
