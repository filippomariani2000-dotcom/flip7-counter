// How a bot plays Flip 7 (virtual cards). The pack's order is never looked at: a normal bot counts the cards
// that have not shown up (the whole pack less what lies on the table and in the discards), as a person could.
import * as C from '../party/core.js';
import * as G from './game.js';

const isNum = c => /^(\d+|U7|L13)$/.test(c), isMod = c => /^([PM]\d+|X2|H2)$/.test(c);
/** The cards that may still come. */
function unseen(st) {
  const left = {}; for (let p = 0; p < st.packs; p++) for (const c of G.packOf(st.v)) left[c] = (left[c] || 0) + 1;
  for (const c of [...st.trash, ...Object.values(st.hands).flat(), ...st.q.flatMap(q => [...(q.k === 'use' ? [q.c] : []), ...(q.held || [])])]) if (left[c]) left[c]--;
  const out = Object.entries(left).flatMap(([c, n]) => Array(n).fill(c));
  return out.length ? out : G.packOf(st.v);
}
/** The points of `id` with other cards in hand. */
const worth = (st, id, hand, is = st.is[id]) => G.points({ ...st, hands: { ...st.hands, [id]: hand }, is: { ...st.is, [id]: is } }, id);
/** The same, after a number has come from another player. */
function got(st, id, hand, c) {
  if (c === 'U7') return worth(st, id, ['U7']);
  if (!isNum(c) || !G.over(hand)) return worth(st, id, hand);
  if (!hand.includes('SC')) return worth(st, id, hand, 'bust');
  const h = [...hand]; h.splice(h.indexOf('SC'), 1); h.splice(h.lastIndexOf(c), 1); return worth(st, id, h);
}
/** The chance that the next card is a bust. */
function risk(st, id, cards) {
  const h = st.hands[id]; if (h.includes('SC')) return 0;
  return cards.filter(c => isNum(c) && c !== 'U7' && G.over([...h, c])).length / cards.length;
}
function wantsCard(s, st, id) {
  const now = G.points(st, id), h = st.hands[id], total = o => (s.table.score[o] || 0) + (o === id || st.is[o] !== 'in' ? G.points(st, o) : 0);
  const best = Math.max(0, ...st.order.filter(o => o !== id).map(total)), mine = total(id), goal = s.table.opts.goal;
  if (mine >= goal && mine > best) return false; // banking now wins
  if (best >= goal && mine <= best) return true; // only more points will do
  const cards = unseen(st);
  let sum = 0;
  for (const c of cards) sum += isNum(c) ? got(st, id, c === 'U7' ? h : [...h, c], c) : isMod(c) && !st.v ? worth(st, id, [...h, c]) : now;
  return sum / cards.length > now + 0.5;
}

/* ---------- choosing who and what ---------- */
/** How much `id` fears each other player: the strongest one most. */
function weights(s, st, id) {
  const total = o => (s.table.score[o] || 0) + G.points(st, o), others = st.order.filter(o => o !== id).sort((a, b) => total(b) - total(a));
  return { total, w: Object.fromEntries(others.map((o, i) => [o, i ? 0.35 : 1])), top: others.slice(0, 3) };
}
/** What a choice is worth to `id`: its own gain less the others' gain. */
function judge(s, st, q, id) {
  const { total, w } = weights(s, st, id), cards = unseen(st), mine = id;
  const gain = (o, points) => (o === mine ? 1 : -(w[o] || 0)) * (points - G.points(st, o)) * (o !== mine && st.is[o] === 'in' ? 0.7 : 1);
  const without = (hand, c) => { const h = [...hand]; h.splice(h.indexOf(c), 1); return h; };
  return pick => {
    if (q.k === 'bonus') return pick === id ? 15 : 15 * w[pick] * (total(pick) >= s.table.opts.goal - 45 && total(pick) > total(id) ? 1.5 : 0.5);
    if (q.k === 'take' || q.c === 'DI') {
      const [from, c] = pick.split('.'), less = gain(from, worth(st, from, without(st.hands[from], c)));
      return q.k === 'take' ? less + gain(id, got(st, id, [...st.hands[id], c], c)) : less;
    }
    if (q.c === 'SW') {
      const [[a, x], [b, y]] = pick.split(' ').map(p => p.split('.'));
      return gain(a, got(st, a, st.hands[a].map(c => (c === x ? y : c)), y)) + gain(b, got(st, b, st.hands[b].map(c => (c === y ? x : c)), x));
    }
    const p = G.points(st, pick), r = risk(st, pick, cards), me = pick === id;
    if (q.c === 'SC') return -total(pick);
    if (q.c === 'FZ') return me ? (p >= 24 || r > 0.35 ? 100 : -50) : (w[pick] || 0) * 20 + total(pick) / 20 - p;
    if (q.c === 'ST') return me ? 1 : 0;
    if (q.c === 'F3' || q.c === 'F4' || q.c === 'J1') {
      const n = q.c === 'J1' ? 1 : +q.c[1], bust = 1 - (1 - r) ** n, v = (1 - bust) * 6 * n - bust * (p + 10);
      return me ? v : -v * (w[pick] || 0);
    }
    return gain(pick, worth(st, pick, [...st.hands[pick], q.c]));
  };
}
/** The possible choices; for a swap, pairs of cards, the first one from `near`. */
function choices(st, q, near) {
  const all = G.options(st, q); if (q.c !== 'SW' || q.k !== 'use') return all;
  const cards = G.loose(st);
  return cards.filter(a => near.includes(a.split('.')[0])).flatMap(a => cards.filter(b => b.split('.')[0] !== a.split('.')[0]).map(b => `${a} ${b}`));
}
function choose(s, st, q, id, level) {
  if (level === 1) {
    if (q.c !== 'SW' || q.k !== 'use') return C.oneOf(G.options(st, q));
    const cards = G.loose(st), a = C.oneOf(cards);
    return `${a} ${C.oneOf(cards.filter(b => b.split('.')[0] !== a.split('.')[0]))}`;
  }
  // a stolen card is judged by the best one that could then be taken
  if (q.c === 'ST' && q.k === 'use') {
    const value = t => { const f = judge(s, st, { k: 'take', id: t }, t), v = Math.max(...G.loose(st, t).map(f)); return t === id ? v : -v * (weights(s, st, id).w[t] || 0); };
    return best(G.options(st, q), value);
  }
  return best(choices(st, q, [id, ...weights(s, st, id).top]), judge(s, st, q, id));
}
const best = (list, value) => { let out = null, top = -Infinity; for (const p of C.shuffle(list)) { const v = value(p); if (v > top) { top = v; out = p; } } return out; };

export function bot(s, id, level) {
  const st = s.table?.st, w = G.waiting(st); if (w?.id !== id) return null;
  if (w.k === 'flip') return G.flip(s);
  if (w.k === 'turn') {
    if (!G.canStay(st, id)) return G.hit(s);
    // easy stops when it has "enough", a different amount every time, or on a whim
    const more = level === 1 ? C.rand(100) >= 10 && G.points(st, id) < 10 + C.rand(35) : wantsCard(s, st, id);
    return more ? G.hit(s) : G.stay(s);
  }
  const q = st.q[0];
  const pick = choose(s, st, q, id, level);
  return G.use(s, G.valid(st, q, pick) ? pick : G.options(st, q)[0]);
}
