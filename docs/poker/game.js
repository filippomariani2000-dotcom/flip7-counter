// Texas Hold'em chip table: real cards are dealt at the table, the phones keep the chips.
// Two kinds of document. Each player writes their own (name, extra buy-ins, left).
// One 'table' document holds the hand; only the player whose turn it is (or the leader) writes it,
// so there is no server and no phone has to stay open for the others to play.
import { score } from './cards.js';
import { cleanGo } from '../shared/hop.js';
import { cleanLink } from '../tally/tally.js';
import { MOST as MAX_PLAYERS } from '../shared/players.js';
import * as B from '../shared/bots.js';

export { MAX_PLAYERS };
export const STREETS = ['Pre-flop', 'Flop', 'Turn', 'River'];
export const DEFAULTS = { chip: 10, start: 100, sb: 1, bb: 2, cards: 0, up: 0, clock: 0 }; // cards: 0 real ones on the table, 1 on the phones
// up: minutes between doublings of the blinds. clock: seconds to act. 0 means never.
const TOP = { chip: 10000, start: 100000, sb: 10000, bb: 10000 };
export const validRules = r => Object.keys(TOP).every(k => Number.isInteger(r[k]) && r[k] >= 1 && r[k] <= TOP[k]) && r.sb <= r.bb && r.bb <= r.start && (r.cards === 0 || r.cards === 1) && [[r.up ?? 0, 240], [r.clock ?? 0, 600]].every(([v, top]) => Number.isInteger(v) && v >= 0 && v <= top);

const ID = /^[a-z2-7]{8}$/, GIFTS = 300;
const nat = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
const whole = v => (Number.isSafeInteger(v) ? v : 0);
export const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
const card = c => Number.isInteger(c) && c >= 0 && c < 52;
const cardList = (a, n) => (Array.isArray(a) && a.length === n && a.every(card) ? [...a] : null);
const text = v => (typeof v === 'string' && v.length < 400 ? v : '');
const ids = a => (Array.isArray(a) ? a.filter(x => ID.test(x)) : []);
const map = (o, f) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ID.test(k)).map(([k, v]) => [k, f(v)]));

// What happened in a hand: [player, what, chips, street]. s/b blinds, k check, c call, r raise to, f fold.
const logOf = a => (Array.isArray(a) ? a : []).filter(e => Array.isArray(e) && ID.test(e[0]) && 'sbkcrf'.includes(e[1]) && String(e[1]).length === 1).slice(0, 600).map(e => [e[0], e[1], nat(e[2]), Math.min(nat(e[3]), 3)]);
const upTo5 = a => (Array.isArray(a) && a.length <= 5 && a.every(card) ? [...a] : null);
const cleanPast = p => ({ n: nat(p?.n), t: nat(p?.t), won: map(p?.won, nat), put: map(p?.put, nat), log: logOf(p?.log), board: upTo5(p?.board), hands: map(p?.hands, c => cardList(c, 2)) });

export const newState = code => ({ code, me: null, table: null, players: {}, hands: {} });
export const newTable = rules => ({ id: 'table', rev: 10000, g: 1, rules: { ...DEFAULTS, ...rules }, host: null, order: [], button: null, n: 0, bal: {}, given: {}, hand: null, past: [], ended: 0, split: null, prev: null });

function cleanHand(h) {
  if (!h) return null;
  return { in: ids(h.in), put: map(h.put, nat), bet: map(h.bet, nat), folded: ids(h.folded), acted: ids(h.acted), street: Math.min(nat(h.street), 3), log: logOf(h.log),
    turn: ID.test(h.turn) ? h.turn : null, high: nat(h.high), step: nat(h.step), show: h.show ? 1 : 0, board: cardList(h.board, 5), hole: map(h.hole, text), sb: ID.test(h.sb) ? h.sb : null, bb: ID.test(h.bb) ? h.bb : null };
}
// Percentages of the pool for the first places; null means everyone is paid by their chips.
export const validSplit = a => Array.isArray(a) && a.length > 0 && a.length <= MAX_PLAYERS && a.every(v => Number.isInteger(v) && v > 0) && a.reduce((x, y) => x + y, 0) === 100;
function cleanTable(d, deep = true) {
  if (!d?.rules || !validRules(d.rules) || !nat(d.g)) return null;
  return { id: 'table', rev: nat(d.rev), g: d.g, rules: { chip: d.rules.chip, start: d.rules.start, sb: d.rules.sb, bb: d.rules.bb, cards: d.rules.cards, up: d.rules.up || 0, clock: d.rules.clock || 0 },
    since: nat(d.since), base: d.base && nat(d.base.sb) && nat(d.base.bb) ? { sb: d.base.sb, bb: d.base.bb } : null, go: cleanGo(d.go), tally: cleanLink(d.tally),
    host: ID.test(d.host) ? d.host : null, order: ids(d.order), button: ID.test(d.button) ? d.button : null, n: nat(d.n), bal: map(d.bal, whole), given: map(d.given, nat),
    hand: cleanHand(d.hand), ended: d.ended ? 1 : 0, split: validSplit(d.split) ? [...d.split] : null,
    past: (Array.isArray(d.past) ? d.past : []).slice(0, 5).map(cleanPast),
    prev: deep && d.prev ? cleanTable(d.prev, false) : null };
}
/** Turns a document from the network into a safe one, or null. */
export function clean(d) {
  if (d?.id === 'table') return cleanTable(d);
  if (/^hand\.\d+\.\d+$/.test(d?.id)) {
    const p = cleanPast(d), [, g, n] = d.id.split('.').map(Number);
    return nat(d.rev) && p.n === n && p.t === d.rev ? { id: d.id, rev: d.rev, g, ...p } : null;
  }
  if (!ID.test(d?.id) || !nat(d.rev)) return null;
  return { id: d.id, rev: d.rev, g: nat(d.g), dev: String(d.dev).slice(0, 12), name: cleanName(d.name) || 'Player', at: nat(d.at), extra: nat(d.extra), buys: (Array.isArray(d.buys) ? d.buys : []).filter(b => nat(b?.[0]) && nat(b?.[1])).slice(-200).map(b => [b[0], b[1]]),
    gifts: (Array.isArray(d.gifts) ? d.gifts : []).filter(e => nat(e?.[0]) && ID.test(e[1]) && e[1] !== d.id && nat(e[2])).slice(0, GIFTS).map(e => [e[0], e[1], e[2]]), left: d.left ? 1 : 0,
    look: Array.isArray(d.look) && d.look.length === 5 && d.look.every(v => Number.isInteger(v) && v >= 0 && v < 100) ? [...d.look] : null,
    pub: text(d.pub), shown: d.shown && cardList(d.shown.c, 2) ? { g: nat(d.shown.g), n: nat(d.shown.n), c: cardList(d.shown.c, 2) } : null };
}
/** Keeps the newer copy. Returns false when the document held nothing new. */
export function receive(s, d) {
  s.hands ||= {};
  const old = d.id === 'table' ? s.table : d.log && d.won ? s.hands[d.id] : s.players[d.id];
  if (old && old.rev >= d.rev) return false;
  if (d.id === 'table') s.table = d; else if (d.won) s.hands[d.id] = d; else s.players[d.id] = d;
  return true;
}
/** Files the finished hands of the table in the record. Every phone makes the same page, so any phone can fill another's gaps. */
export function archive(s) {
  s.hands ||= {}; const out = [];
  for (const p of s.table?.past || []) {
    const id = `hand.${s.table.g}.${p.n}`;
    if (p.t && !(s.hands[id]?.rev >= p.t)) out.push(s.hands[id] = { id, rev: p.t, g: s.table.g, ...structuredClone(p) });
  }
  return out;
}
/** Finished hands of this game, newest first. A hand that was undone is not one of them. */
export const record = s => Object.values(s.hands || {}).filter(h => h.g === s.table?.g && (h.n < s.table.n || (h.n === s.table.n && !s.table.hand))).sort((a, b) => b.n - a.n);
export const buyIns = s => Object.values(s.players).filter(p => p.g === s.table?.g).flatMap(p => (p.buys || []).map(([t, n]) => ({ t, n, id: p.id }))).sort((a, b) => b.t - a.t);

/* ---------- reading the table ---------- */
export const extra = (s, id) => (s.players[id]?.g === s.table?.g ? s.players[id].extra : 0);
export const bought = (s, id) => s.table.rules.start + extra(s, id);
export const stack = (s, id) => bought(s, id) + (s.table.bal[id] || 0) - (s.table.hand?.put[id] || 0);
export const money = (s, id) => (stack(s, id) + (s.table.hand?.put[id] || 0) - bought(s, id)) * s.table.rules.chip;
/* Chips given to another player. The giver writes the gift down; it moves on the table between hands,
   so nobody's chips change in the middle of one. `given` counts how many of each player's gifts have moved. */
const gifts = (s, id) => (s.players[id]?.g === s.table?.g ? s.players[id].gifts || [] : []);
export const onTheWay = (s, id) => gifts(s, id).slice(s.table.given?.[id] || 0).reduce((n, e) => n + e[2], 0);
/** Chips a player may give away now: none while they hold cards. */
export function spare(s, id) { const h = s.table?.hand; return !s.table || s.table.ended || (h && h.in.includes(id) && !h.folded.includes(id)) ? 0 : Math.max(0, stack(s, id) - onTheWay(s, id)); }
export const giftList = s => Object.keys(s.players).flatMap(id => gifts(s, id).slice(0, s.table.given?.[id] || 0).map(([t, to, n]) => ({ t, to, n, id }))).sort((a, b) => b.t - a.t);
function hand_over(s, t) { // only called while no hand is running
  let any = false; t.given ||= {};
  for (const id of Object.keys(s.players).sort()) for (const [, to, n] of gifts(s, id).slice(t.given[id] || 0)) {
    const have = s.table.rules.start + extra(s, id) + (t.bal[id] || 0), v = s.players[to] ? Math.max(0, Math.min(n, have)) : 0;
    t.given[id] = (t.given[id] || 0) + 1; any = true;
    if (v) { t.bal[id] = (t.bal[id] || 0) - v; t.bal[to] = (t.bal[to] || 0) + v; }
  }
  return any;
}
/** The leader's phone moves the gifts that are waiting, as soon as no hand is running. */
export const moveGifts = s => (isLeader(s) && !s.table.hand && !s.table.ended && Object.keys(s.players).some(id => gifts(s, id).length > (s.table.given?.[id] || 0)) ? change(s, t => hand_over(s, t), false) : null);
export const pot = s => Object.values(s.table?.hand?.put || {}).reduce((a, b) => a + b, 0);
/** Everyone seated, in table order; newcomers follow by time of arrival. */
export function seats(s) {
  const here = Object.values(s.players).filter(p => !p.left).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  const rank = p => { const i = s.table?.order.indexOf(p.id) ?? -1; return i < 0 ? 1e6 + here.indexOf(p) : i; };
  return here.sort((a, b) => rank(a) - rank(b)).slice(0, MAX_PLAYERS);
}
export const toCall = (s, id) => Math.min(stack(s, id), Math.max(0, (s.table.hand?.high || 0) - (s.table.hand?.bet[id] || 0)));
/** The smallest total a raise may reach, and the largest (all in). */
export function raiseRange(s, id) {
  const h = s.table.hand, max = (h.bet[id] || 0) + stack(s, id);
  return { min: Math.min(max, h.high + h.step), max };
}
export const canRaise = (s, id) => raiseRange(s, id).max > s.table.hand.high;

/* ---------- leader ---------- */
const lot = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const successor = (s, among = seats(s)) => among.filter(p => !B.level(p)).sort((a, b) => lot(a.id + s.table?.host) - lot(b.id + s.table?.host))[0]?.id || null;
export const leader = s => (seats(s).some(p => p.id === s.table?.host) ? s.table.host : successor(s));
export const isLeader = s => !!s.me && leader(s) === s.me;

/* ---------- changes to the table ---------- */
// The relays drop documents over 60000 bytes. At a very big table the older hands leave the document (every phone has filed
// them already); the step back goes only if that is not enough.
function fit(t) {
  const big = () => JSON.stringify(t).length >= 55000;
  while (t.past.length > 1 && big()) { t.past.pop(); t.prev?.past.splice(t.past.length); }
  if (big()) t.prev = null;
  return t;
}
// Every change gets a higher number, plus a random tail so two writers never tie. What a bot does (`auto`) is no step of its own:
// going back returns to before the last action of a person.
function change(s, fn, undoable = true) {
  const { prev, ...before } = s.table, t = structuredClone(before);
  if (fn(t) === false) return null;
  t.rev = (Math.floor(before.rev / 10000) + 1) * 10000 + Math.floor(Math.random() * 10000);
  t.prev = s.auto ? structuredClone(prev || null) : undoable ? structuredClone(before) : null;
  return (s.table = fit(t));
}
export const claim = s => change(s, t => { t.host = s.me; }, false);
export function setRules(s, rules) {
  if (!isLeader(s) || s.table.hand) return null;
  const next = { ...s.table.rules, ...rules, start: s.table.n ? s.table.rules.start : rules.start ?? s.table.rules.start };
  return validRules(next) ? change(s, t => {
    if (next.sb !== t.rules.sb || next.bb !== t.rules.bb || next.up !== t.rules.up) { t.since = 0; t.base = null; }
    t.rules = next;
  }, false) : null;
}
export function move(s, id, by) {
  const o = seats(s).map(p => p.id), i = o.indexOf(id), j = i + by;
  if (!isLeader(s) || s.table.hand || i < 0 || j < 0 || j >= o.length) return null;
  [o[i], o[j]] = [o[j], o[i]];
  return change(s, t => { t.order = o; }, false);
}
const after = (list, id) => { const i = list.indexOf(id); return [...list.slice(i + 1), ...list.slice(0, i + 1)]; };
export const canDeal = s => !!s.table && !s.table.hand && !s.table.ended && seats(s).filter(p => stack(s, p.id) > 0).length > 1;
export const playing = s => seats(s).map(p => p.id).filter(id => stack(s, id) > 0);
/** `deck` is {board, hole: {id: locked cards}} when the cards are on the phones. */
export function deal(s, deck, time = Date.now()) {
  if (!isLeader(s) || !canDeal(s) || (s.table.rules.cards && !deck)) return null;
  const order = seats(s).map(p => p.id), playing = order.filter(id => stack(s, id) > 0), stacks = Object.fromEntries(playing.map(id => [id, stack(s, id)]));
  return change(s, t => {
    // The button moves to the next seated player who still has chips.
    const button = t.button && order.includes(t.button) ? after(order, t.button).find(id => playing.includes(id)) : playing[0];
    const ring = after(playing, button), two = playing.length === 2;
    // Rising blinds: the level is timed from the first hand, and doubles between hands.
    if (t.rules.up && t.since && time - t.since >= t.rules.up * 60000 && t.rules.bb < t.rules.start) {
      t.base ||= { sb: t.rules.sb, bb: t.rules.bb };
      const bb = Math.min(t.rules.bb * 2, t.rules.start);
      t.rules = { ...t.rules, sb: Math.min(t.rules.sb * 2, bb), bb }; t.since = time;
    }
    if (!t.since) t.since = time;
    const sb = two ? button : ring[0], bb = two ? ring[0] : ring[1];
    const h = { in: playing, put: {}, bet: {}, folded: [], acted: [], street: 0, turn: null, high: t.rules.bb, step: t.rules.bb, show: 0, sb, bb, board: s.table.rules.cards ? deck.board : null, hole: s.table.rules.cards ? deck.hole : {} };
    h.log = [];
    for (const [id, v, k] of [[sb, t.rules.sb, 's'], [bb, t.rules.bb, 'b']]) { h.put[id] = h.bet[id] = Math.min(v, stacks[id]); h.log.push([id, k, h.put[id], 0]); }
    Object.assign(t, { order, button, n: t.n + 1, hand: h });
    next(s, t, h, bb, stacks);
  });
}
const left = (stacks, h, id) => stacks[id] - (h.put[id] || 0);
// Stacks at the start of the hand, so "what is left" can be worked out while the hand changes.
const stacksOf = (s, h) => Object.fromEntries(h.in.map(id => [id, bought(s, id) + (s.table.bal[id] || 0)]));
function next(s, t, h, from, stacks) {
  const live = h.in.filter(id => !h.folded.includes(id));
  if (live.length === 1) return finish(s, t, h, { [live[0]]: Object.values(h.put).reduce((a, b) => a + b, 0) });
  const able = live.filter(id => left(stacks, h, id) > 0);
  const owes = id => (h.bet[id] || 0) < h.high;
  const alone = able.length < 2 && !able.some(owes);
  const turn = !alone && after(h.in, from).find(id => able.includes(id) && (!h.acted.includes(id) || owes(id)));
  if (turn) { h.turn = turn; return; }
  if (h.street === 3 || able.length < 2) { h.show = 1; h.turn = null; return; }
  Object.assign(h, { street: h.street + 1, bet: {}, acted: [], high: 0, step: t.rules.bb });
  h.turn = after(h.in, t.button).find(id => able.includes(id));
}
function finish(s, t, h, won, hands) {
  for (const id of h.in) t.bal[id] = (t.bal[id] || 0) + (won[id] || 0) - (h.put[id] || 0);
  // Keep the board and the cards shown, so everyone can look at how the hand ended.
  // Only the cards that were face up: the rest of the board stays secret.
  t.past = [{ n: t.n, t: Math.max(Date.now(), 1 + (t.past[0]?.t || 0)), won, put: { ...h.put }, log: h.log || [], board: h.board && h.board.slice(0, faceUp(h)), hands: hands || {} }, ...t.past].slice(0, 5);
  t.hand = null; hand_over(s, t);
}
/** fold, check, call, or raise (`to` = total bet on this street). By the player on turn, or the leader for them. */
export function act(s, type, to) {
  const h0 = s.table?.hand, id = h0?.turn;
  if (!id || (id !== s.me && !isLeader(s))) return null;
  const stacks = stacksOf(s, h0);
  return change(s, t => {
    const h = t.hand, mine = h.bet[id] || 0, have = left(stacks, h, id), pay = v => { h.put[id] = (h.put[id] || 0) + v; h.bet[id] = mine + v; };
    if (type === 'fold') h.folded.push(id);
    else if (type === 'check') { if (mine < h.high) return false; }
    else if (type === 'call') { if (mine >= h.high) return false; pay(Math.min(h.high - mine, have)); }
    else if (type === 'raise') {
      const max = mine + have;
      if (!Number.isInteger(to) || to <= h.high || to > max || (to < h.high + h.step && to !== max)) return false;
      pay(to - mine);
      if (to - h.high >= h.step) { h.step = to - h.high; h.acted = []; }
      h.high = to;
    } else return false;
    (h.log ||= []).push([id, { fold: 'f', check: 'k', call: 'c', raise: 'r' }[type], type === 'raise' ? to : type === 'call' ? h.bet[id] - mine : 0, h.street]);
    if (!h.acted.includes(id)) h.acted.push(id);
    next(s, t, h, id, stacks);
  });
}
/** Takes a player out of the running hand (they left the game). */
export function drop(s, id) {
  const h0 = s.table?.hand;
  if (!h0 || !h0.in.includes(id) || h0.folded.includes(id) || (id !== s.me && !isLeader(s))) return null;
  const stacks = stacksOf(s, h0);
  return change(s, t => {
    const h = t.hand; h.folded.push(id); (h.log ||= []).push([id, 'f', 0, h.street]);
    const live = h.in.filter(x => !h.folded.includes(x));
    if (live.length === 1 || h.turn === id) next(s, t, h, id, stacks);
  }, false);
}
/** Main pot and side pots, each with the players who can win it. */
export function pots(h) {
  if (!h) return [];
  const live = h.in.filter(id => !h.folded.includes(id));
  const levels = [...new Set(live.map(id => h.put[id] || 0))].sort((a, b) => a - b);
  const out = [];
  let low = 0;
  levels.forEach((level, i) => {
    const top = i === levels.length - 1 ? Infinity : level;
    const size = Object.values(h.put).reduce((n, v) => n + Math.max(0, Math.min(v, top) - low), 0);
    const who = live.filter(id => (h.put[id] || 0) >= level);
    low = level;
    if (size) out.push({ size, who });
  });
  return out;
}
/** At the showdown the leader names the winners of every pot; ties split, odd chips go left of the button. */
export function award(s, picks) {
  const h = s.table?.hand;
  if (!h?.show || !isLeader(s)) return null;
  const all = pots(h), won = {};
  for (let i = 0; i < all.length; i++) {
    const { size, who } = all[i], chosen = who.length === 1 ? who : after(h.in, s.table.button).filter(id => who.includes(id) && picks[i]?.includes(id));
    if (!chosen.length) return null;
    chosen.forEach((id, k) => { won[id] = (won[id] || 0) + Math.floor(size / chosen.length) + (k < size % chosen.length ? 1 : 0); });
  }
  const hands = h.board ? Object.fromEntries(h.in.filter(id => !h.folded.includes(id) && shown(s, id)).map(id => [id, shown(s, id)])) : null;
  return change(s, t => finish(s, t, t.hand, won, hands));
}
/** How many board cards are face up. */
export const faceUp = h => (h?.board ? (h.show ? 5 : [0, 3, 4, 5][h.street]) : 0);
/** The cards a player has turned over at this showdown. */
export const shown = (s, id) => { const c = s.players[id]?.shown; return c && c.g === s.table.g && c.n === s.table.n ? c.c : null; };
export const contenders = h => h.in.filter(id => !h.folded.includes(id));
/** Winners of every pot, worked out from the cards; null while somebody has not turned theirs over. */
export function winners(s) {
  const h = s.table?.hand;
  if (!h?.show || !h.board || contenders(h).some(id => !shown(s, id))) return null;
  const rank = id => score([...h.board, ...shown(s, id)]);
  return pots(h).map(({ who }) => { const best = Math.max(...who.map(rank)); return who.filter(id => rank(id) === best); });
}
export function undo(s) {
  const p = s.table?.prev;
  if (!p || !isLeader(s)) return null;
  const rev = (Math.floor(s.table.rev / 10000) + 1) * 10000 + Math.floor(Math.random() * 10000);
  return (s.table = { ...structuredClone(p), rev, prev: null });
}
/** The leader hands the role to another seated player, at any time. */
export const nominate = (s, id) => (isLeader(s) && id !== s.me && seats(s).some(p => p.id === id && !B.level(p)) ? change(s, t => { t.host = id; }, false) : null);
/** Every game of this table goes into a running tally. */
export const setTally = (s, link) => (isLeader(s) ? change(s, t => { t.tally = link; }, false) : null);
/** Leaves a note that the table has moved to another game. */
export const moveTable = (s, to, n) => (isLeader(s) ? change(s, t => { t.go = { to, n }; }, false) : null);
/** At the end the leader may share the pool by places instead of by chips. */
export const setSplit = (s, split) => (isLeader(s) && s.table.ended && (split === null || (validSplit(split) && split.length <= seats(s).length)) ? change(s, t => { t.split = split; }, false) : null);
export const end = s => (isLeader(s) && !s.table.hand && !s.table.ended ? change(s, t => { hand_over(s, t); t.ended = 1; }, false) : null);
export const again = s => (isLeader(s) && s.table.ended ? change(s, t => { Object.assign(t, { ended: 0, g: t.g + 1, n: 0, bal: {}, given: {}, past: [], button: null, split: null, since: 0, base: null, rules: { ...t.rules, ...t.base } }); }, false) : null);

/* ---------- one's own document ---------- */
function mine(s, dev, fn) {
  const p = s.players[s.me]; if (!p) return null;
  if (p.g !== s.table.g) Object.assign(p, { g: s.table.g, extra: 0, buys: [], gifts: [] });
  fn(p); p.dev = dev; p.rev++; return p;
}
export function join(s, id, name, dev, time) {
  if (!s.table || s.table.ended || seats(s).length >= MAX_PLAYERS) return null;
  const at = Math.max(time, 1 + Math.max(0, ...Object.values(s.players).map(p => p.at)));
  s.me = id;
  return (s.players[id] = { id, rev: 1, g: s.table.g, dev, name: cleanName(name) || 'Player', at, extra: 0, buys: [], gifts: [], left: 0, pub: '', shown: null });
}
export const takeOver = (s, id, dev) => { s.me = id; return mine(s, dev, p => { p.left = 0; }); };
export const leave = (s, dev) => mine(s, dev, p => { p.left = 1; });
/** At a showdown each phone still in the hand turns its cards over by itself. */
export const reveal = (s, cards, dev) => mine(s, dev, p => { p.shown = { g: s.table.g, n: s.table.n, c: cards }; });
/** How this player's character looks on the 3D table. */
export const setLook = (s, look, dev) => mine(s, dev, p => { p.look = look; });
export const setKey = (s, pub, dev) => mine(s, dev, p => { p.pub = pub; });
/** Not while holding cards: chips can't be added in the middle of a hand. */
export const canRebuy = s => { const h = s.table?.hand; return !!s.table && !s.table.ended && !!s.players[s.me] && (!h || !h.in.includes(s.me) || h.folded.includes(s.me)); };
export const rebuy = (s, dev) => (canRebuy(s) ? mine(s, dev, p => { p.extra += s.table.rules.start; p.buys = [...(p.buys || []), [Date.now(), s.table.rules.start]]; }) : null);

export function gift(s, to, n, dev) {
  if (!s.players[s.me] || to === s.me || !nat(n) || n > spare(s, s.me) || !seats(s).some(p => p.id === to) || gifts(s, s.me).length >= GIFTS) return null;
  return mine(s, dev, p => { p.gifts = [...(p.gifts || []), [Date.now(), to, n]]; });
}

/* ---------- bots ---------- */
// Only with virtual cards. The leader's phone writes the document of a bot with the same functions every phone uses for its own player.
function as(s, id, fn) { const { me } = s; s.me = id; try { return fn(); } finally { s.me = me; } }
const bot = (s, id, fn) => (isLeader(s) && B.level(s.players[id]) ? as(s, id, () => fn(s.players[id].dev)) : null);
export const bots = s => seats(s).filter(B.level);
export function addBot(s, id, lv, name, look = null) {
  if (!isLeader(s) || !s.table.rules.cards) return null;
  const p = as(s, id, () => join(s, id, name || B.freeName(seats(s).map(q => q.name)), 'bot' + lv, Date.now())); if (p) p.look = look; return p;
}
export const setBot = (s, id, lv) => bot(s, id, () => mine(s, 'bot' + lv, () => {}));
export const dropBot = (s, id) => bot(s, id, dev => leave(s, dev)); // fold its hand first, with drop()
/** The bots that came along from another game take the place of the ones here. Returns the documents to send. */
export function bringBots(s, list, newId) {
  const now = bots(s), out = now.filter(p => !list.some(b => b[0] === p.name)).map(p => dropBot(s, p.id));
  for (const [name, lv, look] of list) { const p = now.find(o => o.name === name); if (!p) out.push(addBot(s, newId(), lv, name, look)); else if (B.level(p) !== lv) out.push(setBot(s, p.id, lv)); }
  return out.filter(Boolean);
}
/** A bot's cards are locked for the leader's phone, which plays for it. */
export const botKey = (s, id, pub) => bot(s, id, dev => setKey(s, pub, dev));
export const botShow = (s, id, cards) => bot(s, id, dev => reveal(s, cards, dev));
export const botBuy = (s, id) => bot(s, id, dev => rebuy(s, dev));
/** Runs fn for a bot: what it does is not a step for undo. */
export function auto(s, fn) { s.auto = 1; try { return fn(); } finally { delete s.auto; } }

/* ---------- the end ---------- */
export function results(s) {
  const here = new Set(seats(s).map(p => p.id));
  const rows = Object.values(s.players).filter(p => here.has(p.id) || s.table.bal[p.id] || extra(s, p.id))
    .map(p => ({ id: p.id, name: p.name, left: !here.has(p.id), chips: stack(s, p.id), bought: bought(s, p.id), money: money(s, p.id) }))
    .sort((a, b) => b.money - a.money || a.name.localeCompare(b.name));
  if (s.table.ended && s.table.split) {
    const prize = prizes(s, rows);
    for (const r of rows) r.money = (prize[r.id] || 0) - r.bought * s.table.rules.chip;
    rows.sort((a, b) => b.money - a.money || b.chips - a.chips || a.name.localeCompare(b.name));
  }
  return rows;
}
/* Everything paid in, shared among the players still seated, most chips first. Equal chips share
   the places they cover; odd cents go to the higher places. */
function prizes(s, rows) {
  const pool = rows.reduce((n, r) => n + r.bought * s.table.rules.chip, 0);
  const ranked = rows.filter(r => !r.left).sort((a, b) => b.chips - a.chips || (a.id < b.id ? -1 : 1));
  const split = s.table.split, cents = split.map(p => Math.floor(pool * p / 100));
  for (let i = 0, odd = pool - cents.reduce((a, b) => a + b, 0); odd > 0; i++, odd--) cents[i % cents.length]++;
  const out = {};
  for (let i = 0; i < ranked.length;) {
    let j = i; while (j < ranked.length && ranked[j].chips === ranked[i].chips) j++;
    const sum = cents.slice(i, j).reduce((a, b) => a + b, 0);
    for (let k = i; k < j; k++) out[ranked[k].id] = Math.floor(sum / (j - i)) + (k - i < sum % (j - i) ? 1 : 0);
    i = j;
  }
  return out;
}
/** Who pays whom, biggest debt to biggest credit first. */
export function settle(s) {
  const open = results(s).map(r => ({ id: r.id, c: r.money })), out = [];
  const most = sign => open.filter(o => o.c * sign > 0).sort((a, b) => (b.c - a.c) * sign || (a.id < b.id ? -1 : 1))[0];
  for (let from, to; (from = most(-1)) && (to = most(1));) {
    const c = Math.min(-from.c, to.c); from.c += c; to.c -= c;
    out.push({ from: from.id, to: to.id, cents: c });
  }
  return out;
}
