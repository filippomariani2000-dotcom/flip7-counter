// Liar's dice (dadi bugiardi). Everybody rolls under a cup and bids on all the dice of the table.
// Nothing is rolled during play: one secret seed, drawn at the start, gives every die of every round,
// so undoing and playing again shows the same dice.
import * as C from '../party/core.js';
import { seal, open, seating, after, may } from '../table/common.js';
export const MIN = 2;
export const OPTS = {
  dice: { label: 'Dice each', def: 5, vals: [[3, '3 dice'], [4, '4 dice'], [5, '5 dice']] },
  wild: { label: 'Ones', def: 1, vals: [[1, '1s count as any number'], [0, '1s are just 1s']] },
};

function die(seed, n, id, i) { // the i-th die of a player in round n
  let h = 2166136261; for (const c of `${seed}.${n}.${id}.${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) % 6 + 1;
}
/** How many dice a player has in this round (st.c is one digit per seat). */
export const count = (st, id) => +st.c[st.order.indexOf(id)] || 0;
/** The dice of a player in this round, sorted. */
export function dice(s, id) { const st = s.table.st, seed = open(s, st.seed); return Array.from({ length: count(st, id) }, (_, i) => die(seed, st.n, id, i)).sort((a, b) => a - b); }
export const total = st => [...st.c].reduce((a, v) => a + +v, 0);
/** Dice a player keeps after the call that was just shown. */
export const kept = (st, id) => count(st, id) - (st.res?.lost === id ? 1 : 0);
/** Still in the game: at the table with a die. */
export const alive = (s, id) => C.here(s, id) && kept(s.table.st, id) > 0;
export const living = s => s.table.st.order.filter(id => alive(s, id));
/** Does a die showing v count for a bid on face f? */
export const counts = (st, v, f) => v === f || (!!st.wild && v === 1);
/** What a count is made of: [dice showing f itself, wild ones added to them]. */
export const parts = (wild, all, f) => [all.filter(v => v === f).length, wild && f > 1 ? all.filter(v => v === 1).length : 0];
/** The lowest number of dice that may be bid on face f now. */
export const least = (st, f) => (!st.bid ? 1 : f > st.bid[1] ? st.bid[0] : st.bid[0] + 1);
export const legal = (st, q, f) => Number.isInteger(q) && Number.isInteger(f) && f >= 1 && f <= 6 && q >= least(st, f) && q <= total(st);

const newSeed = () => Array.from({ length: 4 }, () => C.rand(1e9).toString(36)).join('');
export function start(s) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const order = seating(s, t.st?.first);
    t.st = { ph: 'bid', n: 1, order, first: order[0], turn: order[0], c: String(t.opts.dice).repeat(order.length), seed: seal(s, newSeed()), bid: null, res: null, wild: t.opts.wild, champ: null };
    C.note(t, 'start');
  });
}
/** Who has to act: the bidder, or in the reveal whoever starts the next roll. */
export function turn(s) {
  const st = s.table?.st; if (!st || st.ph === 'over') return null;
  const id = st.ph === 'show' ? st.res.lost : st.turn;
  return alive(s, id) ? id : after(st.order, id, i => alive(s, i));
}
function win(t, id) { t.st.ph = 'over'; t.st.champ = id; C.add(t, id, 1); C.note(t, 'won', id); }
export function bid(s, q, f) {
  const st = s.table?.st, id = turn(s); if (st?.ph !== 'bid' || !may(s, id) || living(s).length < 2 || !legal(st, q, f)) return null;
  return C.change(s, t => { const x = t.st; x.bid = [q, f, id]; x.turn = after(x.order, id, i => alive(s, i)); C.note(t, 'bid', id, q, f); });
}
/** "Liar!": every cup comes up. */
export function call(s) {
  const st = s.table?.st, id = turn(s); if (st?.ph !== 'bid' || !st.bid || !may(s, id) || living(s).length < 2) return null;
  const [q, f, by] = st.bid, have = st.order.flatMap(i => dice(s, i)).filter(v => counts(st, v, f)).length, lost = have >= q ? id : by;
  return C.change(s, t => {
    t.st.ph = 'show'; t.st.res = { by: id, on: by, q, f, have, lost }; C.note(t, 'call', id, by, q, f, have, lost, st.order.flatMap(i => (count(st, i) ? [i, dice(s, i).join('')] : [])), st.wild);
    const left = t.st.order.filter(i => C.here(s, i) && kept(t.st, i) > 0); if (left.length < 2) win(t, left[0] || (have >= q ? by : id));
  });
}
export function roll(s) {
  const st = s.table?.st; if (st?.ph !== 'show' || living(s).length < 2 || !(may(s, turn(s)) || may(s, st.res.lost))) return null;
  return C.change(s, t => {
    const x = t.st, first = turn(s);
    x.c = x.order.map(id => (C.here(s, id) ? kept(x, id) : 0)).join('');
    Object.assign(x, { ph: 'bid', n: x.n + 1, turn: first, bid: null, res: null }); C.note(t, 'roll', first);
  });
}
/** Everybody else has left: the last one wins. */
export function finish(s) {
  const st = s.table?.st; if (!C.isLeader(s) || !st || st.ph === 'over' || living(s).length > 1) return null;
  return C.change(s, t => win(t, living(s)[0] || st.order.find(id => C.here(s, id)) || st.order[0]));
}

/** The chance that at least need of n unseen dice count, each with chance p. */
export function chance(need, n, p) {
  if (need <= 0) return 1; if (need > n) return 0;
  let term = (1 - p) ** n, below = 0; for (let k = 0; k < need; k++) { below += term; term *= (n - k) / (k + 1) * p / (1 - p); }
  return Math.max(0, 1 - below);
}
export function auto(s) {
  const st = s.table.st; if (st.ph === 'over') return null; if (living(s).length < 2) return finish(s); if (st.ph === 'show') return roll(s);
  const own = dice(s, turn(s)), unseen = total(st) - own.length;
  const sure = (q, f) => chance(q - own.filter(v => counts(st, v, f)).length, unseen, st.wild && f > 1 ? 1 / 3 : 1 / 6);
  const now = st.bid ? sure(st.bid[0], st.bid[1]) : 1;
  let best = null;
  for (let f = 1; f <= 6; f++) {
    let q = least(st, f); if (!st.bid) while (q < total(st) && sure(q + 1, f) > 0.75) q++;
    if (q > total(st)) continue; const v = sure(q, f) + C.rand(100) / 1000; if (!best || v > best.v) best = { q, f, v };
  }
  return st.bid && (!best || now < 0.3 || (now < 0.6 && best.v < 0.5)) ? call(s) : bid(s, best.q, best.f);
}
