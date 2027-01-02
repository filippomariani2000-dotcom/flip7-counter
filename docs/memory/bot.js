// How a bot plays memory. It knows only the cards shown lately (st.seen), and forgets some of them.
import * as C from '../party/core.js';
import * as G from './game.js';

export const WAIT = 2000; // so that people can look at the cards too
const lot = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) % 100; };
/** Out of 100, the cards it still has in mind: [the four latest, the older ones]. */
const KEEPS = [null, [45, 15], [95, 70]];
export function bot(s, id, level) {
  if (G.turn(s) !== id) return null;
  const st = s.table.st, out = G.found(st), first = st.up.length === 1 && st.turn === id ? st.up[0] : null;
  const free = Array.from({ length: st.size }, (_, i) => i).filter(i => !out[i] && i !== first?.[0]);
  // The same answer for both cards of a turn: by position, turn and bot, not by chance.
  const mind = st.seen.filter(([i], k) => free.includes(i) && lot(`${id}.${st.n}.${st.got.length}.${st.turn}.${i}`) < KEEPS[level][st.seen.length - k <= 4 ? 0 : 1]);
  const known = first ? mind.find(c => c[1] === first[1]) : mind.find(c => mind.some(d => d !== c && d[1] === c[1]));
  if (known) return G.flip(s, known[0]);
  const fresh = free.filter(i => !mind.some(c => c[0] === i));
  return G.flip(s, C.oneOf(fresh.length ? fresh : free));
}
