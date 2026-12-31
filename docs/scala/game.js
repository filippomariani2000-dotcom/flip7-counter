// Scala 40, the Italian rummy. Cards are 0..51 as in party/cards.js (rank = c >> 2 with 0 = two and
// 12 = ace, suit = c & 3) and 52 is a jolly. A meld on the table is a list of cards; a run is kept
// from low to high, so the place of the jolly says which card it stands for.
import * as C from '../party/core.js';
import { seal, open as unseal, seating, after, may } from '../table/common.js';
export const MIN = 2, JOKER = 52, OPENING = 40, CHUNK = 400, WORN = 8;
export const OPTS = { goal: { label: 'Players are out', def: 101, vals: [[101, 'Over 101 points'], [201, 'Over 201 points']] } };
export const SUGGESTED = [2, 6];
export const EXTRA = ['With more than 6 players more packs are used, one for every 3 players, each with 2 jollies.', 'Turns take longer to come round.'];

const rank = c => c >> 2, suit = c => c & 3;
/** Points of a card left in the hand. */
export const points = c => (c === JOKER ? 25 : rank(c) === 12 ? 11 : Math.min(10, rank(c) + 2));
// Places in a run: 1 is the low ace, 11..13 the figures, 14 the high ace.
const worth = p => (p === 1 ? 1 : p === 14 ? 11 : Math.min(10, p));
const rankAt = p => (p === 1 || p === 14 ? 12 : p - 2);
const sum = a => a.reduce((x, y) => x + y, 0);

function asSet(cards) {
  const real = cards.filter(c => c !== JOKER);
  if (cards.length > 4 || real.some(c => rank(c) !== rank(real[0])) || new Set(real.map(suit)).size !== real.length) return null;
  return { kind: 'set', points: cards.length * points(real[0]), order: [...real.sort((a, b) => suit(a) - suit(b)), ...cards.filter(c => c === JOKER)] };
}
function asRun(cards) {
  const real = cards.filter(c => c !== JOKER), n = cards.length;
  if (n > 14 || real.some(c => suit(c) !== suit(real[0]))) return null;
  for (let lo = 15 - n; lo >= 1; lo--) { // the highest place first: the jolly counts as much as it can
    const at = Array(n).fill(JOKER);
    const fits = [...real].sort((a, b) => (rank(a) === 12) - (rank(b) === 12)).every(c => {
      const places = rank(c) === 12 ? [14, 1] : [rank(c) + 2], p = places.find(q => q >= lo && q < lo + n && at[q - lo] === JOKER);
      if (p) at[p - lo] = c; return !!p;
    });
    if (fits) return { kind: 'run', points: sum(at.map((_, i) => worth(lo + i))), order: at, lo };
  }
  return null;
}
/** Is this a set or a run? { kind, points, order } or null. */
export function meld(cards) {
  if (!Array.isArray(cards) || cards.length < 3 || cards.filter(c => c === JOKER).length > 1) return null;
  return asSet([...cards]) || asRun(cards);
}
/** A meld as it lies on the table: the jolly stays where it was put. */
export function read(m) {
  const real = m.filter(c => c !== JOKER);
  if (real.every(c => rank(c) === rank(real[0]))) return asSet([...m]);
  const i = m.findIndex(c => c !== JOKER && rank(c) !== 12), lo = rank(m[i]) + 2 - i;
  return { kind: 'run', points: sum(m.map((_, k) => worth(lo + k))), order: m, lo };
}
/** The meld with one card more, or null. */
export function extend(m, c) {
  const x = read(m), real = m.filter(v => v !== JOKER), joker = m.includes(JOKER);
  if (c === JOKER && joker) return null;
  if (x.kind === 'set') return meld([...m, c])?.kind === 'set' ? meld([...m, c]).order : null;
  const lo = x.lo, hi = lo + m.length - 1;
  if (c === JOKER) return hi < 14 ? [...m, c] : lo > 1 ? [c, ...m] : null;
  if (suit(c) !== suit(real[0])) return null;
  if (hi < 14 && rank(c) === rankAt(hi + 1)) return [...m, c];
  return lo > 1 && rank(c) === rankAt(lo - 1) ? [c, ...m] : null;
}
/** The meld with card c in the place of its jolly, or null. */
export function exchange(m, c) {
  const i = m.indexOf(JOKER); if (i < 0 || c === JOKER) return null;
  const x = read(m), real = m.filter(v => v !== JOKER), with_ = m.map(v => (v === JOKER ? c : v));
  if (x.kind === 'set') return rank(c) === rank(real[0]) && !real.some(v => suit(v) === suit(c)) ? asSet(with_).order : null;
  return suit(c) === suit(real[0]) && rank(c) === rankAt(x.lo + i) ? with_ : null;
}
/** Several cards added to one meld, in whatever order works; null when one of them does not fit. */
export function extendAll(m, cards) {
  let rest = [...cards].sort((a, b) => (a === JOKER) - (b === JOKER)), out = m;
  while (rest.length) {
    const i = rest.findIndex(c => extend(out, c)); if (i < 0) return null;
    out = extend(out, rest[i]); rest.splice(i, 1);
  }
  return cards.length ? out : null;
}
/** The hand without these cards, or null when one is not there. */
export function without(hand, cards) {
  const h = [...hand];
  for (const c of cards) { const i = h.indexOf(c); if (i < 0) return null; h.splice(i, 1); }
  return h;
}

/* ---------- finding melds ---------- */
function candidates(hand) {
  const out = [], j = hand.includes(JOKER), has = new Set(hand);
  const add = (cards, miss) => { if (!miss) out.push(cards); else if (miss === 1 && j) out.push([...cards, JOKER]); };
  for (let r = 0; r < 13; r++) {
    const same = [0, 1, 2, 3].map(s => r * 4 + s).filter(c => has.has(c)); if (same.length < 2) continue;
    for (let bits = 1; bits < 1 << same.length; bits++) {
      const pick = same.filter((_, i) => bits >> i & 1);
      if (pick.length >= 3) out.push(pick);
      if (j && pick.length >= 2 && pick.length <= 3) out.push([...pick, JOKER]);
    }
  }
  const aces = c => hand.filter(x => x === c).length;
  for (let s = 0; s < 4; s++) for (let lo = 1; lo <= 12; lo++) {
    let cards = [], miss = 0;
    for (let p = lo; p <= 14 && miss <= 1; p++) {
      const c = rankAt(p) * 4 + s;
      if (has.has(c) && !(p === 14 && lo === 1 && aces(c) < 2)) cards.push(c); else miss++;
      if (p - lo >= 2 && cards.length >= 2 && miss <= 1) add([...cards], miss);
    }
  }
  return out;
}
/** The disjoint melds worth most, keeping at least `keep` cards in the hand. `must` has to be in one. */
export function best(hand, keep = 1, must = null) {
  const list = candidates(hand).map(c => ({ c, v: meld(c).points })).sort((a, b) => b.v - a.v);
  let top = [], most = 0, nodes = 4000;
  const go = (from, left, got, value) => {
    if (value > most && (must == null || got.some(m => m.includes(must)))) { most = value; top = got; }
    for (let i = from; i < list.length && nodes > 0; i++) {
      if (left.length - list[i].c.length < keep) continue;
      const rest = without(left, list[i].c); if (!rest) continue;
      nodes--; go(i, rest, [...got, list[i].c], value + list[i].v);
    }
  };
  go(0, hand, [], 0);
  return top;
}
export const total = melds => sum(melds.map(m => meld(m)?.points || 0));
/** Can `need` jollies still be laid somewhere, keeping a card to discard? */
function usable(hand, table, need, keep) {
  if (need <= 0) return true;
  if (!hand.includes(JOKER)) return false;
  if (hand.length - 1 >= keep) for (let i = 0; i < table.length; i++) { const m = extend(table[i], JOKER); if (m && usable(without(hand, [JOKER]), table.map((v, k) => (k === i ? m : v)), need - 1, keep)) return true; }
  return candidates(hand).some(c => c.includes(JOKER) && hand.length - c.length >= keep && usable(without(hand, c), [...table, meld(c).order], need - 1, keep));
}

/* ---------- the table ---------- */
export const handOf = (s, id) => unseal(s, s.table.st.hands[id]) || [];
/** Nobody can close before everybody has had a turn. */
export const canClose = st => st.tn >= st.order.length;
const keep = st => (canClose(st) ? 1 : 2);
export const turn = s => (s.table?.st?.ph === 'play' ? s.table.st.turn : null);
const chunks = (s, deck) => Array.from({ length: Math.ceil(deck.length / CHUNK) }, (_, i) => seal(s, deck.slice(i * CHUNK, (i + 1) * CHUNK)));
export const deckOf = s => s.table.st.deck.flatMap(x => unseal(s, x) || []);
/** The same seed always gives the same order: undo and draw again brings the same card. */
export function mixed(cards, seed) {
  let a = seed >>> 0;
  const next = () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const d = [...cards]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

export function start(s) {
  if (!C.isLeader(s)) return null;
  const was = s.table.st; if (was && (was.win || was.ph === 'play')) return null;
  const goal = s.table.opts.goal, score = id => s.table.score[id] || 0;
  const round = seating(s, was?.dealer), active = round.filter(id => score(id) <= goal);
  if (active.length < MIN) return was && active.length === 1 ? C.change(s, t => { t.st.win = [active[0]]; C.note(t, 'win', active[0]); }) : null;
  return C.change(s, t => {
    // Somebody who sits down in the middle of a game starts level with the last one still in.
    if (was) { const worst = Math.max(0, ...was.seen.filter(id => score(id) <= goal).map(score)); for (const id of active) if (!was.seen.includes(id)) C.add(t, id, worst); }
    const dealer = active[0], order = [...active.slice(1), dealer];
    const packs = Math.max(2, Math.ceil(order.length / 3));
    const deck = C.shuffle(Array.from({ length: packs * 54 }, (_, i) => Math.min(JOKER, i % 54)));
    const hands = Object.fromEntries(order.map(id => [id, seal(s, deck.splice(-13))]));
    const pile = [deck.pop()];
    t.st = { ph: 'play', n: (was?.n || 0) + 1, goal, order, dealer, turn: order[0], tn: 0, drawn: 0, took: -1, jk: 0, hands, cnt: Object.fromEntries(order.map(id => [id, 13])), opened: {}, table: [],
      deck: chunks(s, deck), left: deck.length, pile, packs, seed: C.rand(1e9), shuffles: 0, seen: [...new Set([...(was?.seen || []), ...order])], ev: null };
    C.note(t, 'start', t.st.n, dealer);
  });
}

/* ---------- moves ---------- */
const hold = (s, st, id, hand) => { st.hands[id] = seal(s, hand); st.cnt[id] = hand.length; };
/** What may be left after laying: a card that can be discarded. */
function rest(st, hand) {
  if (hand.length < keep(st)) return canClose(st) ? 'Keep one card to discard' : 'Nobody can close in the first round: keep two cards';
  return hand.every(c => c === st.took) ? 'You just took that card: keep another one to discard' : '';
}
/** After laying, the jollies still owed: one less for each jolly put down. */
const owed = (st, hand, table, cards) => {
  const need = Math.max(0, st.jk - cards.filter(c => c === JOKER).length);
  return usable(hand, table, need, keep(st)) ? need : -1;
};
const USE = 'You must still be able to use the jolly you took';
// Each rule says why a move is not allowed (a sentence), or gives the change to make.
const RULES = {
  draw(s, st) {
    if (st.drawn) return 'You have already drawn';
    return t => {
      const x = t.st; let deck = deckOf(s);
      if (!deck.length && x.shuffles >= WORN) return finish(s, t, null); // nobody manages to close: everybody counts their cards
      if (!deck.length) { deck = mixed(x.pile.slice(0, -1), x.seed + x.shuffles++); x.pile = x.pile.slice(-1); C.note(t, 'shuffle'); }
      const c = deck.pop(); x.deck = chunks(s, deck); x.left = deck.length;
      hold(s, x, x.turn, [...handOf(s, x.turn), c]); x.drawn = 1; x.ev = ['draw', x.turn];
    };
  },
  take(s, st) {
    if (st.drawn) return 'You have already drawn';
    if (!st.opened[st.turn]) return 'Before opening you may take it only to open in the same turn';
    if (!st.pile.length) return 'The discard pile is empty';
    return t => { const x = t.st, c = x.pile.pop(); hold(s, x, x.turn, [...handOf(s, x.turn), c]); x.drawn = 1; x.took = c; x.ev = ['take', x.turn, c]; C.note(t, 'take', x.turn, c); };
  },
  /** The first melds, all at once; with `take` the top discard is one of the cards. */
  open(s, st, melds, take) {
    if (st.opened[st.turn]) return 'You have already opened';
    if (take ? st.drawn : !st.drawn) return take ? 'You have already drawn' : 'Draw a card first';
    if (!Array.isArray(melds) || !melds.length || melds.some(m => !meld(m))) return 'These cards do not make a set or a run';
    const top = st.pile.at(-1), used = melds.flat();
    if (take && !used.includes(top)) return 'Use the card from the discard pile, or put it back';
    const hand = without([...handOf(s, st.turn), ...(take ? [top] : [])], used);
    if (!hand) return 'You do not have these cards';
    if (total(melds) < OPENING) return 'You need 40 points to open';
    const bad = rest(st, hand); if (bad) return bad;
    return t => {
      const x = t.st; if (take) { x.pile.pop(); C.note(t, 'take', x.turn, top); }
      x.table.push(...melds.map(m => meld(m).order)); x.opened[x.turn] = 1; x.drawn = 1; hold(s, x, x.turn, hand);
      x.ev = ['open', x.turn, total(melds)]; C.note(t, 'open', x.turn, total(melds), used, melds.map(m => m.length));
    };
  },
  lay(s, st, cards) {
    if (!st.drawn) return 'Draw a card first';
    if (!st.opened[st.turn]) return 'Open first with 40 points';
    const m = meld(cards); if (!m) return 'These cards do not make a set or a run';
    const hand = without(handOf(s, st.turn), cards); if (!hand) return 'You do not have these cards';
    const bad = rest(st, hand); if (bad) return bad;
    const need = owed(st, hand, [...st.table, m.order], cards); if (need < 0) return USE;
    return t => { const x = t.st; x.table.push(m.order); x.jk = need; hold(s, x, x.turn, hand); x.ev = ['lay', x.turn, x.table.length - 1]; C.note(t, 'lay', x.turn, m.order); };
  },
  add(s, st, i, cards) {
    if (!st.drawn) return 'Draw a card first';
    if (!st.opened[st.turn]) return 'Open first with 40 points';
    const m = st.table[i] && Array.isArray(cards) && extendAll(st.table[i], cards); if (!m) return 'That does not fit there';
    const hand = without(handOf(s, st.turn), cards); if (!hand) return 'You do not have these cards';
    const bad = rest(st, hand); if (bad) return bad;
    const need = owed(st, hand, st.table.map((v, k) => (k === i ? m : v)), cards); if (need < 0) return USE;
    return t => { const x = t.st; x.table[i] = m; x.jk = need; hold(s, x, x.turn, hand); x.ev = ['add', x.turn, i]; C.note(t, 'add', x.turn, cards); };
  },
  swap(s, st, i, c) {
    if (!st.drawn) return 'Draw a card first';
    if (!st.opened[st.turn]) return 'Open first with 40 points';
    const m = st.table[i] && exchange(st.table[i], c); if (!m) return 'That does not fit there';
    const held = without(handOf(s, st.turn), [c]); if (!held) return 'You do not have these cards';
    const hand = [...held, JOKER], need = st.jk + 1;
    if (!usable(hand, st.table.map((v, k) => (k === i ? m : v)), need, keep(st))) return 'You could not use the jolly at once';
    return t => { const x = t.st; x.table[i] = m; x.jk = need; hold(s, x, x.turn, hand); x.ev = ['swap', x.turn, i]; C.note(t, 'swap', x.turn, c); };
  },
  discard(s, st, c) {
    if (!st.drawn) return 'Draw a card first';
    if (st.jk) return 'Use the jolly first';
    const held = handOf(s, st.turn), hand = without(held, [c]); if (!hand) return 'You do not have these cards';
    if (c === st.took && !hand.includes(c)) return 'You just took that card: discard another one';
    if (!hand.length && !canClose(st)) return 'Nobody can close in the first round: keep two cards';
    return t => {
      const x = t.st, id = x.turn; x.pile.push(c); hold(s, x, id, hand); C.note(t, 'discard', id, c);
      x.ev = ['discard', id, c];
      if (!hand.length) return finish(s, t, id);
      x.turn = after(x.order, id); x.tn++; x.drawn = 0; x.took = -1;
    };
  },
};
function finish(s, t, closer) {
  const st = t.st; C.note(t, closer ? 'close' : 'worn', closer);
  st.ph = 'over'; st.closer = closer; st.res = {}; st.shown = {};
  const hands = [], over = []; // the record shows every hand: [id, points, ...cards]
  for (const id of st.order) {
    const hand = unseal(s, st.hands[id]) || [], n = sum(hand.map(points)), was = t.score[id] || 0;
    st.res[id] = n; if (hand.length) st.shown[id] = hand; C.add(t, id, n); hands.push([id, n, ...hand]);
    if (was <= st.goal && was + n > st.goal) over.push([id, was + n]);
  }
  C.note(t, 'hands', hands);
  for (const [id, n] of over) C.note(t, 'out', id, st.goal, n);
  let in_ = st.order.filter(id => (t.score[id] || 0) <= st.goal && C.here(s, id));
  if (!in_.length) in_ = [closer || [...st.order].sort((a, b) => t.score[a] - t.score[b])[0]];
  if (in_.length === 1) { st.win = [in_[0]]; C.note(t, 'win', in_[0]); }
}
/** Why this move is not possible right now, or '' when it is. */
export function why(s, name, ...args) {
  const id = turn(s); if (!may(s, id)) return 'It is not your turn';
  const r = RULES[name](s, s.table.st, ...args); return typeof r === 'string' ? r : '';
}
const move = name => (s, ...args) => {
  if (!may(s, turn(s))) return null;
  const r = RULES[name](s, s.table.st, ...args); return typeof r === 'function' ? C.change(s, r) : null;
};
export const draw = move('draw'), take = move('take'), open = move('open'), lay = move('lay'), add = move('add'), swap = move('swap'), discard = move('discard');

/* ---------- playing for somebody ---------- */
/** How much a card helps the rest of the hand to make something. */
function use(c, hand) {
  if (c === JOKER) return 100;
  const others = without(hand, [c]), places = x => (rank(x) === 12 ? [1, 14] : [rank(x) + 2]);
  let v = 0;
  for (const o of others) {
    if (o === JOKER || o === c) continue;
    if (rank(o) === rank(c)) v += 3;
    else if (suit(o) === suit(c)) { const d = Math.min(...places(c).flatMap(p => places(o).map(q => Math.abs(p - q)))); v += d === 1 ? 3 : d === 2 ? 1 : 0; }
  }
  return v;
}
export function auto(s) {
  const id = turn(s); if (!may(s, id)) return null;
  const st = s.table.st, hand = handOf(s, id), top = st.pile.at(-1);
  if (!st.drawn) {
    if (top != null) {
      const more = [...hand, top];
      if (!st.opened[id]) { const m = best(more, keep(st), top); if (total(m) >= OPENING) return open(s, m, 1); }
      else if (hand.length > 1 && (st.table.some(m => extend(m, top)) || best(more, keep(st), top).some(m => m.includes(top)))) return take(s);
    }
    return draw(s);
  }
  if (!st.opened[id]) { const m = best(hand, keep(st)); if (total(m) >= OPENING && !why(s, 'open', m)) return open(s, m); }
  else {
    for (const m of best(hand, keep(st))) if (!why(s, 'lay', m)) return lay(s, m);
    for (const c of hand) if (c !== JOKER || st.jk || hand.length <= 3) for (let i = 0; i < st.table.length; i++) if (extend(st.table[i], c) && !why(s, 'add', i, [c])) return add(s, i, [c]);
    if (st.jk) for (const m of candidates(hand)) if (m.includes(JOKER) && !why(s, 'lay', m)) return lay(s, m);
  }
  const can = hand.filter(c => !why(s, 'discard', c));
  if (!can.length) return null;
  const value = c => use(c, hand) * 100 - points(c) + C.rand(st.shuffles > 2 ? 900 : 20); // a round that goes in circles needs some luck
  const ranked = can.map(c => [value(c), c]).sort((a, b) => a[0] - b[0]);
  return discard(s, ranked[0][1]);
}
