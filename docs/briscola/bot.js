// How a bot plays briscola. It sees its own hand, the table, the turned card and what was played before (anybody can count that).
import * as C from '../party/core.js';
import { turn, handOf, deckFor, winner, points, strength, ORDER, bid, call, play } from './game.js';
import { open, rank, suit } from '../table/common.js';

const total = cards => cards.reduce((n, c) => n + points(c), 0);
const SUITS = [0, 1, 2, 3], TWO = 9;

/* ---------- the auction of the five ---------- */
// How good a suit is to call in: its length, its ace and three, and a little for those of the other suits.
const power = (hand, k) => hand.reduce((n, c) => n + (suit(c) === k ? 1 + (rank(c) === 0 || rank(c) === 2 ? 0.5 : 0) : rank(c) === 0 || rank(c) === 2 ? 0.2 : 0), 0);
const strongest = hand => [...SUITS].sort((a, b) => power(hand, b) - power(hand, a))[0];
function auction(s, id, hand, level) {
  const b = s.table.st.bid, k = strongest(hand), p = power(hand, k);
  let r = b.pos + 1; while (r <= TWO && hand.includes(k * 10 + ORDER[r])) r++;
  if (level === 1) return bid(s, r <= 3 && p >= 3.5 && !C.rand(3) ? 'r' + r : 'pass', id);
  const most = p >= 6 ? TWO : p >= 5.4 ? 7 : p >= 4.8 ? 5 : p >= 4.2 ? 3 : -1;
  if (r <= most) return bid(s, 'r' + r, id);
  return bid(s, b.pos === TWO && b.need < 61 + Math.floor(p - 6) * 5 ? 'n' + (b.need + 1) : 'pass', id);
}
function naming(s, id, hand, level) {
  const free = SUITS.filter(k => !hand.includes(k * 10 + ORDER[s.table.st.bid.pos])), list = free.length ? free : SUITS;
  return call(s, level === 1 && C.rand(2) ? C.oneOf(list) : [...list].sort((a, b) => power(hand, b) - power(hand, a))[0], id);
}

/* ---------- the cards ---------- */
/** How likely it is, from 0 to 1, that this seat takes the side of `id`. The partner is known only to who holds the called card, until it is played. */
function friend(st, id, hand) {
  if (!st.call) {
    const i = st.order.indexOf(id);
    return p => (p === id || (st.tm && st.order.indexOf(p) % 2 === i % 2) ? 1 : 0);
  }
  const mate = st.shown || (hand.includes(st.called) ? id : null);
  return p => {
    if (p === id) return 1;
    if (mate) { const callers = x => x === st.caller || x === mate; return callers(p) === callers(id) ? 1 : 0; }
    return id === st.caller ? 0.25 : p === st.caller ? 0 : 0.65;
  };
}
/** The cards this seat has not seen. */
function unseen(s, hand) {
  const st = s.table.st;
  const left = deckFor(st.order.length).sort((a, b) => a - b), seen = [...hand, ...st.trick.map(p => p[1]), ...(open(s, st.pile) || []), ...(st.n && st.top != null ? [st.top] : [])];
  for (const c of seen) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); }
  return left;
}
// What it costs to part with a card that could take a trick later.
const keep = (c, br) => (suit(c) === br ? 4 + strength(c) * 0.96 + points(c) * 0.5 : points(c) >= 10 ? 3 : points(c) * 0.18 + strength(c) * 0.05);
/** The last cards of two players: the other hand is what is left, so every line is played out. Points for `me` minus the other's. */
function solve(br, mine, theirs, trick, myTurn) {
  if (!mine.length && !theirs.length) return [0];
  const hand = myTurn ? mine : theirs; let best = null;
  hand.forEach((c, i) => {
    const rest = hand.filter((_, k) => k !== i), a = myTurn ? rest : mine, b = myTurn ? theirs : rest, t = [...trick, [myTurn ? 1 : 0, c]];
    let v;
    if (t.length < 2) v = solve(br, a, b, t, !myTurn)[0];
    else { const w = winner(t, br); v = (w ? 1 : -1) * total([t[0][1], c]) + solve(br, a, b, [], !!w)[0]; }
    if (!best || (myTurn ? v > best[0] : v < best[0])) best = [v, i];
  });
  return best;
}
function think(s, id, st, hand) {
  const br = st.br, left = unseen(s, hand), pot = total(st.trick.map(p => p[1]));
  if (st.order.length === 2 && !st.n && left.length === hand.length - (st.trick.length ? 1 : 0))
    return solve(br, hand, left, st.trick.map(p => [0, p[1]]), true)[1];
  const ally = friend(st, id, hand), at = st.order.indexOf(id), later = Array.from({ length: st.order.length - st.trick.length - 1 }, (_, k) => st.order[(at + k + 1) % st.order.length]);
  const values = hand.map(c => {
    const trick = [...st.trick, [id, c]], holder = winner(trick, br), top = trick.find(p => p[0] === holder)[1], worth = pot + points(c);
    // Will it hold? Each opponent still to play may have a card that beats it, and uses a briscola more readily on a rich trick.
    const beat = left.filter(x => winner([[0, top], [1, x]], br) === 1), tr = beat.filter(x => suit(x) === br && suit(top) !== br).length, plain = beat.length - tr;
    const use = worth >= 10 ? 0.9 : worth >= 3 ? 0.65 : 0.35, odds = left.length ? (plain * 0.55 + tr * use) / left.length : 0;
    let p = ally(holder);
    for (const q of later) p *= 1 - (1 - ally(q)) * (1 - (1 - Math.min(1, odds)) ** handOf(s, q).length);
    return (0.3 * p - (1 - p)) * worth - keep(c, br); // what may be lost weighs more than what may be won
  });
  return values.indexOf(Math.max(...values));
}
// A beginner: often any card, else takes what can be taken with as little as possible.
function guess(st, id, hand) {
  if (C.rand(5) < 3) return C.rand(hand.length);
  const cheap = l => [...l].sort((a, b) => points(a) - points(b) || strength(a) - strength(b))[0];
  const wins = st.trick.length ? hand.filter(c => winner([...st.trick, [id, c]], st.br) === id) : [];
  return hand.indexOf(cheap(wins.length ? wins : hand));
}

export const bot = (s, id, level) => {
  if (turn(s) !== id) return null;
  const st = s.table.st, hand = handOf(s, id);
  if (st.ph === 'bid') return auction(s, id, hand, level);
  if (st.ph === 'suit') return naming(s, id, hand, level);
  return play(s, level === 1 ? guess(st, id, hand) : think(s, id, st, hand), id);
};
