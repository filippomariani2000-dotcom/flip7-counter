// How a bot plays Scala 40, one step at a time. It sees its own hand, the table, the discards and the record.
import * as C from '../party/core.js';
import { after } from '../table/common.js';
import { JOKER, OPENING, meld, extend, exchange, without, points, candidates, handOf, turn, canClose, why, draw, take, open, lay, add, swap, discard } from './game.js';

const rank = c => c >> 2, suit = c => c & 3, penalty = cards => cards.reduce((n, c) => n + points(c), 0);

/** The disjoint melds of the hand worth most by `worth`, leaving `keep` cards; `must` has to be in one. Exact, over bits of positions. */
export function cover(hand, keep, worth, must = null) {
  const n = hand.length, at = new Map(), found = new Map(); hand.forEach((c, i) => at.set(c, [...(at.get(c) || []), i]));
  for (const cards of candidates(hand)) {
    let masks = [0];
    for (const c of cards) masks = masks.flatMap(m => (at.get(c) || []).filter(i => !(m >> i & 1)).map(i => m | 1 << i));
    const v = worth(cards); for (const m of masks) found.set(m, { m, cards, v });
  }
  const under = hand.map(() => []); for (const e of found.values()) under[31 - Math.clz32(e.m & -e.m)].push(e);
  const f = new Int32Array(1 << n).fill(-1), by = Array(1 << n); f[0] = 0;
  let top = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    for (const e of under[31 - Math.clz32(mask & -mask)]) if ((e.m & mask) === e.m && f[mask ^ e.m] >= 0 && f[mask ^ e.m] + e.v > f[mask]) { f[mask] = f[mask ^ e.m] + e.v; by[mask] = e; }
    if (f[mask] <= f[top]) continue;
    let size = 0; for (let m = mask; m; m &= m - 1) size++;
    if (size <= n - keep && (must == null || at.get(must)?.some(i => mask >> i & 1))) top = mask;
  }
  const melds = []; for (let m = top; m; m ^= by[m].m) melds.push(by[m].cards);
  return { melds, v: f[top] };
}
const points40 = cards => meld(cards).points;

/** How much card c (one of the hand) may still make with the rest, counting the copies not yet seen. */
function promise(c, others, left) {
  let v = 0;
  for (const o of others) {
    if (o === JOKER) continue;
    if (rank(o) === rank(c)) { if (o !== c) v += 1 + [0, 1, 2, 3].filter(k => k !== suit(c) && k !== suit(o)).reduce((n, k) => n + left(rank(c) * 4 + k), 0); continue; }
    if (suit(o) !== suit(c)) continue;
    const place = x => (rank(x) === 12 ? (Math.min(rank(c), rank(o)) < 5 ? -1 : 12) : rank(x)), a = Math.min(place(c), place(o)), b = Math.max(place(c), place(o));
    const need = b - a === 1 ? [a - 1, b + 1] : b - a === 2 ? [a + 1] : [];
    if (need.length) v += (b - a === 1 ? 1 : 0.5) + need.filter(r => r >= -1 && r <= 12).reduce((n, r) => n + left((r < 0 ? 12 : r) * 4 + suit(c)), 0);
  }
  return v;
}

export function bot(s, id, level) {
  if (turn(s) !== id) return null;
  const st = s.table.st, hand = handOf(s, id), top = st.pile.at(-1), keep = canClose(st) ? 1 : 2, opened = st.opened[id], easy = level === 1;
  if (!st.drawn) {
    // Easy often overlooks what the discard would do for it.
    if (top != null && (!easy || C.rand(3) === 0)) {
      const more = [...hand, top];
      if (!opened) { const m = cover(more, keep, points40, top); if (m.v >= OPENING && !why(s, 'open', m.melds, 1)) return open(s, m.melds, 1); }
      else if (hand.length > 1 && cover(more, keep, penalty, top).v > cover(hand, keep, penalty).v) return take(s);
    }
    return draw(s);
  }
  // A move the rules accept, or nothing.
  const go = (name, fn, ...args) => (why(s, name, ...args) ? null : fn(s, ...args));
  let d;
  if (!opened) {
    // Easy waits for its third turn or a whim.
    if (!easy || st.tn >= 2 * st.order.length || C.rand(4) === 0) { const m = cover(hand, keep, points40); if (m.v >= OPENING && (d = go('open', open, m.melds, 0))) return d; }
  } else {
    if (st.jk) { // the jolly taken goes down first
      for (const m of candidates(hand)) if (m.includes(JOKER) && (d = go('lay', lay, m))) return d;
      for (let i = 0; i < st.table.length; i++) if ((d = go('add', add, i, [JOKER]))) return d;
    }
    const now = cover(hand, keep, penalty);
    if (!easy && !hand.includes(JOKER)) for (let i = 0; i < st.table.length; i++) for (const c of hand) {
      if (!exchange(st.table[i], c) || cover([...without(hand, [c]), JOKER], keep, penalty).v < now.v) continue;
      if ((d = go('swap', swap, i, c))) return d;
    }
    for (const m of now.melds) if ((d = go('lay', lay, m))) return d;
    const urgent = hand.length <= 3 || st.order.some(o => o !== id && st.cnt[o] <= 3);
    for (const c of hand) {
      if (c === JOKER && !urgent) continue;
      if (easy && (st.tn + c) % 3 === 0) continue; // it did not see that one
      for (let i = 0; i < st.table.length; i++) if (extend(st.table[i], c) && (d = go('add', add, i, [c]))) return d;
    }
  }
  const can = [...new Set(hand)].filter(c => !why(s, 'discard', c));
  if (!can.length) { // cannot happen by the rules; never leave the table waiting
    for (let i = 0; i < st.table.length; i++) for (const c of hand) if ((d = go('add', add, i, [c]))) return d;
    for (const m of candidates(hand)) if ((d = go('lay', lay, m))) return d;
    return null;
  }
  const plain = can.filter(c => c !== JOKER), from = plain.length ? plain : can;
  if (easy && C.rand(2) === 0) return discard(s, C.oneOf(from));
  const value = easy ? c => (without(hand, [c]).some(o => o !== JOKER && (rank(o) === rank(c) || (suit(o) === suit(c) && Math.abs(rank(o) - rank(c)) === 1))) ? 20 : 0) - points(c) + C.rand(12) : worth(s, id, hand, keep);
  // A round that goes in circles needs some luck.
  const ranked = from.map(c => [value(c) + (st.shuffles > 2 ? C.rand(60) : 0), c]).sort((a, b) => a[0] - b[0]);
  return discard(s, ranked[0][1]);
}
/** Normal: what it is worth to keep a card; the lowest goes. */
function worth(s, id, hand, keep) {
  const st = s.table.st, next = after(st.order, id), seen = [...hand, ...st.pile, ...st.table.flat()];
  const count = new Map(); for (const c of seen) count.set(c, (count.get(c) || 0) + 1);
  const left = c => Math.max(0, st.packs - (count.get(c) || 0)) / st.packs;
  // What the next player picked up in this round: its neighbours are better not thrown.
  const log = s.table.log, from = log.map(e => e[1]).lastIndexOf('start'), picked = log.slice(from + 1).filter(e => e[1] === 'take' && e[2] === next).map(e => e[3]);
  const short = st.order.some(o => o !== id && st.opened[o] && st.cnt[o] <= 5);
  const late = short ? 1.2 : st.opened[id] ? 0.7 : Math.min(1, st.tn / (st.order.length * 10));
  const held = cover(hand, keep, st.opened[id] ? penalty : points40).melds.flat();
  return c => {
    if (c === JOKER) return 1000;
    const others = without(hand, [c]);
    let v = promise(c, others, left) * 3 - points(c) * late;
    if (held.includes(c) && !others.includes(c)) v += 60;
    if (!st.opened[id]) v += (st.table.some(m => extend(m, c)) ? 2 : 0) + points(c) * 0.3 * (1 - late);
    for (const p of picked) if (p !== JOKER && (rank(p) === rank(c) || (suit(p) === suit(c) && Math.abs(rank(p) - rank(c)) <= 2))) v += 3;
    if (st.opened[next] && st.table.some(m => extend(m, c))) v += 2;
    return v;
  };
}
