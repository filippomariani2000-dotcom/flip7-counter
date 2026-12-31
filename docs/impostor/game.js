// Impostor. Everyone gets the same secret word except the impostor. One clue each, then a vote.
import * as C from '../party/core.js';
import { wordsFor, CATS, LEVELS, WORDS } from '../party/words.js';
/** 1 up to 6 players, 2 up to 12, then one more for every 4. about.js tells the players. */
export const usual = n => (n <= 6 ? 1 : n <= 12 ? 2 : 2 + Math.ceil((n - 12) / 4));
export const MIN = 3;
export const OPTS = {
  level: { label: 'Difficulty', def: 0, vals: [...LEVELS.map((l, i) => [i, l]), [-1, 'All levels']] },
  cat: { label: 'Category', def: -1, vals: [[-1, 'All categories'], ...CATS.map((c, i) => [i, c])] },
  imps: { label: 'Impostors', def: 0, vals: [[0, 'Automatic'], [1, '1'], [2, '2 (from 5 players)'], [3, '3 (from 7 players)']] },
  hint: { label: 'The impostor sees', def: 1, vals: [[1, 'The category'], [0, 'Nothing']] },
};
/** Fewer impostors than the rest, always. */
export const impostors = (n, want) => Math.max(1, Math.min(want || usual(n), Math.floor((n - 1) / 2)));
export function start(s) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const w = C.fresh(t, wordsFor(t.opts.cat, t.opts.level)), imp = C.shuffle(ids).slice(0, impostors(ids.length, t.opts.imps));
    // Clues go round the table from a random player.
    t.st = { ph: 'talk', in: ids, x: C.hide(s, { w, imp }), n: imp.length, first: C.oneOf(ids), hint: t.opts.hint ? WORDS[w].cat : -1, round: 1 };
  });
}
export const secret = s => { const x = C.peek(s, s.table?.st?.x); return x && Array.isArray(x.imp) ? x : { w: -1, imp: [] }; };
export const plays = (s, id) => !!s.table?.st?.in?.includes(id) && C.here(s, id);
export const crew = s => (s.table?.st?.in || []).filter(id => C.here(s, id));
export const openVote = s => (C.isLeader(s) && s.table.st?.ph === 'talk' ? C.change(s, t => { C.ask(t.st).ph = 'vote'; }) : null);
/** Nobody left to find: every impostor has gone from the table. */
export const fled = s => ['talk', 'vote'].includes(s.table?.st?.ph) && !secret(s).imp.some(id => C.here(s, id));
/** Who gives the first clue: the next in turn if that player has left. */
export function opener(s) { const { in: ids, first } = s.table.st, i = ids.indexOf(first); return [...ids.slice(i), ...ids.slice(0, i)].find(id => C.here(s, id)) || first; }
/** One more round of clues before voting. */
export const moreClues = s => (C.isLeader(s) && ['talk', 'vote'].includes(s.table.st?.ph) ? C.change(s, t => { t.st.ph = 'talk'; delete t.st.k; t.st.round++; t.st.first = C.oneOf(crew(s)); }) : null);
export const vote = (s, id) => { const v = C.answer(s, id); return typeof v === 'string' && v !== id && plays(s, v) ? v : null; };
export const votes = s => Object.fromEntries(crew(s).map(id => [id, vote(s, id)]).filter(e => e[1]));
function finish(s, t, who) { // who: 'crew', 'guess' (caught, but knew the word) or 'imp'
  const { w, imp } = secret(s), st = t.st; st.ph = 'over'; st.win = who; st.w = w; st.imp = imp; st.pts = {};
  if (who === 'crew') { for (const id of st.in) if (!imp.includes(id)) st.pts[id] = 1 + (imp.includes(st.by[id]) ? 1 : 0); }
  else for (const id of imp) st.pts[id] = who === 'imp' ? 3 : 2;
  for (const [id, n] of Object.entries(st.pts)) C.add(t, id, n);
  C.note(t, who, imp[0], w, imp.length);
}
/** Closes the vote. A tie saves the impostor; a caught one may still guess the word. */
export function close(s) {
  const v = votes(s); if (!C.isLeader(s) || s.table.st?.ph !== 'vote' || !Object.keys(v).length || fled(s)) return null;
  return C.change(s, t => {
    const { list, top } = C.count(Object.values(v)), out = top.length === 1 ? top[0] : null;
    Object.assign(t.st, { list, by: v, out });
    if (out && secret(s).imp.includes(out)) t.st.ph = 'last'; else finish(s, t, 'imp');
  });
}
export const lastGuess = (s, knew) => (C.isLeader(s) && s.table.st?.ph === 'last' ? C.change(s, t => finish(s, t, knew ? 'guess' : 'crew')) : null);
