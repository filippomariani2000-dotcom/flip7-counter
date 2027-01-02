// How a bot plays liar's dice. It looks under its own cup only.
import * as C from '../party/core.js';
import * as G from './game.js';

export const WAIT = 2200;
/** How long the cups stay up before a bot rolls again, so that people can look. The tests set 0. */
export const hold = { ms: 5000 };
let shown = '', since = 0;

const faces = [1, 2, 3, 4, 5, 6];
function easy(s, st, own) {
  const all = G.total(st), can = faces.filter(f => G.least(st, f) <= all);
  // a beginner doubts a big bid, or on a whim; now and then sees that it cannot be
  if (st.bid && (!can.length || C.rand(100) < (st.bid[0] > all / 2 ? 45 : 12))) return G.call(s);
  const f = C.rand(3) ? C.oneOf(can) : own.find(v => can.includes(v)) ?? C.oneOf(can);
  return G.bid(s, Math.min(all, G.least(st, f) + (C.rand(4) ? 0 : 1)), f);
}
function normal(s, st, own) {
  const all = G.total(st), unseen = all - own.length;
  // The chance that a bid is true; who made one likely holds a die or so of that face.
  const sure = (q, f, extra = 0) => G.chance(q - extra - own.filter(v => G.counts(st, v, f)).length, unseen - extra, st.wild && f > 1 ? 1 / 3 : 1 / 6);
  const now = st.bid ? sure(st.bid[0], st.bid[1], unseen && st.bid[0] <= all / 2 ? 1 : 0) : 1;
  let best = null;
  for (const f of faces) {
    let q = G.least(st, f); if (!st.bid) while (q < all && sure(q + 1, f) > 0.65) q++;
    if (q > all) continue;
    const v = sure(q, f) + C.rand(100) / 800; if (!best || v > best.v) best = { q, f, v };
  }
  if (st.bid && (!best || 1 - now > best.v)) return G.call(s);
  if (C.rand(10) === 0) { // a bluff: another face, if it is not too wild a claim
    const odd = faces.filter(f => G.least(st, f) <= all && sure(G.least(st, f), f) > 0.35);
    if (odd.length) { const f = C.oneOf(odd); return G.bid(s, G.least(st, f), f); }
  }
  return G.bid(s, best.q, best.f);
}
export function bot(s, id, level) {
  const st = s.table?.st; if (G.turn(s) !== id || G.living(s).length < 2) return null;
  if (st.ph === 'show') {
    const key = `${s.code}.${st.seed}.${st.n}`; if (shown !== key) { shown = key; since = Date.now(); }
    return Date.now() - since < hold.ms ? null : G.roll(s);
  }
  return (level === 1 && C.rand(100) < 65 ? easy : normal)(s, st, G.dice(s, id)); // easy thinks now and then
}
