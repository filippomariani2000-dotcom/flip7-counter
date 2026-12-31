// Secret code: everybody cracks a row of colored pegs at the same time, each on their own phone; the fewest guesses win.
// A code or a guess is a list of colors 0..c-1; in the documents it is one number with a digit 1..c for each peg.
// Guesses live in each player's own document (C.put), so no two phones ever write the same one. Only the leader's phone
// writes the table: when all codes are made, and when nobody has a useful guess left.
import * as C from '../party/core.js';
import { seal, open } from '../table/common.js';
export const MIN = 2, SUGGESTED = [2, 6];
export const OPTS = {
  who: { label: 'Secret codes', def: 0, vals: [[0, 'Made by the players'], [1, 'Made by the phone, the same for all']] },
  level: { label: 'Code', def: 0, vals: [[0, '4 pegs, 6 colors'], [1, '5 pegs, 8 colors'], [2, '3 pegs, 6 colors']] },
  rep: { label: 'Same color twice', def: 1, vals: [[1, 'Allowed'], [0, 'Not allowed']] },
  tries: { label: 'Guesses', def: 10, vals: [[8, '8'], [10, '10'], [12, '12']] },
};
const LEVELS = [[4, 6], [5, 8], [3, 6]];

/* ---------- codes ---------- */
export const pack = pegs => Number(pegs.map(c => c + 1).join(''));
/** The colors of a number, or null when it is no code of this round. */
export function unpack(v, st) {
  if (!Number.isInteger(v)) return null;
  const pegs = [...String(v)].map(d => d - 1);
  return valid(pegs, st) ? pegs : null;
}
export const valid = (pegs, { n, c, rep }) => Array.isArray(pegs) && pegs.length === n && pegs.every(p => Number.isInteger(p) && p >= 0 && p < c) && (!!rep || new Set(pegs).size === n);
export const randomCode = ({ n, c, rep }) => (rep ? Array.from({ length: n }, () => C.rand(c)) : C.shuffle(Array.from({ length: c }, (_, i) => i)).slice(0, n));
/** [right color in the right place, right color in the wrong place]. Each peg counts once. */
export function marks(code, guess) {
  let black = 0, both = 0;
  code.forEach((p, i) => { if (p === guess[i]) black++; });
  for (const p of new Set(code)) both += Math.min(code.filter(q => q === p).length, guess.filter(q => q === p).length);
  return [black, both - black];
}

/* ---------- where everybody is ---------- */
/** All boards of the round: { limit, best, by: { id: { code, list: [colors…], marks, hit, done } } }.
    `hit` is the number of guesses it took, or 0; `limit` is how many guesses are still worth making. */
export function boards(s) {
  const st = s.table?.st, by = {}; let best = 0; if (!['crack', 'over'].includes(st?.ph)) return { limit: 0, best, by };
  for (const id of st.order) {
    const code = unpack(st.ph === 'over' ? st.codes[id] : open(s, st.codes[id]), st), raw = st.ph === 'over' ? st.all[id] : C.answer(s, id), b = by[id] = { code, list: [], marks: [], hit: 0 };
    if (!code) continue;
    for (const v of Array.isArray(raw) ? raw.slice(0, st.tries) : []) {
      const g = unpack(v, st); if (!g) break;
      const m = marks(code, g); b.list.push(g); b.marks.push(m); if (m[0] === st.n) { b.hit = b.list.length; break; }
    }
    if (b.hit && (!best || b.hit < best)) best = b.hit;
  }
  const limit = best || st.tries; for (const b of Object.values(by)) b.done = st.ph === 'over' || !b.code || !!b.hit || b.list.length >= limit;
  return { limit, best, by };
}
const present = (s, st) => { const ids = new Set(C.seats(s).map(p => p.id)); return st.order.filter(id => ids.has(id)); };
export const ready = (s, id) => s.table?.st?.ph === 'make' && !!unpack(open(s, C.answer(s, id)), s.table.st);
/** Those the table waits for: their code, or their guesses. Whoever has left is not waited for. */
export function late(s) {
  const st = s.table?.st; if (st?.ph === 'make') return present(s, st).filter(id => !ready(s, id));
  if (st?.ph !== 'crack') return [];
  const { by } = boards(s); return present(s, st).filter(id => !by[id].done);
}
/** Whose code this player cracks is made by the one before them round the table. */
export const makes = (st, id) => st.order[(st.order.indexOf(id) + 1) % st.order.length];
/** Nobody has "the" turn: all play at once. */
export const turn = () => null;

/* ---------- the round ---------- */
export function start(s) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || s.table.ended || ids.length < MIN) return null;
  const o = s.table.opts, [n, c] = LEVELS[o.level], st = { r: (s.table.st?.r || 0) + 1, order: ids, n, c, rep: o.rep, tries: o.tries, who: o.who };
  if (!o.who) return C.change(s, t => { t.st = C.ask({ ph: 'make', ...st }); C.note(t, 'start'); });
  const code = seal(s, pack(randomCode(st)));
  return C.change(s, t => { t.st = C.ask({ ph: 'crack', ...st, codes: Object.fromEntries(ids.map(id => [id, code])), made: {} }); t.past = []; C.note(t, 'start'); }, false);
}
/** What to put for my code, or null when it is not one. */
export const make = (s, pegs) => { const st = s.table?.st; return st?.ph === 'make' && !s.table.ended && st.order.includes(s.me) && valid(pegs, st) ? seal(s, pack(pegs)) : null; };
/** All codes go on the table and the cracking starts. `force`: do not wait; the phone makes the missing codes. */
export function crack(s, force = false) {
  const st0 = s.table?.st; if (!C.isLeader(s) || s.table.ended || st0?.ph !== 'make' || (!force && late(s).length)) return null;
  return C.change(s, t => {
    const st = t.st, codes = {}, made = {};
    for (const id of st.order) { const to = makes(st, id), own = ready(s, id); codes[to] = own ? C.answer(s, id) : seal(s, pack(randomCode(st))); if (own) made[to] = id; }
    C.ask(Object.assign(st, { ph: 'crack', codes, made }));
    t.past = []; // going back would throw away guesses, and only start the same again
  }, false);
}
/** What to put for one more guess: all of mine so far and this one, or null when I may not. */
export function guess(s, pegs) {
  const st = s.table?.st; if (st?.ph !== 'crack' || s.table.ended || !C.here(s, s.me) || !valid(pegs, st)) return null;
  const b = boards(s).by[s.me]; return b && !b.done ? [...b.list, pegs].map(pack) : null;
}
/** The codes are opened and the points given. `force`: do not wait for those who still have guesses. */
export function finish(s, force = false) {
  const st0 = s.table?.st; if (!C.isLeader(s) || s.table.ended || st0?.ph !== 'crack' || (!force && late(s).length)) return null;
  const { best, by } = boards(s);
  return C.change(s, t => {
    const st = t.st; delete st.k;
    const won = best ? st.order.filter(id => by[id].hit === best) : [];
    Object.assign(st, { ph: 'over', best, won, codes: {}, all: {} });
    for (const id of st.order) {
      const b = by[id]; st.codes[id] = b.code ? pack(b.code) : 0; st.all[id] = b.list.map(pack);
      C.note(t, 'res', id, st.codes[id], st.all[id], b.hit, best, won.length);
    }
    for (const id of won) C.add(t, id, 1);
    t.past = []; // the codes have been seen: no going back
  }, false);
}
/** Ends the open phase with what there is. */
export function auto(s) { const ph = s.table?.st?.ph; return ph === 'make' ? crack(s, true) : ph === 'crack' ? finish(s, true) : null; }
/** A guess that fits all the answers so far: for the tests, a player who thinks. */
export function think(st, b) {
  const fits = g => b.list.every((old, i) => String(marks(g, old)) === String(b.marks[i])), from = C.rand(st.c ** st.n);
  for (let k = 0; k < st.c ** st.n; k++) { let v = (from + k) % st.c ** st.n; const g = Array.from({ length: st.n }, () => { const d = v % st.c; v = Math.floor(v / st.c); return d; }); if (valid(g, st) && fits(g)) return g; }
  return randomCode(st);
}
