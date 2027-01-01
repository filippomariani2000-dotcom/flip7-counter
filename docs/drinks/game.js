// The drink counter: everybody writes down their own drinks, all evening. No turns and no rounds.
// Each player's own document holds their list, so nobody can change somebody else's and no tap is ever lost;
// totals, rankings and record are worked out from those on every phone.
// One drink is [time, id, size, name, ml, strength]; the last three only for a drink that is not in the list (id 'x').
import * as C from '../party/core.js';
import { DRINKS } from './drinks.js';
export const MIN = 1, MAX = 200; // drinks per player, so a document stays small
export const OPTS = { rank: { label: 'The final score counts', def: 0, vals: [[0, 'Number of drinks'], [1, 'Amount of alcohol']] } };
export const SIZES = [0.6, 1, 1.5];
/** Grams of alcohol in one unit, as doctors count in Italy. */
export const UNIT = 12;
export const units = (ml, a) => ml * a / 100 * 0.789 / UNIT;
export const start = s => (C.isLeader(s) ? C.change(s, t => { t.st = C.ask({ ph: 'on', fixed: 1 }); }) : null); // fixed: the table's own Undo would throw everything away

const num = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);
/** The name of a drink somebody made up: short and harmless. */
export const cleanDrink = t => String(t ?? '').replace(/['`]/g, '’').replace(/[<>&"|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
const valid = e => Array.isArray(e) && Number.isFinite(e[0]) && e[0] > 0 && SIZES[e[2]] && (e[1] === 'x' ? !!cleanDrink(e[3]) : typeof e[1] === 'string' && Object.hasOwn(DRINKS, e[1]));
/** The drinks of a player, oldest first. */
export const list = (s, id = s.me) => { const v = C.answer(s, id)?.e; return Array.isArray(v) ? v.filter(valid).slice(-MAX).sort((a, b) => a[0] - b[0]) : []; };
/** Everything about one drink: key (equal for equal drinks), n, it, i, t, ml, a, g, c, u (units), own (made up by a player). */
export function info(e) {
  const k = SIZES[e[2]];
  if (e[1] !== 'x') { const d = DRINKS[e[1]]; return { ...d, key: e[1], ml: d.ml * k, u: units(d.ml * k, d.a) }; }
  const n = cleanDrink(e[3]), ml = num(e[4], 1000), a = num(e[5], 96);
  return { key: 'x' + n.toLowerCase(), n, it: n, own: 1, i: a ? '✨' : '🥤', t: a ? 'own' : 'soft', ml: ml * k, a, g: ml <= 60 ? 'shot' : ml <= 200 ? 'wine' : 'tall', c: '#e85d9a', u: units(ml * k, a) };
}

/* ---------- changes to one's own list: each gives the new value for C.put, or null ---------- */
export function add(s, id, size = 1, own = null, now = Date.now()) {
  const l = list(s); if (l.length >= MAX) return null;
  const e = [Math.max(now, (l.at(-1)?.[0] || 0) + 1), id, size]; if (id === 'x') e.push(cleanDrink(own?.n), num(own?.ml, 1000), num(own?.a, 96));
  return valid(e) ? { e: [...l, e] } : null;
}
export const remove = (s, t) => { const l = list(s), r = l.filter(e => e[0] !== t); return r.length < l.length ? { e: r } : null; };
/** Another size, or another drink in the place of a wrong one. The time stays. */
export function edit(s, t, { id, size, own } = {}) {
  const l = list(s), i = l.findIndex(e => e[0] === t); if (i < 0) return null; const e = [...l[i]];
  if (id) { e.length = 3; e[1] = id; if (id === 'x') e.push(cleanDrink(own?.n), num(own?.ml, 1000), num(own?.a, 96)); }
  if (size != null) e[2] = size;
  if (!valid(e)) return null; l[i] = e; return { e: l };
}

/* ---------- totals ---------- */
/** Without alcohol: at most 0.5%, as on the label of an alcohol-free beer. */
export const isSoft = d => d.a <= 0.5;
/** What a player had: c how many, soft those without alcohol, n the count for the ranking (a soft one takes half a drink off, never below zero at that moment), u units, by[key] and types[type] how many, last (the latest drink), at (when each total was reached). */
export function total(s, id) {
  const r = { id, n: 0, c: 0, soft: 0, u: 0, by: {}, types: {}, last: null, at: {} };
  for (const e of list(s, id)) { const d = info(e); r.c++; if (isSoft(d)) { r.soft++; r.n = Math.max(0, r.n - 0.5); } else r.n++; r.u += d.u; r.by[d.key] = (r.by[d.key] || 0) + 1; r.types[d.t] = (r.types[d.t] || 0) + 1; r.at[d.key] = e[0]; if (d.u) r.at.u = e[0]; r.last = e; }
  return r;
}
export const totals = (s, ids = C.seats(s).map(p => p.id)) => ids.map(id => total(s, id));
/** The value a ranking looks at: mode 'n' (the count), 'u' (alcohol), or 'd' with the key of a drink. */
export const value = (r, mode, key) => (mode === 'u' ? Math.round(r.u * 10) / 10 : mode === 'd' ? r.by[key] || 0 : r.n);
/** Totals with v and place, best first. Equal players share the place; whoever got there first stands before. */
export function ranking(all, mode = 'n', key = '') {
  const when = r => (mode === 'u' ? r.at.u : mode === 'd' ? r.at[key] : r.last?.[0]) || Infinity;
  const l = all.map((r, i) => ({ ...r, v: value(r, mode, key), i })).sort((a, b) => b.v - a.v || (when(a) === when(b) ? a.i - b.i : when(a) - when(b)));
  for (const r of l) r.place = 1 + l.findIndex(o => o.v === r.v);
  return l;
}
/** The same list with top: the podium step (the place, so equal players share one and the next place is skipped), 0 in the crowd.
    A tie that would not fit any more stays in the crowd as a whole; only an enormous tie for the first place is cut, by who got there first. */
export const ROOM = 20;
export function stand(l) {
  const size = {}; for (const r of l) if (r.v) size[r.place] = (size[r.place] || 0) + 1;
  let used = 0; const fits = new Set(); for (const p of Object.keys(size).map(Number).sort((a, b) => a - b)) { if (p > 5 || (used && used + size[p] > ROOM)) break; fits.add(p); used += size[p]; }
  return l.map((r, i) => ({ ...r, top: r.v && fits.has(r.place) && i < ROOM ? r.place : 0 }));
}
/** The drinks that came up, most popular first: { key, d (as in info), n, max, best (who had the most) }. */
export function popular(s, all) {
  const m = new Map(); for (const r of all) for (const e of list(s, r.id)) { const d = info(e), o = m.get(d.key) || { key: d.key, d, n: 0 }; o.n++; m.set(d.key, o); }
  for (const o of m.values()) { o.max = Math.max(...all.map(r => r.by[o.key] || 0)); o.best = all.filter(r => r.by[o.key] === o.max).map(r => r.id); }
  return [...m.values()].sort((a, b) => b.n - a.n || (a.key < b.key ? -1 : 1));
}
/** Drinks made up by anybody at the table, for everybody's list. */
export function madeUp(s) {
  const m = new Map(); for (const id of Object.keys(s.players)) for (const e of list(s, id)) if (e[1] === 'x') m.set(info(e).key, { n: cleanDrink(e[3]), ml: num(e[4], 1000), a: num(e[5], 96), key: info(e).key }); return [...m.values()];
}
/** All drinks of everybody, oldest first: [time, player, drink]. */
export const events = s => Object.keys(s.players).flatMap(id => list(s, id).map(e => [e[0], id, e])).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
/** Writes score and record into this phone's copy of the table. True when something changed. */
export function settle(s) {
  if (!s.table?.st || s.table.ended) return false;
  const log = events(s).slice(-120), score = {}; for (const r of totals(s, Object.keys(s.players))) if (r.c) score[r.id] = value(r, s.table.opts.rank ? 'u' : 'n');
  const same = JSON.stringify([log, score]) === JSON.stringify([s.table.log, s.table.score]); if (!same) Object.assign(s.table, { log, score, L: log.length });
  return !same;
}
