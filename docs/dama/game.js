// Checkers (Dama): the Italian game (official FID rules) and the international one on 10x10, one engine.
// The board is a string of n*n characters: '.' empty, 'w' 'b' men, 'W' 'B' kings. Cells are y * n + x, row 0 at the
// top; side 0 (white) starts at the bottom and moves first. Italian plays the cells with x+y even, the other the odd ones.
import * as C from '../party/core.js';
import { may } from '../table/common.js';
import { CROWD, pairUp, mover, pass, finish, empty, sweep } from '../table/duel.js';
export { sweep };
export const MIN = 2, SUGGESTED = [2, 4];
export const OPTS = {
  rules: { label: 'Rules', def: 0, vals: [[0, 'Italian'], [1, 'International 10x10']] },
  crowd: CROWD,
};
export const size = rules => (rules ? 10 : 8);
/** Half-moves without a capture or a man moving that make a draw: 40 moves each, 25 in the international game. */
export const quietMax = rules => (rules ? 50 : 80);
export const sideOfPiece = p => (p === 'w' || p === 'W' ? 0 : p === 'b' || p === 'B' ? 1 : -1);
export const isKing = p => p === 'W' || p === 'B';
export const cellName = (c, n) => 'ABCDEFGHIJ'[c % n] + (n - Math.floor(c / n));
export const moveText = (m, n) => m.path.map(c => cellName(c, n)).join(m.taken.length ? '×' : '-');
export function opening(rules) {
  const n = size(rules), men = rules ? 4 : 3;
  return Array.from({ length: n * n }, (_, c) => { const x = c % n, y = Math.floor(c / n); return (x + y) % 2 !== (rules ? 1 : 0) ? '.' : y < men ? 'b' : y >= n - men ? 'w' : '.'; }).join('');
}

/* ---------- moves ---------- */
const DIRS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
/** Every capture and every quiet move of `side`, before the rules of priority. b is an array of characters. */
function raw(b, side, rules) {
  const n = size(rules), takes = [], steps = [], inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n, last = side ? n - 1 : 0, fwd = side ? 1 : -1;
  for (let from = 0; from < b.length; from++) {
    const p = b[from]; if (sideOfPiece(p) !== side) continue;
    const king = isKing(p), fly = king && !!rules, path = [from], taken = [];
    const jump = cur => {
      let went = false; const x0 = cur % n, y0 = (cur - x0) / n;
      for (const [dx, dy] of DIRS) {
        if (!king && !rules && dy !== fwd) continue;
        let x = x0 + dx, y = y0 + dy;
        if (fly) while (inside(x, y) && b[y * n + x] === '.') { x += dx; y += dy; }
        if (!inside(x, y)) continue;
        const over = y * n + x, q = b[over], s = sideOfPiece(q);
        if (s < 0 || s === side || taken.includes(over) || (!rules && !king && isKing(q))) continue;
        for (x += dx, y += dy; inside(x, y) && b[y * n + x] === '.'; x += dx, y += dy) {
          const to = y * n + x; went = true; path.push(to); taken.push(over);
          if (!rules && !king && y === last) takes.push({ path: [...path], taken: [...taken], king }); else jump(to); // Italian: a new king stops
          path.pop(); taken.pop(); if (!fly) break;
        }
      }
      if (!went && taken.length) takes.push({ path: [...path], taken: [...taken], king });
    };
    b[from] = '.'; jump(from); b[from] = p; // the cell left behind is empty
    if (takes.length) continue;
    const x0 = from % n, y0 = (from - x0) / n;
    for (const [dx, dy] of DIRS) {
      if (!king && dy !== fwd) continue;
      for (let x = x0 + dx, y = y0 + dy; inside(x, y) && b[y * n + x] === '.'; x += dx, y += dy) { steps.push({ path: [from, y * n + x], taken: [], king }); if (!fly) break; }
    }
  }
  return { takes, steps };
}
/** What may be played: { moves, capture, all, why }. When capturing, `all` are all captures, each with `drop`: 0 allowed,
    else the rule that forbids it (1 most pieces, 2 with a king, 3 most kings, 4 a king first). `why` is the first rule that forbade one. */
export function legal(board, side, rules) {
  const b = Array.isArray(board) ? board : [...board], { takes, steps } = raw(b, side, rules);
  if (!takes.length) return { moves: steps, capture: false, all: [], why: 0 };
  for (const m of takes) m.drop = 0;
  let left = takes, why = 0;
  const keep = (stage, value) => {
    const v = left.map(value), top = v.reduce((a, c) => (c > a ? c : a));
    left = left.filter((m, i) => { if (v[i] === top) return true; m.drop = stage; why ||= stage; return false; });
  };
  keep(1, m => m.taken.length);
  if (!rules) {
    const flags = m => m.taken.map(c => (isKing(b[c]) ? 1 : 0)).join('');
    keep(2, m => (m.king ? 1 : 0)); keep(3, m => m.taken.filter(c => isKing(b[c])).length); keep(4, flags);
  }
  return { moves: left, capture: true, all: takes, why };
}
/** The board after a move, as a new array. */
export function apply(board, m, rules) {
  const b = [...board], n = size(rules), from = m.path[0], to = m.path[m.path.length - 1]; let p = b[from];
  b[from] = '.'; for (const c of m.taken) b[c] = '.';
  if (!isKing(p) && Math.floor(to / n) === (sideOfPiece(p) ? n - 1 : 0)) p = p.toUpperCase();
  b[to] = p; return b;
}
export const pieces = (b, side) => [...b].filter(p => sideOfPiece(p) === side).length;
export const kings = (b, side) => [...b].filter(p => p === (side ? 'B' : 'W')).length;
/** A small number for a position with its side to move. */
export function hash(board, side) { let h = side ? 77 : 2166136261; for (const c of board) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

/* ---------- the round ---------- */
export function start(s) {
  const ids = C.seats(s); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const old = t.st, rules = t.opts.rules, board = opening(rules);
    t.st = { ph: 'play', r: (old?.r || 0) + 1, side: 0, won: -1, ...pairUp(s, old?.ph === 'over' ? old : null, t.opts.crowd), rules, n: size(rules), b: board, hist: [hash(board, 0)], quiet: 0, ply: 0, offer: -1, last: null, why: '' };
    C.note(t, 'start');
  });
}
export const turn = mover;
const acting = s => { const id = turn(s); return id && may(s, id) ? id : null; };
/** The round is over: `won` 0, 1 or -1; `why`: pieces, blocked, gave, rep, quiet, agreed. */
function close(t, won, why) { t.st.why = why; t.st.offer = -1; finish(t, won); C.note(t, 'end', won, why); }
/** A move as its full path of cells; null when it is not allowed. */
export function move(s, path) {
  const st0 = s.table?.st, id = acting(s); if (!id || !Array.isArray(path)) return null;
  const m = legal(st0.b, st0.side, st0.rules).moves.find(q => q.path.length === path.length && q.path.every((c, i) => c === path[i])); if (!m) return null;
  return C.change(s, t => {
    const st = t.st, side = st.side, from = st.b[m.path[0]], b = apply(st.b, m, st.rules), to = m.path[m.path.length - 1], crowned = !isKing(from) && isKing(b[to]);
    C.note(t, 'move', id, side, moveText(m, st.n), m.taken.length, crowned ? 1 : 0);
    st.b = b.join(''); st.last = { path: m.path, taken: m.taken }; st.ply++;
    if (st.offer !== side) st.offer = -1; // moving on declines the other side's offer
    pass(s, st);
    const h = hash(st.b, st.side), still = !m.taken.length && isKing(from);
    st.hist = still ? [...st.hist, h] : [h]; st.quiet = still ? st.quiet + 1 : 0;
    if (!legal(b, st.side, st.rules).moves.length) close(t, side, pieces(b, st.side) ? 'blocked' : 'pieces');
    else if (st.hist.filter(v => v === h).length >= 3) close(t, -1, 'rep');
    else if (st.quiet >= quietMax(st.rules)) close(t, -1, 'quiet');
  });
}
/** The side to move offers a draw, to go with its move. */
export function offer(s) {
  const st = s.table?.st, id = acting(s); if (!id || st.offer === st.side) return null;
  if (st.offer === 1 - st.side) return accept(s);
  return C.change(s, t => { t.st.offer = t.st.side; C.note(t, 'offer', id); }, false);
}
export function accept(s) {
  const st = s.table?.st; if (!acting(s) || st.offer !== 1 - st.side) return null;
  return C.change(s, t => close(t, -1, 'agreed'));
}
export function giveUp(s) {
  const id = acting(s); if (!id) return null;
  return C.change(s, t => { C.note(t, 'gave', id, t.st.side); close(t, 1 - t.st.side, 'gave'); });
}

/* ---------- a sensible move ---------- */
/** How good a position is for `side`, without looking further. */
function worth(b, side, rules) {
  const n = size(rules); let v = 0; const crowned = [[], []], all = [[], []];
  for (let c = 0; c < b.length; c++) {
    const p = b[c], s = sideOfPiece(p); if (s < 0) continue;
    const x = c % n, y = (c - x) / n, far = s ? y : n - 1 - y, mid = x > 1 && x < n - 2 && y > 1 && y < n - 2 ? 4 : 0;
    const own = isKing(p) ? (rules ? 340 : 240) + mid : 100 + far * 3 + (far === 0 ? 8 : 0) + (x === 0 || x === n - 1 ? 3 : 0) + mid / 2;
    v += s === side ? own : -own; all[s].push([x, y]); if (isKing(p)) crowned[s].push([x, y]);
  }
  // Ahead with kings: go and get the others.
  const lead = v > 60 ? side : v < -60 ? 1 - side : -1;
  if (lead >= 0) { let d = 0; for (const [x, y] of crowned[lead]) d += Math.min(...all[1 - lead].map(([a, c]) => Math.max(Math.abs(a - x), Math.abs(c - y))), n); v += lead === side ? -d : d; }
  return Math.round(v);
}
let count = 0;
function look(b, side, rules, depth, alpha, beta, limit) {
  if (++count > limit) throw look;
  const { moves, capture } = legal(b, side, rules);
  if (!moves.length) return -10000 - depth;
  if (depth <= 0 && !capture) return worth(b, side, rules); // never stop in the middle of an exchange
  for (const m of moves) { const v = -look(apply(b, m, rules), 1 - side, rules, depth - 1, -beta, -alpha, limit); if (v > alpha) { alpha = v; if (v >= beta) break; } }
  return alpha;
}
/** The best move found within `nodes` positions, one of the equal ones by chance. `hist` holds the positions already seen:
    going back to one is a step towards a draw. */
export function think(board, side, rules, nodes = 6000, hist = []) {
  const b = [...board], moves = C.shuffle(legal(b, side, rules).moves); if (moves.length < 2) return moves[0] || null;
  let best = moves[0]; count = 0;
  for (let depth = 1; depth <= 12; depth++) {
    try {
      let top = -1e9, same = [];
      for (const m of moves) {
        const next = apply(b, m, rules), h = hash(next, 1 - side), seen = hist.filter(v => v === h).length;
        let v = -look(next, 1 - side, rules, depth - 1, -1e9, seen ? 1e9 : -(top - 1), depth === 1 ? 1e9 : nodes);
        if (seen > 1) v = 0; else if (seen && v > 0) v -= 30;
        if (v > top) { top = v; same = [m]; } else if (v === top) same.push(m);
      }
      best = C.oneOf(same); moves.sort((x, y) => (y === best) - (x === best));
      if (Math.abs(top) > 5000) break;
    } catch (e) { if (e !== look) throw e; break; }
  }
  return best;
}
export function auto(s, nodes) {
  if (empty(s) >= 0) return sweep(s);
  const st = s.table?.st; if (st?.ph !== 'play') return null;
  const m = think(st.b, st.side, st.rules, nodes, st.hist); return m ? move(s, m.path) : null;
}
