// Never have I ever: a sentence on every phone, everybody answers, and who has done it drinks.
import * as C from '../party/core.js';
import { statementsFor } from './statements.js';
export const MIN = 2;
export const OPTS = {
  set: { label: 'Game mode', def: 0, vals: [[0, 'Everyday'], [1, 'Spicy (adults)'], [2, 'Both']] },
  names: { label: 'Who has done it', def: 1, vals: [[1, 'Shown'], [0, 'Secret']] },
};
/** The next sentence, or another one instead of this. `old` are the ones this phone saw at earlier parties. */
export function start(s, old = []) {
  if (!C.isLeader(s) || C.seats(s).length < MIN) return null;
  return C.change(s, t => {
    const all = statementsFor(t.opts.set), free = all.filter(i => !old.includes(i) && !t.used.includes(i));
    t.st = C.ask({ ph: 'vote', q: C.fresh(t, free.length ? free : all), n: (t.st?.n || 0) + (t.st?.ph === 'vote' ? 0 : 1) });
  });
}
/** An answer is { c: 1 I have, 0 I never have; dry: 1 for no alcohol }. */
export const vote = (s, id) => { const v = C.answer(s, id); return v && (v.c === 0 || v.c === 1) ? { c: v.c, dry: v.dry ? 1 : 0 } : null; };
export const voted = s => C.seats(s).filter(p => vote(s, p.id)).map(p => p.id);
export function show(s) {
  const ids = voted(s); if (!C.isLeader(s) || s.table.st?.ph !== 'vote' || !ids.length) return null;
  return C.change(s, t => {
    const yes = ids.filter(id => vote(s, id).c === 1), open = !!t.opts.names;
    // Secret: no names and no score, only how many. Each phone knows its own answer and nothing else is shown.
    Object.assign(t.st, { ph: 'show', count: yes.length, of: ids.length, yes: open ? yes : null, dry: open ? yes.filter(id => vote(s, id).dry) : null });
    if (open) for (const id of yes) C.add(t, id, 1);
    C.note(t, 'q', t.st.q, yes.length, ids.length, open ? yes : null);
  });
}
