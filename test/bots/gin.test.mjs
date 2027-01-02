// The bots of gin rummy.
import test from 'node:test'; import assert from 'node:assert/strict';
const { C, seeded, table, round } = await import('./lib.mjs'), G = await import('../../docs/gin/game.js'), { bot } = await import('../../docs/gin/bot.js');

test('bots alone play whole games, both levels and all options, quickly', () => {
  let worst = 0;
  const timed = (s, id, l) => { const t = performance.now(), d = bot(s, id, l); worst = Math.max(worst, performance.now() - t); return d; };
  for (const levels of [[1, 1], [2, 2], [1, 2, 1], [2, 1, 2, 1, 2, 1]]) for (const limit of [10, 0, 1]) for (const crowd of [0, 1]) seeded(levels.length * 100 + limit * 2 + crowd, () => {
    const { s } = table(G, levels, { limit, crowd, goal: 50 }); for (let n = 0; !s.table.st?.win; n++) { assert.ok(n < 80, 'the game ends'); round(G, timed, s); }
  });
  assert.ok(worst < 50, `a decision took ${worst} ms`);
});
/** The same table with everything the seat cannot see dealt differently. */
function other(s, id) {
  const t = structuredClone(s), st = t.table.st, hidden = C.shuffle([...G.deckOf(s), ...st.order.filter(o => o !== id).flatMap(o => G.handOf(s, o))]);
  for (const o of st.order) if (o !== id) st.hands[o] = C.hide(t, hidden.splice(0, st.cnt[o]));
  st.deck = [C.hide(t, hidden)]; return t;
}
// After a knock the others' cards count, so only the move itself is compared.
const seen = (d, id) => { const st = d?.st; return st && JSON.stringify([st.ev, st.down, st.pile, st.ev?.[0] === 'draw' ? 0 : st.hands[id]]); };
test('a bot is honest: what it cannot see does not change its move', () => {
  let n = 0;
  for (let k = 1; k <= 20; k++) seeded(k, () => {
    const { s } = table(G, k % 2 ? [2, 2, 1] : [1, 2]); G.start(s);
    for (let i = 0; i < 300 && s.table.st.ph !== 'over'; i++) {
      const id = G.turn(s), level = C.isBot(s, id), a = seeded(i, () => bot(structuredClone(s), id, level)), t = seeded(i + 7, () => other(s, id)), b = seeded(i, () => bot(t, id, level));
      assert.equal(seen(b, id), seen(a, id)); n++; assert.ok(C.botStep(s, bot));
    }
  });
  assert.ok(n > 300, `${n} positions`);
});
test('normal beats easy', () => {
  let normal = 0, easy = 0;
  for (let k = 0; k < 60; k++) seeded(1000 + k, () => {
    const { s, ids } = table(G, k % 2 ? [1, 2] : [2, 1]), [n, e] = k % 2 ? [ids[1], ids[0]] : ids;
    round(G, bot, s); const a = s.table.score[n] || 0, b = s.table.score[e] || 0; if (a > b) normal++; else if (b > a) easy++;
  });
  assert.ok(normal > easy * 2, `${normal} : ${easy}`);
});
