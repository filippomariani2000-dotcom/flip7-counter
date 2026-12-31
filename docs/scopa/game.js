// Scopa. Italian cards 0..39 (see table/common.js): a card is worth 1 (ace) to 10 (king). No DOM.
// Cards are shuffled once, at the start of the round, so going back never brings a better card.
import * as C from '../party/core.js';
import { seal, open, rank, suit, COINS, pack40, seating, teams, after, may } from '../table/common.js';
export const MIN = 2;
export const OPTS = {
  goal: { label: 'Points to win', def: 11, vals: [[11, '11 points'], [16, '16 points'], [21, '21 points']] },
  teams: { label: 'Teams', def: 1, vals: [[1, 'Two teams'], [0, 'Everyone alone']] },
  king: { label: 'Re bello (king of [coins])', def: 1, vals: [[1, '1 point'], [0, 'No points']] },
};
export const SUGGESTED = [2, 4];
export const EXTRA = ['From 7 players there is one more pack every 6 players.', 'If the last cards cannot be shared equally, the spare ones go on the table.'];
export const SETTEBELLO = 10 * COINS + 6, KING = 10 * COINS + 9;
const PRIMIERA = [16, 12, 13, 14, 15, 18, 21, 10, 10, 10]; // by rank, ace first
export const value = c => rank(c) + 1;
/** How much one would like to have a card. */
export const worth = c => 1 + (suit(c) === COINS ? 2 : 0) + (c === SETTEBELLO ? 10 : c === KING ? 8 : 0) + (rank(c) === 6 ? 3 : 0) + (rank(c) === 5 || rank(c) === 0 ? 1 : 0);
const total = (cards, f) => cards.reduce((a, c) => a + f(c), 0);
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
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN || s.table.st?.ph === 'play') return null;
  return C.change(s, t => {
    round(s, t, four => four.filter(c => rank(c) === 9).length < 3);
    const st = t.st, two = teams(st.order, t.opts.teams);
    st.side = two || Object.fromEntries(st.order.map((id, i) => [id, i]));
    st.piles = Array.from({ length: two ? 2 : st.order.length }, () => []); st.scope = st.piles.map(() => 0);
  }, false);
}
export const turn = s => { const st = s.table?.st; return st?.ph === 'play' ? st.order[st.i] : null; };
export const handOf = (s, id) => open(s, s.table?.st?.hands[id]) || [];
/** The ways to play card i of whoever has the turn: none means it stays on the table. */
export function ways(s, i) {
  const st = s.table?.st, c = turn(s) ? handOf(s, turn(s))[i] : null;
  return c == null ? [] : captures(st.table, c).map(take => ({ take }));
}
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
/** The card of each suit that counts for primiera. */
export const primiera = cards => [0, 1, 2, 3].map(u => cards.filter(c => suit(c) === u).sort((a, b) => PRIMIERA[rank(b)] - PRIMIERA[rank(a)])[0]).filter(c => c != null);
/** The points of a round for every side: cards, coins, settebello, re bello (when it counts), primiera and scope. A tie gives nobody the point. */
export function count(piles, scope, king = 1) {
  const rows = piles.map((p, i) => {
    const best = primiera(p);
    return { n: p.length, d: p.filter(c => suit(c) === COINS).length, sb: p.filter(c => c === SETTEBELLO).length, rb: king ? p.filter(c => c === KING).length : 0, pr: best.length === 4 ? total(best, c => PRIMIERA[rank(c)]) : 0, sc: scope[i], won: [], t: 0 };
  });
  for (const k of ['n', 'd', 'pr']) { const top = Math.max(...rows.map(r => r[k])), who = rows.filter(r => r[k] === top); if (top > 0 && who.length === 1) who[0].won.push(k); }
  for (const r of rows) r.t = r.won.length + r.sb + r.rb + r.sc;
  return rows;
}
function finish(s, t) {
  const st = t.st;
  if (st.last != null) st.piles[st.last].push(...st.table.splice(0)); // what is left goes to whoever took last
  const rows = count(st.piles, st.scope, t.opts.king);
  st.ph = 'over'; st.sum = rows.map((r, k) => ({ ...r, ids: st.order.filter(id => st.side[id] === k) }));
  for (const r of st.sum) { for (const id of r.ids) C.add(t, id, r.t); }
  // for the record: the numbers of every side and the cards behind the points won (won: 1 cards, 2 coins, 4 primiera)
  C.note(t, 'end', st.n, st.sum.map(r => [r.ids, r.t]), rows.map((r, k) => [r.n, r.d, r.sb, r.rb, r.pr, r.sc, (r.won.includes('n') ? 1 : 0) + (r.won.includes('d') ? 2 : 0) + (r.won.includes('pr') ? 4 : 0),
    r.won.includes('pr') ? primiera(st.piles[k]) : [], r.won.includes('d') ? st.piles[k].filter(c => suit(c) === COINS) : [], st.up?.[k] || []]));
  const win = winners(s, t, t.opts.goal, id => st.side[id]); if (win) { st.win = win; C.note(t, 'win', win); }
}
export const play = (s, i, k) => move(s, i, k, ways, (t, id, c, way) => {
  const st = t.st, side = st.side[id];
  if (!way) { st.table.push(c); st.ev = { k: 'lay', id, c, got: [] }; C.note(t, 'lay', id, c); }
  else {
    const got = lift(st, way.take), scopa = !st.table.length && !over(s, st);
    st.piles[side].push(...got, c); st.last = side; st.ev = { k: scopa ? 'scopa' : 'take', id, c, got };
    if (scopa) { st.scope[side]++; (st.up ||= st.piles.map(() => []))[side].push(c); } // that card stays in sight
    C.note(t, st.ev.k, id, c, got);
  }
  next(s, t, finish);
});
/** A sensible move for whoever has the turn. */
export function auto(s) {
  if (!turn(s)) return null;
  const st = s.table.st, hand = handOf(s, turn(s)), sum = total(st.table, value); let best = null;
  hand.forEach((c, i) => {
    const list = captures(st.table, c);
    const options = list.length ? list.map((take, k) => [i, k, 100 + total(take.map(j => st.table[j]), worth) + worth(c) + (take.length === st.table.length ? 30 : 0)]) : [[i, undefined, -worth(c) - (sum + value(c) <= 10 ? 8 : 0)]];
    for (const o of options) if (!best || o[2] > best[2]) best = o;
  });
  return best && play(s, best[0], best[1]);
}
