// Battleship (Battaglia navale). Every player has a sea with a fleet; in turn they fire at a cell of somebody
// else's sea, and the last fleet afloat wins the round. Fleets travel sealed, so any phone can tell a hit.
// Cells are y * n + x. A ship is one number: first cell * 2, plus 1 when it stands upright.
import * as C from '../party/core.js';
import { seal, open, seating, after, may } from '../table/common.js';
export const MIN = 2, SUGGESTED = [2, 4];
export const EXTRA = ['With more players everyone still has their own sea and fires at whoever they like.', 'A round just takes longer.'];
export const OPTS = {
  size: { label: 'Sea', def: 10, vals: [[10, 'Classic 10x10'], [8, 'Quick 8x8']] },
  gap: { label: 'Ships', def: 1, vals: [[1, 'May touch'], [0, 'May not touch']] },
  again: { label: 'After a hit', def: 0, vals: [[0, 'The turn passes'], [1, 'Shoot again']] },
};
export const SHIPS = ['carrier', 'battleship', 'cruiser', 'submarine', 'destroyer'];
const SIZES = [5, 4, 3, 3, 2];
/** The ships of a sea n wide, as positions in SHIPS. */
export const kinds = n => (n === 8 ? [1, 2, 3, 4] : [0, 1, 2, 3, 4]);
export const sizes = n => kinds(n).map(k => SIZES[k]);
export const cellName = (c, n) => 'ABCDEFGHIJ'[c % n] + (Math.floor(c / n) + 1);

/* ---------- fleets ---------- */
/** The cells of a ship, or null when it does not fit in the sea. */
export function cellsOf(code, len, n) {
  if (!Number.isInteger(code) || code < 0 || code >= 2 * n * n) return null;
  const up = code % 2, c = code >> 1, x = c % n, y = Math.floor(c / n);
  if ((up ? y : x) + len > n) return null;
  return Array.from({ length: len }, (_, i) => c + i * (up ? n : 1));
}
/** Can ship i lie at `code` among the others of this fleet? */
export function fits(fleet, i, code, n, gap) {
  const len = sizes(n), mine = cellsOf(code, len[i], n); if (!mine) return false;
  return fleet.every((other, j) => j === i || other == null || (cellsOf(other, len[j], n) || []).every(a => mine.every(b => {
    const dx = Math.abs(a % n - b % n), dy = Math.abs(Math.floor(a / n) - Math.floor(b / n));
    return gap ? dx + dy > 0 : Math.max(dx, dy) > 1;
  })));
}
export const valid = (fleet, n, gap) => Array.isArray(fleet) && fleet.length === sizes(n).length && fleet.every((code, i) => fits(fleet, i, code, n, gap));
export function randomFleet(n, gap) {
  for (;;) {
    const fleet = [];
    for (const [i] of sizes(n).entries()) {
      const free = Array.from({ length: 2 * n * n }, (_, c) => c).filter(c => fits(fleet, i, c, n, gap));
      if (!free.length) break;
      fleet.push(C.oneOf(free));
    }
    if (fleet.length === sizes(n).length) return fleet;
  }
}

/* ---------- shots: one bit for every cell, in hex ---------- */
const blank = n => '0'.repeat(Math.ceil(n * n / 4));
export const fired = (bits, c) => !!(parseInt(bits?.[c >> 2] || '0', 16) & (1 << (c & 3)));
const mark = (bits, c) => bits.slice(0, c >> 2) + (parseInt(bits[c >> 2], 16) | (1 << (c & 3))).toString(16) + bits.slice((c >> 2) + 1);

/** One sea as everybody can work it out: { ships: [{ code, kind, len, cells, sunk }], down }. */
export function sea(s, st, id) {
  const fleet = open(s, st.fleets?.[id]) || [], len = sizes(st.n), bits = st.shots?.[id];
  const ships = fleet.map((code, i) => { const cells = cellsOf(code, len[i], st.n) || []; return { code, kind: kinds(st.n)[i], len: len[i], cells, sunk: cells.every(c => fired(bits, c)) }; });
  return { ships, down: ships.length > 0 && ships.every(q => q.sunk) };
}
/** Still in the battle: at the table and with a ship left. */
export const live = (s, st, id) => !st.gone.includes(id) && (!s.players[id] || C.here(s, id)) && !sea(s, st, id).down;
/** Whose sea `id` fires at when nothing else is chosen: the last one, if still afloat. */
export function target(s, st, id) {
  const last = st.aim[id];
  return last && last !== id && live(s, st, last) ? last : after(st.order, id, o => o !== id && live(s, st, o));
}

/* ---------- the round ---------- */
export function start(s) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const old = t.st, order = seating(s, old?.order?.[0] ?? null), o = t.opts;
    t.st = C.ask({ ph: 'place', r: (old?.r || 0) + 1, order, n: o.size, gap: o.gap, again: o.again });
    C.note(t, 'start');
  });
}
export const turn = s => (s.table?.st?.ph === 'battle' ? s.table.st.turn : null);
export const ready = (s, id) => typeof C.answer(s, id) === 'string';
/** Those the battle still waits for. */
export const late = s => (s.table?.st?.ph === 'place' ? s.table.st.order.filter(id => C.here(s, id) && !ready(s, id)) : []);
function finish(s, t) {
  const st = t.st, left = st.order.filter(id => live(s, st, id)); if (left.length > 1) return false;
  st.ph = 'over'; st.won = left[0] || null;
  if (st.won) { C.add(t, st.won, 1); C.note(t, 'round', st.won, st.gone.length); }
  return true;
}
/** The fleets go on the table and the shooting starts. `force`: do not wait; late ones get a random fleet. */
export function battle(s, force = false) {
  if (!C.isLeader(s) || s.table.ended || s.table.st?.ph !== 'place' || (!force && late(s).length)) return null;
  return C.change(s, t => {
    const st = t.st, fleets = {};
    for (const id of st.order) { const f = open(s, C.answer(s, id)); fleets[id] = seal(s, valid(f, st.n, st.gap) ? f : randomFleet(st.n, st.gap)); }
    delete st.k;
    Object.assign(st, { ph: 'battle', fleets, shots: Object.fromEntries(st.order.map(id => [id, blank(st.n)])), gone: st.order.filter(id => !C.here(s, id)), aim: {}, stat: {}, shot: 0, last: null });
    st.turn = st.order.find(id => live(s, st, id)) || st.order[0];
    t.past = []; // going back to the placing would only start the battle again
    finish(s, t);
  }, false);
}
export function fire(s, cell, at) {
  const st0 = s.table?.st, id = turn(s);
  if (!id || !may(s, id) || !live(s, st0, id)) return null;
  at ??= target(s, st0, id);
  if (at === id || !st0.order.includes(at) || !live(s, st0, at) || !Number.isInteger(cell) || cell < 0 || cell >= st0.n * st0.n || fired(st0.shots[at], cell)) return null;
  return C.change(s, t => {
    const st = t.st; st.shots[at] = mark(st.shots[at], cell);
    const ship = sea(s, st, at).ships.find(q => q.cells.includes(cell)), res = !ship ? 0 : ship.sunk ? 2 : 1;
    const [shots, hits] = st.stat[id] || [0, 0]; st.stat[id] = [shots + 1, hits + (res ? 1 : 0)];
    st.aim[id] = at; st.shot++; st.last = { by: id, at, c: cell, res, kind: res === 2 ? ship.kind : null };
    C.note(t, 'shot', id, at, cellName(cell, st.n), res, res === 2 ? ship.kind : 0);
    if (!finish(s, t) && !(res && st.again)) st.turn = after(st.order, id, o => live(s, st, o));
  });
}
/** Those who have left are out of the battle at once. Not undone: they are gone. */
export const goners = s => (s.table?.st?.ph === 'battle' ? s.table.st.order.filter(id => !s.table.st.gone.includes(id) && s.players[id] && !C.here(s, id)) : []);
export function sweep(s) {
  const out = goners(s); if (!out.length || !C.isLeader(s) || s.table.ended) return null;
  return C.change(s, t => {
    const st = t.st;
    for (const id of out) { if (!sea(s, st, id).down) C.note(t, 'gone', id); st.gone.push(id); }
    if (!finish(s, t) && !live(s, st, st.turn)) st.turn = after(st.order, st.turn, o => live(s, st, o));
  }, false);
}

/* ---------- a sensible move ---------- */
/** A cell to fire at, from what everybody can see: next to a hit that has not sunk its ship, else any. */
export function aimAt(s, st, at) {
  const { n } = st, bits = st.shots[at], { ships } = sea(s, st, at), all = Array.from({ length: n * n }, (_, c) => c);
  const open_ = new Set(ships.filter(q => !q.sunk).flatMap(q => q.cells).filter(c => fired(bits, c)));
  const near = c => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => { const x = c % n + dx, y = Math.floor(c / n) + dy; return x >= 0 && y >= 0 && x < n && y < n ? y * n + x : -1; }).filter(o => o >= 0);
  const free = all.filter(c => !fired(bits, c));
  const next = free.filter(c => near(c).some(o => open_.has(o)));
  const line = next.filter(c => near(c).some(o => open_.has(o) && open_.has(2 * o - c) && near(o).includes(2 * o - c)));
  if (line.length) return C.oneOf(line);
  if (next.length) return C.oneOf(next);
  // Where ships may not touch, nothing lies beside a sunk one.
  const dead = st.gap ? [] : ships.filter(q => q.sunk).flatMap(q => q.cells);
  const far = free.filter(c => !dead.some(d => Math.abs(d % n - c % n) <= 1 && Math.abs(Math.floor(d / n) - Math.floor(c / n)) <= 1));
  return C.oneOf(far.length ? far : free);
}
export function auto(s) {
  const st = s.table?.st;
  if (st?.ph === 'place') return battle(s, true);
  if (st?.ph !== 'battle') return null;
  if (goners(s).length) return sweep(s);
  const at = target(s, st, st.turn);
  return fire(s, aimAt(s, st, at), at);
}
