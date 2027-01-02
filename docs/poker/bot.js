// How a bot plays poker. `cards` are its own two cards, opened by the leader's phone, or null when that phone can't open them.
// Of the rest it knows what everybody sees: the cards face up, the bets and the order. No DOM.
import * as G from './game.js';

/* ---------- strength ---------- */
// The order of score() in cards.js, worked out in one go for seven cards: a bot plays hundreds of hands in its head before every move.
const run = m => { for (let r = 12; r >= 4; r--) if ((m >> (r - 4) & 31) === 31) return r; return (m & 4111) === 4111 ? 3 : -1; }; // 4111: ace, two, three, four, five
const count = new Uint8Array(13), suits = new Uint8Array(4), mask = new Uint16Array(4);
const tops = (m, n) => { let v = 0; for (let r = 12, k = n; k; r--) { if (r < 0) { v *= 13; k--; } else if (m >> r & 1) { v = v * 13 + r; k--; } } return v; };
export function rank(cards) {
  count.fill(0); suits.fill(0); mask.fill(0); let all = 0;
  for (const c of cards) { count[c >> 2]++; suits[c & 3]++; mask[c & 3] |= 1 << (c >> 2); all |= 1 << (c >> 2); }
  let flush = -1, four = -1, three = -1, two = -1, low = -1; for (let k = 0; k < 4; k++) if (suits[k] > 4) flush = k;
  for (let r = 12; r >= 0; r--) { const n = count[r]; if (n > 4) return 9 * 371293 + r; if (n === 4 && four < 0) four = r; else if (n === 3 && three < 0) three = r; else if (n > 1) { if (two < 0) two = r; else if (low < 0) low = r; } }
  const v = (cat, x) => cat * 371293 + x, but = (...rs) => rs.reduce((m, r) => m & ~(1 << r), all);
  if (flush >= 0) { const r = run(mask[flush]); if (r >= 0) return v(8, r); }
  if (four >= 0) return v(7, four * 13 + tops(but(four), 1));
  if (three >= 0 && two >= 0) return v(6, three * 13 + two);
  if (flush >= 0) return v(5, tops(mask[flush], 5));
  const r = run(all); if (r >= 0) return v(4, r);
  if (three >= 0) return v(3, three * 169 + tops(but(three), 2));
  if (two >= 0 && low >= 0) return v(2, (two * 13 + low) * 13 + tops(but(two, low), 1));
  return two >= 0 ? v(1, two * 2197 + tops(but(two), 3)) : v(0, tops(all, 5));
}
/** Two cards before the flop, after Bill Chen's count: 20 for two aces, about 5 for an ordinary hand, below 0 for the worst. */
export function chen([a, b]) {
  const hi = Math.max(a >> 2, b >> 2), lo = Math.min(a >> 2, b >> 2), v = r => (r === 12 ? 10 : r === 11 ? 8 : r === 10 ? 7 : r === 9 ? 6 : (r + 2) / 2), gap = hi - lo - 1;
  if (hi === lo) return Math.max(5, 2 * v(hi));
  return v(hi) + ((a & 3) === (b & 3) ? 2 : 0) - [0, 1, 2, 4][Math.min(gap, 3)] - (gap > 3 ? 1 : 0) + (gap < 2 && hi < 10 ? 1 : 0);
}
/** The part of the pot these cards win on average. `tight`: for each opponent, how many hands the best one is picked from (somebody who raised has more than chance). */
export function equity(cards, board, tight, times) {
  const deck = []; for (let c = 0; c < 52; c++) if (!cards.includes(c) && !board.includes(c)) deck.push(c);
  const draw = k => { const j = k + Math.floor(Math.random() * (deck.length - k)), c = deck[j]; deck[j] = deck[k]; deck[k] = c; return c; };
  let won = 0;
  for (let i = 0; i < times; i++) {
    let k = 0; const hands = [];
    for (const n of tight) {
      let best = null, top = -99;
      for (let j = 0; j < n; j++) { const h = [draw(k), draw(k + 1)], v = n > 1 ? chen(h) + (board.length ? rank([...h, ...board]) / 371293 * 6 : 0) : 0; if (!best || v > top) { best = h; top = v; } }
      // the chosen two leave the deck, the others stay in it
      for (const c of best) { const at = deck.indexOf(c, k); deck[at] = deck[k]; deck[k++] = c; } hands.push(best);
    }
    const all = [...board]; while (all.length < 5) { all.push(draw(k)); k++; }
    const mine = rank([...cards, ...all]); let same = 1;
    for (const h of hands) { const v = rank([...h, ...all]); if (v > mine) { same = 0; break; } if (v === mine) same++; }
    if (same) won += 1 / same;
  }
  return won / times;
}

/* ---------- the two levels ---------- */
/** What the seat knows. */
function look(s, id, cards) {
  const h = s.table.hand, live = G.contenders(h), call = G.toCall(s, id), most = (h.put[id] || 0) + call, { min, max } = G.raiseRange(s, id), { bb } = s.table.rules;
  // Only the chips it can win count: the rest of a bigger bet goes back.
  const pot = Object.values(h.put).reduce((n, v) => n + Math.min(v, most), 0), ring = [...h.in.slice(h.in.indexOf(s.table.button) + 1), ...h.in.slice(0, h.in.indexOf(s.table.button) + 1)].filter(x => live.includes(x));
  const can = G.canRaise(s, id), to = part => { const v = Math.max(min, Math.min(max, h.high + Math.round(part * (pot + call)))); return v > max * 0.7 ? max : v; };
  return { h, cards, call, pot, bb, can, to, max, chips: G.stack(s, id), board: h.board.slice(0, G.faceUp(h)), foes: live.filter(x => x !== id), late: ring[ring.length - 1] === id, blind: id === h.bb,
    raises: h.log.filter(e => e[1] === 'r' && e[3] === h.street).length, raised: x => h.log.filter(e => e[0] === x && e[1] === 'r').length };
}
const chance = p => Math.random() < p;
// Curious and careful: it likes to see cards, calls with little in hand, and raises almost only with a very good one.
function easy(x) {
  const { call, pot, board, cards, can } = x, dear = call / Math.max(x.chips, 1), cat = board.length ? Math.floor(rank([...cards, ...board]) / 371293) - Math.floor(rank(board) / 371293) : 0, good = board.length ? cat > 1 : chen(cards) >= 10;
  if (can && x.raises < 2 && chance(good ? 0.3 : 0.03)) return ['raise', x.to(0.4)];
  if (!call) return ['check'];
  const like = board.length ? cat > 0 || (board.length < 5 && chance(0.4)) || chance(0.15) : chen(cards) >= 3 || chance(0.5);
  return like && (dear < 0.35 || good || chance(0.35)) || (call <= pot / 8 && chance(0.6)) ? ['call'] : ['fold'];
}
// Plays few hands and plays them with force: weighs its chances against the price, bets its good hands, bluffs now and then.
function normal(x) {
  const { call, pot, bb, board, cards, foes, can, late, raises } = x, n = foes.length, price = call / (pot + call || 1);
  const eq = equity(cards, board, foes.map(f => 1 + Math.min(2, x.raised(f))), Math.ceil(600 / (n + 1)) + 60), edge = eq * (n + 1); // 1 is a hand like any other
  if (!board.length) {
    const c = chen(cards), need = late ? 6 : n > 4 ? 8 : 7;
    if (raises < 1) { // nobody has raised yet
      const heads = n === 1 ? -2.5 : n === 2 ? -1 : 0;
      if (can && (c >= need + heads || (late && chance(0.12)))) return ['raise', x.to(chance(0.5) ? 1 : 0.7)];
      return !call ? ['check'] : call <= bb && c >= 4.5 + heads && price < 0.4 ? ['call'] : ['fold'];
    }
    if (can && raises < 3 && (c >= 12 || (c >= 10 && chance(0.4)))) return ['raise', x.to(1)];
    return !call ? ['check'] : c >= 16 || (eq > price + 0.06 && (call <= 4 * bb ? c >= (x.blind ? 5 : 7) : c >= (n === 1 ? 8 : 10))) ? ['call'] : ['fold'];
  }
  const strong = eq > 0.8 || edge > 2.4, fair = n === 1 ? eq > 0.58 : edge > 1.55;
  if (!call) {
    if (can && (strong ? chance(0.88) : fair ? chance(0.75) : n < 3 && chance(late ? 0.22 : 0.08))) return ['raise', x.to(strong ? 0.75 : 0.5)];
    return ['check'];
  }
  if (can && strong && raises < 3 && eq > 0.72 && chance(0.8)) return ['raise', x.to(0.8)];
  if (can && !raises && n === 1 && board.length < 5 && eq > 0.3 && chance(0.05)) return ['raise', x.to(0.7)];
  return eq > price + (board.length < 5 ? 0.02 : 0.04) ? ['call'] : ['fold'];
}
/** One move of the bot in seat `id`, as the table to send; null when it isn't its turn. */
export function bot(s, id, level, cards) {
  if (s.table?.hand?.turn !== id) return null;
  let move = null; if (cards) { const x = look(s, id, cards); move = level === 1 ? easy(x) : normal(x); }
  return (move && move[0] !== 'fold' && G.act(s, ...move)) || G.act(s, G.toCall(s, id) ? 'fold' : 'check');
}
