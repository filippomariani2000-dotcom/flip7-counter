// Would you rather: two choices, everybody taps one, then somebody from the smaller side says why. No drinking, no score.
import * as C from '../party/core.js';
import { questionsFor } from './questions.js';
export const MIN = 2;
export const OPTS = {
  set: { label: 'Questions', def: 3, vals: [[0, 'Funny'], [1, 'Hard'], [2, 'Weird'], [3, 'All']] },
  why: { label: 'Who says why', def: 1, vals: [[1, 'One from the smaller side'], [0, 'Nobody is picked']] },
  names: { label: 'Who chose what', def: 1, vals: [[1, 'Shown'], [0, 'Secret']] },
};
/** The next question, or another one instead of this. `old` are the ones this phone saw at earlier parties. */
export function start(s, old = []) {
  if (!C.isLeader(s) || C.seats(s).length < MIN) return null;
  return C.change(s, t => {
    const all = questionsFor(t.opts.set), free = all.filter(i => !old.includes(i) && !t.used.includes(i));
    t.st = C.ask({ ph: 'vote', q: C.fresh(t, free.length ? free : all), n: (t.st?.n || 0) + (t.st?.ph === 'vote' ? 0 : 1) });
  });
}
export const vote = (s, id) => { const v = C.answer(s, id); return v === 0 || v === 1 ? v : null; };
export const voted = s => C.seats(s).filter(p => vote(s, p.id) != null).map(p => p.id);
export function show(s) {
  const ids = voted(s); if (!C.isLeader(s) || s.table.st?.ph !== 'vote' || !ids.length) return null;
  return C.change(s, t => {
    const side = [0, 1].map(c => ids.filter(id => vote(s, id) === c)), n = side.map(l => l.length), open = !!t.opts.names;
    // Somebody from the smaller side, either side on a tie. With secret choices nobody is picked: it would give them away.
    const pool = !open || !t.opts.why ? [] : n[0] === n[1] || !n[0] || !n[1] ? ids : side[n[0] < n[1] ? 0 : 1];
    Object.assign(t.st, { ph: 'show', count: n, side: open ? side : null, why: pool.length ? C.oneOf(pool) : '' });
    C.note(t, 'q', t.st.q, n[0], n[1]);
  });
}
