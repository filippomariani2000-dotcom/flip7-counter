// What the taking games (Scopa, Rubamazzo) share: captures, the deal of a round, the turn and the moves. No DOM.
// Cards are shuffled once, at the start of the round, so going back never brings a better card.
import * as C from '../party/core.js';
import { seal, open, rank, suit, COINS, pack40, seating, after, may } from './common.js';
export const SETTEBELLO = 10 * COINS + 6, KING = 10 * COINS + 9;
export const value = c => rank(c) + 1;
/** How much one would like to have a card. */
export const worth = c => 1 + (suit(c) === COINS ? 2 : 0) + (c === SETTEBELLO ? 10 : c === KING ? 8 : 0) + (rank(c) === 6 ? 3 : 0) + (rank(c) === 5 || rank(c) === 0 ? 1 : 0);
export const total = (cards, f) => cards.reduce((a, c) => a + f(c), 0);
/** What card c may take from the table, as lists of positions: one card of the same value if there is one, else every set that adds up to it.
    Sets made of the same cards count once; the most valuable come first. */
export function captures(table, c) {
  const v = value(c), at = table.map((_, i) => i).sort((a, b) => table[a] - table[b]), out = [];
  const same = at.filter((i, k) => value(table[i]) === v && table[i] !== table[at[k - 1]]);
  if (same.length) out.push(...same.map(i => [i]));
  else (function add(from, sum, set) {
    for (let k = from; k < at.length && out.length < 500; k++) {
      const i = at[k], n = sum + value(table[i]);
      if (n > v || (k > from && table[i] === table[at[k - 1]])) continue;
      if (n === v) out.push([...set, i]); else add(k + 1, n, [...set, i]);
    }
  })(0, 0, []);
  const w = l => total(l.map(i => table[i]), worth);
  return out.sort((a, b) => w(b) - w(a)).slice(0, 12);
}
/** Three cards each, or as many as go round equally; what can never be dealt goes on the table. */
export function deal(s, st, deck) {
  const n = st.order.length, k = Math.min(3, Math.floor(deck.length / n));
  for (const id of st.order) st.hands[id] = seal(s, deck.splice(0, k));
  if (deck.length < n) st.table.push(...deck.splice(0));
  st.deck = seal(s, deck); st.left = deck.length;
}
/** A new round: the next dealer, one pack for every 6 players, four cards on the table. */
export function round(s, t, fits = () => true) {
  const old = t.st, dealer = seating(s, old?.dealer ?? null)[0], order = seating(s, dealer), packs = Math.ceil(order.length / 6);
  let deck; do deck = pack40(packs); while (!fits(deck.slice(0, 4)));
  const st = { ph: 'play', n: (old?.n || 0) + 1, dealer, order, i: 0, hands: {}, table: deck.splice(0, 4), last: null, ev: null };
  deal(s, st, deck);
  t.st = st; t.past = []; // no going back to before the cards were dealt: that would be a new deal
  C.note(t, 'start', st.n, dealer);
}
export const turn = s => { const st = s.table?.st; return st?.ph === 'play' ? st.order[st.i] : null; };
export const handOf = (s, id) => open(s, s.table?.st?.hands[id]) || [];
/** Takes card i out of the hand of the player, or null when this is not a legal move (k = which way, needed when there is a choice). */
export function move(s, i, k, ways_, fn) {
  const id = turn(s); if (!may(s, id)) return null;
  const hand = handOf(s, id); if (hand[i] == null) return null;
  const list = ways_(s, i), way = list.length ? list[k ?? (list.length === 1 ? 0 : -1)] : null;
  if (list.length && !way) return null;
  return C.change(s, t => { const st = t.st, [c] = hand.splice(i, 1); st.hands[id] = seal(s, hand); fn(t, id, c, way); });
}
/** Takes these positions off the table. */
export const lift = (st, take) => { const got = take.map(i => st.table[i]); st.table = st.table.filter((_, i) => !take.includes(i)); return got; };
export const over = (s, st) => !st.left && st.order.every(id => !open(s, st.hands[id])?.length);
/** After a move: the next who has cards, or new cards, or the end of the round. */
export function next(s, t, finish) {
  const st = t.st, id = st.order[st.i];
  if (over(s, st)) return finish(s, t);
  if (st.order.every(p => !open(s, st.hands[p])?.length)) deal(s, st, open(s, st.deck));
  st.i = st.order.indexOf(after(st.order, id, p => open(s, st.hands[p])?.length > 0));
}
/** Those who have won the game: somebody at the goal and alone at the top (a team counts as one). */
export function winners(s, t, goal, side = id => id) {
  const ids = t.st.order.filter(id => C.here(s, id)), of = id => t.score[id] || 0, top = Math.max(0, ...ids.map(of)), who = ids.filter(id => of(id) === top);
  return top >= goal && new Set(who.map(side)).size === 1 ? who : null;
}
