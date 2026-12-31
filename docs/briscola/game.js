// Briscola: alone, in two teams, or five with a secret partner (briscola chiamata). Italian cards 0..39.
// The deck is shuffled once per round; its first card is drawn next and the turned briscola is its last.
import * as C from '../party/core.js';
import { seal, open, rank, suit, pack40, seating, teams, after, may } from '../table/common.js';
export const MIN = 2, SUGGESTED = [2, 5];
export const EXTRA = ['With 3 players one 2 is left out, and with more than 6 more packs are shuffled together, leaving out some 2s (then 4s) so that everybody gets as many cards.', 'Of two identical cards the first one played wins.'];
export const OPTS = {
  goal: { label: 'Rounds to win', def: 3, vals: [[1, '1 round'], [2, '2 rounds'], [3, '3 rounds'], [5, '5 rounds']] },
  teams: { label: 'Teams', def: 1, vals: [[1, 'Two teams when even'], [0, 'Everyone alone']] },
  call: { label: 'With 5 players', def: 1, vals: [[1, 'Secret partner'], [0, 'Everyone alone']] },
};
/** Ranks from the strongest down: ace, three, king, knight, jack, 7, 6, 5, 4, 2. The auction goes down this list. */
export const ORDER = [0, 2, 9, 8, 7, 6, 5, 4, 3, 1];
const POINTS = [11, 0, 10, 0, 0, 0, 0, 2, 3, 4], TWO = 9;
export const points = c => POINTS[rank(c)], strength = c => 10 - ORDER.indexOf(rank(c));
const total = cards => cards.reduce((n, c) => n + points(c), 0);
/** Who takes the trick [[id, card]…]: the highest briscola, else the highest of the suit led; the first of two equals. */
export function winner(trick, br) {
  let best = trick[0];
  for (const p of trick.slice(1)) if (suit(p[1]) === suit(best[1]) ? strength(p[1]) > strength(best[1]) : suit(p[1]) === br) best = p;
  return best[0];
}
/** The whole deck for n players: enough packs, without the 2s (then 4s) that do not divide. */
export function deckFor(n) {
  const packs = Math.ceil(n / 6); let out = (40 * packs) % n, deck = pack40(packs);
  for (const low of [1, 3]) deck = deck.filter(c => !(out && rank(c) === low && out--));
  return deck;
}
const bySuit = (a, b) => suit(a) - suit(b) || strength(b) - strength(a);
export const handOf = (s, id) => open(s, s.table.st?.hands[id]) || [];
export function start(s) {
  const was = s.table?.st, ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN || (was && was.ph !== 'over')) return null;
  return C.change(s, t => {
    // The deal moves on: whoever played first last round deals now.
    const order = seating(s, was?.order.find(id => C.here(s, id))), n = order.length, call = n === 5 && t.opts.call ? 1 : 0, deck = deckFor(n);
    const each = call ? 8 : 3, hands = {};
    for (const id of order) { const h = deck.splice(0, each); hands[id] = seal(s, call ? h.sort(bySuit) : h); }
    const top = call ? null : deck[0]; if (!call) deck.push(deck.shift()); // turned up, drawn last
    const st = t.st = { ph: call ? 'bid' : 'play', r: (was?.r || 0) + 1, order, dealer: order[n - 1], turn: order[0], hands, deck: seal(s, deck), n: deck.length, top, br: top == null ? -1 : suit(top),
      tm: !call && t.opts.teams && teams(order) ? 1 : 0, call, trick: [], last: null, took: {}, pts: seal(s, {}), pile: seal(s, []), got: seal(s, {}), res: null, fixed: 1 };
    if (call) Object.assign(st, { bid: { pos: -1, by: null, need: 61, out: [] }, caller: null, mate: null, called: null, shown: null });
    C.note(t, 'start', st.r, st.dealer);
  });
}
export const turn = s => { const st = s.table?.st; return st && ['bid', 'suit', 'play'].includes(st.ph) ? st.turn : null; };
/** The two sides or each on their own: lists of ids. In a call game the caller's side comes first. */
export function sides(st, mate) {
  if (st.call) { const a = st.caller === mate ? [mate] : [st.caller, mate]; return [a, st.order.filter(id => !a.includes(id))]; }
  if (st.tm) { const of = teams(st.order); return [0, 1].map(k => st.order.filter(id => of[id] === k)); }
  return st.order.map(id => [id]);
}
function move(s, ph, id, fn) {
  const st = s.table?.st; if (!st || st.ph !== ph || id !== st.turn || !may(s, id)) return null;
  return C.change(s, t => { delete t.st.fixed; return fn(t, t.st); });
}
/** The auction: 'pass', 'r' and a place in ORDER (a lower card), or after the 2 'n' and the points needed. */
export function bid(s, v, id = s.me) {
  const st = s.table?.st; if (st?.ph !== 'bid') return null;
  const b = st.bid, k = String(v).slice(1) | 0, rankBid = v === 'r' + k && k > b.pos && k <= TWO, more = v === 'n' + k && b.pos === TWO && k > b.need && k <= 120;
  if (v !== 'pass' && !rankBid && !more) return null;
  return move(s, 'bid', id, (t, st) => {
    const b = st.bid;
    if (v === 'pass') { b.out.push(id); C.note(t, 'pass', id); }
    else { if (rankBid) b.pos = k; else b.need = k; b.by = id; C.note(t, 'bid', id, b.pos, b.need); }
    const left = st.order.filter(p => !b.out.includes(p));
    if (!left.length) { st.ph = 'over'; st.res = { passed: 1 }; C.note(t, 'passed'); }
    else if (left.length === 1 && b.by === left[0]) { st.ph = 'suit'; st.turn = st.caller = b.by; }
    else st.turn = after(st.order, id, p => !b.out.includes(p));
  });
}
/** The winner of the auction names the suit: it is briscola, and whoever holds that card is the partner. */
export function call(s, k, id = s.me) {
  if (![0, 1, 2, 3].includes(k)) return null;
  return move(s, 'suit', id, (t, st) => {
    const card = k * 10 + ORDER[st.bid.pos];
    Object.assign(st, { ph: 'play', br: k, called: card, turn: st.order[0], mate: seal(s, st.order.find(p => open(s, st.hands[p]).includes(card))) });
    C.note(t, 'call', id, card, st.bid.need);
  });
}
/** Plays the card at position i of the hand of whoever has the turn. */
export function play(s, i, id = s.me) {
  const st0 = s.table?.st; if (st0?.ph !== 'play' || !Number.isInteger(i) || handOf(s, st0.turn)[i] == null) return null;
  return move(s, 'play', id, (t, st) => {
    const hand = open(s, st.hands[id]), [card] = hand.splice(i, 1); st.hands[id] = seal(s, hand); st.trick.push([id, card]);
    if (card === st.called) st.shown = id;
    if (st.trick.length < st.order.length) { st.turn = st.order[(st.order.indexOf(id) + 1) % st.order.length]; return; }
    const w = winner(st.trick, st.br), cards = st.trick.map(p => p[1]), pts = open(s, st.pts);
    pts[w] = (pts[w] || 0) + total(cards); st.pts = seal(s, pts); st.took[w] = (st.took[w] || 0) + 1; st.pile = seal(s, [...open(s, st.pile), ...cards]);
    const got = open(s, st.got) || {}; got[w] = [...(got[w] || []), ...cards]; st.got = seal(s, got);
    st.last = { t: st.trick, w }; st.trick = []; st.turn = w; C.note(t, 'trick', w, st.br, st.last.t);
    const deck = open(s, st.deck);
    if (deck.length) { // the winner draws first
      const k = st.order.indexOf(w);
      for (const p of [...st.order.slice(k), ...st.order.slice(0, k)]) if (deck.length) st.hands[p] = seal(s, [...open(s, st.hands[p]), deck.shift()]);
      st.deck = seal(s, deck); st.n = deck.length;
    }
    if (st.order.every(p => !open(s, st.hands[p]).length)) finish(s, t, pts);
  });
}
function finish(s, t, pts) {
  const st = t.st, mate = open(s, st.mate), list = sides(st, mate).map(ids => [ids, ids.reduce((n, id) => n + (pts[id] || 0), 0)]), d = {};
  st.ph = 'over';
  const got = open(s, st.got) || {}, c = list.map(([ids]) => ids.flatMap(id => got[id] || []));
  const full = c.every((l, k) => total(l) === list[k][1]), shown = list.map(([ids, n], k) => [ids, n, full ? c[k].filter(points) : []]); // for the record
  if (st.call) {
    const [us, them] = list, alone = us[0].length === 1, made = us[1] >= st.bid.need ? 1 : 0, sign = made ? 1 : -1;
    for (const id of them[0]) d[id] = -sign;
    for (const id of us[0]) d[id] = sign * (alone ? 4 : id === st.caller ? 2 : 1);
    st.shown = mate; st.res = { s: list, d, made, won: made ? us[0] : them[0] }; C.note(t, made ? 'made' : 'failed', st.caller, mate, us[1], st.bid.need, shown);
  } else {
    const best = Math.max(...list.map(x => x[1])), top = list.filter(x => x[1] === best), won = top.length === 1 ? top[0][0] : [];
    for (const id of won) d[id] = 1;
    st.res = { s: list, d, won }; C.note(t, won.length ? 'won' : 'tie', won, best, shown);
  }
  // The cards of each side, to show what the points are made of (not for a round begun before they were kept).
  if (full) st.res.c = c;
  for (const [id, n] of Object.entries(d)) C.add(t, id, n);
  const win = st.order.filter(id => (t.score[id] || 0) >= t.opts.goal);
  if (!st.call && st.res.won.length && win.length) st.win = win;
}

/* ---------- a simple player ---------- */
const cost = (c, br) => points(c) * 10 + (suit(c) === br ? 100 : 0) + strength(c);
const bestSuit = hand => [0, 1, 2, 3].map(k => { const h = hand.filter(c => suit(c) === k); return { k, n: h.length, v: h.length * 20 + total(h) + h.reduce((n, c) => n + strength(c), 0) }; }).sort((a, b) => b.v - a.v)[0];
function choose(s, id) { // which card of the hand
  const st = s.table.st, hand = handOf(s, id), br = st.br, low = list => [...list].sort((a, b) => cost(a, br) - cost(b, br))[0];
  if (!st.trick.length) return hand.indexOf(low(hand));
  const best = winner(st.trick, br), worth = total(st.trick.map(p => p[1])), end = st.trick.length === st.order.length - 1;
  // Who is on my side, as far as this player knows.
  const mate = st.call ? open(s, st.mate) : null, us = st.call ? (id === mate && mate !== st.caller ? [id, st.caller] : id === st.caller && st.shown ? [id, st.shown] : st.shown && id !== st.caller ? st.order.filter(p => p !== st.caller && p !== st.shown) : [id]) : sides(st).find(x => x.includes(id));
  if (us.includes(best) && (end || points(st.trick.find(p => p[0] === best)[1]) >= 10)) { // load points on a partner
    const give = hand.filter(c => suit(c) !== br && points(c)).sort((a, b) => points(b) - points(a))[0];
    return hand.indexOf(give ?? low(hand));
  }
  const wins = us.includes(best) ? [] : hand.filter(c => winner([...st.trick, [id, c]], br) === id);
  const plain = wins.filter(c => suit(c) !== br).sort((a, b) => points(b) - points(a))[0];
  if (plain != null && worth + points(plain) >= 4) return hand.indexOf(plain);
  const cheap = low(wins);
  if (cheap != null && (worth >= 10 || (worth >= 3 && !points(cheap)))) return hand.indexOf(cheap);
  return hand.indexOf(low(hand));
}
export function auto(s) {
  const id = turn(s); if (!id) return null; const st = s.table.st, hand = handOf(s, id);
  if (st.ph === 'bid') { // only a strong suit speaks, naming the best card of it that is missing
    const b = bestSuit(hand); let k = st.bid.pos + 1; while (k <= TWO && hand.includes(b.k * 10 + ORDER[k])) k++;
    return bid(s, b.n >= 4 && k <= 4 ? 'r' + k : 'pass', id);
  }
  if (st.ph === 'suit') {
    const free = [0, 1, 2, 3].filter(k => !hand.includes(k * 10 + ORDER[st.bid.pos]));
    const of = k => hand.filter(c => suit(c) === k);
    return call(s, (free.length ? free : [0, 1, 2, 3]).sort((a, b) => of(b).length - of(a).length || total(of(b)) - total(of(a)))[0], id);
  }
  return play(s, choose(s, id), id);
}
