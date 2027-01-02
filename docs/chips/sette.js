// 7 e 1/2 with the cards on the phones: a mode of the chips game, in the same room.
// One 'sette' document holds the table. Only whoever has the turn, the bank or the leader writes it.
// Wins and losses are kept as a balance per player that always adds up to zero, on top of the chips
// everybody bought, sent and received. A card is 0..39: suit = c / 10, 0..6 are ace to seven, 7 8 9 the figures.
import * as G from './game.js';
import { italian } from '../shared/suits.js';
/** Packs for n players; about.js tells the players. */
export const packsFor = n => Math.max(1, Math.ceil(n / 10));

const ID = /^[a-z2-7]{8}$/;
const nat = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
const whole = v => (Number.isSafeInteger(v) ? v : 0);
const ids = a => (Array.isArray(a) ? a.filter(x => ID.test(x)) : []);
const map = (o, f) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ID.test(k)).map(([k, v]) => [k, f(v)]));
const isCard = c => Number.isInteger(c) && c >= 0 && c < 40;
const list = a => (Array.isArray(a) ? a.filter(isCard).slice(0, 400) : []);
const HOW = ['stay', 'bust', 'mezzo', 'out'];

export const WILD = 19; // the king of coins
/** Any Italian card as text, for the record and the messages. */
export const cardName = italian;
export const points = c => (c % 10 < 7 ? c % 10 + 1 : 0.5);
/** What the cards are worth. The king of coins, when wild, takes whatever value helps most; alone it counts one half. */
export function value(cards, wild = 1) {
  const joker = wild && cards.length > 1 && cards.includes(WILD), rest = joker ? cards.filter((c, i) => i !== cards.indexOf(WILD)) : cards;
  const sum = rest.reduce((n, c) => n + points(c), 0);
  if (!joker) return sum;
  const fits = [7, 6, 5, 4, 3, 2, 1, 0.5].find(v => sum + v <= 7.5);
  return sum + (fits || 0.5);
}
export const say = v => (v % 1 ? `${v > 1 ? Math.floor(v) : ''}½` : String(v));
export function shuffle(packs = 1) {
  const d = Array.from({ length: 40 * packs }, (_, i) => i % 40), r = new Uint32Array(1);
  for (let i = d.length - 1; i > 0; i--) {
    const limit = 2 ** 32 - (2 ** 32 % (i + 1)); do crypto.getRandomValues(r); while (r[0] >= limit); // no card is favoured
    const j = r[0] % (i + 1); [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/* ---------- documents ---------- */
const cleanHand = h => (h && ID.test(h.bank) ? { bank: h.bank, order: ids(h.order), turn: ID.test(h.turn) ? h.turn : null, bet: map(h.bet, nat), cards: map(h.cards, list), done: map(h.done, v => (HOW.includes(v) ? v : 'stay')), deck: list(h.deck) } : null);
const cleanPast = p => ({ n: nat(p?.n), t: nat(p?.t), bank: ID.test(p?.bank) ? p.bank : '', next: ID.test(p?.next) ? p.next : '', bet: map(p?.bet, nat), cards: map(p?.cards, list), done: map(p?.done, v => (HOW.includes(v) ? v : 'stay')), won: map(p?.won, whole), wild: p?.wild ? 1 : 0 });
function cleanTable(d, deep = true) {
  if (!nat(d?.g) || !nat(d.rev)) return null;
  const bal = map(d.bal, whole);
  if (Object.values(bal).reduce((a, b) => a + b, 0) !== 0) return null; // chips never appear or vanish
  return { id: 'sette', rev: d.rev, g: d.g, on: d.on ? 1 : 0, wild: d.wild ? 1 : 0, clock: Math.min(nat(d.clock), 600), order: ids(d.order), bank: ID.test(d.bank) ? d.bank : null, held: nat(d.held), n: nat(d.n), bal,
    hand: cleanHand(d.hand), past: (Array.isArray(d.past) ? d.past : []).slice(0, 5).map(cleanPast), prev: deep && d.prev ? cleanTable(d.prev, false) : null };
}
/** A document of this mode made safe, or null when it is something else. */
export function clean(d) {
  if (d?.id === 'sette') return cleanTable(d);
  if (typeof d?.id !== 'string' || !/^round\.\d+\.\d+$/.test(d.id)) return null;
  const p = cleanPast(d), [, g, n] = d.id.split('.').map(Number);
  return p.t && p.n === n && p.t === d.rev ? { id: d.id, rev: d.rev, g, ...p } : null;
}
export function receive(s, d) {
  s.rounds ||= {};
  const old = d.id === 'sette' ? s.sette : s.rounds[d.id];
  if (old && old.rev >= d.rev) return false;
  if (d.id === 'sette') s.sette = d; else s.rounds[d.id] = d;
  return true;
}
export const docs = s => (s.sette ? [s.sette, ...Object.values(s.rounds || {}).filter(r => r.g === s.room?.g)] : []);
/** Files finished rounds in the record; every phone makes the same page. */
export function archive(s) {
  s.rounds ||= {}; const out = [], t = s.sette;
  for (const p of t?.past || []) { const id = `round.${t.g}.${p.n}`; if (p.t && !(s.rounds[id]?.rev >= p.t)) out.push(s.rounds[id] = { id, rev: p.t, g: t.g, ...structuredClone(p) }); }
  return out;
}

/* ---------- reading the table ---------- */
const blank = g => ({ id: 'sette', rev: 10000, g, on: 0, wild: 1, clock: 0, order: [], bank: null, held: 0, n: 0, bal: {}, hand: null, past: [], prev: null });
/** The table of the game being played. A table left from an earlier game keeps its settings and nothing else. */
export function table(s) {
  const g = s.room?.g || 1, t = s.sette;
  return !t ? blank(g) : t.g === g ? t : { ...blank(g), rev: t.rev, on: t.on, wild: t.wild, clock: t.clock, order: t.order };
}
export const isOn = s => !!s.sette?.on;
export function seats(s) {
  const o = table(s).order, here = G.active(s), rank = p => { const i = o.indexOf(p.id); return i < 0 ? 1000 + here.indexOf(p) : i; };
  return [...here].sort((a, b) => rank(a) - rank(b));
}
/** Who holds the bank. If they left, it goes to the next one who sat after them. */
export function bank(s) {
  const t = table(s), here = seats(s).map(p => p.id);
  if (t.hand) return t.hand.bank;
  if (here.includes(t.bank)) return t.bank;
  if (!t.bank) return G.leader(s);
  return after(t.order, t.bank).find(id => here.includes(id)) || G.leader(s);
}
const after = (l, id) => { const i = l.indexOf(id); return [...l.slice(i + 1), ...l.slice(0, i)]; };
export const record = s => { const t = table(s); return Object.values(s.rounds || {}).filter(r => r.g === t.g && r.n <= t.n && !(t.hand && r.n === t.n)).sort((a, b) => b.n - a.n); };
export const staked = (s, id) => (table(s).hand?.order.includes(id) ? table(s).hand.bet[id] || 0 : 0);
/** Smallest and biggest bet of a player: the leader's limits, within the chips they have. */
export function betRange(s, id) { const r = G.rules(s), have = Math.max(0, G.chips(s, id)); return { min: Math.min(r.min, have), max: Math.min(r.max, have) }; }
export const allowed = s => s.me && (G.isLeader(s) || bank(s) === s.me);
const others = s => { const o = seats(s).map(p => p.id), b = bank(s); return after(o, b).filter(id => id !== b && G.chips(s, id) > 0); };
/** Why the next round can't be dealt: 'bank' has no chips, 'players' are missing, or '' when it can. */
export const blocked = s => (G.chips(s, bank(s)) <= 0 ? 'bank' : others(s).length ? '' : 'players');
export const canDeal = s => isOn(s) && !!s.room && !s.room.end && !table(s).hand && !blocked(s);
/** The bank may hand its place on after a full round; the leader may always settle who starts or stands in. */
export const canGive = s => isOn(s) && !table(s).hand && !s.room.end && seats(s).length > 1 && (G.isLeader(s) || (bank(s) === s.me && table(s).held > 0));
/** Cards as `me` may see them; null for one that is face down. */
export function visible(h, id, me) {
  const c = h.cards[id] || [], open = id === me || h.done[id] === 'bust' || h.done[id] === 'mezzo' || (id === h.bank && h.turn === h.bank);
  return open ? c : c.map((v, i) => (i ? v : null));
}

/* ---------- changes ---------- */
// The relays drop documents over 60000 bytes. At a very big table the older rounds leave the document (every phone has filed
// them already); the step back goes only if that is not enough.
function fit(t) {
  const big = () => JSON.stringify(t).length >= 55000;
  while (t.past.length > 1 && big()) { t.past.pop(); t.prev?.past.splice(t.past.length); }
  if (big()) t.prev = null;
  return t;
}
function change(s, fn, undoable = true) {
  const { prev, ...before } = table(s), t = structuredClone(before);
  if (fn(t) === false) return null;
  t.rev = (Math.floor(before.rev / 10000) + 1) * 10000 + Math.floor(Math.random() * 10000);
  // What a bot does (`auto`) is no step of its own: going back returns to before the last action of a person.
  t.prev = s.auto ? structuredClone(prev || null) : undoable ? { ...structuredClone(before), prev: null } : null;
  return (s.sette = fit(t));
}
/** Cards on the phones or real ones, the wild king and the clock. Chips stay as they are. */
export function setup(s, { on, wild, clock }) {
  if (!G.isLeader(s) || table(s).hand || !Number.isInteger(clock) || clock < 0 || clock > 600) return null;
  return change(s, t => { Object.assign(t, { on: on ? 1 : 0, wild: wild ? 1 : 0, clock }); }, false);
}
export function move(s, id, by) {
  const o = seats(s).map(p => p.id), i = o.indexOf(id), j = i + by;
  if (!G.isLeader(s) || table(s).hand || i < 0 || j < 0 || j >= o.length) return null;
  [o[i], o[j]] = [o[j], o[i]]; return change(s, t => { t.order = o; }, false);
}
export const giveBank = (s, id) => (canGive(s) && id !== bank(s) && seats(s).some(p => p.id === id) ? change(s, t => { t.bank = id; t.held = 0; }, false) : null);
export function deal(s, deck) {
  if (!allowed(s) || !canDeal(s)) return null;
  const b = bank(s), order = others(s), all = seats(s).map(p => p.id);
  deck = [...(deck || shuffle(packsFor(order.length + 1)))];
  return change(s, t => {
    const h = { bank: b, order, turn: order[0], bet: {}, cards: {}, done: {}, deck };
    for (const id of [...order, b]) h.cards[id] = [h.deck.shift()];
    Object.assign(t, { order: all, bank: b, n: t.n + 1, hand: h });
  });
}
/** 'card' or 'stay', by whoever has the turn (or the leader for them). The first action also fixes the bet. */
export function act(s, type, bet) {
  const h0 = table(s).hand, id = h0?.turn;
  if (!id || s.room?.end || (id !== s.me && !G.isLeader(s)) || !['card', 'stay'].includes(type)) return null;
  const r = betRange(s, id), first = id !== h0.bank && !h0.bet[id];
  if (first && !(Number.isInteger(bet) && bet >= r.min && bet <= r.max && bet > 0)) return null;
  return change(s, t => {
    const h = t.hand; if (first) h.bet[id] = bet;
    if (type === 'stay') h.done[id] = 'stay';
    else {
      if (!h.deck.length) h.deck = shuffle();
      h.cards[id].push(h.deck.shift()); const v = value(h.cards[id], t.wild);
      if (v === 7.5) h.done[id] = 'mezzo'; else if (v > 7.5) h.done[id] = 'bust';
    }
    next(t, h);
  });
}
function next(t, h) {
  h.turn = h.order.find(id => !h.done[id]) || null;
  if (h.turn) return;
  if (!h.done[h.bank] && h.order.some(id => h.done[id] === 'stay' || h.done[id] === 'mezzo')) { h.turn = h.bank; return; }
  finish(t, h);
}
/** What each player wins or loses, and the bank the opposite. A tie goes to the bank; seven and a half is paid double. */
export function settle(h, wild) {
  const won = {}, b = h.done[h.bank] === 'bust' ? -1 : value(h.cards[h.bank], wild); let sum = 0;
  for (const id of h.order) {
    const bet = h.bet[id] || 0, how = h.done[id], v = value(h.cards[id], wild);
    if (how === 'out') continue;
    won[id] = how === 'bust' || v <= b ? -bet : how === 'mezzo' ? 2 * bet : bet; sum += won[id];
  }
  won[h.bank] = 0 - sum; return won; // never -0, which would not survive the trip
}
function finish(t, h) {
  const won = settle(h, t.wild), best = h.order.filter(id => h.done[id] === 'mezzo').sort((a, b) => h.cards[a].length - h.cards[b].length)[0]; // sort keeps table order for equals
  for (const [id, v] of Object.entries(won)) if (v) t.bal[id] = (t.bal[id] || 0) + v;
  t.past = [{ n: t.n, t: Math.max(Date.now(), 1 + (t.past[0]?.t || 0)), bank: h.bank, next: best || '', bet: h.bet, cards: h.cards, done: h.done, won, wild: t.wild }, ...t.past].slice(0, 5);
  t.bank = best || h.bank; t.held = best ? 0 : t.held + 1; t.hand = null;
}
/** Runs fn for a bot: what it does is not a step for undo. */
export function auto(s, fn) { s.auto = 1; try { return fn(); } finally { delete s.auto; } }
/** Somebody leaves: before betting they are simply out, after betting (or with the bank) their hand stays as it is. */
export function drop(s, id) {
  const h0 = table(s).hand;
  if (!h0 || (id !== s.me && !G.isLeader(s)) || !(h0.order.includes(id) || id === h0.bank) || h0.done[id]) return null;
  return change(s, t => { const h = t.hand; h.done[id] = h.bet[id] || id === h.bank ? 'stay' : 'out'; next(t, h); }, false);
}
export function undo(s) {
  const t = table(s), p = t.prev; if (!p || !G.isLeader(s) || s.room?.end) return null;
  return (s.sette = { ...structuredClone(p), rev: (Math.floor(t.rev / 10000) + 1) * 10000 + Math.floor(Math.random() * 10000), prev: null });
}

/* ---------- the evening in a few lines ---------- */
export function recap(s) {
  const all = record(s), out = [], count = {}, busts = {}, held = {};
  if (!all.length) return out;
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  let best = null, run = 0, last = '';
  for (const r of [...all].reverse()) {
    for (const [id, how] of Object.entries(r.done)) { if (how === 'mezzo') count[id] = (count[id] || 0) + 1; if (how === 'bust') busts[id] = (busts[id] || 0) + 1; }
    for (const [id, v] of Object.entries(r.won)) if (v > 0 && (!best || v > best.v)) best = { id, v, n: r.n };
    run = r.bank === last ? run + 1 : 1; last = r.bank; held[last] = Math.max(held[last] || 0, run);
  }
  out.push({ k: 'rounds', v: all.length });
  if (best) out.push({ k: 'best', ...best });
  const m = top(count), b = top(busts), h = top(held);
  if (m) out.push({ k: 'mezzo', id: m[0], v: m[1] });
  if (b) out.push({ k: 'bust', id: b[0], v: b[1] });
  if (h && h[1] > 1) out.push({ k: 'bank', id: h[0], v: h[1] });
  return out;
}
