// Games for two sides on one board (checkers, reversi). With more than two at the table there are either two teams, whose
// players move in turn, or two who play while the others wait and the winner stays on. No DOM.
import * as C from '../party/core.js';
import { seating } from './common.js';
/** The option for more than two players: put it in OPTS as `crowd`. */
export const CROWD = { label: 'With more than two', def: 0, vals: [[0, 'Two teams'], [1, 'Winner stays on']] };
/** Who plays this round: { sides: [ids, ids], queue: ids waiting, at: [0, 0], stay }. Side 0 moves first. `was` is the state of
    the round before, with `won` (0, 1 or -1 for a draw): the sides change colour every round. */
export function pairUp(s, was, crowd) {
  const ids = C.seats(s).map(p => p.id), stay = crowd === 1 && ids.length > 2 ? 1 : 0, at = [0, 0], here = l => l.filter(id => ids.includes(id));
  if (!was?.sides) {
    const o = seating(s); if (stay) return { sides: [[o[0]], [o[1]]], queue: o.slice(2), at, stay };
    return { sides: [o.filter((_, i) => i % 2 === 0), o.filter((_, i) => i % 2)], queue: [], at, stay };
  }
  const old = was.sides.map(here), known = [...was.sides.flat(), ...(was.queue || [])], fresh = ids.filter(id => !known.includes(id)), wait = here(was.queue || []);
  if (stay) {
    let w = was.won === 1 ? 1 : was.won === 0 ? 0 : was.sides[1][0] === was.champ ? 1 : 0; if (!old[w].length) w = 1 - w; // after a draw whoever was there first stays
    const line = [...(old[w].length ? [old[w][0]] : []), ...wait, ...fresh, ...old[1 - w], ...old[w].slice(1)], [champ, next, ...queue] = line;
    return { sides: w === 1 ? [[champ], [next]] : [[next], [champ]], queue, at, stay, champ };
  }
  const sides = [old[1], old[0]]; for (const id of [...wait, ...fresh]) sides[sides[0].length <= sides[1].length ? 0 : 1].push(id);
  while (Math.abs(sides[0].length - sides[1].length) > 1) { const big = sides[0].length > sides[1].length ? 0 : 1; sides[1 - big].push(sides[big].pop()); }
  return { sides, queue: [], at, stay };
}
export const sideOf = (st, id) => st.sides.findIndex(l => l.includes(id));
/** Who moves now for the side that has the turn (`st.side`); in a team those who have left are skipped. */
export function mover(s) {
  const st = s.table?.st; if (st?.ph !== 'play') return null;
  const l = st.sides[st.side], from = st.at[st.side]; for (let i = 0; i < l.length; i++) { const id = l[(from + i) % l.length]; if (C.here(s, id)) return id; }
  return null;
}
/** Hands the turn to the other side; next time the next of this team moves. `again`: the same side goes on, with the next of the team. */
export function pass(s, st, again = false) {
  const l = st.sides[st.side], id = mover({ ...s, table: { ...s.table, st } }); st.at[st.side] = (Math.max(0, l.indexOf(id)) + 1) % l.length; if (!again) st.side = 1 - st.side;
}
/** Ends the round: `won` is 0, 1, or -1 for a draw. A point for everyone on the winning side. */
export function finish(t, won) { const st = t.st; st.ph = 'over'; st.won = won; if (won >= 0) for (const id of st.sides[won]) C.add(t, id, 1); }
/** A side with nobody left at the table, or -1. */
export const empty = s => (s.table?.st?.ph === 'play' ? s.table.st.sides.findIndex(l => !l.some(id => C.here(s, id))) : -1);
/** The leader's phone ends a round that one side has left. The log gets ['left', side]. */
export function sweep(s) {
  const e = empty(s); if (e < 0 || !C.isLeader(s) || s.table.ended) return null;
  return C.change(s, t => { C.note(t, 'left', e); finish(t, 1 - e); }, false);
}
