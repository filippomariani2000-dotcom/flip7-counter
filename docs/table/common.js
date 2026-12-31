// What the seven table games share: secret hands, the Italian pack, teams, who plays next. No DOM.
import * as C from '../party/core.js';
/** A secret as text for the table document, and back. Scrambled, not locked: fine among friends. */
export const seal = (s, v) => C.hide(s, v), open = (s, x) => (x ? C.peek(s, x) : null);
/** Italian cards are 0..39: rank = c % 10 (0 ace … 6 seven, 7 jack, 8 knight, 9 king), suit = c / 10 | 0 (cups, coins, swords, clubs).
    With several packs the same number comes more than once. */
export const rank = c => c % 10, suit = c => Math.floor(c / 10), COINS = 1;
export const pack40 = (packs = 1) => C.shuffle(Array.from({ length: 40 * packs }, (_, i) => i % 40));
/** Those at the table in seating order, starting after `from` (the dealer), or by chance. */
export function seating(s, from = null) {
  const ids = C.seats(s).map(p => p.id), i = ids.indexOf(from), k = i < 0 ? C.rand(ids.length) : (i + 1) % ids.length;
  return [...ids.slice(k), ...ids.slice(0, k)];
}
/** Two teams sitting alternately when the number is even and at least four: { id: 0 | 1 }, else null. */
export const teams = (order, on = true) => (on && order.length >= 4 && order.length % 2 === 0 ? Object.fromEntries(order.map((id, i) => [id, i % 2])) : null);
/** The next one in `order` after id for whom ok(id) holds; id itself when nobody else is left. */
export function after(order, id, ok = () => true) { const i = order.indexOf(id); for (let k = 1; k <= order.length; k++) { const n = order[(i + k) % order.length]; if (ok(n)) return n; } return id; }
/** Whoever has the turn may play; so may the leader, for somebody who is away. */
export const may = (s, id) => !!id && !!s.me && !s.table.ended && (id === s.me || C.isLeader(s));
