// Bots in werewolf: they only tap. The leader's taps between the phases are done by lead().
import test from 'node:test'; import assert from 'node:assert/strict';
import { C, seeded, table, round } from './lib.mjs';
const G = await import('../../docs/werewolf/game.js'), { bot } = await import('../../docs/werewolf/bot.js');
const NEXT = { cards: G.night, night: G.dawn, dawn: G.openVote, vote: G.closeVote, dusk: G.night };
const lead = s => { assert.deepEqual(['dawn', 'dusk'].includes(s.table.st.ph) ? [] : G.waiting(s), [], 'every bot has answered'); return NEXT[s.table.st.ph](s); };
test('bots play whole games', () => seeded(1, () => {
  for (const [n, level, opts] of [[5, 1, {}], [5, 2, {}], [9, 2, {}], [9, 1, { show: 0 }], [8, 2, { nar: 0, seer: 0, doctor: 0 }], [16, 2, { nar: 0 }], [20, 1, { wolves: 4 }]]) {
    const { s } = table(G, Array(n).fill(level), opts);
    for (let r = 0; r < 4; r++) { round(G, bot, s, { lead }); assert.ok(s.table.st.win); }
  }
}));
test('wolves agree on a victim that is not a wolf', () => seeded(4, () => {
  for (let k = 0; k < 20; k++) {
    const { s } = table(G, Array(10).fill(2)); G.start(s); while (C.botStep(s, bot)); G.night(s); while (C.botStep(s, bot));
    const picks = G.alive(s).filter(id => G.role(s, id) === 'w').map(id => G.choice(s, id));
    assert.equal(new Set(picks).size, 1); assert.notEqual(G.role(s, picks[0]), 'w');
  }
}));
// Everything a seat can't see is dealt again: the roles it doesn't know and the answers of the others.
test('a bot only uses what its seat may know', () => seeded(2, () => {
  let positions = 0;
  for (let g = 0; g < 30; g++) {
    const { s } = table(G, Array(9).fill(2), { show: g % 3 ? 1 : 0, nar: g % 2 }), checked = {};
    G.start(s);
    for (let i = 0; i < 400 && s.table.st.ph !== 'over'; i++) {
      const st = s.table.st;
      for (const id of G.waiting(s).slice(0, 3)) {
        if (['dawn', 'dusk'].includes(st.ph)) break;
        const r = G.roles(s), me = r[id], known = new Set([id, ...(me === 'w' ? st.in.filter(o => r[o] === 'w') : []), ...(s.table.opts.show ? st.dead : []), ...(checked[id] || [])]);
        const hidden = st.in.filter(o => !known.has(o)), dealt = C.shuffle(hidden.map(o => r[o])), other = structuredClone(s);
        // a wolf knows that the others are not wolves: shuffling them keeps that
        other.table.st.x = C.hide(s, { ...r, ...Object.fromEntries(hidden.map((o, k) => [o, dealt[k]])) });
        for (const o of st.in) if (o !== id && !(me === 'w' && r[o] === 'w')) other.players[o].put = null;
        const mine = structuredClone(s); for (const o of st.in) if (o !== id && !(me === 'w' && r[o] === 'w')) mine.players[o].put = null;
        const ask = x => seeded(g * 1000 + i, () => bot(structuredClone(x), id, 2).put.v);
        assert.equal(ask(other), ask(mine), `${me} in ${st.ph}`); positions++;
      }
      const d = C.botStep(s, bot);
      if (d && s.table.st.ph === 'night' && G.role(s, d.id) === 's') (checked[d.id] ||= []).push(d.put.v);
      if (!d) lead(s);
    }
  }
  assert.ok(positions > 300, `${positions}`);
}));
test('a normal village beats an easy village against the same wolves', () => {
  const wins = [1, 2].map(level => seeded(3, () => {
    let w = 0;
    for (let g = 0; g < 200; g++) {
      const { s } = table(G, Array(10).fill(2));
      const play = (x, id) => bot(x, id, G.role(x, id) === 'w' ? 2 : level);
      round(G, play, s, { lead }); w += s.table.st.win === 'v';
    }
    return w;
  }));
  console.log(`werewolf: village wins of 200 against normal wolves: easy ${wins[0]}, normal ${wins[1]}`); assert.ok(wins[1] > wins[0] + 40);
});
