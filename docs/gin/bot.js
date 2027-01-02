// How a bot plays gin rummy, one step at a time. It sees its own hand, the discards and the record.
import * as C from '../party/core.js';
import { after } from '../table/common.js';
import { place, points, arrange, deadwood, without, bestDiscard, handOf, turn, why, draw, take, pass, discard, knock } from './game.js';

const suit = c => c & 3;
/** Take the top discard when it goes into a meld and the deadwood gets smaller. */
function wants(hand, top) {
  const more = [...hand, top], d = bestDiscard(more, top);
  return !!d && d.dead < deadwood(hand) && arrange(without(more, d.c)).melds.some(m => m.includes(top));
}

export function bot(s, id, level) {
  if (turn(s) !== id) return null;
  const st = s.table.st, hand = handOf(s, id), top = st.pile.at(-1), easy = level === 1;
  if (!st.drawn) {
    // Taking costs no card of the stock, so after very long nobody takes any more: the hand has to end.
    if (top != null && !st.must && st.tn < 30 * st.order.length && (easy ? C.rand(8) === 0 || (C.rand(2) === 0 && wants(hand, top)) : wants(hand, top))) return take(s);
    return st.ph === 'first' ? pass(s) : draw(s);
  }
  if (!why(s, 'knock', null)) return knock(s, null);
  const can = [...new Set(hand)].filter(c => !why(s, 'discard', c));
  const dead = new Map(can.map(c => [c, deadwood(without(hand, c))])), least = Math.min(...dead.values());
  const pick = value => can.map(c => [value(c), c]).sort((a, b) => a[0] - b[0])[0][1];
  if (easy) {
    // Knocks late: gin at once, anything else only after a few turns and not every time.
    const c = pick(c => dead.get(c) * 100 - points(c));
    if (dead.get(c) <= st.lim && (!dead.get(c) || (st.tn >= 5 * st.order.length && C.rand(2) === 0)) && !why(s, 'knock', c)) return knock(s, c);
    return discard(s, C.rand(5) < 2 ? C.oneOf(can) : pick(c => (arrange(without(hand, c)).melds.flat().length ? 0 : 5) - points(c) + C.rand(8)));
  }
  const value = normal(s, id, hand);
  // With several opponents a high knock late in the hand is easily undercut.
  const limit = st.order.length > 2 && st.tn >= 5 * st.order.length ? Math.min(st.lim, 7) : st.lim;
  const best = pick(c => dead.get(c) * 100 + value(c));
  if (dead.get(best) <= limit && !why(s, 'knock', best)) return knock(s, best);
  // After a take the deadwood must be the least, so that taking cannot go round in circles; else a card with a future may stay.
  const slack = st.took < 0 && st.tn < 4 * st.order.length ? 6 : 0;
  return discard(s, pick(c => (dead.get(c) <= least + slack ? dead.get(c) * 5 + value(c) : 1e6 + dead.get(c))));
}
/** Normal: what it is worth to keep a card (matched or promising, and what the next player would like). */
function normal(s, id, hand) {
  const st = s.table.st, next = after(st.order, id);
  const log = s.table.log, mine = log.slice(log.map(e => e[1]).lastIndexOf('start') + 1);
  const theirs = []; // what the next player holds for all to have seen
  for (const e of mine) { if (e[2] !== next) continue; if (e[1] === 'take') theirs.push(e[3]); else if (e[1] === 'discard' && theirs.includes(e[3])) theirs.splice(theirs.indexOf(e[3]), 1); }
  const thrown = mine.filter(e => e[1] === 'discard' && e[2] === next).map(e => e[3]);
  const count = new Map(); for (const c of [...hand, ...st.pile, ...theirs]) count.set(c, (count.get(c) || 0) + 1);
  const left = (p, k) => { if (p < 0 || p > 12) return 0; const c = ((p + 12) % 13) * 4 + k; return Math.max(0, st.packs - (count.get(c) || 0)) / st.packs; };
  const near = (a, b) => (place(a) === place(b) ? suit(a) !== suit(b) : suit(a) === suit(b) && Math.abs(place(a) - place(b)) <= 2);
  return c => {
    const p = place(c), k = suit(c);
    let v = 0;
    for (const o of without(hand, c)) {
      const q = place(o);
      if (q === p && suit(o) !== k) v += 2 * [0, 1, 2, 3].reduce((n, x) => n + (x === k || x === suit(o) ? 0 : left(p, x)), 0);
      else if (suit(o) === k && Math.abs(p - q) === 1) v += 2 * (left(Math.min(p, q) - 1, k) + left(Math.max(p, q) + 1, k));
      else if (suit(o) === k && Math.abs(p - q) === 2) v += 2 * left((p + q) / 2, k);
    }
    v *= 2;
    v -= points(c) * (0.5 + Math.min(1, st.tn / (6 * st.order.length)));
    if (theirs.some(t => near(t, c))) v += 5;
    if (thrown.some(t => near(t, c))) v -= 2;
    return v;
  };
}
