// Gin rummy. Cards are 0..51 as in party/cards.js (rank = c >> 2 with 0 = two and 12 = ace, suit = c & 3).
// The ace is only low. With more packs the same number comes more than once.
import * as C from '../party/core.js';
import { seal, open as unseal, seating, after, may } from '../table/common.js';
export const MIN = 2, HAND = 10, CHUNK = 400;
export const OPTS = {
  goal: { label: 'Game to', def: 100, vals: [[50, '50 points'], [100, '100 points'], [200, '200 points']] },
  limit: { label: 'You can knock with', def: 10, vals: [[10, '10 points or less'], [0, 'Only gin'], [1, 'The first card decides']] },
  crowd: { label: 'With more than two', def: 0, vals: [[0, 'All together'], [1, 'Two play, winner stays']] },
};

/** Place in a run: 0 is the ace, 12 the king. */
export const place = c => ((c >> 2) + 1) % 13;
export const points = c => Math.min(10, place(c) + 1);
export const total = cards => cards.reduce((n, c) => n + points(c), 0);
const suit = c => c & 3;

/* ---------- sets, runs and the best way to arrange a hand ---------- */
/** 'set', 'run' or null. */
export function meld(cards) {
  if (!Array.isArray(cards) || cards.length < 3) return null;
  if (cards.every(c => place(c) === place(cards[0]))) return new Set(cards.map(suit)).size === cards.length ? 'set' : null;
  if (cards.some(c => suit(c) !== suit(cards[0]))) return null;
  const p = cards.map(place).sort((a, b) => a - b);
  return p.every((v, i) => !i || v === p[i - 1] + 1) ? 'run' : null;
}
/** Every set and run in the hand, as bits of the positions, listed under the lowest one. */
function candidates(hand) {
  const under = hand.map(() => []), add = m => under[31 - Math.clz32(m & -m)].push(m);
  const ranks = new Map(), suits = [[], [], [], []];
  hand.forEach((c, i) => {
    if (!ranks.has(place(c))) ranks.set(place(c), [[], [], [], []]);
    ranks.get(place(c))[suit(c)].push(i); (suits[suit(c)][place(c)] ||= []).push(i);
  });
  for (const by of ranks.values()) { // one card of each suit, at least three suits
    let picks = [[0, 0]];
    for (const l of by) picks = picks.flatMap(([m, n]) => [[m, n], ...l.map(i => [m | 1 << i, n + 1])]);
    for (const [m, n] of picks) if (n >= 3) add(m);
  }
  for (const by of suits) for (let lo = 0; lo < 11; lo++) {
    let masks = [0];
    for (let p = lo; p < 13 && by[p]; p++) { masks = masks.flatMap(m => by[p].map(i => m | 1 << i)); if (p - lo >= 2) masks.forEach(add); }
  }
  return under;
}
/** Least deadwood of the cards in a mask; exact, remembered for every mask. */
function solver(hand) {
  const under = candidates(hand), value = hand.map(points), memo = new Int16Array(1 << hand.length).fill(-1); memo[0] = 0;
  const solve = mask => {
    if (memo[mask] >= 0) return memo[mask];
    const i = 31 - Math.clz32(mask & -mask);
    let v = value[i] + solve(mask & ~(1 << i));
    for (const m of under[i]) if (v > 0 && (m & mask) === m) v = Math.min(v, solve(mask & ~m));
    return (memo[mask] = v);
  };
  return { solve, under, value };
}
const pickOf = (hand, mask) => hand.filter((_, i) => mask >> i & 1);
/** A meld in the order it is shown. */
export const inOrder = m => [...m].sort((a, b) => place(a) - place(b) || suit(a) - suit(b));
/** All different ways to reach the least deadwood: [{ dead, melds, loose }], at most `most`. */
export function arrangements(hand, most = 24, sv = solver(hand), full = (1 << hand.length) - 1) {
  const dead = sv.solve(full), out = [], seen = new Set();
  const go = (mask, melds, loose) => {
    if (out.length >= most) return;
    if (!mask) {
      const a = { dead, melds: melds.map(m => inOrder(pickOf(hand, m))), loose: inOrder(pickOf(hand, loose)) };
      const k = `${a.melds.map(String).sort().join('/')}|${a.loose}`; if (!seen.has(k)) { seen.add(k); out.push(a); }
      return;
    }
    const i = 31 - Math.clz32(mask & -mask), v = sv.solve(mask);
    for (const m of sv.under[i]) if ((m & mask) === m && sv.solve(mask & ~m) === v) go(mask & ~m, [...melds, m], loose);
    if (sv.value[i] + sv.solve(mask & ~(1 << i)) === v) go(mask & ~(1 << i), melds, loose | 1 << i);
  };
  go(full, [], 0);
  return out;
}
export const arrange = hand => arrangements(hand, 1)[0];
export const deadwood = hand => solver(hand).solve((1 << hand.length) - 1);
/** The meld with one card more, or null. */
export const extend = (m, c) => (meld([...m, c]) === meld(m) ? inOrder([...m, c]) : null);
/** The best arrangement when cards may also be laid off on the knocker's melds, one after the other:
    { dead, melds, loose, off: [[card, which meld]] }. Every possible way of laying off is tried. */
export function layOff(hand, theirs) {
  const sv = solver(hand), full = (1 << hand.length) - 1, seen = new Set();
  let top = { dead: sv.solve(full), mask: 0, off: [] };
  const go = (mask, melds, off) => {
    const k = `${mask}:${melds.map(m => m.join()).join('/')}`; if (seen.has(k)) return; seen.add(k);
    const dead = sv.solve(full & ~mask); if (dead < top.dead) top = { dead, mask, off };
    for (let i = 0; i < hand.length; i++) if (!(mask >> i & 1)) melds.forEach((m, j) => {
      const e = extend(m, hand[i]); if (e) go(mask | 1 << i, melds.map((v, n) => (n === j ? e : v)), [...off, [hand[i], j]]);
    });
  };
  go(0, theirs, []);
  const a = arrangements(hand, 1, sv, full & ~top.mask)[0];
  return { ...a, off: top.off };
}
/** What a knock is worth. `hands` = the opponents' hands, `kind` 0 knock, 1 gin, 2 big gin.
    Points won by the knocker are positive in `p`, by the opponent negative. */
export function compare(mine, hands, kind) {
  let best = null;
  for (const k of arrangements(mine)) {
    const opp = hands.map(h => {
      const a = kind ? { ...arrange(h), off: [] } : layOff(h, k.melds);
      const p = kind === 2 ? 31 + a.dead : kind === 1 ? 25 + a.dead : a.dead > k.dead ? a.dead - k.dead : -(k.dead - a.dead + 25);
      return { ...a, p };
    });
    const net = opp.reduce((n, o) => n + o.p, 0);
    if (!best || net > best.net) best = { k, opp, net };
  }
  return best;
}
/** The discard that leaves the least deadwood; `not` may not be thrown (the card just taken). */
export function bestDiscard(hand, not = -1) {
  let top = null;
  const sv = solver(hand), full = (1 << hand.length) - 1;
  hand.forEach((c, i) => {
    if (c === not && hand.indexOf(c) === hand.lastIndexOf(c)) return;
    const dead = sv.solve(full & ~(1 << i));
    // Among equals: keep what may still become a meld, throw the high card.
    const near = hand.reduce((n, o, j) => { if (j === i) return n; const d = Math.abs(place(o) - place(c)); return n + (place(o) === place(c) ? 3 : suit(o) === suit(c) ? (d === 1 ? 3 : d === 2 ? 1 : 0) : 0); }, 0);
    const v = dead * 1000 + near * 12 - points(c);
    if (!top || v < top.v) top = { c, dead, v };
  });
  return top;
}

/* ---------- the table ---------- */
export const handOf = (s, id) => unseal(s, s.table.st.hands[id]) || [];
export const playing = st => st?.ph === 'play' || st?.ph === 'first';
export const turn = s => (playing(s.table?.st) ? s.table.st.turn : null);
const chunks = (s, deck) => Array.from({ length: Math.ceil(deck.length / CHUNK) }, (_, i) => seal(s, deck.slice(i * CHUNK, (i + 1) * CHUNK)));
export const deckOf = s => s.table.st.deck.flatMap(x => unseal(s, x) || []);
export const packsFor = n => Math.ceil(n / 3);
const hold = (s, st, id, hand) => { st.hands[id] = seal(s, hand); st.cnt[id] = hand.length; };

/** Who sits down for the next hand: { order (the dealer last), queue }. */
function seats(s, was) {
  const ids = C.seats(s).map(p => p.id), is = id => ids.includes(id);
  if (s.table.opts.crowd === 1 && ids.length > 2) {
    let table, queue = [], sat = [];
    if (!was) { const r = seating(s); table = r.slice(0, 2); queue = r.slice(2); }
    else {
      table = was.order.filter(is); queue = (was.queue || []).filter(id => is(id) && !table.includes(id));
      queue.push(...ids.filter(id => !table.includes(id) && !queue.includes(id)));
      while (table.length > 2) queue.unshift(table.pop()); // the option has just changed
      if (!was.void && table.includes(was.loser) && queue.length) { table = table.filter(id => id !== was.loser); queue.push(was.loser); }
    }
    while (table.length < 2) { const q = queue.shift(); table.push(q); sat.push(q); }
    // Who has just sat down deals in the place of the loser; after a void hand the same one.
    const dealer = [was?.void && was.dealer, sat[0], was?.loser, table[0]].find(id => table.includes(id));
    return { order: [...table.filter(id => id !== dealer), dealer], queue };
  }
  let dealer;
  if (!was) dealer = seating(s)[0];
  else if (was.void && is(was.dealer)) dealer = was.dealer;
  else if (ids.length === 2 && is(was.loser)) dealer = was.loser;
  else dealer = seating(s, was.dealer)[0];
  return { order: seating(s, dealer), queue: [] };
}
export function start(s) {
  if (!C.isLeader(s)) return null;
  const was = s.table.st; if (was && (was.win || playing(was))) return null;
  if (C.seats(s).length < MIN) return null;
  return C.change(s, t => {
    const { order, queue } = seats(s, was), dealer = order.at(-1), packs = packsFor(order.length);
    const deck = C.shuffle(Array.from({ length: packs * 52 }, (_, i) => i % 52));
    const hands = Object.fromEntries(order.map(id => [id, seal(s, deck.splice(-HAND))]));
    const up = deck.pop(), opt = t.opts.limit, lim = opt !== 1 ? opt : place(up) === 0 ? 0 : points(up);
    t.st = { ph: 'first', n: (was?.n || 0) + 1, goal: t.opts.goal, lim, okl: opt === 1 ? 1 : 0, order, queue, dealer, turn: order[0], tn: 0, drawn: 0, took: -1, must: 0, passes: 0,
      hands, cnt: Object.fromEntries(order.map(id => [id, HAND])), deck: chunks(s, deck), left: deck.length, pile: [up], packs, ev: null };
    C.note(t, 'start', t.st.n, dealer, up, t.st.okl ? lim : -1);
  });
}

/* ---------- the end of a hand ---------- */
/** Nobody gets points. `why` is 0 when the stock is down to two cards, 1 when too few are left. */
function voided(t, why) { const st = t.st; st.ph = 'over'; st.void = 1; st.loser = null; st.drawn = 0; C.note(t, 'void', why); }
function finish(s, t, id, mine, kind) {
  const st = t.st, others = st.order.filter(o => o !== id);
  const { k, opp } = compare(mine, others.map(o => unseal(s, st.hands[o]) || []), kind);
  st.ph = 'over'; st.knocker = id; st.kind = kind; st.res = { [id]: { d: k.dead, m: k.melds, o: [], x: k.loose, p: 0 } };
  C.note(t, 'knock', id, kind, k.dead, st.lim, [...k.melds, k.loose]);
  others.forEach((o, i) => {
    const a = opp[i];
    st.res[o] = { d: a.dead, m: a.melds, o: a.off.map(e => e[0]), x: a.loose, p: Math.max(0, -a.p) };
    st.res[id].p += Math.max(0, a.p);
    C.note(t, 'vs', id, o, kind, k.dead, a.dead, a.p, [...a.melds, a.off.map(e => e[0]), a.loose]);
  });
  for (const o of st.order) C.add(t, o, st.res[o].p);
  // In a game of two the one without points has lost the hand.
  st.loser = others.length === 1 ? (st.res[id].p ? others[0] : id) : null;
  const ids = Object.keys(t.score), top = Math.max(0, ...ids.map(o => t.score[o]));
  if (top >= st.goal) { st.win = ids.filter(o => t.score[o] === top); C.note(t, 'win', st.win); }
}
/** The leader's phone ends a hand that fewer than two are left to play. */
export function abandon(s) {
  const st = s.table?.st;
  if (!C.isLeader(s) || s.table.ended || !playing(st) || st.order.filter(id => C.here(s, id)).length >= MIN) return null;
  return C.change(s, t => voided(t, 1), false);
}

/* ---------- moves ---------- */
const NOT_YET = 'First take the card or pass';
// Each rule says why a move is not allowed (a sentence), or gives the change to make.
const RULES = {
  draw(s, st) {
    if (st.ph === 'first') return NOT_YET;
    if (st.drawn) return 'You have already drawn';
    return t => {
      const x = t.st, deck = deckOf(s), c = deck.pop();
      x.deck = chunks(s, deck); x.left = deck.length; x.must = 0;
      hold(s, x, x.turn, [...handOf(s, x.turn), c]); x.drawn = 1; x.ev = ['draw', x.turn];
    };
  },
  take(s, st) {
    if (st.drawn) return 'You have already drawn';
    if (st.must) return 'Everybody passed: draw from the stock';
    if (!st.pile.length) return 'The discard pile is empty';
    return t => {
      const x = t.st, c = x.pile.pop();
      hold(s, x, x.turn, [...handOf(s, x.turn), c]); x.ph = 'play'; x.drawn = 1; x.took = c; x.ev = ['take', x.turn, c]; C.note(t, 'take', x.turn, c);
    };
  },
  pass(s, st) {
    if (st.ph !== 'first') return 'You can pass only on the first card';
    return t => {
      const x = t.st, id = x.turn; x.passes++; x.tn++; x.ev = ['pass', id]; C.note(t, 'pass', id);
      x.turn = after(x.order, id);
      if (x.passes >= x.order.length) { x.ph = 'play'; x.turn = x.order[0]; x.must = 1; }
    };
  },
  discard(s, st, c) {
    if (!st.drawn) return st.ph === 'first' ? NOT_YET : 'Draw a card first';
    const hand = without(handOf(s, st.turn), c); if (!hand) return 'You do not have these cards';
    if (c === st.took && !hand.includes(c)) return 'You just took that card: discard another one';
    return t => {
      const x = t.st, id = x.turn; x.pile.push(c); hold(s, x, id, hand); C.note(t, 'discard', id, c); x.ev = ['discard', id, c];
      x.drawn = 0; x.took = -1; x.tn++;
      if (x.left <= 2) return voided(t, 0);
      x.turn = after(x.order, id);
    };
  },
  /** Knock by discarding c face down; c = null lays down all 11 cards (big gin). */
  knock(s, st, c) {
    if (!st.drawn) return st.ph === 'first' ? NOT_YET : 'Draw a card first';
    const held = handOf(s, st.turn), big = c == null, hand = big ? held : without(held, c);
    if (!hand) return 'You do not have these cards';
    if (!big && c === st.took && !hand.includes(c)) return 'You just took that card: discard another one';
    const d = deadwood(hand);
    if (big && d) return 'Some cards are not matched';
    if (d > st.lim) return st.lim ? 'Too much deadwood to knock' : 'In this hand you can knock only with gin';
    return t => {
      const x = t.st, id = x.turn; hold(s, x, id, hand); x.down = big ? -1 : c; x.ev = ['knock', id, big ? 2 : d ? 0 : 1];
      x.drawn = 0; x.took = -1; x.tn++;
      finish(s, t, id, hand, big ? 2 : d ? 0 : 1);
    };
  },
};
/** The hand without one card, or null when it is not there. */
export function without(hand, c) { const i = hand.indexOf(c); return i < 0 ? null : hand.filter((_, k) => k !== i); }
/** Why this move is not possible right now, or '' when it is. */
export function why(s, name, ...args) {
  if (!may(s, turn(s))) return 'It is not your turn';
  const r = RULES[name](s, s.table.st, ...args); return typeof r === 'string' ? r : '';
}
const move = name => (s, ...args) => {
  if (!may(s, turn(s))) return null;
  const r = RULES[name](s, s.table.st, ...args); return typeof r === 'function' ? C.change(s, r) : null;
};
export const draw = move('draw'), take = move('take'), pass = move('pass'), discard = move('discard'), knock = move('knock');

/* ---------- playing for somebody ---------- */
/** Take the top discard only when it goes into a meld and the deadwood gets smaller. */
function wants(hand, top) {
  const more = [...hand, top], d = bestDiscard(more, top);
  return d.dead < deadwood(hand) && arrange(without(more, d.c)).melds.some(m => m.includes(top));
}
export function auto(s) {
  const id = turn(s); if (!may(s, id)) return null;
  const st = s.table.st, hand = handOf(s, id), top = st.pile.at(-1);
  if (!st.drawn) {
    if (top != null && !st.must && wants(hand, top)) return take(s);
    return st.ph === 'first' ? pass(s) : draw(s);
  }
  if (!deadwood(hand)) return knock(s, null);
  const d = bestDiscard(hand, st.took);
  return d.dead <= st.lim ? knock(s, d.c) : discard(s, d.c);
}
