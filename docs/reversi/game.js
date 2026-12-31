// Reversi. Two sides on one board: a disc must trap discs of the other colour in a straight line, and they all turn over.
// Side 0 is black and moves first. The board is one text, a character for each cell (y * n + x, row 0 at the top):
// '.' empty, '0' black, '1' white.
import * as C from '../party/core.js';
import { may } from '../table/common.js';
import { CROWD, pairUp, mover, pass, finish, empty, sweep } from '../table/duel.js';
export { sweep };
export const MIN = 2, SUGGESTED = [2, 4];
export const OPTS = {
  size: { label: 'Board', def: 8, vals: [[8, 'Classic 8x8'], [6, 'Quick 6x6']] },
  hints: { label: 'Possible moves', def: 1, vals: [[1, 'Shown'], [0, 'Hidden']] },
  crowd: CROWD,
};
const DIRS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

/* ---------- the board ---------- */
export function setup(n) {
  const a = Array(n * n).fill('.'), m = n / 2;
  a[(m - 1) * n + m - 1] = a[m * n + m] = '1'; a[(m - 1) * n + m] = a[m * n + m - 1] = '0';
  return a.join('');
}
/** The discs that turn when `side` plays on `c`; none means the move is not allowed. */
export function flips(cells, n, c, side) {
  const out = [];
  if (!Number.isInteger(c) || cells[c] !== '.') return out;
  const me = String(side), other = String(1 - side);
  for (const [dx, dy] of DIRS) {
    let x = c % n + dx, y = Math.floor(c / n) + dy; const run = [];
    while (x >= 0 && y >= 0 && x < n && y < n && cells[y * n + x] === other) { run.push(y * n + x); x += dx; y += dy; }
    if (run.length && x >= 0 && y >= 0 && x < n && y < n && cells[y * n + x] === me) out.push(...run);
  }
  return out;
}
export function moves(cells, n, side) { const out = []; for (let c = 0; c < n * n; c++) if (flips(cells, n, c, side).length) out.push(c); return out; }
/** The board after `side` plays on `c`. */
export function play(cells, n, c, side, turned = flips(cells, n, c, side)) { const a = cells.split(''); for (const i of [c, ...turned]) a[i] = String(side); return a.join(''); }
export const count = (cells, side) => cells.split(String(side)).length - 1;
export const cellName = (c, n) => 'ABCDEFGH'[c % n] + (Math.floor(c / n) + 1);
/** Why `side` may not play on `c`: 'taken', 'apart' (next to no disc of the other colour) or 'open' (no line is closed); null when it may. */
export function whyNot(cells, n, c, side) {
  if (cells[c] !== '.') return 'taken';
  if (flips(cells, n, c, side).length) return null;
  const near = DIRS.some(([dx, dy]) => { const x = c % n + dx, y = Math.floor(c / n) + dy; return x >= 0 && y >= 0 && x < n && y < n && cells[y * n + x] === String(1 - side); });
  return near ? 'open' : 'apart';
}

/* ---------- the round ---------- */
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN) return null;
  return C.change(s, t => {
    const old = t.st, o = t.opts;
    t.st = { ph: 'play', r: (old?.r || 0) + 1, side: 0, won: null, n: o.size, hints: o.hints, cells: setup(o.size), last: null, turned: [], skip: null, ...pairUp(s, old?.ph === 'over' ? old : null, o.crowd) };
    C.note(t, 'start');
  });
}
export const turn = mover;
export function move(s, c) {
  const st0 = s.table?.st, id = turn(s);
  if (!id || !may(s, id)) return null;
  const turned = flips(st0.cells, st0.n, c, st0.side); if (!turned.length) return null;
  return C.change(s, t => {
    const st = t.st, side = st.side, other = 1 - side;
    st.cells = play(st.cells, st.n, c, side, turned); st.last = c; st.turned = turned; st.skip = null;
    C.note(t, 'move', id, cellName(c, st.n), turned.length);
    if (moves(st.cells, st.n, other).length) return pass(s, st);
    if (moves(st.cells, st.n, side).length) { // the other colour is skipped
      const out = mover({ ...s, table: { ...t, st: { ...st, side: other } } });
      pass(s, st, true); st.skip = out;
      if (out) C.note(t, 'pass', out, mover({ ...s, table: t }));
      return;
    }
    const b = count(st.cells, 0), w = count(st.cells, 1), won = b === w ? -1 : b > w ? 0 : 1;
    C.note(t, 'round', won, b, w); finish(t, won);
  });
}

/* ---------- a sensible move: corners matter most, three moves deep ---------- */
function weights(n) {
  return Array.from({ length: n * n }, (_, c) => {
    const x = Math.min(c % n, n - 1 - c % n), y = Math.min(Math.floor(c / n), n - 1 - Math.floor(c / n));
    return x + y === 0 ? 100 : x === 1 && y === 1 ? -40 : x + y === 1 ? -20 : x === 0 || y === 0 ? 10 : 1;
  });
}
function value(cells, n, side, w) {
  let v = 0;
  for (let c = 0; c < n * n; c++) if (cells[c] !== '.') v += cells[c] === String(side) ? w[c] : -w[c];
  return v + 6 * (moves(cells, n, side).length - moves(cells, n, 1 - side).length);
}
function search(cells, n, side, depth, a, b, w) {
  const list = depth ? moves(cells, n, side) : [];
  if (!list.length) {
    if (!moves(cells, n, 0).length && !moves(cells, n, 1).length) return 1000 * (count(cells, side) - count(cells, 1 - side));
    return depth ? -search(cells, n, 1 - side, depth - 1, -b, -a, w) : value(cells, n, side, w);
  }
  for (const c of list) { a = Math.max(a, -search(play(cells, n, c, side), n, 1 - side, depth - 1, -b, -a, w)); if (a >= b) break; }
  return a;
}
export function best(cells, n, side) {
  const w = weights(n); let top = -Infinity, pick = [];
  for (const c of moves(cells, n, side)) {
    const v = -search(play(cells, n, c, side), n, 1 - side, 2, -Infinity, -top + 1, w);
    if (v > top) { top = v; pick = [c]; } else if (v === top) pick.push(c);
  }
  return pick.length ? C.oneOf(pick) : null;
}
export function auto(s) {
  const st = s.table?.st; if (st?.ph !== 'play') return null;
  if (empty(s) >= 0) return sweep(s);
  return move(s, best(st.cells, st.n, st.side));
}
