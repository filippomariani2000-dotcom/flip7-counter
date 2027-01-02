// How a bot plays tressette and maraffone. It sees its own hand, the table, what was declared and what was taken (anybody can count that).
import * as C from '../party/core.js';
import { turn, handOf, deckFor, winner, strength, thirds, total, sides, fits, signals, honest, canClaim, call, play, claim } from './tricks.js';
import { open, rank, suit } from './common.js';

const SUITS = [0, 1, 2, 3];
const maraffa = (hand, k) => [0, 1, 2].every(r => hand.includes(k * 10 + r));
const value = (hand, k) => { const h = hand.filter(c => suit(c) === k); return h.length * 6 + h.reduce((n, c) => n + Math.max(0, strength(c) - 5), 0) + (maraffa(hand, k) ? 20 : 0); };
/** Has the side of `id` reached the goal, counting the cards it has taken and what it declared? */
function reached(s, id) {
  const st = s.table.st, us = sides(st).find(x => x.includes(id)), got = open(s, st.got), n = total(us.flatMap(p => got[p] || []));
  return Math.max(...us.map(p => s.table.score[p] || 0)) + Math.floor(n / 3) + st.decl.filter(d => us.includes(d[0])).reduce((n, d) => n + d[3], 0) >= s.table.opts.goal;
}
/** The cards this seat has not seen. */
function unseen(s, hand) {
  const st = s.table.st, left = deckFor(st.order.length).sort((a, b) => a - b), seen = [...hand, ...st.trick.map(p => p[1]), ...Object.values(open(s, st.got)).flat()];
  for (const c of seen) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); }
  return left;
}
const can = (cards, trick) => { const led = trick.length ? suit(trick[0][1]) : -1, f = cards.filter(c => suit(c) === led); return f.length ? f : cards; };
/** The last cards of two players: the other hand is what is left, so every line is played out. Thirds for `me` minus the other's. */
function solve(br, mine, theirs, trick, myTurn, lo, hi) {
  if (!mine.length && !theirs.length) return [0];
  const hand = myTurn ? mine : theirs; let best = null;
  for (const c of can(hand, trick)) {
    const rest = hand.slice(); rest.splice(rest.indexOf(c), 1);
    const a = myTurn ? rest : mine, b = myTurn ? theirs : rest, t = [...trick, [myTurn ? 1 : 0, c]];
    let v;
    if (t.length < 2) v = solve(br, a, b, t, !myTurn, lo, hi)[0];
    else {
      const w = winner(t, br), got = (w ? 1 : -1) * (total([t[0][1], c]) + (a.length || b.length ? 0 : 3));
      v = got + solve(br, a, b, [], !!w, lo - got, hi - got)[0];
    }
    if (!best || (myTurn ? v > best[0] : v < best[0])) best = [v, c];
    if (myTurn) lo = Math.max(lo, v); else hi = Math.min(hi, v);
    if (lo >= hi) break;
  }
  return best;
}
function think(s, id, hand, cards) {
  const st = s.table.st, br = st.br, left = unseen(s, hand), n = st.order.length;
  if (n === 2 && !st.n && hand.length <= 5 && left.length === hand.length - st.trick.length)
    return solve(br, hand, left, st.trick.map(p => [0, p[1]]), true, -99, 99)[1];
  const us = sides(st).find(x => x.includes(id)), at = st.order.indexOf(id), later = Array.from({ length: n - st.trick.length - 1 }, (_, k) => st.order[(at + k + 1) % n]);
  const pot = total(st.trick.map(p => p[1])), last = hand.length === 1 ? 3 : 0;
  const worth = cards.map(c => {
    const trick = [...st.trick, [id, c]], holder = winner(trick, br), top = trick.find(p => p[0] === holder)[1], led = suit(trick[0][1]);
    const count = ok => left.filter(ok).length, higher = count(x => suit(x) === suit(top) && strength(x) > strength(top));
    const inLed = count(x => suit(x) === led), trumps = br >= 0 && suit(top) !== br ? count(x => suit(x) === br) : 0;
    let p = us.includes(holder) ? 1 : 0;
    for (const q of later) if (!us.includes(q)) { // may an opponent still beat it, following suit or with a briscola?
      const k = handOf(s, q).length, of = m => (left.length ? 1 - (1 - m / left.length) ** k : 0), none = 1 - of(inLed);
      p *= suit(top) === led ? 1 - of(higher) - (trumps ? none * of(trumps) * (1 - of(higher)) : 0) : 1 - none * of(higher);
    }
    // Points that ride on the trick: what lies there, this card, what the others may still add.
    const ride = pot + thirds(c) + later.length * 0.8 + last;
    const keep = suit(c) === br ? 2 + strength(c) * 0.3 : rank(c) === 2 ? 2 : rank(c) === 1 ? 1.4 : 0;
    // An ace is better saved for a sure trick; low cards go first.
    return (p - 0.2 * (1 - p)) * ride - keep - strength(c) * 0.05 - (rank(c) === 0 ? (1 - p) * 5 : 0);
  });
  return cards[worth.indexOf(Math.max(...worth))];
}
// A beginner: often any card, else takes what can be taken, or gives as little as possible.
function guess(st, id, cards) {
  if (C.rand(5) < 3) return C.oneOf(cards);
  const least = l => [...l].sort((a, b) => thirds(a) - thirds(b) || strength(a) - strength(b))[0];
  const wins = st.trick.length ? cards.filter(c => winner([...st.trick, [id, c]], st.br) === id) : [];
  return least(wins.length ? wins : cards);
}
/** What to tell the partner with this lead, if it is allowed and true. */
function word(s, hand, i) {
  const st = s.table.st, c = hand[i];
  if (!s.table.opts.signals || !signals(st)) return null;
  const want = hand.some((x, k) => k !== i && suit(x) === suit(c) && rank(x) === 2) && strength(c) < 7 ? 'busso' : !hand.some((x, k) => k !== i && suit(x) === suit(c)) ? 'volo' : null;
  return want && honest(hand, i, want) ? want : null;
}

export const bot = (s, id, level) => {
  if (turn(s) !== id) return null;
  const st = s.table.st, hand = handOf(s, id);
  if (st.ph === 'suit') return call(s, level === 1 && C.rand(2) ? C.rand(4) : [...SUITS].sort((a, b) => value(hand, b) - value(hand, a))[0], id);
  if (level === 2 && canClaim(s) && reached(s, id)) return claim(s, id);
  const cards = hand.filter((c, i) => fits(st, hand, i));
  // The maraffa counts only when shown with the first lead, and at some tables that must be the ace.
  const ace = st.mar && !Object.keys(st.took).length && !st.trick.length && maraffa(hand, st.br) ? st.br * 10 : null;
  const card = level === 1 ? guess(st, id, cards) : ace ?? think(s, id, hand, cards), i = hand.indexOf(card);
  return play(s, i, level === 2 ? word(s, hand, i) : null, id);
};
