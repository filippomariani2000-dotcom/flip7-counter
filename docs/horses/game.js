// Horse race. The four aces run, each card drawn moves the horse of its suit one step. When all four
// have passed a link, the card beside it is turned over and the horse of that suit steps back.
import * as C from '../party/core.js';
export const MIN = 1, TOP = 10;
export const OPTS = {
  len: { label: 'Length of the track', def: 6, vals: [[4, 'Short, 4 cards'], [6, 'Normal, 6 cards'], [8, 'Long, 8 cards']] },
  give: { label: 'Winners give out', def: 2, vals: [[1, 'What they bet'], [2, 'Double what they bet']] },
};
export const open = s => (C.isLeader(s) ? C.change(s, t => { t.st = C.ask({ ph: 'bet' }); }) : null);
export const start = open;
export function bet(s, id) { const v = C.answer(s, id); return v && [0, 1, 2, 3].includes(v.h) && Number.isInteger(v.n) && v.n >= 1 && v.n <= TOP ? { h: v.h, n: v.n } : null; }
export const bets = s => (s.table?.st?.ph === 'bet' ? Object.fromEntries(C.seats(s).map(p => [p.id, bet(s, p.id)]).filter(e => e[1])) : s.table?.st?.bets || {});
export function go(s) {
  const b = bets(s); if (!C.isLeader(s) || s.table.st?.ph !== 'bet' || !Object.keys(b).length) return null;
  return C.change(s, t => { t.st = { ph: 'race', bets: b, pos: [0, 0, 0, 0], len: t.opts.len, drawn: [], links: [], last: null }; C.note(t, 'go', Object.keys(b).length); });
}
const DECK = Array.from({ length: 48 }, (_, c) => c); // without the aces, 48 to 51: they are the horses
function draw(st) {
  let free = DECK.filter(c => !st.drawn.includes(c) && !st.links.includes(c));
  if (!free.length) { st.drawn = []; free = DECK.filter(c => !st.links.includes(c)); }
  return C.oneOf(free);
}
export function step(s) {
  if (!C.isLeader(s) || s.table.st?.ph !== 'race') return null;
  return C.change(s, t => {
    const st = t.st, c = draw(st), h = c & 3; st.drawn.push(c); st.pos[h]++; st.last = { c, back: [] };
    if (st.pos[h] > st.len) {
      const own = y => (y & 3) === h, back = st.links.filter(own);
      st.ph = 'over'; st.win = h; C.note(t, 'win', h, st.drawn.filter(own), back, st.pos[h] + back.length); // drawn may have been reshuffled: the count is exact
      for (const [id, b] of Object.entries(st.bets)) if (b.h === h) C.note(t, 'gives', id, b.n * t.opts.give, b.n, t.opts.give); else { C.add(t, id, b.n); C.note(t, 'drinks', id, b.n, b.h); }
      return;
    }
    while (st.links.length < st.len && Math.min(...st.pos) > st.links.length) { const l = draw(st); st.links.push(l); st.pos[l & 3]--; st.last.back.push(l); }
  });
}
