import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/dice/game.js'), { bot, hold } = await import('../../docs/dice/bot.js');
const { seal } = await import('../../docs/table/common.js');
hold.ms = 0;
const lead = s => () => G.finish(s);

test('bots alone finish every kind of game', () => {
  for (const [levels, opts] of [[[1, 1], {}], [[2, 2], { dice: 3, wild: 0 }], [[1, 2, 2], { dice: 4 }], [[2, 1, 2, 1, 2, 1], { wild: 0 }], [[1, 1, 1, 2, 2, 2, 2, 2, 1, 1], {}]]) {
    seeded(levels.length, () => { const { s } = table(G, levels, opts); for (let r = 0; r < 4; r++) round(G, bot, s, { lead: lead(s) }); });
  }
});
test('a bot sees only its own dice', () => {
  let seen = 0;
  seeded(5, () => {
    for (let g = 0; g < 12; g++) {
      const { s } = table(G, [2, 1, 2], { wild: g % 2 }); G.start(s);
      for (let k = 0; s.table.st.ph !== 'over'; k++) {
        const st = s.table.st, id = G.turn(s), lv = C.isBot(s, id);
        if (st.ph === 'bid') { // another seed that leaves this cup as it is
          const mine = String(G.dice(s, id)), x = structuredClone(s); let i = 0;
          do x.table.st.seed = seal(x, `other${g}.${k}.${i++}`); while (String(G.dice(x, id)) !== mine);
          const a = seeded(k, () => bot(structuredClone(s), id, lv)), b = seeded(k, () => bot(x, id, lv));
          assert.deepEqual([a.st.bid, a.st.res?.by], [b.st.bid, b.st.res?.by]); seen++;
        }
        assert.ok(C.botStep(s, bot) || G.finish(s));
      }
    }
  });
  assert.ok(seen > 50);
});
test('normal beats easy', () => {
  let won = 0; const games = 200;
  seeded(3, () => { for (let g = 0; g < games; g++) { const levels = g % 2 ? [2, 1] : [1, 2], { s, ids } = table(G, levels); round(G, bot, s, { lead: lead(s) }); if (s.table.st.champ === ids[levels.indexOf(2)]) won++; } });
  console.log(`dice: normal won ${won} of ${games}`); assert.ok(won >= games * 0.7);
});
