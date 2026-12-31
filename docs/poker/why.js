// Why the chips of a finished hand moved, worked out from its page in the record. No screen here.
// Only the cards in `p.hands` (turned over by their owners) are ever read: folded hands stay secret.
import { score, handName, RANKS } from './cards.js';
import { pots } from './game.js';

const cat = v => Math.floor(v / 15 ** 5);
// How many of the ordered five make the hand itself; the others are kickers.
const MADE = [1, 2, 4, 3, 5, 5, 5, 4, 5, 5];
/** The best five of five to seven cards, the ones that make the hand first. */
export function bestFive(cards) {
  const five = (l, n) => (n === 0 ? [[]] : l.length < n ? [] : [...five(l.slice(1), n - 1).map(r => [l[0], ...r]), ...five(l.slice(1), n)]);
  let out = null, top = -1;
  for (const h of five(cards, 5)) { const v = score(h); if (v > top) { top = v; out = h; } }
  if (!out) return [];
  const t = cat(top), count = {}; for (const c of out) count[c >> 2] = (count[c >> 2] || 0) + 1;
  const run = t === 4 || t === 8, plain = run || t === 5; // straights and flushes go by rank alone
  out.sort((a, b) => (plain ? 0 : count[b >> 2] - count[a >> 2]) || (b >> 2) - (a >> 2) || (a & 3) - (b & 3));
  if (run && out[0] >> 2 === 12 && out[1] >> 2 === 3) out.push(out.shift()); // five high: the ace counts as one
  return out;
}
/** What decided between the winning cards and the next best ones. */
export function compare(win, lose) {
  const a = score(win), b = score(lose);
  if (a === b) return { k: 'tie' };
  if (cat(a) !== cat(b)) return { k: 'better', win: handName(a), lose: handName(b) };
  const x = bestFive(win), y = bestFive(lose), i = x.findIndex((c, k) => c >> 2 !== y[k] >> 2);
  return { k: i < MADE[cat(a)] ? 'high' : 'kicker', rank: RANKS[x[i] >> 2] };
}
export const sentence = r => ({
  fold: () => 'Everybody else folded',
  better: () => `${r.win} beats ${r.lose}`,
  high: () => `Same hand, the higher cards win: ${r.rank}`,
  kicker: () => `Same hand, the higher kicker wins: ${r.rank}`,
  tie: () => 'A tie: the pot is split',
  chose: () => 'The leader chose the winner',
  side: () => 'Side pots: an all-in player wins only what each other player matched',
})[r.k]();
/** {reasons, winners, best: {id: five cards}, back: {id: uncalled chips returned}}. Old pages may give nothing. */
export function explain(p) {
  const put = p?.put || {}, won = p?.won || {}, hands = p?.hands || {}, log = p?.log || [], board = p?.board;
  const all = [...new Set([...Object.keys(put), ...log.map(e => e[0])])], folded = log.filter(e => e[1] === 'f').map(e => e[0]);
  const live = all.filter(id => !folded.includes(id)), back = {};
  for (const id of all) { const n = (put[id] || 0) - Math.max(0, ...all.filter(x => x !== id).map(x => put[x] || 0)); if (n > 0) back[id] = n; }
  const winners = Object.keys(won).filter(id => won[id] > (back[id] || 0)), out = { reasons: [], winners, best: {}, back: {} };
  if (!log.length) return out;
  if (live.length < 2) { out.reasons.push({ k: 'fold' }); return out; }
  out.back = back;
  const contested = pots({ in: all, put, folded }).filter(q => q.who.length > 1);
  const sides = different => { if (contested.length > 1 && winners.length > 1 && different) out.reasons.push({ k: 'side' }); };
  if (!board) { // real cards on the table: only the leader saw them
    if (Object.keys(hands).length || !winners.length) return out;
    out.reasons.push({ k: 'chose' });
    sides(true);
    if (winners.length > 1 && contested.length === 1) out.reasons.push({ k: 'tie' });
    return out;
  }
  if (board.length !== 5) return out;
  const cards = id => [...board, ...hands[id]], rank = id => score(cards(id));
  for (const id of winners) if (hands[id]) out.best[id] = bestFive(cards(id));
  const who = (contested[0]?.who || []).filter(id => hands[id]).sort((a, b) => rank(b) - rank(a));
  if (who.length && won[who[0]]) {
    const tied = who.filter(id => rank(id) === rank(who[0])), next = who[tied.length];
    if (tied.length > 1) out.reasons.push({ k: 'tie' });
    else if (next) out.reasons.push(compare(cards(who[0]), cards(next)));
  }
  sides(new Set(winners.filter(id => hands[id]).map(rank)).size > 1);
  return out;
}
