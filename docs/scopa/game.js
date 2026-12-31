// Scopa. Italian cards 0..39 (see table/common.js): a card is worth 1 (ace) to 10 (king). No DOM.
import * as C from '../party/core.js';
import { rank, suit, COINS, teams } from '../table/common.js';
import { captures, round, turn, handOf, move, lift, over, next, winners, worth, value, total, SETTEBELLO, KING } from '../table/take.js';
export { captures, deal, round, turn, handOf, move, lift, over, next, winners, worth, value, SETTEBELLO, KING } from '../table/take.js';
export const MIN = 2;
export const OPTS = {
  goal: { label: 'Points to win', def: 11, vals: [[11, '11 points'], [16, '16 points'], [21, '21 points']] },
  teams: { label: 'Teams', def: 1, vals: [[1, 'Two teams'], [0, 'Everyone alone']] },
  seven: { label: 'Settebello (7[coins])', def: 1, vals: [[1, '1 point'], [0, 'No points']] },
  king: { label: 'Re bello (R[coins])', def: 1, vals: [[1, '1 point'], [0, 'No points']] },
};
const PRIMIERA = [16, 12, 13, 14, 15, 18, 21, 10, 10, 10]; // by rank, ace first
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN || s.table.st?.ph === 'play') return null;
  return C.change(s, t => {
    round(s, t, four => four.filter(c => rank(c) === 9).length < 3);
    const st = t.st, two = teams(st.order, t.opts.teams);
    st.side = two || Object.fromEntries(st.order.map((id, i) => [id, i]));
    st.piles = Array.from({ length: two ? 2 : st.order.length }, () => []); st.scope = st.piles.map(() => 0);
  }, false);
}
/** The ways to play card i of whoever has the turn: none means it stays on the table. */
export function ways(s, i) {
  const st = s.table?.st, c = turn(s) ? handOf(s, turn(s))[i] : null;
  return c == null ? [] : captures(st.table, c).map(take => ({ take }));
}
/** The card of each suit that counts for primiera. */
export const primiera = cards => [0, 1, 2, 3].map(u => cards.filter(c => suit(c) === u).sort((a, b) => PRIMIERA[rank(b)] - PRIMIERA[rank(a)])[0]).filter(c => c != null);
/** The points of a round for every side: cards, coins, settebello and re bello (when they count), primiera and scope. A tie gives nobody the point. */
export function count(piles, scope, king = 1, seven = 1) {
  const rows = piles.map((p, i) => {
    const best = primiera(p);
    return { n: p.length, d: p.filter(c => suit(c) === COINS).length, sb: seven ? p.filter(c => c === SETTEBELLO).length : 0, rb: king ? p.filter(c => c === KING).length : 0, pr: best.length === 4 ? total(best, c => PRIMIERA[rank(c)]) : 0, sc: scope[i], won: [], t: 0 };
  });
  for (const k of ['n', 'd', 'pr']) { const top = Math.max(...rows.map(r => r[k])), who = rows.filter(r => r[k] === top); if (top > 0 && who.length === 1) who[0].won.push(k); }
  for (const r of rows) r.t = r.won.length + r.sb + r.rb + r.sc;
  return rows;
}
const counts = (opts, k) => (opts[k] ?? 1) > 0; // tables from before an option existed play with the point
/** Notes in the last move that `id` took the settebello or the re bello, when it is worth a point: st.ev.gem = [[id, card], …]. Every phone announces it. */
function gem(t, id, cards) {
  const found = [...new Set(cards)].filter(c => (c === SETTEBELLO && counts(t.opts, 'seven')) || (c === KING && counts(t.opts, 'king')));
  if (found.length) t.st.ev.gem = [...(t.st.ev.gem || []), ...found.map(c => [id, c])];
}
function finish(s, t) {
  const st = t.st;
  if (st.by) gem(t, st.by, st.table);
  if (st.last != null) st.piles[st.last].push(...st.table.splice(0)); // what is left goes to whoever took last
  const rows = count(st.piles, st.scope, t.opts.king, t.opts.seven);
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
    st.piles[side].push(...got, c); st.last = side; st.by = id; st.ev = { k: scopa ? 'scopa' : 'take', id, c, got }; gem(t, id, [...got, c]);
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
