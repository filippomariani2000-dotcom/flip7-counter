import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/tressette/game.js'), { bot } = await import('../../docs/tressette/bot.js'), T = await import('../../docs/table/common.js');

test('bots alone play whole games, every size, never stuck', () => {
  for (const [n, opts] of [[2], [3], [4], [4, { teams: 0 }], [4, { claim: 0, signals: 0 }], [5], [6], [8]]) for (const level of [1, 2]) seeded(n * 10 + level, () => {
    const { s } = table(G, Array(n).fill(level), { goal: 21, ...opts });
    for (let k = 0; k < 30 && !s.table.st?.win; k++) round(G, bot, s);
    assert.ok(s.table.st.win);
  });
});
test('the choice does not depend on what the seat cannot see', () => {
  let looked = 0;
  for (const n of [2, 3, 4, 6]) for (let game = 0; game < 3; game++) seeded(n * 100 + game, () => {
    const { s } = table(G, Array(n).fill(2)); G.start(s);
    for (let i = 0; i < 200 && s.table.st.ph !== 'over'; i++) {
      const st = s.table.st, id = G.turn(s), other = structuredClone(s), o = other.table.st, rest = st.order.filter(p => p !== id);
      const pool = C.shuffle([...rest.flatMap(p => G.handOf(s, p)), ...T.open(s, st.deck)]);
      for (const p of rest) o.hands[p] = T.seal(other, pool.splice(0, G.handOf(s, p).length));
      o.deck = T.seal(other, pool); if (st.due) o.due = T.seal(other, []);
      for (const level of [1, 2]) {
        const [a, b] = [s, other].map(x => seeded(i, () => bot(structuredClone(x), id, level)).st);
        assert.deepEqual([a.ph, a.br, a.trick, a.sig, a.last], [b.ph, b.br, b.trick, b.sig, b.last]); looked++;
      }
      assert.ok(C.botStep(s, bot));
    }
  });
  assert.ok(looked > 500);
});
test('normal beats easy', () => {
  for (const [n, games, least] of [[2, 100, 0.65], [4, 100, 0.65]]) seeded(n, () => {
    let won = 0;
    for (let k = 0; k < games; k++) {
      const levels = Array.from({ length: n }, (_, i) => 1 + (i + k) % 2), { s, ids } = table(G, levels, { goal: 21 });
      while (!s.table.st?.win) round(G, bot, s);
      if (levels[ids.indexOf(s.table.st.win[0])] === 2) won++;
    }
    console.log(`tressette ${n}: normal wins ${(won / games * 100).toFixed(0)}% of the games`); assert.ok(won / games > least);
  });
});
