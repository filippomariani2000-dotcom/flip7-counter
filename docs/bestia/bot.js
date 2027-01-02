// How a bot plays bestia. It sees its own hand, the turned card, who knocked and how many they changed, and the cards played.
// Normal deals the cards it can't see at random many times over, plays each deal out, and takes the move that brings the most chips.
import { turn, handOf, deckFor, price, decide, buy, play, auto, moves, legal, winner, worth, cost, strength } from './game.js';
import { suit } from '../table/common.js';

const strong = (hand, br) => hand.reduce((n, c) => n + worth(c, br), 0) >= 0.75;
const byCost = (hand, br) => (a, b) => cost(hand[a], br) - cost(hand[b], br);
/** The cards this seat has not seen, always in the same order. */
function unseen(st, hand) {
  const left = deckFor(st.order.length).sort((a, b) => a - b);
  for (const c of [...hand, st.top, ...Object.values(st.played).flat()]) { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); }
  return left;
}
/** The suits somebody has shown not to have, from the tricks of this hand. */
function voids(t) {
  const st = t.st, out = {}, from = t.log.map(e => e[1]).lastIndexOf('start');
  const tricks = [...t.log.slice(from + 1).filter(e => e[1] === 'trick').map(e => e[4]), st.trick];
  for (const trick of tricks) for (const [id, c] of trick.slice(1)) {
    const led = suit(trick[0][1]);
    if (suit(c) !== led) (out[id] ||= new Set()).add(led).add(suit(c) === st.br ? led : st.br);
  }
  return out;
}
/** Draws from the pool (which it empties), leaving the suits in `no` alone while it can. */
function draw(pool, k, no) {
  const got = [];
  while (got.length < k && pool.length) {
    let i = 0;
    for (let tries = 0; tries < 8; tries++) { i = Math.floor(Math.random() * pool.length); if (!no?.has(suit(pool[i]))) break; }
    got.push(pool[i]); pool[i] = pool.at(-1); pool.pop();
  }
  return got;
}
// How everybody is thought to play: lead the best, else take it as cheaply as possible, else give the least.
function pick(sim, id, hand, opts) {
  const ok = legal(sim, hand, opts).ok.sort(byCost(hand, sim.br));
  if (!sim.trick.length) return ok.at(-1);
  return ok.find(i => winner([...sim.trick, [id, hand[i]]], sim.br) === id) ?? ok[0];
}
/** Plays a dealt hand to the end; how many tricks `me` takes. `first` is the card to start with. */
function playOut(br, ids, hands, trick, took, turnOf, me, opts, first) {
  const sim = { br, trick: [...trick], took: { ...took } };
  let at = ids.indexOf(turnOf), card = first;
  for (let guard = ids.length * 4; guard && hands[ids[at]].length; guard--) {
    const id = ids[at], hand = hands[id], i = card ?? pick(sim, id, hand, opts); card = null;
    sim.trick.push([id, hand[i]]); hand.splice(i, 1); at = (at + 1) % ids.length;
    if (sim.trick.length === ids.length) { const w = winner(sim.trick, br); sim.took[w] = (sim.took[w] || 0) + 1; at = ids.indexOf(w); sim.trick = []; }
  }
  return sim.took[me] || 0;
}
const penalty = (st, opts) => (opts.cap ? Math.min(st.pot, opts.cap) : st.pot);

/** The hands of the others who play (or may still speak), drawn from what is left. */
function others(s, id, left) {
  const st = s.table.st, br = st.br, rivals = {};
  for (const q of st.order) {
    if (q === id || st.out.includes(q)) continue;
    let h = draw(left, 3);
    // who knocked has something; who has yet to speak knocks mostly with something
    if (st.in.includes(q)) for (let tries = 0; tries < 3 && !strong(h, br); tries++) { left.push(...h); h = draw(left, 3); }
    else if (!st.forced && !strong(h, br) && Math.random() > 0.15) continue;
    rivals[q] = h;
  }
  return rivals;
}
/** What `mine` brings against those hands, with `extra` chips put in the pot for it. */
function chipsFor(s, id, mine, rivals, extra, starter) {
  const st = s.table.st, opts = s.table.opts, pot = st.pot + extra, ids = st.order.filter(q => q === id || rivals[q]);
  if (ids.length === 1) return pot - extra;
  const hands = { [id]: mine }; for (const q in rivals) hands[q] = [...rivals[q]];
  const t = playOut(st.br, ids, hands, [], {}, hands[starter] ? starter : ids[0], id, opts);
  return (t ? t * Math.floor(pot / 3) : -penalty({ pot }, opts)) - extra;
}
/** Knock or pass, and what to change: the chips each choice brings over many deals. */
function weigh(s, id, hand) {
  const st = s.table.st, opts = s.table.opts, pool = unseen(st, hand);
  const choices = moves(s).filter(m => m[1]).map(m => m[1]), total = choices.map(() => 0), n = Math.ceil(900 / st.order.length);
  for (let k = 0; k < n; k++) {
    const left = [...pool], fresh = draw(left, 3), rivals = others(s, id, left);
    choices.forEach((give, j) => { total[j] += chipsFor(s, id, [...hand.filter((c, i) => !give.includes(i)), ...fresh.slice(0, give.length)], rivals, give.length * price(opts), st.first || id); });
  }
  const best = total.indexOf(Math.max(...total));
  return decide(s, st.forced || total[best] > n * st.pot * 0.12 ? choices[best] : null, id);
}
/** Whether three unseen cards are worth their price. */
function dare(s, id) {
  const st = s.table.st, pool = unseen(st, []), n = Math.ceil(900 / st.order.length);
  let total = 0;
  for (let k = 0; k < n; k++) {
    const left = [...pool], mine = draw(left, 3), rivals = others(s, id, left);
    total += chipsFor(s, id, mine, rivals, 3 * price(s.table.opts), id);
  }
  return buy(s, total > 0, id);
}
/** Which card: the same, for each card that may be played. */
function think(s, id, hand) {
  const st = s.table.st, opts = s.table.opts, ok = legal(st, hand, opts).ok;
  if (ok.length === 1) return play(s, ok[0], id);
  const br = st.br, pool = unseen(st, hand), share = Math.floor(st.pot / 3), pen = penalty(st, opts), no = voids(s.table);
  ok.sort(byCost(hand, br)); // on a tie, the cheapest
  const total = ok.map(() => 0), n = Math.ceil(900 / st.in.length);
  for (let k = 0; k < n; k++) {
    const left = [...pool], dealt = {};
    for (const q of st.in) if (q !== id) dealt[q] = draw(left, 3 - (st.played[q]?.length || 0), no[q]);
    ok.forEach((i, j) => {
      const hands = { [id]: [...hand] };
      for (const q in dealt) hands[q] = [...dealt[q]];
      const t = playOut(br, st.in, hands, st.trick, st.took, id, id, opts, i);
      total[j] += t ? t * share : -pen;
    });
  }
  return play(s, ok[total.indexOf(Math.max(...total))], id);
}
// A beginner: sometimes knocks on anything, sometimes dares nothing, and often plays any card.
function guess(s, id, hand) {
  const st = s.table.st, br = st.br;
  if (st.ph === 'buy') return buy(s, Math.random() < 0.3, id);
  if (st.ph === 'play') {
    if (Math.random() < 0.4) return auto(s);
    const ok = legal(st, hand, s.table.opts).ok; return play(s, ok[Math.floor(Math.random() * ok.length)], id);
  }
  const mood = Math.random(), ace = hand.some(c => suit(c) === br && strength(c) > 7);
  const knock = st.forced || (mood < 0.3 ? true : mood < 0.5 ? ace : hand.some(c => suit(c) === br || worth(c, br) >= 0.5));
  if (!knock) return decide(s, null, id);
  // throws away what is neither a briscola nor an ace, but not always all of it
  const give = [0, 1, 2].filter(i => hand[i] != null && worth(hand[i], br) < 0.3 && Math.random() < 0.7).slice(0, s.table.opts.change);
  return decide(s, give, id);
}

export const bot = (s, id, level) => {
  if (turn(s) !== id) return null;
  const hand = handOf(s, id);
  if (level === 1) return guess(s, id, hand);
  const ph = s.table.st.ph;
  return ph === 'knock' ? weigh(s, id, hand) : ph === 'buy' ? dare(s, id) : think(s, id, hand);
};
