// How a bot plays Scopa. It counts only what everybody has seen: the table, the cards taken and its own hand.
import { turn, handOf, play, captures, primiera, SETTEBELLO, KING } from './game.js';
import { suit, rank, COINS } from '../table/common.js';

const PRIM = [1, 0.2, 0.3, 0.4, 0.6, 1.5, 3, 0, 0, 0], SCOPA = 11;
/** What a card is worth to whoever takes it. */
function prize(opts, c) {
  return 1 + (suit(c) === COINS ? 1.8 : 0) + PRIM[rank(c)] + (c === SETTEBELLO && opts.seven !== 0 ? 10 : 0) + (c === KING && opts.king !== 0 ? 8 : 0);
}
const sum = (l, f) => l.reduce((a, c) => a + f(c), 0);
/** Every legal move: [card, way, cards taken (with the card), table left]. */
function options(st, hand) {
  return hand.flatMap((c, i) => {
    const list = captures(st.table, c);
    return list.length ? list.map((take, k) => [i, k, [...take.map(j => st.table[j]), c], st.table.filter((_, j) => !take.includes(j))]) : [[i, undefined, [], [...st.table, c]]];
  });
}
function best(s, id) {
  const st = s.table.st, opts = s.table.opts, hand = handOf(s, id), side = st.side[id], mine = st.piles[side];
  const seen = [...st.table, ...st.piles.flat(), ...hand], left = Array(10).fill(4 * Math.ceil(st.order.length / 6));
  for (const c of seen) left[rank(c)]--;
  const unseen = Math.max(1, left.reduce((a, n) => a + n, 0));
  const nextId = st.order.slice(st.i + 1).concat(st.order.slice(0, st.i)).find(p => st.hands[p]) ?? st.order[(st.i + 1) % st.order.length];
  const foe = st.side[nextId] !== side, held = Math.max(1, Math.min(3, Math.round(st.left ? 3 : hand.length)));
  const had = primiera(mine), val = c => prize(opts, c);
  let top = null;
  for (const [i, k, got, table] of options(st, hand)) {
    let score = sum(got, val);
    // a better primiera card than the side had in that suit counts a little more
    for (const c of got) { const old = had.find(o => suit(o) === suit(c)); score += Math.max(0, PRIM[rank(c)] - (old == null ? 0 : PRIM[rank(old)])) * 0.5; }
    const last = !st.left && st.order.every(p => p === id || !st.hands[p]) && hand.length === 1;
    if (got.length && !table.length && !last) score += SCOPA;
    if (table.length) { // what the next one may do with what is left
      let risk = 0, none = 1;
      const chances = [];
      for (let r = 0; r < 10; r++) {
        if (left[r] <= 0) continue;
        const take = captures(table, r)[0]; if (!take) continue;
        const p = 1 - (1 - Math.min(1, left[r] / unseen)) ** held;
        chances.push([p, sum(take, j => val(table[j])) + val(r) * 0.5 + (take.length === table.length ? SCOPA : 0)]);
      }
      chances.sort((a, b) => b[1] - a[1]);
      for (const [p, v] of chances) { risk += none * p * v; none *= 1 - p; }
      score -= foe ? risk : -risk * 0.3;
    }
    if (!got.length) score -= val(hand[i]) * 0.15; // keep the good ones in hand
    if (!top || score > top[0]) top = [score, i, k];
  }
  return top && play(s, top[1], top[2]);
}
function weak(s, id) {
  const st = s.table.st, all = options(st, handOf(s, id));
  const takes = all.filter(o => o[2].length), from = takes.length && Math.random() < 0.5 ? takes : all; // sometimes it forgets to take
  const o = from[Math.floor(Math.random() * from.length)];
  return o && play(s, o[0], o[1]);
}
export const bot = (s, id, level) => (turn(s) !== id ? null : level === 2 || Math.random() < 0.2 ? best(s, id) : weak(s, id));
