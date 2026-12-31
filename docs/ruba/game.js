// Rubamazzetto. Take cards of the same value from the table, or steal the whole pile of another player. No DOM.
// st.piles[id] is what a player has taken, the last card on top (that one everybody sees).
import * as C from '../party/core.js';
import { rank, may } from '../table/common.js';
import { captures, round, turn, handOf, move, lift, next, winners, worth, value } from '../scopa/game.js';
export { turn, handOf };
export const MIN = 2;
export const OPTS = {
  goal: { label: 'Rounds to win', def: 3, vals: [[1, '1 round'], [3, '3 rounds'], [5, '5 rounds']] },
  sums: { label: 'Taking by sum', def: 0, vals: [[0, 'Same value only'], [1, 'Sums too']] },
};
export const SUGGESTED = [2, 4];
export const EXTRA = ['From 7 players there is one more pack every 6 players.', 'If the last cards cannot be shared equally, the spare ones go on the table.'];
export const top = (st, id) => st.piles[id]?.at(-1);
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN || s.table.st?.ph === 'play') return null;
  return C.change(s, t => { round(s, t); t.st.piles = Object.fromEntries(t.st.order.map(id => [id, []])); }, false);
}
/** The ways to play card i: take from the table ({ take }) or steal a pile ({ from }). None means it stays on the table. */
export function ways(s, i) {
  const id = turn(s), st = s.table?.st, c = id ? handOf(s, id)[i] : null; if (c == null) return [];
  const equal = st.table.map((_, j) => j).filter(j => rank(st.table[j]) === rank(c));
  const table = equal.length ? [equal] : s.table.opts.sums ? captures(st.table, c) : [];
  const piles = st.order.filter(p => p !== id && top(st, p) != null && rank(top(st, p)) === rank(c));
  return [...table.map(take => ({ take })), ...piles.map(from => ({ from }))];
}
function finish(s, t) {
  const st = t.st;
  if (st.last) st.piles[st.last].unshift(...st.table.splice(0)); // to the bottom of the pile of whoever took last
  const most = Math.max(...st.order.map(id => st.piles[id].length)), best = st.order.filter(id => st.piles[id].length === most);
  st.ph = 'over'; st.best = best;
  for (const id of best) C.add(t, id, 1);
  C.note(t, 'end', st.n, best, most);
  const win = winners(s, t, t.opts.goal); if (win) { st.win = win; C.note(t, 'win', win); }
}
export const play = (s, i, k) => move(s, i, k, ways, (t, id, c, way) => {
  const st = t.st;
  if (!way) { st.table.push(c); st.ev = { k: 'lay', id, c, got: [] }; C.note(t, 'lay', id, c); }
  else {
    const got = way.from ? st.piles[way.from].splice(0) : lift(st, way.take);
    st.piles[id].push(...got, c); st.last = id;
    if (way.from) { st.ev = { k: 'steal', id, c, got: [got.at(-1)], from: way.from, n: got.length }; C.note(t, 'steal', id, c, way.from, got.length); }
    else { st.ev = { k: 'take', id, c, got }; C.note(t, 'take', id, c, got); }
  }
  next(s, t, finish);
});
/** A sensible move for whoever has the turn: steal the biggest pile, else take the most, else put down the least. */
export function auto(s) {
  const id = turn(s); if (!may(s, id)) return null;
  const st = s.table.st; let best = null;
  handOf(s, id).forEach((c, i) => {
    const list = ways(s, i);
    const options = list.length ? list.map((w, k) => [i, k, w.from ? 100 + 2 * st.piles[w.from].length : 100 + w.take.length]) : [[i, undefined, -worth(c) - value(c) / 100]];
    for (const o of options) if (!best || o[2] > best[2]) best = o;
  });
  return best && play(s, best[0], best[1]);
}
