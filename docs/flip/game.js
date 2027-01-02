// Flip 7 with the cards on the phones: the original, With a Vengeance, and its Brutal Mode. No DOM.
// The rules follow the official rulebooks and FAQs of both games; points are counted by the score counter (../game.js).
// A card is a short code: '0'..'13' numbers, U7 Unlucky 7, L13 Lucky 13, P2..P10 and X2 plus cards,
// M2..M10 and H2 minus cards, FZ freeze, F3 F4 flip three or four, SC second chance, J1 just one more, SW swap, ST steal, DI discard.
import * as C from '../party/core.js';
import { score, BRUTAL } from '../shared/flip7.js';
/** The rulebook: a second deck above 18 players. about.js tells the players. */
export const packsFor = n => Math.max(1, Math.ceil(n / 18));
export const MIN = 2;
export const OPTS = {
  v: { label: 'Version', def: 0, vals: [[0, 'Original Flip 7'], [1, 'With a Vengeance'], [2, 'Vengeance, Brutal Mode']] },
  goal: { label: 'The game ends at', def: 200, vals: [[200, '200 points (official)'], [100, '100 points (short game)']] },
};
const times = (n, c) => Array(n).fill(String(c));
/** A full pack: 94 cards for the original, 108 for Vengeance. */
export function packOf(v) {
  const out = ['0'];
  if (!v) { for (let n = 1; n <= 12; n++) out.push(...times(n, n)); return [...out, 'P2', 'P4', 'P6', 'P8', 'P10', 'X2', ...['FZ', 'F3', 'SC'].flatMap(c => times(3, c))]; }
  for (let n = 1; n <= 13; n++) out.push(...times(n === 7 || n === 13 ? n - 1 : n, n));
  return [...out, 'U7', 'L13', 'M2', 'M4', 'M6', 'M8', 'M10', 'H2', ...['J1', 'SW', 'ST', 'DI', 'F4'].flatMap(c => times(2, c))];
}
const isNum = c => /^(\d+|U7|L13)$/.test(c), isMod = c => /^([PM]\d+|X2|H2)$/.test(c);
export const value = c => +c.replace(/^\D/, '');
export const numbers = hand => hand.filter(isNum);
/** Two cards with the same number. Whoever holds the Lucky 13 may have one more 13. */
export const over = hand => { const v = numbers(hand).map(value); return v.some((n, i) => v.indexOf(n) !== i && !(n === 13 && hand.includes('L13') && v.filter(x => x === 13).length === 2)); };

/* ---------- reading the table ---------- */
// is: in (still playing), stay, ice (frozen), bust, out (left before having a card)
const safe_ = (st, id) => ['in', 'stay', 'ice'].includes(st.is[id]);
const MOD = { P: '+', M: '-', X: 'x', H: '/' };
/** The points of a hand as it is now. */
export function points(st, id) {
  const h = st.hands[id]; if (!h || st.is[id] === 'out') return 0;
  const bust = st.is[id] === 'bust', e = { c: bust ? [] : numbers(h).map(value), m: h.filter(isMod).map(c => MOD[c[0]] + c.slice(1)), s: bust ? 'bust' : 'stop', o: null, hit: st.flip === id ? st.hit : null };
  return score(e, st.v) - (st.hit === id ? 15 : 0);
}
/** Who has to do something, and what: turn (card or stay), flip (turn the next card), use, take or bonus (choose). */
export function waiting(st) {
  if (st?.ph !== 'play') return null;
  const q = st.q[0]; return q ? { ...q, key: `${st.n}.${q.k}.${q.id}.${q.c || ''}.${q.n ?? ''}.${st.deck.length}` } : { k: 'turn', id: st.turn, key: `${st.n}.t.${st.turn}.${st.deck.length}` };
}
export const canStay = (st, id) => st.hands[id]?.length > 0 && !(st.v && st.hands[id].includes('0'));
/** Every card on the table that may be moved, as 'player.card'. */
export const loose = (st, but) => st.order.filter(id => safe_(st, id) && id !== but).flatMap(id => st.hands[id].map(c => `${id}.${c}`));
/** What may be chosen: players, or cards as 'player.card'. A swap needs two of them, from different players. */
export function options(st, q) {
  const active = st.order.filter(id => st.is[id] === 'in'), standing = st.order.filter(id => safe_(st, id));
  if (q.k === 'bonus') return st.order.filter(id => st.is[id] !== 'out');
  if (q.k === 'take') return loose(st, q.id);
  if (q.c === 'SC') return active.filter(id => id !== q.id && !st.hands[id].includes('SC'));
  if (q.c === 'FZ' || q.c === 'F3') return active;
  if (q.c === 'DI') return loose(st);
  if (q.c === 'ST') return standing.filter(id => loose(st, id).length);
  if (q.c === 'SW') { const all = loose(st); return new Set(all.map(owner)).size < 2 ? [] : all.length === 2 ? [all.join(' ')] : all; }
  return isMod(q.c) && st.v === BRUTAL ? st.order.filter(id => st.is[id] !== 'out') : standing;
}
const owner = p => p.split('.')[0];
export function valid(st, q, pick) {
  if (q.c !== 'SW') return options(st, q).includes(pick);
  const [a, b, more] = String(pick).split(' '), all = loose(st); return !more && !!b && all.includes(a) && all.includes(b) && owner(a) !== owner(b);
}

/* ---------- what happens on the table ---------- */
function tell(t, ...e) { t.st.ev.push(e); C.note(t, ...e); }
function draw(t) {
  const st = t.st;
  if (!st.deck.length) { // cards in front of the players stay where they are
    st.deck = C.shuffle(st.trash.length ? st.trash : packOf(st.v)); st.trash = []; tell(t, 'shuffle');
  }
  return st.deck.pop();
}
const pull = (hand, c) => hand.splice(hand.indexOf(c), 1)[0];
/** A number card has just arrived in a hand, from the pack or from another player. */
function arrived(t, id, c, turning) {
  const st = t.st, h = st.hands[id]; if (st.is[id] === 'bust') return;
  if (c === 'U7') { // everything else goes, so it can never bust
    const i = h.indexOf('U7'), gone = h.filter((_, j) => j !== i); st.trash.push(...gone); st.hands[id] = ['U7'];
    if (turning) { const m = turning.held.filter(isMod); st.trash.push(...m); gone.push(...m); turning.held = turning.held.filter(x => !isMod(x)); }
    tell(t, 'wipe', id, '', gone.join(' '));
  } else if (over(h)) {
    if (h.includes('SC')) { st.trash.push(pull(h, 'SC'), h.splice(h.lastIndexOf(c), 1)[0]); tell(t, 'saved', id, c); } else { st.is[id] = 'bust'; tell(t, 'bust', id, c, h.join(' ')); }
  } else if (numbers(h).length >= 7 && !st.flip) {
    st.flip = id; for (const q of st.q) st.trash.push(...(q.k === 'use' ? [q.c] : q.held || []));
    st.deal = []; st.q = st.v === BRUTAL ? [{ k: 'bonus', id }] : []; tell(t, 'flip7', id, '', h.join(' '));
  }
}
/** A card from the pack. While three or four are being turned, action cards wait in `turning` until the end. */
function give(t, id, c, turning) {
  const st = t.st, h = st.hands[id]; st.last = { id, c };
  if (turning === 'deal' && isNum(c)) st.ev.push(['card', id, c]); else tell(t, 'card', id, c);
  const wait = turning?.held && turning.of > 1 ? turning : null;
  if (isNum(c)) { h.push(c); arrived(t, id, c, wait); } else if ((isMod(c) && !st.v) || (c === 'SC' && !h.includes('SC'))) h.push(c);
  else if (wait && c !== 'SC') wait.held.push(c); else st.q.unshift({ k: 'use', id, c });
}
function apply(t, pick) {
  const st = t.st, { k, id, c } = st.q.shift(); tell(t, k, id, c || '', pick, ...(c === 'FZ' ? [points(st, pick)] : []));
  if (k === 'bonus') { st.hit = pick === id ? null : pick; return; }
  if (k === 'take') { const [from, x] = pick.split('.'); st.hands[id].push(pull(st.hands[from], x)); if (isNum(x)) arrived(t, id, x); return; }
  if (c === 'SC' || isMod(c)) { st.hands[pick].push(c); return; }
  st.trash.push(c);
  if (c === 'FZ') st.is[pick] = 'ice';
  else if (c === 'F3' || c === 'F4' || c === 'J1') { const n = c === 'J1' ? 1 : +c[1]; st.q.unshift({ k: 'flip', id: pick, c, n, of: n, held: [] }); }
  else if (c === 'ST') st.q.unshift({ k: 'take', id: pick, c });
  else if (c === 'DI') { const [from, x] = pick.split('.'); st.trash.push(pull(st.hands[from], x)); }
  else { // swap: both cards change place first, then each player sees what it does
    const [[a, x], [b, y]] = pick.split(' ').map(p => p.split('.')), A = st.hands[a], B = st.hands[b];
    A[A.indexOf(x)] = y; B[B.indexOf(y)] = x;
    if (isNum(y)) arrived(t, a, y); if (isNum(x)) arrived(t, b, x);
  }
}
/** Goes on by itself until somebody has to decide something. */
function run(t) {
  const st = t.st;
  for (;;) {
    const q = st.q[0];
    if (q?.k === 'bonus') return;
    if (st.flip) return finish(t);
    if (q?.k === 'flip') {
      if (st.is[q.id] === 'bust') { st.trash.push(...q.held); st.q.shift(); continue; }
      if (q.n > 0) return;
      st.q.shift(); if (q.c === 'J1' && st.is[q.id] === 'in') st.is[q.id] = 'stay';
      st.q.unshift(...q.held.map(c => ({ k: 'use', id: q.id, c }))); continue;
    }
    if (q) {
      const o = options(st, q);
      if (!o.length) { st.q.shift(); if (q.c !== 'ST' || q.k !== 'take') st.trash.push(q.c); tell(t, 'void', q.id, q.c); } else if (o.length === 1) apply(t, o[0]); else return;
      continue;
    }
    if (st.deal.length) { const id = st.deal.shift(); if (st.is[id] === 'in') give(t, id, draw(t), 'deal'); continue; }
    if (st.next || st.is[st.turn] !== 'in') { st.next = 0; const i = st.order.indexOf(st.turn); st.turn = [...st.order.slice(i + 1), ...st.order.slice(0, i + 1)].find(id => st.is[id] === 'in') || null; if (!st.turn) return finish(t); }
    return;
  }
}
function finish(t) {
  const st = t.st, all = {}; st.ph = 'over'; st.turn = null;
  for (const id of st.order) {
    const n = points(st, id), h = (st.hist[id] ||= []); while (h.length < st.n - 1) h.push(null);
    h.push(n); C.add(t, id, n); all[id] = `${n} ${st.is[id]} ${st.hands[id].join(' ')}`;
  }
  C.note(t, 'end', st.n, all, st.v, st.flip || '', st.hit || ''); // what the record needs to redo the sum
  // The game ends when somebody is past the goal; a tie at the top plays on.
  const top = Object.keys(st.hist).map(id => [t.score[id] || 0, id]).sort((a, b) => b[0] - a[0]);
  if (top[0][0] >= t.opts.goal && top[1]?.[0] !== top[0][0]) st.win = top[0][1];
}

/* ---------- what players can do ---------- */
export function start(s) {
  const old = s.table?.st, ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN || old && (old.ph !== 'over' || old.win)) return null;
  return C.change(s, t => {
    const v = t.opts.v, packs = packsFor(ids.length), same = old?.v === v && old.packs === packs;
    // The deal passes to the left; the player after the dealer is first.
    const was = old ? old.order.indexOf(old.dealer) : 0, dealer = old ? [...old.order.slice(was + 1), ...old.order.slice(0, was + 1)].find(id => ids.includes(id)) || ids[0] : C.oneOf(ids), i = ids.indexOf(dealer), order = [...ids.slice(i + 1), ...ids.slice(0, i + 1)];
    t.st = { ph: 'play', n: (old?.n || 0) + 1, v, packs, dealer, order, hands: Object.fromEntries(ids.map(id => [id, []])), is: Object.fromEntries(ids.map(id => [id, 'in'])), deal: [...order], q: [], turn: null, next: 1, flip: null, hit: null, win: null, last: null, ev: [],
      deck: same ? [...old.deck] : C.shuffle(Array.from({ length: packs }, () => packOf(v)).flat()), trash: same ? [...old.trash, ...Object.values(old.hands).flat()] : [], hist: structuredClone(old?.hist || {}) };
    C.note(t, 'start', t.st.n, dealer); run(t);
  });
}
const mine = (s, kinds) => { const w = waiting(s.table?.st); return !!w && kinds.includes(w.k) && (w.id === s.me || C.isLeader(s)); };
function act(s, fn, undoable = true) {
  return C.change(s, t => {
    t.st.ev = []; fn(t, t.st); run(t);
  }, undoable);
}
export const hit = s => (mine(s, ['turn']) ? act(s, (t, st) => { st.next = 1; give(t, st.turn, draw(t)); }) : null);
export const stay = s => (mine(s, ['turn']) && canStay(s.table.st, s.table.st.turn) ? act(s, (t, st) => { st.next = 1; st.is[st.turn] = 'stay'; tell(t, 'stay', st.turn, points(st, st.turn), st.hands[st.turn].join(' ')); }) : null);
export const flip = s => (mine(s, ['flip']) ? act(s, (t, st) => { const q = st.q[0]; q.n--; give(t, q.id, draw(t), q); }) : null);
export const use = (s, pick) => (mine(s, ['use', 'take', 'bonus']) && valid(s.table.st, s.table.st.q[0], pick) ? act(s, t => apply(t, pick)) : null);
/** Somebody has left while the table waits for them: they stay with what they have, and their open choices are dropped. */
export function drop(s) {
  const w = waiting(s.table?.st); if (!w || !C.isLeader(s) || C.here(s, w.id)) return null;
  return act(s, (t, st) => {
    if (st.is[w.id] === 'in') st.is[w.id] = st.hands[w.id].length ? 'stay' : 'out';
    const q = st.q[0]; if (q?.k === 'bonus') { st.q.shift(); return; }
    if (q) { st.trash.push(...(q.k === 'use' ? [q.c] : q.held || [])); st.q.shift(); }
  }, false);
}
