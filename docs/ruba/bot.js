// How a bot plays Rubamazzo. It counts only what everybody has seen: the table, the cards taken and its own hand.
import { turn, handOf, play, ways } from './game.js';
import { rank } from '../table/common.js';

/** Every legal move: [card, way]. */
const options = (s, hand) => hand.flatMap((c, i) => { const list = ways(s, i); return list.length ? list.map((w, k) => [i, k, w]) : [[i]]; });
function best(s, id) {
  const st = s.table.st, hand = handOf(s, id), others = st.order.filter(p => p !== id);
  const left = Array(10).fill(4 * Math.ceil(st.order.length / 6));
  for (const c of [...st.table, ...Object.values(st.piles).flat(), ...hand]) left[rank(c)]--;
  const unseen = Math.max(1, left.reduce((a, n) => a + n, 0));
  const held = st.left ? 3 * others.length : hand.length * others.length; // cards the others may hold
  /** The chance that one of the others has a card of this rank. */
  const has = r => 1 - (1 - Math.min(1, Math.max(0, left[r]) / unseen)) ** held;
  const mine = st.piles[id].length, rival = Math.max(0, ...others.map(p => st.piles[p].length));
  let top = null;
  for (const [i, k, w] of options(s, hand)) {
    const c = hand[i], r = rank(c); let score;
    if (!w) {
      // a card put down may be picked up; one that matches my top card would have been better kept to cover it
      score = -2 * has(r) - (rank(st.piles[id].at(-1) ?? -1) === r ? 1 : 0) - hand.filter(h => rank(h) === r).length * 0.1;
    } else {
      const n = w.from ? st.piles[w.from].length : w.take.length;
      const gain = w.from ? n * (st.piles[w.from].length === rival ? 2 : 1.6) + 1 : n + 1;
      score = gain - has(r) * (mine + n + 1) * 0.9; // the card played ends up on top, where it can be stolen
    }
    if (!top || score > top[0]) top = [score, i, k];
  }
  return top && play(s, top[1], top[2]);
}
function weak(s, id) {
  const all = options(s, handOf(s, id)), o = all[Math.floor(Math.random() * all.length)];
  return o && play(s, o[0], o[1]);
}
export const bot = (s, id, level) => (turn(s) !== id ? null : level === 2 || Math.random() < 0.3 ? best(s, id) : weak(s, id));
