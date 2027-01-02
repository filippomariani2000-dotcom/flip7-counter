// What the six party games share: the table, the players, the leader and undo. No DOM, no network.
// One 'table' document holds the game and is written by the leader (or by whoever has the turn).
// Each player writes only their own document; `put` in it is their answer to the open question
// (a vote, a bet, a choice at night), marked with the key of that question so an old one never counts.
import { cleanGo } from '../shared/hop.js';
import { MOST as MAX_PLAYERS } from '../shared/players.js';
import * as B from '../shared/bots.js';

export { MAX_PLAYERS };
export const UNDO = 10, LOG = 200, LOG_BYTES = 18000;
const ID = /^[a-z2-7]{8}$/;
const nat = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
export const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);

/* ---------- chance ---------- */
export function rand(n) { // no number is favoured
  const r = new Uint32Array(1), limit = 2 ** 32 - (2 ** 32 % n);
  do crypto.getRandomValues(r); while (r[0] >= limit);
  return r[0] % n;
}
export const oneOf = a => a[rand(a.length)];
export function shuffle(a) { const d = [...a]; for (let i = d.length - 1; i > 0; i--) { const j = rand(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
const token = () => Array.from({ length: 6 }, () => 'abcdefghijklmnopqrstuvwxyz234567'[rand(32)]).join('');

/* ---------- documents ---------- */
// Game data from another phone: only numbers, harmless text, lists and plain objects get through.
function safe(v, deep = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return v.slice(0, 3000).replace(/[<>&"'`]/g, '');
  if (!v || typeof v !== 'object' || deep > 6) return null;
  if (Array.isArray(v)) return v.slice(0, 500).map(x => safe(x, deep + 1));
  return Object.fromEntries(Object.entries(v).slice(0, 200).filter(([k]) => /^[a-zA-Z0-9]{1,20}$/.test(k)).map(([k, x]) => [k, safe(x, deep + 1)]));
}
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? safe(v) : null);
const snap = p => ({ st: obj(p?.st), score: obj(p?.score) || {}, L: nat(p?.L), ended: p?.ended ? 1 : 0 });
/** The choices of a game made valid: anything unknown falls back to the default. */
export const cleanOpts = (spec, o) => Object.fromEntries(Object.entries(spec).map(([k, d]) => [k, d.vals.some(v => v[0] === o?.[k]) ? o[k] : d.def]));
export const newState = code => ({ code, me: null, table: null, players: {} });
export const newTable = (spec, opts) => ({ id: 'table', rev: 10000, g: 1, opts: cleanOpts(spec, opts), host: null, by: null, st: null, score: {}, L: 0, ended: 0, log: [], used: [], past: [], go: null });
/** Turns a document from the network into a safe one, or null. */
export function clean(d, spec) {
  if (d?.id === 'table') {
    if (!nat(d.rev) || !nat(d.g)) return null;
    return { id: 'table', rev: d.rev, g: d.g, opts: cleanOpts(spec, d.opts), host: ID.test(d.host) ? d.host : null, by: ID.test(d.by) ? d.by : null, ...snap(d),
      log: (Array.isArray(d.log) ? d.log : []).slice(-LOG).filter(Array.isArray).map(e => safe(e)), used: (Array.isArray(d.used) ? d.used : []).filter(Number.isInteger).slice(-500),
      past: (Array.isArray(d.past) ? d.past : []).slice(-UNDO).map(snap), go: cleanGo(d.go) };
  }
  if (!ID.test(d?.id) || !nat(d.rev)) return null;
  return { id: d.id, rev: d.rev, dev: String(d.dev).slice(0, 12), name: cleanName(d.name) || 'Player', at: nat(d.at), left: d.left ? 1 : 0,
    look: Array.isArray(d.look) && d.look.length === 5 && d.look.every(v => Number.isInteger(v) && v >= 0 && v < 100) ? [...d.look] : null,
    put: d.put && typeof d.put.k === 'string' ? { k: d.put.k.slice(0, 12), v: safe(d.put.v) } : null };
}
/** Keeps the newer copy. Returns false when the document held nothing new. */
export function receive(s, d) {
  const old = d.id === 'table' ? s.table : s.players[d.id];
  if (old && old.rev >= d.rev) return false;
  if (d.id === 'table') s.table = d; else s.players[d.id] = d;
  return true;
}

/* ---------- players and leader ---------- */
export const seats = s => Object.values(s.players).filter(p => !p.left).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).slice(0, MAX_PLAYERS);
export const here = (s, id) => seats(s).some(p => p.id === id);
const lot = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const successor = (s, among = seats(s)) => among.filter(p => !B.level(p)).sort((a, b) => lot(a.id + s.table?.host) - lot(b.id + s.table?.host))[0]?.id || null;
export const leader = s => (here(s, s.table?.host) ? s.table.host : successor(s));
export const isLeader = s => !!s.me && leader(s) === s.me;

/* ---------- changes to the table ---------- */
/** Applies fn to a copy of the table. Undoable changes remember how it was. */
export function change(s, fn, undoable = true) {
  if (!s.table) return null;
  const t = structuredClone(s.table);
  if (fn(t) === false) return null;
  while (t.log.length > 40 && JSON.stringify(t.log).length > LOG_BYTES) t.log.shift(); // small enough for the relays
  // What a bot does is no step of its own: going back returns to the last move of a person, and never past a deal.
  if (s.auto) { if (s.table.st?.fixed && t.st) t.st.fixed = s.table.st.fixed; }
  else if (undoable) {
    const { st, score, L, ended } = s.table; t.past = [...t.past, structuredClone({ st, score, L, ended })].slice(-UNDO); t.by = s.me;
    while (t.past.length > 1 && JSON.stringify(t.past).length > 24000) t.past.shift(); // small enough for the relays
  }
  return (s.table = bump(s, t));
}
// Every change gets a higher number, plus a random tail so two writers never tie.
const bump = (s, t) => { t.rev = (Math.floor(s.table.rev / 10000) + 1) * 10000 + rand(10000); return t; };
/** The leader can always go back; so can the player who made the last move. */
export const canUndo = s => !!s.table?.past.length && !s.table.st?.fixed && !!s.me && (isLeader(s) || s.table.by === s.me);
export function undo(s) {
  if (!canUndo(s)) return null;
  const t = structuredClone(s.table), p = t.past.pop(), extra = t.L - p.L;
  if (extra > 0) t.log.splice(Math.max(0, t.log.length - extra));
  Object.assign(t, p); t.by = null;
  return (s.table = bump(s, t));
}
export const note = (t, ...e) => { t.log.push([Date.now(), ...e]); if (t.log.length > LOG) t.log.shift(); t.L++; };
export const add = (t, id, n) => { if (n) t.score[id] = (t.score[id] || 0) + n; };
/** Opens a question to the players; the key makes answers to earlier ones void. */
export const ask = st => { st.k = token(); return st; };
export const answer = (s, id) => { const p = s.players[id]?.put, k = s.table?.st?.k; return p && k && p.k === k ? p.v : null; };
/** A number from the list that has not come up yet; once all have, they start again. */
export function fresh(t, list) {
  let free = list.filter(i => !t.used.includes(i));
  if (!free.length) { t.used = t.used.filter(i => !list.includes(i)); free = list; }
  const i = oneOf(free); t.used = [...t.used, i].slice(-500); return i;
}
export const claim = s => change(s, t => { t.host = s.me; }, false);
export const nominate = (s, id) => (isLeader(s) && id !== s.me && here(s, id) && !isBot(s, id) ? change(s, t => { t.host = id; }, false) : null);
export const setOpts = (s, spec, o) => (isLeader(s) ? change(s, t => { t.opts = cleanOpts(spec, { ...t.opts, ...o }); }, false) : null);
export const moveTable = (s, to, n) => (isLeader(s) ? change(s, t => { t.go = { to, n }; }, false) : null);
export const end = s => (isLeader(s) && !s.table.ended ? change(s, t => { t.ended = 1; delete t.st?.fixed; }) : null);
export const again = s => (isLeader(s) && s.table.ended ? change(s, t => { Object.assign(t, { ended: 0, g: t.g + 1, st: null, score: {}, log: [], L: 0, past: [] }); }, false) : null);
/** Back to the start of a round, keeping the points. */
export const lobby = s => (isLeader(s) ? change(s, t => { t.st = null; }) : null);

/* ---------- bots ---------- */
/** 1 easy, 2 normal, 0 for a person. */
export const isBot = (s, id) => B.level(s.players[id]);
const botId = () => Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz234567'[rand(32)]).join('');
export function addBot(s, lv, name, look = null) {
  if (!isLeader(s) || s.table.ended || seats(s).length >= MAX_PLAYERS) return null;
  const id = botId(), at = Math.max(Date.now(), 1 + Math.max(0, ...Object.values(s.players).map(p => p.at)));
  return (s.players[id] = { id, rev: 1, dev: lv === 1 ? 'bot1' : 'bot2', name: cleanName(name || B.freeName(seats(s).map(p => p.name))), at, left: 0, look, put: null });
}
const ofBot = (s, id, fn) => { const p = s.players[id]; if (!B.level(p)) return null; fn(p); p.rev++; return p; };
export const setBot = (s, id, lv) => (isLeader(s) ? ofBot(s, id, p => { p.dev = lv === 1 ? 'bot1' : 'bot2'; }) : null);
export const dropBot = (s, id) => (isLeader(s) ? ofBot(s, id, p => { p.left = 1; }) : null);
/** The bots that came along from another game take the place of the ones here. Returns the documents to send. */
export function bringBots(s, list) {
  const now = seats(s).filter(p => B.level(p)), out = now.filter(p => !list.some(b => b[0] === p.name)).map(p => dropBot(s, p.id));
  for (const [name, lv, look] of list) { const p = now.find(o => o.name === name); if (!p) out.push(addBot(s, lv, name, look)); else if (B.level(p) !== lv) out.push(setBot(s, p.id, lv)); }
  return out.filter(Boolean);
}
/** The answer of a bot to the open question, as `put` is for a person. */
export const putBot = (s, id, v) => (s.table?.st?.k ? ofBot(s, id, p => { p.put = { k: s.table.st.k, v }; }) : null);
/** One step of one bot, on the leader's phone: the document to send, or null when no bot has anything to do. `play` is bot() of the game. */
export function botStep(s, play) {
  if (!s.table?.st || s.table.ended || !isLeader(s)) return null;
  s.auto = 1;
  try { for (const p of seats(s)) { const lv = B.level(p), d = lv && play(s, p.id, lv); if (d) return d; } return null; } finally { delete s.auto; }
}

/* ---------- secrets ---------- */
// Words and roles travel scrambled, so nobody reads them by accident. (All phones of a table share one
// key, so a determined friend with a computer could still look: fine for a party, not for money.)
const mix = (code, bytes) => { let h = lot('x' + code); return bytes.map(b => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 >>> 0; return b ^ (h >>> 24); }); };
export const hide = (s, v) => btoa(String.fromCharCode(...mix(s.code, new TextEncoder().encode(JSON.stringify(v)))));
export const peek = (s, x) => { try { return JSON.parse(new TextDecoder().decode(mix(s.code, Uint8Array.from(atob(x), c => c.charCodeAt(0))))); } catch { return null; } };

/** Counts votes: [[id, how many]…] with the most first, and who shares the top. */
export function count(votes) {
  const n = {}; for (const v of votes) if (v) n[v] = (n[v] || 0) + 1;
  const list = Object.entries(n).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return { list, top: list.filter(e => e[1] === list[0][1]).map(e => e[0]) };
}

/* ---------- one's own document ---------- */
function mine(s, dev, fn) { const p = s.players[s.me]; if (!p) return null; fn(p); p.dev = dev; p.rev++; return p; }
export function join(s, id, name, dev, time) {
  if (!s.table || s.table.ended || seats(s).length >= MAX_PLAYERS) return null;
  const at = Math.max(time, 1 + Math.max(0, ...Object.values(s.players).map(p => p.at)));
  s.me = id; return (s.players[id] = { id, rev: 1, dev, name: cleanName(name), at, left: 0, look: null, put: null });
}
export const put = (s, v, dev) => (s.table?.st?.k ? mine(s, dev, p => { p.put = { k: s.table.st.k, v }; }) : null);
export const setLook = (s, look, dev) => mine(s, dev, p => { p.look = look; });
export const leave = (s, dev) => mine(s, dev, p => { p.left = 1; });
export const takeOver = (s, id, dev) => { if (!s.players[id]) return null; s.me = id; return mine(s, dev, p => { p.left = 0; }); };
