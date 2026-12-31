// Secret missions: every phone gives its player a mission aimed at somebody else. Everybody plays at their own pace.
// Each player's own document holds their mission and what became of the earlier ones; points and record are
// worked out from those on every phone, so nobody waits for the leader's phone to be awake.
import * as C from '../party/core.js';
import { MISSIONS } from './missions.js';
export const MIN = 3;
export const OPTS = {
  level: { label: 'Missions', def: 0, vals: [[0, 'All levels in turn'], [1, 'Easy'], [2, 'Medium'], [3, 'Hard']] },
};
const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN) return null;
  return C.change(s, t => { t.st = C.ask({ ph: 'on', fixed: 1 }); }); // fixed: the table's own Undo would throw away everybody's missions
}
/** A player's own state: n how many missions they finished, m and to the open one, lv its level, sw changes of it, ev what happened, u all they saw. */
export const mine = (s, id = s.me) => { const v = C.answer(s, id); return v && MISSIONS[v.m] && Array.isArray(v.ev) && Array.isArray(v.u) ? v : null; };
const LEVEL = n => 1 + n % 3; // the same order for everybody, so all have the same chances
/** A new mission for this player: level by its number, the target aimed at least, a text nobody had yet. `old`: seen on this phone at earlier parties. */
export function deal(s, v, old = []) {
  const ids = C.seats(s).map(p => p.id), me = ids.indexOf(s.me), rest = ids.filter(id => id !== s.me), k = s.table.st.k; if (me < 0 || !rest.length) return null;
  const lv = v.n === v.at ? v.lv : s.table.opts.level || LEVEL(v.n), others = rest.map(id => mine(s, id)).filter(Boolean);
  const aimed = id => others.filter(o => o.to === id).length, had = id => v.ev.filter(e => e[1] === 'done' && e[3] === id).length;
  // When all start together nobody is aimed at yet: then this step along the table gives everybody a different target.
  const step = 1 + (hash(k) + v.n + v.sw) % rest.length, far = id => (ids.indexOf(id) - me - step + 2 * ids.length) % ids.length;
  const again = id => (v.to === id ? 1 : 0); // never the same person twice in a row
  const to = rest.sort((a, b) => again(a) - again(b) || aimed(a) - aimed(b) || had(a) - had(b) || far(a) - far(b))[0];
  const seen = new Set(others.flatMap(o => o.u)), before = new Set(old), own = new Set(v.u), cost = i => (own.has(i) ? 4 : 0) + (seen.has(i) ? 2 : 0) + (before.has(i) ? 1 : 0);
  const list = MISSIONS.flatMap((x, i) => (x.lv === lv ? [i] : [])).sort((a, b) => hash(k + a) - hash(k + b)), from = Math.floor(me * list.length / ids.length);
  const m = [...list.slice(from), ...list.slice(0, from)].reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return { ...v, lv, at: v.n, m, to, u: [...v.u.filter(i => i !== m), m] };
}
export const first = (s, dry, old) => deal(s, { n: 0, at: -1, lv: 0, sw: 0, ev: [], u: [], back: null, dry: dry ? 1 : 0, to: '' }, old);
/** Ends the open mission: 'done', or 'caught' by `who` ('' for nobody in particular). */
export function finish(s, kind, who, old) {
  const v = mine(s); if (!v || !['done', 'caught'].includes(kind)) return null;
  const { n, at, lv, m, to, sw } = v;
  return deal(s, { ...v, n: n + 1, sw: 0, back: { n, at, lv, m, to, sw }, ev: [...v.ev, [Date.now(), kind, m, kind === 'done' ? to : who || '', lv, to]] }, old);
}
/** Another mission of the same level. The first change is free, each further one costs a sip. */
export function swap(s, old) { const v = mine(s); return v && deal(s, { ...v, sw: v.sw + 1, back: null }, old); }
/** Takes back a wrong tap on Done or Caught, as long as the new mission was not changed. */
export function takeBack(s) { const v = mine(s); return v?.back ? { ...v, ...v.back, ev: v.ev.slice(0, -1), back: null } : null; }
/** The target left: the same mission, somebody else. */
export function retarget(s) { const v = mine(s); if (!v || C.here(s, v.to)) return null; const d = deal(s, v); return d && { ...v, to: d.to }; }
/** All that happened, oldest first: [time, kind, player, mission, target or catcher, level, target]. */
export const events = s => Object.keys(s.players).flatMap(id => (mine(s, id)?.ev || []).filter(Array.isArray).map(([t, k, m, who, lv, to]) => [t, k, id, m, who, lv, to])).sort((a, b) => a[0] - b[0] || (a[2] < b[2] ? -1 : 1));
export function points(s) {
  const n = {}; for (const [, k, id, , who, lv] of events(s)) if (k === 'done') n[id] = (n[id] || 0) + lv; else if (s.players[who]) n[who] = (n[who] || 0) + 1;
  return n;
}
/** Writes points and record into this phone's copy of the table. True when something changed. */
export function settle(s) {
  if (!s.table?.st || s.table.ended) return false;
  const log = events(s).slice(-C.LOG), score = points(s), same = JSON.stringify([log, score]) === JSON.stringify([s.table.log, s.table.score]);
  if (!same) Object.assign(s.table, { log, score, L: log.length });
  return !same;
}
/** Missions done on this player, newest first. */
export const hits = (s, id) => events(s).filter(e => e[1] === 'done' && e[4] === id).reverse();
