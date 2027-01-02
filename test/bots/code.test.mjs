import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/code/game.js'), { bot, pace } = await import('../../docs/code/bot.js');
const { seal } = await import('../../docs/table/common.js');
const lead = s => () => G.crack(s) || G.finish(s);
pace.on = false;

test('bots alone finish every kind of round', () => {
  for (const [levels, opts] of [[[1, 1], {}], [[2, 2], { level: 1 }], [[1, 2, 2], { who: 1, rep: 0 }], [[2, 1, 2, 1], { level: 2, tries: 8 }], [[1, 2, 1, 2, 1, 2], { level: 1, rep: 0, tries: 12 }]]) {
    seeded(levels.length, () => { const { s } = table(G, levels, opts); for (let r = 0; r < 2; r++) round(G, bot, s, { lead: lead(s) }); });
  }
});
test('a bot knows only the answers it was given', () => {
  let seen = 0;
  seeded(2, () => {
    for (let g = 0; g < 10; g++) {
      const { s, ids } = table(G, [2, 1], { level: g % 3, rep: g % 2 }); G.start(s); while (s.table.st.ph === 'make') if (!C.botStep(s, bot)) G.crack(s);
      for (let k = 0; G.late(s).length; k++) {
        for (const id of G.late(s)) {
          const lv = C.isBot(s, id), st = s.table.st, b = G.boards(s).by[id], x = structuredClone(s);
          // any other code that would have given the same answers
          const other = G.think(st, b); x.table.st.codes[id] = seal(x, G.pack(other));
          const p = seeded(k, () => bot(structuredClone(s), id, lv)), q = seeded(k, () => bot(x, id, lv));
          assert.deepEqual(p.put.v, q.put.v); seen++;
        }
        assert.ok(C.botStep(s, bot));
      }
    }
  });
  assert.ok(seen > 60);
});
test('a bot takes its time while a person is still guessing', () => {
  const real = Date.now; let t = 1e6; Date.now = () => t; pace.on = true;
  try {
    const { s, ids } = table(G, [2, 2], { who: 1 }); Object.assign(s.players.aaaaaaaa, { left: 0, dev: 'dev' }); G.start(s);
    const times = [];
    for (let i = 0; i < 600 && times.length < 3; i++, t += 500) if (bot(s, ids[0], 2)) times.push(t - 1e6);
    assert.ok(times[0] >= 15000, String(times)); assert.ok(times.every((v, i) => !i || v - times[i - 1] >= 15000), String(times));
  } finally { Date.now = real; pace.on = false; }
});
test('normal beats easy', () => {
  let won = 0, lost = 0; const games = 60;
  seeded(8, () => { for (let g = 0; g < games; g++) { const levels = g % 2 ? [2, 1] : [1, 2], { s, ids } = table(G, levels, { who: 1 }); round(G, bot, s, { lead: lead(s) }); const w = s.table.st.won; if (w.length === 1) w[0] === ids[levels.indexOf(2)] ? won++ : lost++; } });
  console.log(`code: normal won ${won}, easy ${lost}, of ${games}`); assert.ok(won > lost * 3);
});
