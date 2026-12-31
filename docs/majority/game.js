// Majority wins: two choices, everybody taps one, and the smaller side drinks. Everybody plays at once.
import * as C from '../party/core.js';
import { pairsFor } from './pairs.js';
export const MIN = 3;
export const OPTS = {
  set: { label: 'Questions', def: 3, vals: [[0, 'Everyday'], [1, 'Absurd'], [2, 'Party'], [3, 'All']] },
  who: { label: 'Who drinks', def: 0, vals: [[0, 'The smaller side'], [1, 'The bigger side']] },
  sips: { label: 'How much', def: 2, vals: [[1, 'One sip'], [2, 'The fewer you are, the more']] },
  secs: { label: 'Time to choose', def: 20, vals: [[10, '10 seconds'], [20, '20 seconds'], [40, '40 seconds'], [0, 'No limit']] },
};
/** The next question, or another one instead of this. `old` are the ones this phone saw at earlier parties. */
export function start(s, old = []) {
  if (!C.isLeader(s) || C.seats(s).length < MIN) return null;
  return C.change(s, t => {
    const all = pairsFor(t.opts.set), free = all.filter(i => !old.includes(i) && !t.used.includes(i));
    t.st = C.ask({ ph: 'vote', q: C.fresh(t, free.length ? free : all), secs: t.opts.secs, n: (t.st?.n || 0) + (t.st?.ph === 'vote' ? 0 : 1) });
  });
}
/** A vote is { c: 0 or 1, dry: 1 for no alcohol }. */
export const vote = (s, id) => { const v = C.answer(s, id); return v && (v.c === 0 || v.c === 1) ? { c: v.c, dry: v.dry ? 1 : 0 } : null; };
export const voted = s => C.seats(s).filter(p => vote(s, p.id)).map(p => p.id);
/** Which side drinks: 0, 1, 2 for both (a tie) or -1 for nobody. */
export const loser = (a, b, bigger) => (a === b ? 2 : bigger ? (a > b ? 0 : 1) : !a || !b ? -1 : a < b ? 0 : 1);
/** Under a tenth of the votes 3 sips, up to a quarter 2, otherwise 1. */
export const sipsFor = (n, all, rising) => (!rising ? 1 : n * 10 < all ? 3 : n * 4 <= all ? 2 : 1);
export function show(s) {
  const ids = voted(s); if (!C.isLeader(s) || s.table.st?.ph !== 'vote' || ids.length < 2) return null;
  return C.change(s, t => {
    const side = [0, 1].map(c => ids.filter(id => vote(s, id).c === c)), lose = loser(side[0].length, side[1].length, t.opts.who);
    const sips = lose < 0 ? 0 : lose > 1 ? 1 : sipsFor(side[lose].length, ids.length, t.opts.sips === 2);
    Object.assign(t.st, { ph: 'show', side, lose, sips, dry: ids.filter(id => vote(s, id).dry) });
    side.forEach((l, c) => { if (lose !== 2 && lose !== c) for (const id of l) C.add(t, id, 1); });
    C.note(t, 'q', t.st.q, side[0].length, side[1].length, lose, sips);
  });
}
export const drinks = (st, id) => st.ph === 'show' && st.side.some((l, c) => l.includes(id) && (st.lose === 2 || st.lose === c));
