// How a bot plays 7 e 1/2 with cards on the phones. It sees what S.visible shows its seat, and counts the cards that are face up. No DOM.
import * as G from './game.js';
import * as S from './sette.js';

// A hand as far as its worth goes: the sum without the wild king, and whether it is there.
const FITS = [7, 6, 5, 4, 3, 2, 1, 0.5];
export const add = ([sum, king], c, wild) => (wild && !king && c === S.WILD ? [sum, 1] : [sum + S.points(c), king]);
export const worth = ([sum, king]) => (!king ? sum : sum ? sum + (FITS.find(v => sum + v <= 7.5) || 0.5) : 0.5);
const from = (cards, wild) => cards.reduce((h, c) => add(h, c, wild), [0, 0]);

/** The cards this seat has not seen, as [card, how many]. */
function unseen(s, h, id) {
  const n = Array(40).fill(S.packsFor(h.order.length + 1));
  if (h.deck.length) for (const x in h.cards) for (const c of S.visible(h, x, id)) if (c != null && n[c]) n[c]--; // how many are left is no secret; with none, a new pack comes
  return n.map((k, c) => [c, k]).filter(e => e[1]);
}
/** What a hand is expected to win when it is played in the best way: `stay(v)` is what it wins with v, `bust` what it loses. */
function plan(pool, wild, stay, bust) {
  const all = pool.reduce((n, e) => n + e[1], 0), memo = {};
  const best = h => { const v = worth(h); return v > 7.5 ? bust : v === 7.5 ? stay(v) : Math.max(stay(v), card(h)); };
  const card = h => (memo[h] ??= pool.reduce((n, [c, k]) => n + k * best(add(h, c, wild)), 0) / all);
  return { best, card };
}
/** How likely each total of the bank is, 8 when it busts: it is taken to draw up to 5. */
function bankTotals(pool, wild) {
  const all = pool.reduce((n, e) => n + e[1], 0), out = {}, memo = {};
  const go = h => { const v = worth(h); if (v > 7.5) return { 8: 1 }; if (v >= 5) return { [v]: 1 }; return (memo[h] ??= mix(h)); };
  const mix = h => { const r = {}; for (const [c, k] of pool) { const d = go(add(h, c, wild)); for (const v in d) r[v] = (r[v] || 0) + d[v] * k / all; } return r; };
  return Object.assign(out, mix([0, 0]));
}
const pick = a => a[Math.floor(Math.random() * a.length)];

function turn(s, id, level) {
  const t = S.table(s), h = t.hand, mine = from(h.cards[id], t.wild), v = worth(mine), bank = id === h.bank, { min, max } = S.betRange(s, id), first = !bank && !h.bet[id];
  const play = (type, bet) => S.act(s, type, first ? Math.max(min, Math.min(max, bet)) : undefined);
  // Easy: goes by feeling. It forgets the cards it has seen and what the others have, and stops a bit too soon or too late.
  if (level === 1) return play(v <= 3 || Math.random() < (v < 5 ? 0.6 : v < 6 ? 0.35 : 0.08) ? 'card' : 'stay', min + Math.floor(Math.random() * (max - min + 1)));
  const pool = unseen(s, h, id);
  if (!bank) {
    const b = bankTotals(pool, t.wild), sure = b[7.5] || 0;
    const { card } = plan(pool, t.wild, x => (x === 7.5 ? 2 * (1 - sure) - sure : Object.entries(b).reduce((n, [k, p]) => n + (+k > 7.5 || +k < x ? p : -p), 0)), -1);
    const stay = Object.entries(b).reduce((n, [k, p]) => n + (+k > 7.5 || +k < v ? p : -p), 0), more = card(mine), good = Math.max(stay, more);
    return play(more > stay ? 'card' : 'stay', good > 0.15 ? max : good > -0.05 ? Math.ceil((min + max) / 2) + pick([0, 0, -1]) : min);
  }
  // The bank weighs every hand still in: the cards it sees, and one it doesn't. People seldom stay with little.
  const foes = h.order.filter(x => h.done[x] === 'stay' || h.done[x] === 'mezzo').map(x => {
    const bet = h.bet[x] || 0, open = S.visible(h, x, id); if (h.done[x] === 'mezzo') return { bet, half: 1 };
    const up = from(open.filter(c => c != null), t.wild), odds = {}; let sum = 0;
    for (const [c, k] of pool) { const w = worth(add(up, c, t.wild)); if (w < 7.5) { const p = k * (w < 4 ? 0.15 : w < 5 ? 0.5 : 1); odds[w] = (odds[w] || 0) + p; sum += p; } }
    return { bet, odds: Object.entries(odds).map(([w, p]) => [+w, p / sum]) };
  });
  const stay = x => foes.reduce((n, f) => n + f.bet * (f.half ? (x === 7.5 ? 1 : -2) : f.odds.reduce((m, [w, p]) => m + (w <= x ? p : -p), 0)), 0);
  const { card } = plan(pool, t.wild, stay, -foes.reduce((n, f) => n + f.bet * (f.half ? 2 : 1), 0));
  return play(card(mine) > stay(v) ? 'card' : 'stay');
}
/** One step of the bot in seat `id`, as the document to send, or null: its card or stay, or the next round when it has the bank. */
export function bot(s, id, level) {
  const { hand } = S.table(s); if (!S.isOn(s)) return null;
  if (!hand) return S.bank(s) === id ? S.deal(s) : null;
  return hand.turn !== id ? null : turn(s, id, level) || S.act(s, 'stay', S.betRange(s, id).min);
}
/** What a bot does besides its cards: answers who asks it for chips, and buys some when it has none. */
export function chores(s, id) {
  return G.asBot(s, id, dev => {
    const r = G.requests(s)[0], have = G.chips(s, id); // it helps who has less, as long as it keeps half of what it began with
    if (r) return G.answer(s, r.from, r.k, have - r.n >= G.rules(s).start / 2 && G.chips(s, r.from) < have ? 'give' : 'no', dev) || G.answer(s, r.from, r.k, 'no', dev);
    return have <= 0 && !S.table(s).hand ? G.buy(s, 20, dev) : null;
  });
}
