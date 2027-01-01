// Tressette and maraffone: follow suit, three beats two beats ace, points in thirds. Maraffone adds a briscola named by a player.
// Italian cards 0..39. st.mar tells the two games apart. No DOM.
import * as C from '../party/core.js';
import { seal, open, rank, suit, pack40, seating, teams, after, may, COINS } from './common.js';
export const MIN = 2;
/** Ranks from the strongest down: three, two, ace, king, knight, jack, 7, 6, 5, 4. */
export const ORDER = [2, 1, 0, 9, 8, 7, 6, 5, 4, 3];
export const strength = c => 10 - ORDER.indexOf(rank(c));
/** What a card is worth, in thirds of a point: ace 3, two, three and figures 1. */
export const thirds = c => (rank(c) === 0 ? 3 : rank(c) < 3 || rank(c) > 6 ? 1 : 0);
export const total = cards => cards.reduce((n, c) => n + thirds(c), 0);
export const SIGNALS = ['busso', 'striscio', 'volo'];
/** Who takes the trick [[id, card]…]: the highest briscola (br, -1 without), else the highest of the suit led; the first of two equals. */
export function winner(trick, br) {
  let best = trick[0];
  for (const p of trick.slice(1)) if (suit(p[1]) === suit(best[1]) ? strength(p[1]) > strength(best[1]) : suit(p[1]) === br) best = p;
  return best[0];
}
/** The cards for n players: two get ten each and draw the rest, more get them all, without the 4s (then 5s) that do not divide. */
export function deckFor(n) {
  const packs = n === 2 ? 1 : Math.ceil(n / 5); let out = n === 2 ? 0 : (40 * packs) % n, deck = pack40(packs);
  const drop = ok => { deck = deck.filter(c => !(out && ok(c) && out--)); };
  drop(c => rank(c) === 3 && suit(c) !== COINS); drop(c => rank(c) === 4); // the 4 of coins names the first briscola
  return deck;
}
const bySuit = (a, b) => suit(a) - suit(b) || strength(b) - strength(a);
export const handOf = (s, id) => open(s, s.table.st?.hands[id]) || [];
/** What a hand declares in tressette: ['nap', suit, points, cards] and ['set', rank, points, cards]. With `card`, only what that new card makes. */
export function declares(hand, card = null) {
  const out = [], of = (r, k) => hand.filter(c => rank(c) === r && (k == null || suit(c) === k));
  for (let k = 0; k < 4; k++) {
    const sets = Math.min(...[0, 1, 2].map(r => of(r, k).length)), fresh = card == null || (rank(card) < 3 && suit(card) === k && of(rank(card), k).length === sets);
    if (sets && fresh) for (let i = 0; i < (card == null ? sets : 1); i++) out.push(['nap', k, 3, [2, 1, 0].map(r => k * 10 + r)]);
  }
  for (const r of [2, 1, 0]) { const l = of(r); if (l.length >= 3 && (card == null || rank(card) === r)) out.push(['set', r, l.length, l]); }
  return out;
}
const maraffa = (hand, br) => [0, 1, 2].every(r => hand.includes(br * 10 + r));
/** Deals a hand; mar: 1 for maraffone. */
export function deal(s, mar) {
  const was = s.table?.st, ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN || (was && was.ph !== 'over')) return null;
  return C.change(s, t => {
    // The deal moves on: whoever played first last time deals now.
    let order = seating(s, was?.order.find(id => C.here(s, id))); const n = order.length, deck = deckFor(n), each = n === 2 ? 10 : deck.length / n, hands = {};
    for (const id of order) hands[id] = deck.splice(0, each).sort(bySuit);
    let four = null; // in the first hand of maraffone whoever holds the 4 of coins begins
    if (mar && !was) { const k = order.findIndex(id => hands[id].includes(COINS * 10 + 3)); if (k >= 0) { four = order[k]; order = [...order.slice(k), ...order.slice(0, k)]; } }
    const st = t.st = { mar, ph: mar ? 'suit' : 'play', r: (was?.r || 0) + 1, order, dealer: order[n - 1], turn: order[0], four, hands: Object.fromEntries(order.map(id => [id, seal(s, hands[id])])), deck: seal(s, deck), n: deck.length,
      br: -1, tm: t.opts.teams && teams(order) ? 1 : 0, trick: [], sig: null, last: null, drew: null, took: {}, pts: seal(s, {}), got: seal(s, {}), decl: [], due: null, res: null, fixed: 1 };
    C.note(t, 'start', st.r, st.dealer);
    if (!mar) {
      const due = order.flatMap(id => declares(hands[id]).map(d => [id, ...d]));
      if (n === 2) declare(t, due); else st.due = seal(s, due); // two say it before the first trick, more players after it
    }
  });
}
function declare(t, list) { for (const d of list) { t.st.decl.push(d); C.note(t, 'decl', ...d); } }
export const turn = s => { const st = s.table?.st; return st && ['suit', 'play'].includes(st.ph) ? st.turn : null; };
/** The two teams or each on their own: lists of ids. */
export function sides(st) {
  if (st.tm) { const of = teams(st.order); return [0, 1].map(k => st.order.filter(id => of[id] === k)); }
  return st.order.map(id => [id]);
}
function move(s, ph, id, fn) {
  const st = s.table?.st; if (!st || st.ph !== ph || id !== st.turn || !may(s, id)) return null;
  return C.change(s, t => { delete t.st.fixed; return fn(t, t.st); });
}
/** Maraffone: whoever begins names the briscola, then leads. */
export function call(s, k, id = s.me) {
  if (![0, 1, 2, 3].includes(k)) return null;
  return move(s, 'suit', id, (t, st) => { st.ph = 'play'; st.br = k; C.note(t, 'call', id, k); });
}
/** May the card at position i be played? The suit led must be followed. */
export const fits = (st, hand, i) => hand[i] != null && (!st.trick.length || suit(hand[i]) === suit(st.trick[0][1]) || !hand.some(c => suit(c) === suit(st.trick[0][1])));
/** Words to the partner, only for whoever leads in a team game, and they must be true. */
export const signals = st => st.ph === 'play' && !!st.tm && !st.trick.length;
export function honest(hand, i, sig) {
  const more = hand.filter((c, k) => k !== i && suit(c) === suit(hand[i]));
  return sig === 'busso' || (sig === 'volo' ? !more.length : sig === 'striscio' && more.some(c => strength(c) <= 7));
}
/** Plays the card at position i of the hand of whoever has the turn, with one of SIGNALS if wanted. */
export function play(s, i, sig = null, id = s.me) {
  const st0 = s.table?.st; if (st0?.ph !== 'play' || !Number.isInteger(i)) return null;
  const was = handOf(s, st0.turn); if (!fits(st0, was, i) || (sig && !(s.table.opts.signals && signals(st0) && honest(was, i, sig)))) return null;
  return move(s, 'play', id, (t, st) => {
    const first = !Object.keys(st.took).length, lead = !st.trick.length, hand = [...was], [card] = hand.splice(i, 1);
    st.hands[id] = seal(s, hand); st.trick.push([id, card]); st.drew = null; if (lead) st.sig = sig;
    if (st.mar && first && maraffa(was, st.br) && (!t.opts.maraffa || (lead && card === st.br * 10))) declare(t, [[id, 'mar', st.br, 3, [2, 1, 0].map(r => st.br * 10 + r)]]);
    if (st.trick.length < st.order.length) { st.turn = after(st.order, id); return; }
    const w = winner(st.trick, st.br), cards = st.trick.map(p => p[1]), pts = open(s, st.pts), got = open(s, st.got);
    pts[w] = (pts[w] || 0) + total(cards); got[w] = [...(got[w] || []), ...cards]; st.took[w] = (st.took[w] || 0) + 1;
    st.last = { t: st.trick, w, sig: st.sig }; st.trick = []; st.sig = null; st.turn = w; C.note(t, 'trick', w, st.br, st.last.t, st.last.sig);
    if (st.due) { declare(t, open(s, st.due)); st.due = null; }
    const deck = open(s, st.deck);
    if (deck.length) { // two players: the winner draws first, and everybody sees the cards
      st.drew = [];
      for (const p of [w, after(st.order, w)]) { const c = deck.shift(), h = [...handOf({ ...s, table: t }, p), c].sort(bySuit); st.hands[p] = seal(s, h); st.drew.push([p, c]); if (!st.mar) declare(t, declares(h, c).map(d => [p, ...d])); }
      st.deck = seal(s, deck); st.n = deck.length;
    }
    const end = st.order.every(p => !open(s, st.hands[p]).length);
    if (end) pts[w] += 3; // the last trick is worth a point
    st.pts = seal(s, pts); st.got = seal(s, got);
    if (end) finish(s, t, pts, got);
  });
}
/** For each side: [ids, thirds from cards and last trick, points declared, points of the hand]; thirds left over are lost. */
const tally = (st, pts) => sides(st).map(ids => { const n = ids.reduce((n, id) => n + (pts[id] || 0), 0), more = st.decl.filter(d => ids.includes(d[0])).reduce((n, d) => n + d[3], 0); return [ids, n, more, Math.floor(n / 3) + more]; });
/** The game ends here: only this side scores, and reaches the goal. */
function wins(t, side) { for (const id of side[0]) C.add(t, id, Math.max(side[3], t.opts.goal - (t.score[id] || 0))); t.st.win = side[0]; }
/** Calling out: whoever has the turn says that their side has reached the goal. Right, they win; wrong, the other side does. Two sides only. */
export function canClaim(s) {
  const st = s.table?.st; if (st?.ph !== 'play' || !s.table.opts.claim || sides(st).length !== 2 || st.order.some(id => (s.table.score[id] || 0) >= s.table.opts.goal)) return false;
  // Offered only when it could be true, which says nothing about the cards taken.
  const me = sides(st).find(x => x.includes(st.turn)), more = st.decl.filter(d => me.includes(d[0])).reduce((n, d) => n + d[3], 0);
  return Object.keys(st.took).length + more > 0 && Math.max(...me.map(id => s.table.score[id] || 0)) + more + 11 * Math.ceil(st.order.length / 5) >= s.table.opts.goal;
}
export function claim(s, id = s.me) {
  if (!canClaim(s)) return null;
  return move(s, 'play', id, (t, st) => {
    const list = tally(st, open(s, st.pts)), got = open(s, st.got), mine = list.find(x => x[0].includes(id)), n = Math.max(...mine[0].map(p => t.score[p] || 0)) + mine[3], ok = n >= t.opts.goal ? 1 : 0, side = ok ? mine : list.find(x => x !== mine);
    st.ph = 'over'; wins(t, side); st.res = { s: list, c: list.map(([ids]) => ids.flatMap(p => got[p] || [])), won: side[0], last: null, all: null, big: null, claim: [id, ok, n] };
    C.note(t, 'claim', id, ok, n, t.opts.goal, list);
  });
}
/** Tressette between two sides: [name, games it is worth, ids] when one of them, or one player of a team, took everything. */
function everything(st, pts) {
  const raw = id => (pts[id] || 0) - (id === st.last.w ? 3 : 0), sum = ids => ids.reduce((n, id) => n + raw(id), 0), took = ids => ids.reduce((n, id) => n + (st.took[id] || 0), 0);
  const rest = ids => st.order.filter(id => !ids.includes(id)), find = (list, ok) => list.find(ids => took(ids) && ok(rest(ids))), one = st.tm ? st.order.map(id => [id]) : [], none = r => !took(r), poor = r => sum(r) < 3;
  for (const [name, games, list, ok] of [['stramazzone', 8, one, r => poor(r) && !none(r)], ['cappottone', 6, one, none], ['stramazzo', 3, sides(st), r => poor(r) && !none(r)], ['cappotto', 2, sides(st), none]]) { const ids = find(list, ok); if (ids) return [name, games, ids]; }
  return null;
}
function finish(s, t, pts, got) {
  const st = t.st; st.ph = 'over';
  const list = tally(st, pts), big = !st.mar && list.length === 2 ? everything(st, pts) : null;
  const sweep = big && t.opts.capot ? list.find(x => x[0].includes(big[2][0])) : null;
  if (sweep) wins(t, sweep); else for (const [ids, , , p] of list) for (const id of ids) C.add(t, id, p);
  const best = Math.max(...list.map(x => x[3])), top = list.filter(x => x[3] === best), all = list.find(x => x[0].reduce((n, id) => n + (st.took[id] || 0), 0) * st.order.length === Object.values(got).flat().length);
  st.res = { s: list, c: list.map(([ids]) => ids.flatMap(id => got[id] || [])), won: top.length === 1 ? top[0][0] : [], last: st.last.w, all: all ? all[0] : null, big, claim: null };
  if (sweep) st.res.won = sweep[0];
  C.note(t, 'end', list, st.last.w, big);
  if (sweep) return;
  // Highest score at or over the goal wins the game; if two sides are equal, one more hand.
  const score = ids => Math.max(...ids.map(id => t.score[id] || 0)), high = Math.max(...list.map(x => score(x[0]))), first = list.filter(x => score(x[0]) === high);
  if (high >= t.opts.goal && first.length === 1) st.win = first[0][0];
}

/* ---------- a simple player ---------- */
const least = list => [...list].sort((a, b) => thirds(a) - thirds(b) || strength(a) - strength(b))[0];
function choose(s, id) {
  const st = s.table.st, hand = handOf(s, id), br = st.br, can = hand.filter((c, i) => fits(st, hand, i)), us = sides(st).find(x => x.includes(id)), plain = can.filter(c => suit(c) !== br), low = list => least(list.some(c => suit(c) !== br) ? list.filter(c => suit(c) !== br) : list);
  if (!st.trick.length) {
    const gone = new Set([...Object.values(open(s, st.got)).flat(), ...hand]), boss = c => ORDER.slice(0, ORDER.indexOf(rank(c))).every(r => gone.has(suit(c) * 10 + r));
    const sure = (plain.length ? plain : can).filter(boss).sort((a, b) => thirds(b) - thirds(a) || strength(b) - strength(a))[0];
    return sure ?? low(can);
  }
  const best = winner(st.trick, br), worth = total(st.trick.map(p => p[1])), end = st.trick.length === st.order.length - 1, now = st.trick.find(p => p[0] === best)[1];
  if (us.includes(best)) return end || strength(now) === 10 || (suit(now) === br && suit(st.trick[0][1]) !== br) ? [...(plain.length ? plain : can)].sort((a, b) => thirds(b) - thirds(a) || strength(a) - strength(b))[0] : low(can);
  const wins = can.filter(c => winner([...st.trick, [id, c]], br) === id), cheap = end ? [...wins].sort((a, b) => (suit(a) === br) - (suit(b) === br) || thirds(b) - thirds(a) || strength(a) - strength(b))[0] : [...wins].sort((a, b) => (suit(a) === br) - (suit(b) === br) || strength(b) - strength(a))[0];
  return cheap != null && (suit(cheap) !== br || suit(st.trick[0][1]) === br || worth >= 1) && (end || worth >= 1 || strength(cheap) === 10) ? cheap : low(can);
}
export function auto(s) {
  const id = turn(s); if (!id) return null; const st = s.table.st, hand = handOf(s, id);
  if (st.ph === 'suit') {
    const value = k => { const h = hand.filter(c => suit(c) === k); return h.length * 6 + h.reduce((n, c) => n + Math.max(0, strength(c) - 5), 0) + (maraffa(hand, k) ? 20 : 0); };
    return call(s, [0, 1, 2, 3].sort((a, b) => value(b) - value(a))[0], id);
  }
  const ace = st.mar && !Object.keys(st.took).length && !st.trick.length && maraffa(hand, st.br) ? hand.indexOf(st.br * 10) : -1;
  return play(s, ace >= 0 ? ace : hand.indexOf(choose(s, id)), null, id);
}
