// Guess the word on your forehead. Together, the guesser holds the phone up and it shows the word to the
// friends; far apart, on a call, the word is on the forehead of the guesser's character and their own phone
// hides it. Friends give clues and tap "Got it" or "Skip" until the time is over.
import * as C from '../party/core.js';
import { wordsFor, CATS, LEVELS } from '../party/words.js';
export const MIN = 2, LEAD = 3000; // milliseconds to lift the phone
export const OPTS = {
  apart: { label: 'How you play', def: 0, vals: [[0, 'Together, phone on the forehead'], [1, 'Far apart, 3D table']] },
  level: { label: 'Difficulty', def: 0, vals: [...LEVELS.map((l, i) => [i, l]), [-1, 'All levels']] },
  cat: { label: 'Category', def: -1, vals: [[-1, 'All categories'], ...CATS.map((c, i) => [i, c])] },
  secs: { label: 'Time for each turn', def: 60, vals: [[30, '30 seconds'], [60, '60 seconds'], [90, '90 seconds'], [120, '2 minutes']] },
};
// The next guesser is whoever has had the fewest turns, in table order, so newcomers fit in.
function next(s, turns, but) {
  const ids = C.seats(s).map(p => p.id), i = ids.indexOf(but), ring = [...ids.slice(i + 1), ...ids.slice(0, i + 1)], n = id => turns[id] || 0;
  return ring.reduce((a, b) => (n(b) < n(a) ? b : a), ring[0]);
}
// A newcomer starts level with whoever has had the fewest, or they would have to guess several times in a row.
const ready = (s, t, but) => { const turns = t.st?.turns || {}, ids = C.seats(s).map(p => p.id), had = ids.filter(id => id in turns).map(id => turns[id]), low = had.length ? Math.min(...had) : 0; for (const id of ids) turns[id] ??= low; t.st = { ph: 'ready', who: next(s, turns, but), turns }; };
export const start = s => (C.isLeader(s) && C.seats(s).length >= MIN ? C.change(s, t => ready(s, t, null)) : null);
export const pass = s => (C.isLeader(s) && s.table.st?.ph === 'ready' ? C.change(s, t => { const st = t.st; st.turns[st.who] = (st.turns[st.who] || 0) + 1; ready(s, t, st.who); }) : null);
const word = t => C.fresh(t, wordsFor(t.opts.cat, t.opts.level));
export const begin = s => (s.table?.st?.ph === 'ready' && (C.isLeader(s) || s.table.st.who === s.me) ? C.change(s, t => { Object.assign(t.st, { ph: 'go', w: word(t), t0: Date.now() + LEAD, secs: t.opts.secs, apart: t.opts.apart, id: C.rand(1e9), got: [] }); }) : null);
/** Any friend may tap; the guesser can't see the buttons. ok: 1 got it, 0 skipped. */
export const mark = (s, ok) => (s.table?.st?.ph === 'go' && s.me !== s.table.st.who && C.here(s, s.me) ? C.change(s, t => { t.st.got.push([t.st.w, ok ? 1 : 0]); t.st.w = word(t); }) : null);
/** Time is over: the points count at once, even if the game ends here. The list stays open for corrections, so there is nothing to undo here. */
export const stop = s => (s.table?.st?.ph === 'go' && (C.isLeader(s) || s.table.st.who === s.me) ? C.change(s, t => { t.st.ph = 'sum'; t.st.fixed = 1; C.add(t, t.st.who, points(t.st)); }, false) : null);
export const flip = (s, i) => (s.table?.st?.ph === 'sum' && s.table.st.got[i] && C.isLeader(s) ? C.change(s, t => { const e = t.st.got[i]; e[1] ^= 1; C.add(t, t.st.who, e[1] ? 1 : -1); }, false) : null);
export const points = st => (st?.got || []).filter(e => e[1]).length;
export function done(s) { // writes the turn down and passes the phone on
  if (!C.isLeader(s) || s.table.st?.ph !== 'sum') return null;
  return C.change(s, t => { const st = t.st, n = points(st); C.note(t, 'turn', st.who, n); st.turns[st.who] = (st.turns[st.who] || 0) + 1; ready(s, t, st.who); });
}
