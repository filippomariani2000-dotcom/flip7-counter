// The bots of Scala 40.
import test from 'node:test'; import assert from 'node:assert/strict';
const { C, seeded, table, round } = await import('./lib.mjs'), G = await import('../../docs/scala/game.js'), { bot, cover } = await import('../../docs/scala/bot.js');

test('bots alone play whole games, both levels, quickly', () => {
  let worst = 0;
  const timed = (s, id, l) => { const t = performance.now(), d = bot(s, id, l); worst = Math.max(worst, performance.now() - t); return d; };
  for (const levels of [[1, 1], [2, 2], [1, 2, 1], [2, 1, 2, 1, 2, 1], [2, 2, 2, 2, 2, 2, 2, 2]]) for (const goal of [101, 201]) seeded(levels.length * goal, () => {
    const { s } = table(G, levels, { goal }); for (let n = 0; !s.table.st?.win; n++) { assert.ok(n < 60, 'the game ends'); round(G, timed, s); }
  });
  assert.ok(worst < 50, `a decision took ${worst} ms`);
});
test('the search for melds is exact, with two jollies too', () => {
  const J = G.JOKER, hand = [0, 1, 2, 4, 8, 12, 45, 45, 46, 47, 44, J, J, 20];
  const { melds } = cover(hand, 1, m => m.length);
  assert.ok(G.without(hand, melds.flat())); assert.ok(melds.every(m => G.meld(m))); assert.equal(melds.flat().length, 13);
});
/** The same table with everything the seat cannot see dealt differently. */
function other(s, id) {
  const t = structuredClone(s), st = t.table.st, hidden = C.shuffle([...G.deckOf(s), ...st.order.filter(o => o !== id).flatMap(o => G.handOf(s, o))]);
  for (const o of st.order) if (o !== id) st.hands[o] = C.hide(t, hidden.splice(0, st.cnt[o]));
  st.deck = [C.hide(t, hidden)]; return t;
}
const seen = (d, id) => d?.st && JSON.stringify([d.st.ph, d.st.ev, d.st.table, d.st.pile, d.st.ev?.[0] === 'draw' ? 0 : d.st.hands[id]]);
test('a bot is honest: what it cannot see does not change its move', () => {
  let n = 0;
  for (let k = 1; k <= 12; k++) seeded(k, () => {
    const { s } = table(G, k % 2 ? [2, 2, 1] : [1, 2]); G.start(s);
    for (let i = 0; i < 400 && s.table.st.ph === 'play'; i++) {
      const id = G.turn(s), level = C.isBot(s, id);
      if (i % 3 === 0 && s.table.st.left) { const a = seeded(i, () => bot(structuredClone(s), id, level)), t = seeded(i + 7, () => other(s, id)), b = seeded(i, () => bot(t, id, level)); assert.equal(seen(b, id), seen(a, id)); n++; }
      assert.ok(C.botStep(s, bot));
    }
  });
  assert.ok(n > 150, `${n} positions`);
});
test('normal beats easy', () => {
  let normal = 0, easy = 0;
  for (let k = 0; k < 60; k++) seeded(1000 + k, () => {
    const { s, ids } = table(G, k % 2 ? [1, 2] : [2, 1]), [n, e] = k % 2 ? [ids[1], ids[0]] : ids;
    round(G, bot, s); const a = s.table.score[n] || 0, b = s.table.score[e] || 0; if (a < b) normal++; else if (b < a) easy++;
  });
  assert.ok(normal > easy * 2, `${normal} : ${easy}`);
});
