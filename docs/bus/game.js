// Ride the Bus. Each player guesses four cards, a pyramid gives drinks away, and whoever is left
// with the most cards rides the bus. Cards are 0..51 as in poker (rank = c >> 2, suit = c & 3).
// A card is drawn only when somebody guesses, so nobody can know it before.
import * as C from '../party/core.js';
/** Packs for n players: four cards each, ten in the pyramid, a few to spare. about.js tells the players. */
export const packs = n => Math.max(1, Math.ceil((4 * n + 16) / 52));
export const MIN = 1;
export const OPTS = {
  pyramid: { label: 'Pyramid', def: 1, vals: [[1, 'With the pyramid'], [0, 'Straight to the bus']] },
  stops: { label: 'Bus stops', def: 3, vals: [[3, '3 cards'], [4, '4 cards'], [5, '5 cards']] },
};
export const ROWS = [4, 3, 2, 1], PYRAMID = 10;
/** What a card in the pyramid is worth: its row, from 1 at the bottom to 4 at the top. */
export const rowOf = i => { let r = 0; while (i >= ROWS[r]) i -= ROWS[r++]; return r + 1; };
const rank = c => c >> 2, red = c => [1, 2].includes(c & 3);
export const CHOICES = [['r', 'b'], ['h', 'l'], ['i', 'o'], ['0', '1', '2', '3']];
/** Is guess g right for card c, given the cards before it? The same rank again is always wrong. */
export function right(q, before, c, g) {
  if (q === 0) return red(c) === (g === 'r');
  if (q === 1) return g === 'h' ? rank(c) > rank(before[0]) : rank(c) < rank(before[0]);
  if (q === 2) { const [lo, hi] = [rank(before[0]), rank(before[1])].sort((a, b) => a - b); return g === 'i' ? rank(c) > lo && rank(c) < hi : rank(c) < lo || rank(c) > hi; }
  return (c & 3) === +g;
}
/** On the bus the questions go red or black, higher or lower, inside or outside, suit; a fifth stop is red or black again. */
export const busAsk = n => (n === 4 ? 0 : n);
function draw(decks, out) { // any card still in the pack
  const left = Array(52).fill(decks); for (const c of out) left[c]--;
  return C.oneOf(left.flatMap((n, c) => Array(Math.max(0, n)).fill(c)));
}
const held = st => Object.values(st.hands).flat();
export function start(s) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const first = C.rand(ids.length), order = [...ids.slice(first), ...ids.slice(0, first)];
    t.st = { ph: 'guess', q: 0, i: 0, order, hands: Object.fromEntries(ids.map(id => [id, []])), decks: packs(ids.length), gone: [], last: null };
    C.note(t, 'start');
  });
}
export const turn = s => { const st = s.table?.st; return st?.ph === 'guess' ? st.order[st.i] : st?.ph === 'bus' ? st.rider : null; };
const mayAct = s => !!turn(s) && (turn(s) === s.me || C.isLeader(s));
function toBus(s, t) {
  const st = t.st, here = st.order.filter(id => C.here(s, id)); if (!here.length) { t.st = null; return; } // all who played this round have gone
  // The most cards left rides; without the pyramid, whoever has drunk the most in this round.
  const v = id => (t.opts.pyramid ? st.hands[id].length : st.drank?.[id] || 0), top = Math.max(...here.map(v)), who = here.filter(id => v(id) === top);
  Object.assign(st, { ph: 'bus', rider: C.oneOf(who), tied: who.length, row: [], bad: null, tries: 1, last: st.last?.id ? st.last : null }); C.note(t, 'rider', st.rider, t.opts.pyramid, top, who.length, t.opts.pyramid ? [...st.hands[st.rider]] : []);
}
const pass = st => { st.hands[st.order[st.i]].push(draw(st.decks, held(st))); }; // a card without a guess: the next questions need it
function advance(s, t) {
  const st = t.st; if (!st.order.some(id => C.here(s, id))) { t.st = null; return; }
  for (;;) { st.i++; if (st.i >= st.order.length) { st.i = 0; st.q++; } if (st.q >= 4 || C.here(s, st.order[st.i])) break; pass(st); }
  if (st.q >= 4) { st.q = 4; if (t.opts.pyramid) { st.ph = 'pyramid'; st.pyr = []; } else toBus(s, t); }
}
export function guess(s, g) {
  if (!mayAct(s)) return null;
  const st0 = s.table.st, q = st0.ph === 'guess' ? st0.q : busAsk(st0.row.length); if (!CHOICES[q].includes(g)) return null;
  return C.change(s, t => {
    const st = t.st, id = turn(s);
    if (st.ph === 'guess') {
      const c = draw(st.decks, held(st)), ok = right(st.q, st.hands[id], c, g), n = st.q + 1;
      st.hands[id].push(c); st.last = { id, c, ok: ok ? 1 : 0, n };
      if (!ok) { C.add(t, id, n); (st.drank ||= {})[id] = (st.drank[id] || 0) + n; }
      C.note(t, ok ? 'right' : 'wrong', id, n, c, q, g, st.hands[id].slice(0, -1)); advance(s, t);
    } else {
      const before = [...st.row], c = draw(1, st.row), ok = right(q, st.row, c, g), n = 1; // one sip for every mistake: a ride can be long
      st.last = { id, c, ok: ok ? 1 : 0, n };
      if (ok) { st.row.push(c); st.bad = null; if (st.row.length >= t.opts.stops) { st.ph = 'over'; C.note(t, 'off', id, st.tries, [...st.row]); } } // off the bus
      else { C.add(t, id, n); st.bad = [...st.row, c]; st.row = []; st.tries++; C.note(t, 'bus', id, n, c, q, g, before); }
    }
  });
}
/** Somebody has gone, or is taking too long: the next one plays. */
export const skip = s => (C.isLeader(s) && s.table.st?.ph === 'guess' ? C.change(s, t => { t.st.last = null; pass(t.st); advance(s, t); }) : null);
export function flip(s) {
  if (!C.isLeader(s) || s.table.st?.ph !== 'pyramid' || s.table.st.pyr.length >= PYRAMID) return null;
  return C.change(s, t => {
    const st = t.st, c = draw(st.decks, [...held(st), ...st.pyr, ...st.gone]), sips = rowOf(st.pyr.length), gives = {};
    for (const id of st.order) { const hit = st.hands[id].filter(x => rank(x) === rank(c)); if (hit.length && C.here(s, id)) { gives[id] = hit.length * sips; st.gone.push(...hit); st.hands[id] = st.hands[id].filter(x => rank(x) !== rank(c)); C.note(t, 'gives', id, gives[id], c, hit, sips); } }
    st.pyr.push(c); st.last = { c, sips, gives };
  });
}
export const board = s => (C.isLeader(s) && s.table.st?.ph === 'pyramid' && s.table.st.pyr.length >= PYRAMID ? C.change(s, t => toBus(s, t)) : null);
/** The leader lets the rider off early. */
export const mercy = s => (C.isLeader(s) && s.table.st?.ph === 'bus' ? C.change(s, t => { t.st.ph = 'over'; t.st.let = 1; C.note(t, 'mercy', t.st.rider); }) : null);
