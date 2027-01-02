// How a bot plays Secret code. It knows its own guesses and their marks, never the code it is after.
import * as C from '../party/core.js';
import { seal } from '../table/common.js';
import * as G from './game.js';

/** Seconds between two guesses, [from, to] for easy and normal, so that people are not beaten at once. The tests set on = false. */
export const pace = { on: true, gap: [null, [22, 40], [15, 30]], alone: [2, 4] };
const next = new Map(); // when each bot guesses again, on this phone

/** Every code that gives the marks of all the guesses in `seen` ([[guess, [black, white]]…]). */
export function fitting({ n, c, rep }, seen) {
  const out = [], g = new Array(n), have = new Array(c).fill(0), old = seen.map(([p, m]) => { const k = new Array(c).fill(0); for (const v of p) k[v]++; return { p, k, b: m[0], t: m[0] + m[1] }; });
  const fits = () => old.every(o => {
    let b = 0, t = 0; for (let i = 0; i < n; i++) if (g[i] === o.p[i]) b++;
    if (b !== o.b) return false;
    for (let v = 0; v < c; v++) t += Math.min(have[v], o.k[v]);
    return t === o.t;
  });
  const fill = i => {
    if (i === n) { if (fits()) out.push([...g]); return; }
    for (let v = 0; v < c; v++) { if (!rep && have[v]) continue; g[i] = v; have[v]++; fill(i + 1); have[v]--; }
  };
  fill(0); return out;
}
function think(st, b, level) {
  let seen = b.list.map((p, i) => [p, b.marks[i]]);
  if (level === 1 && C.rand(100) < 75) seen = seen.slice(-1); // forgets all but the last answer
  const tried = new Set(b.list.map(String)), all = fitting(st, seen).filter(g => !tried.has(String(g)));
  return all.length ? C.oneOf(all) : G.randomCode(st);
}
/** Is it time for this bot? Quick once no person is still guessing. */
function due(s, st, id, level) {
  if (!pace.on) return true;
  const key = `${s.code}.${st.k}.${id}`, waiting = G.late(s).some(o => !C.isBot(s, o));
  const [a, z] = waiting ? pace.gap[level] : pace.alone, ms = (a + Math.random() * (z - a)) * 1000, t = Date.now();
  let at = next.get(key); if (at === undefined || (!waiting && at - t > a * 1000 + 2000)) next.set(key, at = t + ms);
  if (t < at) return false;
  next.delete(key); return true;
}
export function bot(s, id, level) {
  const st = s.table?.st;
  if (st?.ph === 'make') return st.order.includes(id) && !G.ready(s, id) ? C.putBot(s, id, seal(s, G.pack(G.randomCode(st)))) : null;
  if (st?.ph !== 'crack' || !st.order.includes(id) || !C.here(s, id)) return null;
  const b = G.boards(s).by[id]; if (b.done || !due(s, st, id, level)) return null;
  return C.putBot(s, id, [...b.list, think(st, b, level)].map(G.pack));
}
