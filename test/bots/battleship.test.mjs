import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/battleship/game.js'), { bot } = await import('../../docs/battleship/bot.js');
const { seal, open } = await import('../../docs/table/common.js');
const lead = s => () => G.battle(s);

test('bots alone finish every kind of battle', () => {
  for (const [levels, opts] of [[[1, 1], {}], [[2, 2], { size: 8, gap: 0 }], [[1, 2, 2], { again: 1, gap: 0 }], [[2, 1, 2, 1], { size: 8 }]]) {
    seeded(levels.length + (opts.size || 10), () => { const { s } = table(G, levels, opts); for (let r = 0; r < 3; r++) round(G, bot, s, { lead: lead(s) }); });
  }
});
/** The other seas with every untouched ship moved elsewhere. */
function reseal(s, id) {
  const x = structuredClone(s), st = x.table.st;
  for (const o of st.order) {
    if (o === id) continue;
    const fleet = open(x, st.fleets[o]), len = G.sizes(st.n), cells = i => G.cellsOf(fleet[i], len[i], st.n);
    for (const i of fleet.keys()) {
      if (cells(i).some(c => G.fired(st.shots[o], c))) continue;
      const free = Array.from({ length: 2 * st.n * st.n }, (_, c) => c).filter(c => G.fits(fleet, i, c, st.n, st.gap) && G.cellsOf(c, len[i], st.n).every(a => !G.fired(st.shots[o], a)));
      fleet[i] = C.oneOf(free);
    }
    st.fleets[o] = seal(x, fleet);
  }
  return x;
}
test('a bot cannot tell where the ships it has not hit are', () => {
  let seen = 0, moved = 0;
  seeded(7, () => {
    for (const gap of [0, 1]) {
      const { s, ids } = table(G, [2, 1, 2], { gap }); G.start(s); while (s.table.st.ph === 'place') if (!C.botStep(s, bot)) G.battle(s);
      for (let k = 0; s.table.st.ph === 'battle'; k++) {
        if (k % 6 === 0) {
          const id = G.turn(s), other = reseal(s, id), lv = C.isBot(s, id); if (JSON.stringify(other.table.st.fleets) !== JSON.stringify(s.table.st.fleets)) moved++;
          const a = seeded(k, () => bot(structuredClone(s), id, lv)), b = seeded(k, () => bot(other, id, lv));
          assert.deepEqual([a.st.last.at, a.st.last.c], [b.st.last.at, b.st.last.c]); seen++;
        }
        assert.ok(C.botStep(s, bot));
      }
    }
  });
  assert.ok(seen > 20 && moved > 10);
});
test('normal beats easy', () => {
  let won = 0; const games = 30;
  seeded(11, () => { for (let g = 0; g < games; g++) { const levels = g % 2 ? [2, 1] : [1, 2], { s, ids } = table(G, levels); round(G, bot, s, { lead: lead(s) }); if (s.table.st.won === ids[levels.indexOf(2)]) won++; } });
  console.log(`battleship: normal won ${won} of ${games}`); assert.ok(won >= games * 0.8);
});
