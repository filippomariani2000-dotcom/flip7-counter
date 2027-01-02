// Rules of the poker chips game, no DOM and no network.
// Each phone writes only its own player's document, and every number in it only grows
// (bought, sent to each player). A balance is worked out from all documents, so chips
// can't be lost or doubled, whatever order the messages arrive in.
import { cleanGo } from '../shared/hop.js';
import { cleanLink } from '../tally/tally.js';
import { MOST as MAX_PLAYERS } from '../shared/players.js';
import * as B from '../shared/bots.js';

export { MAX_PLAYERS };
// chip: euro cents per chip. start: chips everyone buys in with. min/max: chips in one send or request.
export const DEFAULTS = { chip: 10, start: 20, min: 1, max: 4 };
const TOP = { chip: 10000, start: 1000, min: 1000, max: 1000 };
export const validRules = r => Object.keys(TOP).every(k => Number.isInteger(r[k]) && r[k] >= 1 && r[k] <= TOP[k]) && r.min <= r.max;
const LOG = 500; // movements kept per player, which keeps a document small enough for the relays

const ID = /^[a-z2-7]{8}$/;
const int = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
export const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);

export const roomDoc = (g = 1, end = 0) => ({ id: 'room', g, end, rev: g * 2 + end });
export const newState = code => ({ code, me: null, room: null, players: {}, sette: null, rounds: {} });

/** Turns a document from the network into a safe one, or null. */
export function clean(d) {
  if (d?.id === 'room') return int(d.g) ? roomDoc(d.g, d.end ? 1 : 0) : null;
  if (!ID.test(d?.id) || !int(d.rev) || !int(d.g)) return null;
  const sent = {};
  for (const [k, v] of Object.entries(d.sent || {})) if (ID.test(k) && k !== d.id && int(v)) sent[k] = v;
  const asks = {}, done = {};
  for (const [k, v] of Object.entries(d.asks || {})) if (ID.test(k) && k !== d.id && int(v?.k)) asks[k] = { k: v.k, n: int(v.n), ...(v.back && { back: 1 }) };
  for (const [k, v] of Object.entries(d.done || {})) if (ID.test(k) && k !== d.id && int(v)) done[k] = v;
  // [time, receiver ('' for a purchase), chips]
  const log = (Array.isArray(d.log) ? d.log : []).filter(e => Array.isArray(e) && int(e[0]) && (e[1] === '' || ID.test(e[1])) && int(e[2])).slice(-LOG).map(e => e.slice(0, 3));
  const rules = d.rules && int(d.rules.v) && validRules(d.rules) ? { v: d.rules.v, chip: d.rules.chip, start: d.rules.start, min: d.rules.min, max: d.rules.max } : null;
  const pass = d.pass && ID.test(d.pass.to) && int(d.pass.n) ? { to: d.pass.to, n: Math.min(d.pass.n, 1e6) } : null;
  return { id: d.id, rev: d.rev, g: d.g, dev: String(d.dev).slice(0, 12), name: cleanName(d.name) || 'Player',
    at: int(d.at), bought: int(d.bought), sent, asks, done, log, lead: Math.min(int(d.lead), 1e6), left: d.left ? 1 : 0, ...(rules && { rules }),
    ...(Array.isArray(d.look) && d.look.length === 5 && d.look.every(v => Number.isInteger(v) && v >= 0 && v < 100) && { look: [...d.look] }), ...(pass && { pass }), ...(cleanGo(d.go) && { go: cleanGo(d.go) }),
    ...(cleanLink(d.tally) && int(d.tally.n) && { tally: { ...cleanLink(d.tally), n: d.tally.n } }) };
}

/** Merges a clean document into the state. Returns false when it held nothing new. */
export function receive(s, d) {
  if (d.id === 'room') {
    if (s.room && s.room.rev >= d.rev) return false;
    s.room = d; return true;
  }
  if (s.room && d.g > s.room.g) s.room = roomDoc(d.g);
  const old = s.players[d.id];
  if (!old) { s.players[d.id] = d; return true; }
  const wins = d.rev > old.rev || (d.rev === old.rev && d.dev > old.dev);
  const top = wins ? d : old, low = wins ? old : d, out = structuredClone(top);
  if (low.g === top.g) {
    out.bought = Math.max(top.bought, low.bought);
    for (const k in low.sent) out.sent[k] = Math.max(out.sent[k] || 0, low.sent[k]);
    for (const k in low.asks) { out.asks ||= {}; if (!(out.asks[k]?.k >= low.asks[k].k)) out.asks[k] = low.asks[k]; }
    if (low.log?.length) {
      const seen = new Map([...(out.log || []), ...low.log].map(e => [e.join(), e]));
      out.log = [...seen.values()].sort((a, b) => a[0] - b[0]).slice(-LOG);
    }
    if (low.rules && !(out.rules?.v >= low.rules.v)) out.rules = low.rules;
    if (low.pass && !(out.pass?.n >= low.pass.n)) out.pass = low.pass;
    if (low.tally && !(out.tally?.n >= low.tally.n)) out.tally = low.tally;
    if (low.go && !(out.go?.n >= low.go.n)) out.go = low.go;
    for (const k in low.done) { out.done ||= {}; out.done[k] = Math.max(out.done[k] || 0, low.done[k]); }
  }
  if (JSON.stringify(out) === JSON.stringify(old)) return false;
  s.players[d.id] = out; return true;
}

// A document from an earlier game counts as a fresh start.
const now = (s, p) => (p.g === s.room?.g ? p : { ...p, bought: 0, sent: {}, asks: {}, done: {}, log: [] });
const all = s => Object.values(s.players).map(p => now(s, p)).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

/** Players holding one of the places. */
export const active = s => all(s).filter(p => !p.left).slice(0, MAX_PLAYERS);
export const received = (s, id) => all(s).reduce((n, p) => n + (p.sent[id] || 0), 0);
export const given = p => Object.values(p.sent).reduce((a, b) => a + b, 0);
/** Won or lost at 7 e 1/2 with cards on the phones (sette.js); nothing when the cards are real. */
const won = (s, id) => (s.sette && s.sette.g === s.room?.g ? s.sette.bal[id] || 0 : 0);
/** Chips one may give away: not the ones on a bet that is being played. */
export const spare = (s, id) => Math.max(0, chips(s, id) - ((s.sette?.g === s.room?.g && s.sette?.hand?.bet[id]) || 0));
export function chips(s, id) {
  const p = s.players[id]; if (!p) return 0;
  const c = now(s, p); return rules(s).start + c.bought + received(s, id) - given(c) + won(s, id);
}
export const bought = (s, id) => (s.players[id] ? now(s, s.players[id]).bought : 0);

/* The leader is the player in the game with the highest `lead`. When the leader leaves, a random
   other player follows: every phone draws the same lots, so all agree without asking around. */
const lot = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const topLead = s => Math.max(0, ...Object.values(s.players).map(p => Math.max(p.lead, p.pass?.n || 0)));
export function successor(s, among = active(s)) {
  const t = topLead(s), w = p => lot(p.id + t);
  return among.filter(p => !B.level(p)).sort((a, b) => w(a) - w(b) || (a.id < b.id ? -1 : 1))[0]?.id || null;
}
// A player leads by their own claim, or because a leader named them. The highest number wins.
function claims(s) {
  const here = new Set(active(s).map(p => p.id));
  return Object.values(s.players).flatMap(p => [p.lead && { id: p.id, n: p.lead }, p.pass && { id: p.pass.to, n: p.pass.n }])
    .filter(c => c && here.has(c.id)).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
}
export const hasLeader = s => claims(s).length > 0;
export const leader = s => claims(s)[0]?.id || successor(s);
export const nominate = (s, to, dev) => (isLeader(s) && to !== s.me && active(s).some(p => p.id === to && !B.level(p)) ? mine(s, dev, p => { p.pass = { to, n: topLead(s) + 1 }; }) : null);
export const isLeader = s => !!s.me && leader(s) === s.me;
/** The running tally this table belongs to, if any. */
export function tallyOf(s) { const t = Object.values(s.players).map(p => p.tally).filter(Boolean).sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1))[0]; return t ? { id: t.id, name: t.name } : null; }
export const setTally = (s, link, dev) => (isLeader(s) ? mine(s, dev, p => { p.tally = { ...link, n: Date.now() }; }) : null);
/** The latest note that the table moved to another game. */
export const moved = s => Object.values(s.players).map(p => p.go).filter(Boolean).sort((a, b) => b.n - a.n)[0] || null;
export const moveTable = (s, to, n, dev) => (isLeader(s) ? mine(s, dev, p => { p.go = { to, n }; }) : null);
/* Requests. The asker numbers each one; the other player answers by writing that number down. */
const pending = (a, b) => { const q = a?.asks?.[b.id]; return q && q.n && q.k > (b.done?.[a.id] || 0) ? q.n : 0; };
const pair = (s, from, to) => { const ps = active(s), a = ps.find(p => p.id === from), b = ps.find(p => p.id === to); return a && b ? [a, b] : null; };
/** How many chips `from` is still waiting for from `to`, or 0. */
export const asked = (s, from, to) => { const x = pair(s, from, to); return x ? pending(...x) : 0; };
/** Requests waiting for my answer. */
export const requests = s => active(s).filter(p => p.id !== s.me).map(p => ({ from: p.id, name: p.name, n: asked(s, p.id, s.me), k: p.asks?.[s.me]?.k, back: !!p.asks?.[s.me]?.back })).filter(r => r.n);
export const canAct = s => !!s.room && !s.room.end && active(s).some(p => p.id === s.me);

/** Final table: everyone in the game, plus people who left after trading or buying. */
export function table(s) {
  const in_ = new Set(active(s).map(p => p.id));
  const rows = all(s).filter(p => in_.has(p.id) || (p.left && (p.bought || given(p) || received(s, p.id) || won(s, p.id))))
    .map(p => ({ id: p.id, name: p.name, left: !in_.has(p.id), chips: chips(s, p.id), bought: p.bought }))
    .sort((a, b) => b.chips - a.chips || a.name.localeCompare(b.name));
  for (const r of rows) r.rank = 1 + rows.filter(o => o.chips > r.chips).length;
  return rows;
}

/** The newest rules anybody holds. They outlive a new game and a change of leader. */
export function rules(s) {
  let best = null, by = null;
  for (const p of Object.values(s.players)) if (p.rules && (!best || p.rules.v > best.v || (p.rules.v === best.v && p.id > by))) { best = p.rules; by = p.id; }
  return best ? { ...best, by } : { v: 0, ...DEFAULTS, by: null };
}
/** Win or loss in euro cents: what the chips held are worth, minus what was paid for chips. */
export const money = (s, id) => (s.players[id] ? (chips(s, id) - rules(s).start - bought(s, id)) * rules(s).chip : 0);
/** Who pays whom so that everybody ends even, in as few payments as is practical: the biggest
    debt goes to the biggest credit until nothing is left (Splitwise's "simplify debts"). */
export function settle(s) {
  const open = table(s).map(r => ({ id: r.id, c: money(s, r.id) }));
  const out = [], most = sign => open.filter(o => o.c * sign > 0).sort((a, b) => (b.c - a.c) * sign || (a.id < b.id ? -1 : 1))[0];
  for (let from, to; (from = most(-1)) && (to = most(1));) {
    const c = Math.min(-from.c, to.c); from.c += c; to.c -= c;
    out.push({ from: from.id, to: to.id, cents: c });
  }
  return out;
}

/** Every purchase and transfer of this game, newest first. `to` is '' for a purchase. */
export const history = s => all(s).flatMap(p => (p.log || []).map(([t, to, n]) => ({ t, from: p.id, to, n }))).sort((a, b) => b.t - a.t);
/** All the chips that exist in this game. */
export const total = s => table(s).reduce((n, r) => n + r.chips, 0);
const note = (p, to, n) => { p.log = [...(p.log || []), [Date.now(), to, n]].slice(-LOG); };

/* Changes to one's own document. Each returns the document to publish, or null if not allowed. */
function mine(s, dev, fn) {
  const p = s.players[s.me]; if (!p) return null;
  if (p.g !== s.room.g) Object.assign(p, { g: s.room.g, bought: 0, sent: {}, asks: {}, done: {}, log: [] });
  fn(p); p.dev = dev; p.rev++; return p;
}
export function join(s, id, name, dev, time) {
  if (!s.room || s.room.end || active(s).length >= MAX_PLAYERS) return null;
  // Always after everyone known, so a phone with a slow clock can't take someone's place.
  const at = Math.max(time, 1 + Math.max(0, ...Object.values(s.players).map(p => p.at)));
  s.me = id;
  return s.players[id] = { id, rev: 1, g: s.room.g, dev, name: cleanName(name) || 'Player', at, bought: 0, sent: {}, asks: {}, done: {}, log: [], lead: 0, left: 0 };
}
export const takeOver = (s, id, dev) => { s.me = id; return mine(s, dev, p => { if (p.left) p.left = p.lead = 0; }); };
/** How this player's character looks in the 3D room. */
export const setLook = (s, look, dev) => mine(s, dev, p => { p.look = look; });
export const leave = (s, dev) => mine(s, dev, p => { p.left = 1; })
export const claim = (s, dev) => mine(s, dev, p => { p.lead = topLead(s) + 1; });
export const buy = (s, n, dev) => (canAct(s) && (n === 10 || n === 20) ? mine(s, dev, p => { p.bought += n; note(p, '', n); }) : null);
export function send(s, to, n, dev) {
  if (!canAct(s) || to === s.me || !int(n) || n > spare(s, s.me) || !active(s).some(p => p.id === to)) return null;
  return mine(s, dev, p => { p.sent[to] = (p.sent[to] || 0) + n; note(p, to, n); });
}
const inLimits = (s, n) => n >= rules(s).min && n <= rules(s).max;
function writeRules(s, patch, dev) {
  const { v, by, ...old } = rules(s), next = { ...old, ...patch };
  if (!canAct(s) || !isLeader(s) || !validRules(next)) return null;
  return mine(s, dev, p => { p.rules = { v: v + 1, ...next }; });
}
/** All four rules, for the leader when a game is being opened. */
export const openRules = writeRules;
/** During play the leader may only move the limits. */
export const setLimits = (s, min, max, dev) => writeRules(s, { min, max }, dev);
/** Asks `to` for n chips, replacing my earlier request to them; n = 0 cancels it. */
export function ask(s, to, n, dev) {
  if (!canAct(s) || to === s.me || !(n === 0 || (int(n) && inLimits(s, n))) || !active(s).some(p => p.id === to)) return null;
  return mine(s, dev, p => { p.asks ||= {}; p.asks[to] = { k: (p.asks[to]?.k || 0) + 1, n }; });
}
/** Answers request number k of `from`: 'no', 'give', 'double' (twice as many) or 'back'
    (give nothing and ask them for the same amount). All of it happens in one change. */
export function answer(s, from, k, how, dev) {
  const n = asked(s, from, s.me), pay = how === 'give' ? n : how === 'double' ? 2 * n : 0;
  if (!canAct(s) || !n || (how === 'back' && !inLimits(s, n)) || s.players[from].asks[s.me].k !== k || !['no', 'give', 'double', 'back'].includes(how) || pay > spare(s, s.me)) return null;
  return mine(s, dev, p => {
    p.done ||= {}; p.done[from] = k;
    if (pay) { p.sent[from] = (p.sent[from] || 0) + pay; note(p, from, pay); }
    if (how === 'back') { p.asks ||= {}; p.asks[from] = { k: (p.asks[from]?.k || 0) + 1, n, back: 1 }; }
  });
}
/* ---------- bots ---------- */
// Only at 7 e 1/2 with cards on the phones. The leader's phone writes the document of a bot with the same functions every phone uses for its own player.
function as(s, id, fn) { const { me } = s; s.me = id; try { return fn(); } finally { s.me = me; } }
/** Runs fn(dev) in the place of a bot. */
export const asBot = (s, id, fn) => (isLeader(s) && B.level(s.players[id]) ? as(s, id, () => fn(s.players[id].dev)) : null);
export const bots = s => active(s).filter(B.level);
export function addBot(s, id, lv, name, look = null) {
  if (!isLeader(s)) return null;
  const p = as(s, id, () => join(s, id, name || B.freeName(active(s).map(q => q.name)), 'bot' + lv, Date.now())); if (p && look) p.look = look; return p;
}
export const setBot = (s, id, lv) => asBot(s, id, () => mine(s, 'bot' + lv, () => {}));
export const dropBot = (s, id) => asBot(s, id, dev => leave(s, dev)); // first S.drop(), which closes its hand
/** The bots that came along from another game take the place of the ones here. Returns the documents to send. */
export function bringBots(s, list, newId) {
  const now_ = bots(s), out = now_.filter(p => !list.some(b => b[0] === p.name)).map(p => dropBot(s, p.id));
  for (const [name, lv, look] of list) { const p = now_.find(o => o.name === name); if (!p) out.push(addBot(s, newId(), lv, name, look)); else if (B.level(p) !== lv) out.push(setBot(s, p.id, lv)); }
  return out.filter(Boolean);
}

export const finish = s => (canAct(s) && isLeader(s) ? (s.room = roomDoc(s.room.g, 1)) : null);
export const again = s => (s.room?.end && isLeader(s) ? (s.room = roomDoc(s.room.g + 1)) : null);
