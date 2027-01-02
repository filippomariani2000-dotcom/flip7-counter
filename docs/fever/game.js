// Fever Isles: everybody plays together against three funny ailments that spread over three isles. Each village is a
// house with four beds. In turn the players walk, heal, gather ingredients and brew the three remedies in a kitchen.
// Who falls ill at the end of a turn is known beforehand: that is the forecast. No DOM.
import * as C from '../party/core.js';
import { seating, after, may } from '../table/common.js';
import { HERBS, MISSING, mapOf } from './map.js';
export * from './map.js';
export const MIN = 1, SUGGESTED = [2, 4];
export const OPTS = { map: { label: 'Map', def: 0, vals: [[0, '18 villages'], [1, 'Big, 30 villages']] }, level: { label: 'Difficulty', def: 1, vals: [[0, 'Easy'], [1, 'Medium'], [2, 'Hard']] },
  roles: { label: 'Roles', def: 0, vals: [[0, 'By chance'], [1, 'Each chooses']] }, alarm: { label: 'Alarm', def: 6, vals: [[8, 'Patient: 8'], [6, 'Normal: 6'], [4, 'Strict: 4']] } };
export const AILS = ['hiccups', 'giggles', 'snoozes'];
export const ROLES = ['gran', 'herbalist', 'skipper', 'porter', 'keeper', 'band', 'carpenter', 'twins'];
export const HELP = ['feast', 'wind', 'sky', 'market', 'day', 'sheets'];
export const ALARMS = 6, BEDS = 4, CARRY = 4, GIFTS = 10;
export const SURGE = 3; // on the surge days one village gets 3 at once; the days and the other numbers are with the map

/* ---------- chance: kept in the table, so undoing and trying again never changes the luck ---------- */
const roll = (st, n) => { st.seed = (Math.imul(st.seed, 1664525) + 1013904223) >>> 0; return Math.floor(st.seed / 2 ** 32 * n); };
const mixed = (st, a) => { const d = [...a]; for (let i = d.length - 1; i > 0; i--) { const j = roll(st, i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; };

/* ---------- what everybody can see ---------- */
export const sum = a => a.reduce((n, v) => n + v, 0);
export const beds = (st, v) => BEDS + st.beds[v];
export const ill = (st, v) => sum(st.sick[v]);
export const carry = (st, id) => (st.role[id] === 3 ? 7 : CARRY);
export const turn = s => (s.table?.st?.ph === 'play' ? s.table.st.turn : null);
/** Actions it takes to reach v. The first steps of the skipper are free. */
export const cost = (st, v, id = st.turn) => Math.max(0, mapOf(st).dist[st.at[id]][v] - (id === st.turn ? st.free : 0));
/** The day of the calendar at turn n: with a big crowd some turns fall on the same day, and bring nobody new. */
const day = (st, n) => Math.floor(n * mapOf(st).turns / st.max);
const quiet = (st, n) => day(st, n) === day(st, n - 1);
export const surge = (st, n) => !quiet(st, n) && mapOf(st).surges.includes(day(st, n));
/** How many alarms end the game. Games begun before it could be chosen have 6. */
export const limit = st => st.lim || ALARMS;
/** May this player still choose their role? Before their first move, where everybody chooses. */
export const picking = (st, id) => st.ph === 'play' && st.turn === id && !!st.pick?.includes(id);
/** Missing for remedy a, for each ingredient, counting only the shelf. */
export const lacks = (st, a) => st.rec[a].map((n, h) => Math.max(0, n - st.shelf[h]));
export const brewable = (st, a) => !st.done[a] && !sum(lacks(st, a));
export const kitchenNear = (st, id) => { const v = st.at[id]; return st.kit.includes(v) || (st.role[id] === 3 && mapOf(st).near[v].some(n => st.kit.includes(n))); };
/** What is going to happen in v at the end of the turn: how many fall ill there. */
export const coming = (st, v) => sum(st.fc.filter(f => f[0] === v).map(f => f[1]));

/* ---------- how the ailments spread ---------- */
function spread(st, v, a, been = new Set()) {
  if (st.done[a] === 2 || been.has(v)) return;
  if (ill(st, v) < beds(st, v)) { st.sick[v][a]++; return; }
  been.add(v); st.alarm++; st.ev.spill.push(v);
  for (const n of mapOf(st).near[v]) spread(st, n, a, been);
}
/** One more village for the forecast, `n` sick. Where people are ill already it is likelier. */
function draw(st, n) {
  const free = mapOf(st).villages.map((_, v) => v).filter(v => st.done[mapOf(st).villages[v].isle] !== 2 && !st.fc.some(f => f[0] === v)); if (!free.length) return;
  const w = free.map(v => (n > 1 ? 1 : 1 + ill(st, v))); let k = roll(st, sum(w)), i = 0;
  while (k >= w[i]) k -= w[i++];
  st.fc.push([free[i], n]);
}
function forecast(st) {
  st.fc = []; if (quiet(st, st.t)) return;
  const d = day(st, st.t), n = mapOf(st).levels[st.level].cases[Math.min(2, Math.floor((d - 1) / (mapOf(st).turns / 3)))], big = surge(st, st.t);
  if (big) draw(st, SURGE);
  for (let i = big ? 1 : 0; i < n; i++) draw(st, 1);
}
const settle = st => st.done.forEach((d, a) => { if (d === 1 && !st.sick.some(q => q[a])) { st.done[a] = 2; st.fc = st.fc.filter(f => mapOf(st).villages[f[0]].isle !== a); } });
const cure = (st, v, a, n) => { const k = st.done[a] ? st.sick[v][a] : Math.min(n, st.sick[v][a]); st.sick[v][a] -= k; return k; };
const worst = (st, v) => st.sick[v].indexOf(Math.max(...st.sick[v]));

/* ---------- starting ---------- */
function seat(st, id) { // somebody new: a role nobody has yet, at the first kitchen
  const have = Object.values(st.role), least = Math.min(...ROLES.map((_, r) => have.filter(h => h === r).length));
  const free = ROLES.map((_, r) => r).filter(r => have.filter(h => h === r).length === least);
  st.role[id] = free[roll(st, free.length)]; st.at[id] = mapOf(st).home; st.bag[id] = [0, 0, 0, 0];
}
const begin = (st, id) => { st.turn = id; st.act = st.role[id] === 7 ? 6 : 5; st.free = st.role[id] === 2 ? 2 : 0; st.got = []; st.once = 0; };
function recipe(st, isle) { // `most` of what does not grow there, and the rest by chance, never over `most` of a kind
  const { need, most } = mapOf(st), r = [0, 0, 0, 0]; r[MISSING[isle]] = most;
  while (sum(r) < need) { const h = roll(st, 4); if (r[h] < most) r[h]++; }
  return r;
}
export function start(s, seed = C.rand(2 ** 32 - 1)) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const old = t.st, order = seating(s, old?.order?.[0] ?? null), big = t.opts.map, m = mapOf({ big }), L = m.levels[t.opts.level];
    const st = t.st = { n: (old?.n || 0) + 1, wins: old?.wins || 0, ph: 'play', big, level: t.opts.level, order, t: 1, max: Math.max(m.turns, 3 * order.length), role: {}, at: {}, bag: {},
      sick: m.villages.map(() => [0, 0, 0]), beds: m.villages.map(() => 0), kit: [m.home], shelf: [0, 0, 0, 0], rec: [], done: [0, 0, 0], fc: [], alarm: 0, lim: t.opts.alarm, pick: t.opts.roles ? [...order] : [], stat: {}, help: [], seed, ev: null };
    st.rec = [0, 1, 2].map(i => recipe(st, i));
    for (let i = 0; i < Math.min(GIFTS, order.length); i++) st.shelf[roll(st, 4)]++; // everybody brings something from home
    st.help = mixed(st, HELP.map((_, i) => i)).slice(0, L.help);
    for (const isle of [0, 1, 2]) mixed(st, Array.from({ length: m.each }, (_, i) => isle * m.each + i)).filter(v => v !== m.home).slice(0, L.first.length).forEach((v, i) => { st.sick[v][isle] = L.first[i]; });
    for (const id of order) seat(st, id);
    begin(st, order[0]); forecast(st); C.note(t, 'start', t.opts.level);
    t.past = [];
  }, false);
}
function finish(t, won, why) {
  const st = t.st; st.ph = 'over'; st.won = won ? 1 : 0; st.why = why; st.fc = []; if (won) { st.wins++; for (const id of st.order) C.add(t, id, 1); }
  C.note(t, won ? 'won' : 'lost', why, st.t, st.alarm);
}

/* ---------- the moves of a turn: each returns false when it cannot be done ---------- */
const pay = (st, n) => { if (st.act < n) return false; st.act -= n; chosen(st); return true; };
const chosen = st => { if (st.pick?.length) st.pick = st.pick.filter(id => id !== st.turn); };
/** What each player has done, for the table at the end: people cured, ingredients gathered, villages walked. */
const did = (st, id, i, n) => { st.stat ||= {}; (st.stat[id] ||= [0, 0, 0])[i] += n; };
const M = {
  role(t, st, id, r) { if (!picking(st, id) || !ROLES[r] || r === st.role[id]) return false; st.role[id] = r; begin(st, id); C.note(t, 'role', id, r); },
  go(t, st, id, v) { const d = mapOf(st).dist[st.at[id]]?.[v], c = cost(st, v); if (!d || !pay(st, c)) return false; st.free = Math.max(0, st.free - d); st.at[id] = v; did(st, id, 2, d); C.note(t, 'go', id, v); },
  heal(t, st, id, a) { const v = st.at[id]; if (!st.sick[v][a] || !pay(st, 1)) return false; const k = cure(st, v, a, st.role[id] === 0 ? 2 : 1); did(st, id, 0, k); C.note(t, 'heal', id, v, a, k); settle(st); },
  gather(t, st, id) {
    const v = st.at[id], room = carry(st, id) - sum(st.bag[id]); if (room < 1 || st.got.includes(v) || ill(st, v) > 2 || !pay(st, 1)) return false;
    const n = Math.min(room, st.role[id] === 1 ? 2 : 1); st.bag[id][mapOf(st).villages[v].herb] += n; st.got.push(v); did(st, id, 1, n); C.note(t, 'gather', id, v, mapOf(st).villages[v].herb, n);
  },
  deliver(t, st, id) { const b = st.bag[id]; if (!sum(b) || !kitchenNear(st, id) || !pay(st, 1)) return false; C.note(t, 'deliver', id, [...b]); b.forEach((n, h) => { st.shelf[h] += n; }); st.bag[id] = [0, 0, 0, 0]; },
  brew(t, st, id, a) {
    if (!st.kit.includes(st.at[id]) || !st.rec[a] || !brewable(st, a) || !pay(st, 1)) return false;
    st.rec[a].forEach((n, h) => { st.shelf[h] -= n; }); st.done[a] = 1; C.note(t, 'brew', id, a, [...st.rec[a]]);
    if (st.done.every(Boolean)) return void finish(t, true, 'cured');
    const free = HELP.map((_, i) => i).filter(i => !st.help.includes(i)); if (free.length) st.help.push(free[roll(st, free.length)]);
    settle(st);
  },
  kitchen(t, st, id) { const v = st.at[id]; if (st.kit.includes(v) || st.kit.length >= mapOf(st).kitchens || !pay(st, 2)) return false; st.kit.push(v); C.note(t, 'kitchen', id, v); },
  bed(t, st, id) { const v = st.at[id]; if (st.role[id] !== 6 || st.beds[v] || !pay(st, 1)) return false; st.beds[v] = 1; C.note(t, 'bed', id, v); },
  turnaway(t, st, id, v) { const i = st.fc.findIndex(f => f[0] === v); if (st.role[id] !== 4 || st.once || i < 0 || !pay(st, 1)) return false; const n = st.fc[i][1]; draw(st, n); st.fc.splice(i, 1); st.once = 1; C.note(t, 'turnaway', id, v, st.fc.at(-1)[0]); },
  help(t, st, id, k, arg) {
    const i = st.help.indexOf(k); if (i < 0) return false; const what = HELP[k];
    if (what === 'feast') { const l = mapOf(st).villages.map((_, v) => v).filter(v => ill(st, v)).sort((a, b) => ill(st, b) - ill(st, a) || a - b).slice(0, 4); if (!l.length) return false; l.forEach(v => cure(st, v, worst(st, v), 1)); arg = l; }
    else if (what === 'wind') { if (!mapOf(st).villages[arg] || arg === st.at[id]) return false; st.at[id] = arg; }
    else if (what === 'sky') { if (!st.fc.length) return false; st.fc = []; }
    else if (what === 'market') { if (!HERBS[arg]) return false; st.shelf[arg] += 2; }
    else if (what === 'day') st.act += 3;
    else { if (!mapOf(st).villages[arg] || !ill(st, arg)) return false; st.sick[arg] = [0, 0, 0]; }
    st.help.splice(i, 1); chosen(st); C.note(t, 'help', id, k, arg ?? 0); settle(st);
  },
};
/** What somebody who has left was carrying goes on the shelf. */
const shelve = (st, id) => { st.bag[id].forEach((n, h) => { st.shelf[h] += n; }); st.bag[id] = [0, 0, 0, 0]; };
function endTurn(s, t) {
  chosen(t.st); const st = t.st, id = st.turn, v = st.at[id], band = st.role[id] === 5 && ill(st, v) ? v : -1;
  if (band >= 0) { cure(st, v, worst(st, v), 1); settle(st); }
  st.ev = { t: st.t, by: id, ill: st.fc.map(f => [...f]), spill: [], band };
  for (const [at, n] of st.ev.ill) for (let i = 0; i < n; i++) { if (st.alarm < limit(st)) spread(st, at, mapOf(st).villages[at].isle); }
  C.note(t, 'night', st.ev.ill, [...st.ev.spill], st.ev.band);
  if (st.alarm >= limit(st)) { st.alarm = limit(st); return finish(t, false, 'alarm'); }
  if (st.t >= st.max) return finish(t, false, 'time');
  st.t++;
  for (const p of C.seats(s)) if (!st.order.includes(p.id)) { st.order.push(p.id); seat(st, p.id); if (t.opts.roles) (st.pick ||= []).push(p.id); C.note(t, 'joins', p.id, st.role[p.id]); } // newcomers sit at the end of the order
  for (const o of st.order) if (!C.here(s, o)) shelve(st, o);
  begin(st, after(st.order, id, o => C.here(s, o))); forecast(st);
}
/** A move of whoever has the turn: k is a name in M or 'end'. */
export function move(s, k, ...args) {
  const id = turn(s); if (!may(s, id) || (k !== 'end' && !Object.hasOwn(M, k))) return null;
  return C.change(s, t => (k === 'end' ? void endTurn(s, t) : M[k](t, t.st, id, ...args)));
}
/** Would this move be possible now? */
export function can(s, k, ...args) { const t = structuredClone(s.table), id = t.st?.turn; return t.st?.ph === 'play' && Object.hasOwn(M, k) && M[k](t, t.st, id, ...args) !== false; }

/* ---------- a sensible turn, for somebody who is away ---------- */
const closest = (st, from, ok) => mapOf(st).villages.map((_, v) => v).filter(ok).sort((a, b) => mapOf(st).dist[from][a] - mapOf(st).dist[from][b] || ill(st, b) - ill(st, a))[0];
/** Makes one sensible move and says why, or false when there is nothing worth doing. */
function step(t, st, id) {
  const m = mapOf(st), here = st.at[id], does = (k, why, ...args) => M[k](t, st, id, ...args) !== false && why;
  const go = (v, why) => { // all the way, or as far as the actions go
    if (v == null || v === here) return false; if (cost(st, v) <= st.act) return does('go', why, v);
    return does('go', why, [...m.near[here]].sort((a, b) => m.dist[a][v] - m.dist[b][v])[0]);
  };
  const ready = [0, 1, 2].find(a => brewable(st, a)), kitchen = () => closest(st, here, v => st.kit.includes(v));
  if (ready != null) return st.kit.includes(here) ? does('brew', 'ready', ready) : go(kitchen(), 'ready');
  const risk = v => ill(st, v) + coming(st, v) > beds(st, v), all = m.villages.map((_, v) => v);
  if (st.help.includes(2) && all.filter(risk).length > 1) return does('help', 'risk', 2);
  if (st.help.includes(5)) { const v = all.find(v => risk(v) && cost(st, v) > 1); if (v != null) return does('help', 'risk', 5, v); }
  const bad = closest(st, here, v => risk(v) && cost(st, v) < st.act);
  if (bad != null) return bad === here ? does('heal', 'risk', worst(st, here)) : go(bad, 'risk');
  if (ill(st, here) > 2 || st.sick[here].some((n, a) => n > 1 && st.done[a])) return does('heal', 'many', worst(st, here));
  // The remedy that needs the least, counting what everybody carries.
  const held = heldBy(st), gap = i => st.rec[i].map((n, h) => Math.max(0, n - held[h])), a = [0, 1, 2].filter(i => !st.done[i]).sort((i, j) => sum(gap(i)) - sum(gap(j)))[0];
  const want = gap(a), full = sum(st.bag[id]) >= carry(st, id);
  if (st.help.includes(3)) { const h = want.indexOf(Math.max(...want)); if (want[h] > 1) return does('help', 'need', 3, h); }
  const spot = full ? null : closest(st, here, v => want[m.villages[v].herb] > 0 && !st.got.includes(v) && ill(st, v) < 3);
  if (spot != null) return spot === here ? does('gather', 'need') : go(spot, 'need');
  if (sum(st.bag[id])) return kitchenNear(st, id) ? does('deliver', 'shelf') : go(kitchen(), 'shelf');
  const sore = closest(st, here, v => ill(st, v) > 1);
  return sore == null ? false : sore === here ? does('heal', 'many', worst(st, here)) : go(sore, 'many');
}
/** What is on the shelf and in everybody's bag. */
export const heldBy = st => Object.values(st.bag).reduce((o, b) => o.map((n, h) => n + b[h]), st.shelf);
/** A suggestion for whoever has the turn, without making it: { k, args, why }; `end` when there is nothing better. */
export function idea(s) {
  const t = structuredClone(s.table), st = t.st, id = st?.turn; if (st?.ph !== 'play') return null;
  const n = t.log.length, why = (st.act || st.free) && step(t, st, id); if (!why) return { k: 'end', args: [], why: '' };
  const [, k, , ...args] = t.log[n]; return { k, args, why };
}
export function auto(s) {
  const id = turn(s); if (!may(s, id)) return null;
  return C.change(s, t => {
    for (let i = 0; i < 30 && t.st.ph === 'play'; i++) if ((!t.st.act && !t.st.free) || !step(t, t.st, id)) break;
    if (t.st.ph === 'play') endTurn(s, t);
  });
}
/** The turn of somebody who has left goes straight to the next one; what they carried goes on the shelf. */
export function skip(s) {
  const id = turn(s); if (!id || !C.isLeader(s) || C.here(s, id) || !C.seats(s).length) return null;
  return C.change(s, t => { const st = t.st; shelve(st, id); begin(st, after(st.order, id, o => C.here(s, o))); }, false);
}
