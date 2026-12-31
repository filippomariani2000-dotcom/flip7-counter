// Rubamazzo. Take one card of the same value from the table, or steal the whole pile of another player. No DOM.
// st.piles[id] is what a player has taken, the last card on top (that one everybody sees).
import * as C from '../party/core.js';
import { rank, may } from '../table/common.js';
import { captures, round, turn, handOf, move, lift, next, winners, worth, value, SETTEBELLO as SEVEN, KING } from '../scopa/game.js';
export { turn, handOf };
export const MIN = 2;
export const OPTS = {
  goal: { label: 'Points to win', def: 5, vals: [[1, '1 point'], [3, '3 points'], [5, '5 points'], [11, '11 points']] },
  seven: { label: 'Seven of [coins]', def: 1, vals: [[1, '1 point'], [0, 'No points']] },
  king: { label: 'King of [coins]', def: 1, vals: [[1, '1 point'], [0, 'No points']] },
  sums: { label: 'Taking by sum', def: 0, vals: [[0, 'Same value only'], [1, 'Sums too']] },
};
export const SUGGESTED = [2, 4];
export const EXTRA = ['From 7 players there is one more pack every 6 players.', 'If the last cards cannot be shared equally, the spare ones go on the table.'];
export { SEVEN, KING };
/** The extra points of one card, by the leader's settings. */
export const extra = (c, opts) => (c === SEVEN && opts.seven ? 1 : c === KING && opts.king ? 1 : 0);
/** The round's points by player: { n cards, most, seven, king, t }. Everybody with the most cards gets that point. */
export function count(st, opts) {
  const most = Math.max(...st.order.map(id => st.piles[id].length));
  return Object.fromEntries(st.order.map(id => {
    const p = st.piles[id], of = k => p.reduce((a, c) => a + (c === k ? extra(c, opts) : 0), 0), r = { n: p.length, most: p.length === most ? 1 : 0, seven: of(SEVEN), king: of(KING) };
    return [id, { ...r, t: r.most + r.seven + r.king }];
  }));
}
export const top = (st, id) => st.piles[id]?.at(-1);
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN || s.table.st?.ph === 'play') return null;
  return C.change(s, t => { round(s, t); t.st.piles = Object.fromEntries(t.st.order.map(id => [id, []])); }, false);
}
/** The ways to play card i: take one equal card from the table ({ take }, the best first) or steal a pile ({ from }). None means it stays on the table. */
export function ways(s, i) {
  const id = turn(s), st = s.table?.st, c = id ? handOf(s, id)[i] : null; if (c == null) return [];
  const table = captures(st.table, c).filter(take => take.length === 1 || s.table.opts.sums);
  const piles = st.order.filter(p => p !== id && top(st, p) != null && rank(top(st, p)) === rank(c));
  return [...table.map(take => ({ take })), ...piles.map(from => ({ from }))];
}
function finish(s, t) {
  const st = t.st;
  if (st.last) st.piles[st.last].unshift(...st.table.splice(0)); // to the bottom of the pile of whoever took last
  st.ph = 'over'; st.sum = count(st, t.opts);
  const pts = st.order.filter(id => st.sum[id].t).map(id => [id, st.sum[id].t]).sort((a, b) => b[1] - a[1]);
  st.best = pts.filter(p => p[1] === pts[0][1]).map(p => p[0]);
  for (const [id, n] of pts) C.add(t, id, n);
  C.note(t, 'pts', st.n, pts, pts.map(([id]) => { const r = st.sum[id]; return [r.n, r.most, r.seven, r.king]; })); // the parts of each one's points, for the record
  const win = winners(s, t, t.opts.goal); if (win) { st.win = win; C.note(t, 'win', win); }
}
export const play = (s, i, k) => move(s, i, k, ways, (t, id, c, way) => {
  const st = t.st;
  if (!way) { st.table.push(c); st.ev = { k: 'lay', id, c, got: [] }; C.note(t, 'lay', id, c); }
  else {
    const got = way.from ? st.piles[way.from].splice(0) : lift(st, way.take);
    st.piles[id].push(...got, c); st.last = id;
    if (way.from) { st.ev = { k: 'steal', id, c, got: [got.at(-1)], from: way.from, n: got.length }; C.note(t, 'steal', id, c, way.from, got.length, got.at(-1)); }
    else { st.ev = { k: 'take', id, c, got }; C.note(t, 'take', id, c, got); }
  }
  next(s, t, finish);
});
/** A sensible move for whoever has the turn: the most cards and extra points, else put down the least. */
export function auto(s) {
  const id = turn(s); if (!may(s, id)) return null;
  const st = s.table.st, gain = cards => cards.reduce((a, c) => a + 1 + 6 * extra(c, s.table.opts), 0); let best = null;
  handOf(s, id).forEach((c, i) => {
    const list = ways(s, i);
    const options = list.length ? list.map((w, k) => [i, k, 100 + gain([c]) + (w.from ? 2 * gain(st.piles[w.from]) : gain(w.take.map(j => st.table[j])))]) : [[i, undefined, -worth(c) - 20 * extra(c, s.table.opts) - value(c) / 100]];
    for (const o of options) if (!best || o[2] > best[2]) best = o;
  });
  return best && play(s, best[0], best[1]);
}
