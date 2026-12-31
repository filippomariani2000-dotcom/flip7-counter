// Most likely to: everybody votes for the person a sentence fits best, and the chosen one drinks.
import * as C from '../party/core.js';
import { promptsFor } from '../party/prompts.js';
export const MIN = 3;
export const OPTS = {
  set: { label: 'Questions', def: 2, vals: [[0, 'For everyone'], [1, 'Spicy'], [2, 'Both']] },
  sips: { label: 'The chosen one drinks', def: 1, vals: [[1, 'One sip'], [2, 'One sip for every vote']] },
  names: { label: 'Who voted for whom', def: 1, vals: [[1, 'Shown'], [0, 'Secret']] },
};
/** The next question, or another one instead of this. */
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN) return null;
  return C.change(s, t => { t.st = C.ask({ ph: 'vote', q: C.fresh(t, promptsFor(t.opts.set)), n: (t.st?.n || 0) + (t.st?.ph === 'vote' ? 0 : 1) }); });
}
export const vote = (s, id) => { const v = C.answer(s, id); return typeof v === 'string' && C.here(s, v) ? v : null; };
export const votes = s => Object.fromEntries(C.seats(s).map(p => [p.id, vote(s, p.id)]).filter(e => e[1]));
export function show(s) {
  const v = votes(s); if (!C.isLeader(s) || s.table.st?.ph !== 'vote' || !Object.keys(v).length) return null;
  return C.change(s, t => {
    const { list, top } = C.count(Object.values(v)), n = t.opts.sips === 2 ? list[0][1] : 1;
    // Secret votes are not even sent along; the key stays, so going back finds them again.
    Object.assign(t.st, { ph: 'show', list, top, sips: n, by: t.opts.names ? v : null });
    for (const id of top) { C.add(t, id, n); C.note(t, 'chosen', id, t.st.q, list[0][1]); }
  });
}
