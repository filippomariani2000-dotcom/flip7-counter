// How a bot plays battleship. It knows of another sea only what everybody was told: misses, hits and the ships already sunk.
import * as C from '../party/core.js';
import { seal } from '../table/common.js';
import * as G from './game.js';

/** What the shots at `at` have shown: { free: cells not fired at, hits: on ships still afloat, dead: where nothing else can lie, left: lengths afloat }. */
function known(s, st, at) {
  const { n, gap } = st, bits = st.shots[at], { ships } = G.sea(s, st, at);
  const afloat = new Set(ships.filter(q => !q.sunk).flatMap(q => q.cells)), free = [], hits = new Set(), dead = new Set();
  for (let c = 0; c < n * n; c++) { if (!G.fired(bits, c)) free.push(c); else if (afloat.has(c)) hits.add(c); else dead.add(c); }
  if (!gap) for (const q of ships) if (q.sunk) for (const c of q.cells) for (const o of around(c, n)) dead.add(o);
  return { free, hits, dead, left: ships.filter(q => !q.sunk).map(q => q.len) };
}
const around = (c, n) => {
  const out = [], x = c % n, y = Math.floor(c / n);
  for (let j = Math.max(0, y - 1); j <= Math.min(n - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(n - 1, x + 1); i++) out.push(j * n + i);
  return out;
};
/** Every way each ship afloat could still lie, counted cell by cell; ways through open hits count far more. */
function hunt(s, st, at) {
  const { n, gap } = st, { free, hits, dead, left } = known(s, st, at), w = new Array(n * n).fill(0);
  for (const len of left) for (const up of [0, 1]) for (let c = 0; c < n * n; c++) {
    const cells = G.cellsOf(c * 2 + up, len, n); if (!cells || cells.some(o => dead.has(o))) continue;
    if (!gap && cells.some(o => around(o, n).some(a => hits.has(a) && !cells.includes(a)))) continue;
    const on = cells.filter(o => hits.has(o)).length, v = 30 ** on;
    for (const o of cells) w[o] += v;
  }
  const sum = free.reduce((a, c) => a + w[c], 0) || 1, top = Math.max(...free.map(c => w[c]));
  return { cell: C.oneOf(free.filter(c => w[c] === top)), sure: top / sum + (hits.size ? 1 : 0) };
}
export function bot(s, id, level) {
  const st = s.table?.st;
  if (st?.ph === 'place') return st.order.includes(id) && !G.ready(s, id) ? C.putBot(s, id, seal(s, G.randomFleet(st.n, st.gap))) : null;
  if (G.turn(s) !== id || !G.live(s, st, id)) return null;
  const foes = st.order.filter(o => o !== id && G.live(s, st, o)); if (!foes.length) return null;
  if (level === 1) { // the last sea again; now and then it follows up a hit, mostly it just fires somewhere
    const at = G.target(s, st, id), free = known(s, st, at).free;
    return G.fire(s, C.rand(100) < 30 ? G.aimAt(s, st, at) : C.oneOf(free), at);
  }
  let best = null;
  for (const at of C.shuffle(foes)) { const h = hunt(s, st, at); if (!best || h.sure > best.sure) best = { ...h, at }; }
  return G.fire(s, best.cell, best.at);
}
