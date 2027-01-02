// Bestia: three cards, a briscola, knock or pass, and a pot of chips that grows when somebody takes no trick. Italian cards 0..39. No DOM.
// A player's score is the chips they have won (or lost) so far.
import * as C from '../party/core.js';
import { seal, open, rank, suit, pack40, seating, after, may } from '../table/common.js';
export const MIN = 3;
export const OPTS = {
  stake: { label: 'Stake (chips)', def: 3, vals: [[3, '3'], [6, '6'], [9, '9'], [15, '15'], [30, '30']] },
  ante: { label: 'Who pays the stake', def: 0, vals: [[0, 'The dealer'], [1, 'Everyone']] },
  swap: { label: 'Changing cards', def: 3, vals: [[3, 'Up to 3'], [1, 'Only 1'], [0, 'Not allowed']] },
  over: { label: 'Beat the card if you can', def: 1, vals: [[1, 'Compulsory'], [0, 'Free']] },
  lead: { label: 'Leading the briscola', def: 1, vals: [[1, 'Compulsory'], [0, 'Free']] },
  force: { label: 'After a hand with no bestia', def: 0, vals: [[0, 'Knock or pass'], [1, 'Everybody must play']] },
  cap: { label: 'Most a bestia pays', def: 0, vals: [[0, 'The whole pot'], [30, '30'], [60, '60'], [150, '150']] },
};
/** Ranks from the strongest down: ace, three, king, knight, jack, 7, 6, 5, 4, 2. */
export const ORDER = [0, 2, 9, 8, 7, 6, 5, 4, 3, 1];
export const strength = c => 10 - ORDER.indexOf(rank(c));
/** Who takes the trick [[id, card]…]: the highest briscola, else the highest of the suit led; the first of two equals. */
export function winner(trick, br) {
  let best = trick[0];
  for (const p of trick.slice(1)) if (suit(p[1]) === suit(best[1]) ? strength(p[1]) > strength(best[1]) : suit(p[1]) === br) best = p;
  return best[0];
}
/** Enough packs for three cards each, the turned one and somebody changing three. */
export const deckFor = n => pack40(Math.ceil((3 * n + 4) / 40));
const bySuit = (a, b) => suit(a) - suit(b) || strength(b) - strength(a);
export const handOf = (s, id) => open(s, s.table.st?.hands[id]) || [];
/** The positions of the cards that may be played, and why the others may not: { ok: [i…], rule }. */
export function legal(st, hand, opts) {
  const all = hand.map((c, i) => i), br = st.br, of = k => all.filter(i => suit(hand[i]) === k);
  if (!st.trick.length) {
    if (!opts.lead) return { ok: all, rule: '' };
    const ace = all.filter(i => hand[i] === br * 10);
    if (ace.length) return { ok: ace, rule: 'ace' };
    const first = !Object.keys(st.took).length, trumps = of(br);
    return !first && trumps.length ? { ok: trumps, rule: 'trump' } : { ok: all, rule: '' };
  }
  const led = suit(st.trick[0][1]), follow = of(led), wins = i => winner([...st.trick, ['', hand[i]]], br) === '';
  const must = (list, rule) => { const up = opts.over ? list.filter(wins) : []; return { ok: up.length ? up : list, rule: up.length ? 'over' : rule }; };
  if (follow.length) return must(follow, 'follow');
  const trumps = of(br);
  return trumps.length ? must(trumps, 'ruff') : { ok: all, rule: '' };
}
export function start(s) {
  const was = s.table?.st, ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN || (was && was.ph !== 'over')) return null;
  return C.change(s, t => {
    // The deal moves on: whoever spoke first last time deals now.
    const order = seating(s, was?.order.find(id => C.here(s, id))), deck = deckFor(order.length), hands = {}, dealer = order.at(-1);
    for (const id of order) hands[id] = seal(s, deck.splice(0, 3).sort(bySuit));
    const top = deck.shift(), stake = t.opts.stake, stakes = {};
    for (const id of t.opts.ante ? order : [dealer]) { stakes[id] = stake; C.add(t, id, -stake); }
    const pot = (was?.res?.carry || 0) + Object.keys(stakes).length * stake;
    const forced = t.opts.force && was?.res?.played && !was.res.bestia.length ? 1 : 0;
    const st = t.st = { ph: 'knock', r: (was?.r || 0) + 1, order, dealer, turn: order[0], hands, deck: seal(s, deck), n: deck.length, muck: seal(s, []), top, br: suit(top), pot, stakes, forced,
      in: [], out: [], swapped: {}, trick: [], last: null, took: {}, got: seal(s, {}), played: {}, res: null, fixed: 1 };
    C.note(t, 'start', st.r, dealer, pot, stake, t.opts.ante, top);
    if (forced) C.note(t, 'forced');
  });
}
export const turn = s => { const st = s.table?.st; return st && ['knock', 'play'].includes(st.ph) ? st.turn : null; };
function move(s, ph, id, fn) {
  const st = s.table?.st; if (!st || st.ph !== ph || id !== st.turn || !may(s, id)) return null;
  return C.change(s, t => { delete t.st.fixed; return fn(t, t.st); });
}
/** Knock or pass: give is null to pass, or the positions of the cards to change (none to keep them). */
export function decide(s, give, id = s.me) {
  const st0 = s.table?.st; if (st0?.ph !== 'knock') return null;
  if (give === null) { if (st0.forced) return null; }
  else if (!Array.isArray(give) || give.length > s.table.opts.swap || new Set(give).size !== give.length || !give.every(i => handOf(s, st0.turn)[i] != null)) return null;
  return move(s, 'knock', id, (t, st) => {
    const hand = open(s, st.hands[id]); let muck = open(s, st.muck), deck = open(s, st.deck);
    if (give === null) { st.out.push(id); muck.push(...hand); st.hands[id] = seal(s, []); C.note(t, 'pass', id); }
    else {
      st.in.push(id);
      if (give.length) {
        const gone = give.map(i => hand[i]), keep = hand.filter((c, i) => !give.includes(i));
        if (deck.length < give.length) { deck = [...deck, ...C.shuffle(muck)]; muck = []; } // the discards are shuffled again
        keep.push(...deck.splice(0, give.length)); muck.push(...gone); st.hands[id] = seal(s, keep.sort(bySuit)); st.swapped[id] = give.length;
      }
      C.note(t, 'knock', id, give.length);
    }
    st.muck = seal(s, muck); st.deck = seal(s, deck); st.n = deck.length;
    if (st.in.length + st.out.length < st.order.length) { st.turn = after(st.order, id); return; }
    if (st.in.length > 1) { st.ph = 'play'; st.turn = st.in[0]; return; }
    const pot = st.pot, one = st.in[0]; st.ph = 'over';
    if (one) { C.add(t, one, pot); st.res = { pot, carry: 0, won: { [one]: pot }, bestia: [], pays: {}, alone: one, played: 0 }; C.note(t, 'alone', one, pot); }
    else { st.res = { pot, carry: pot, won: {}, bestia: [], pays: {}, alone: null, played: 0 }; C.note(t, 'nobody', pot); }
  });
}
/** Plays the card at position i of the hand of whoever has the turn. */
export function play(s, i, id = s.me) {
  const st0 = s.table?.st; if (st0?.ph !== 'play' || !Number.isInteger(i) || !legal(st0, handOf(s, st0.turn), s.table.opts).ok.includes(i)) return null;
  return move(s, 'play', id, (t, st) => {
    const hand = open(s, st.hands[id]), [card] = hand.splice(i, 1); st.hands[id] = seal(s, hand); st.trick.push([id, card]);
    st.played[id] = [...(st.played[id] || []), card];
    if (st.trick.length < st.in.length) { st.turn = after(st.in, id); return; }
    const w = winner(st.trick, st.br), got = open(s, st.got), share = Math.floor(st.pot / 3);
    got[w] = [...(got[w] || []), ...st.trick.map(p => p[1])]; st.got = seal(s, got); st.took[w] = (st.took[w] || 0) + 1; C.add(t, w, share);
    st.last = { t: st.trick, w }; st.trick = []; st.turn = w; C.note(t, 'trick', w, st.br, st.last.t, share);
    if (st.in.every(p => !open(s, st.hands[p]).length)) finish(s, t, share);
  });
}
function finish(s, t, share) {
  const st = t.st; st.ph = 'over';
  const won = Object.fromEntries(Object.entries(st.took).map(([id, n]) => [id, n * share])), bestia = st.in.filter(id => !st.took[id]), pays = {};
  let carry = st.pot - 3 * share;
  for (const id of bestia) { const n = t.opts.cap ? Math.min(st.pot, t.opts.cap) : st.pot; pays[id] = n; carry += n; C.add(t, id, -n); C.note(t, 'bestia', id, n, st.played[id]); }
  st.res = { pot: st.pot, carry, won, bestia, pays, alone: null, played: 1 };
  C.note(t, 'end', carry);
}

/* ---------- for the simple player and for bots ---------- */
const subsets = (n, most) => [...Array(1 << n).keys()].map(m => [...Array(n).keys()].filter(i => m >> i & 1)).filter(l => l.length <= most);
/** Every move open to whoever has the turn: ['decide', null or positions] and ['play', position]. */
export function moves(s) {
  const id = turn(s); if (!id) return []; const st = s.table.st, hand = handOf(s, id);
  if (st.ph === 'play') return legal(st, hand, s.table.opts).ok.map(i => ['play', i]);
  return [...(st.forced ? [] : [['decide', null]]), ...subsets(hand.length, s.table.opts.swap).map(l => ['decide', l])];
}
/** Roughly how many tricks a card is good for. */
export const worth = (c, br) => (suit(c) === br ? [1, 0.9, 0.75, 0.65, 0.55, 0.45, 0.4, 0.35, 0.3, 0.3][ORDER.indexOf(rank(c))] : rank(c) === 0 ? 0.5 : rank(c) === 2 ? 0.25 : 0);
export const cost = (c, br) => (suit(c) === br ? 20 : 0) + strength(c);
export function auto(s) {
  const id = turn(s); if (!id) return null; const st = s.table.st, hand = handOf(s, id), br = st.br;
  if (st.ph === 'knock') {
    const weak = [0, 1, 2].filter(i => hand[i] != null && worth(hand[i], br) < 0.3).sort((a, b) => cost(hand[a], br) - cost(hand[b], br)).slice(0, s.table.opts.swap);
    const good = hand.reduce((n, c) => n + worth(c, br), 0);
    return decide(s, st.forced || good >= 0.75 ? weak : null, id);
  }
  const ok = legal(st, hand, s.table.opts).ok.sort((a, b) => cost(hand[a], br) - cost(hand[b], br));
  if (!st.trick.length) return play(s, ok.at(-1), id);
  const wins = ok.find(i => winner([...st.trick, [id, hand[i]]], br) === id);
  return play(s, wins ?? ok[0], id);
}
