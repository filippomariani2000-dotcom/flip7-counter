// Lagoon Mystery: a deduction game on a small island at Carnival. One suspect, one object and one place are hidden;
// the other cards are dealt in secret. In turn: move, ask about a suspect and an object in the place where you are,
// and the next one who holds one of the three shows it to you alone. Who names all three wins; who is wrong is out.
// Cards are 0..20: suspects 0-6, objects 7-13, places 14-20. Hands travel sealed, so any phone can tell who has nothing.
// Everybody plays in a team, usually of one. With two players the third hand is the caretaker's, a team of nobody.
import * as C from '../party/core.js';
import { seal, open, seating, may } from '../table/common.js';
export const MIN = 2, SUGGESTED = [3, 6], BOATS = 3, LANDING = 0, ALONE = 9, TEAMS = 6;
export const OPTS = {
  notes: { label: 'Notebook', def: 2, vals: [[2, 'Fills in what is certain'], [1, 'Only the cards you see'], [0, 'All by hand']] },
  walk: { label: 'Moving', def: 1, vals: [[1, 'One bridge'], [2, 'Two bridges'], [3, 'Two dice']] },
  open: { label: 'Open cards', def: 0, vals: [[0, 'None'], [1, 'The spare ones: equal hands'], [2, 'At least three: shorter game']] },
  wrong: { label: 'Wrong accusation', def: 0, vals: [[0, 'You are out'], [1, 'You miss a turn']] },
};
export const SUSPECTS = ['Zaira Falco', 'Amedeo Corvi', 'Nives Brina', 'Tullio Remigi', 'Olimpia Sale', 'Berto Squama', 'Ludo Fili'];
export const TRADES = ['acrobat', 'doctor', 'glassblower', 'boatman', 'salt merchant', 'fishmonger', 'puppeteer'];
export const THINGS = ['Poisoned fritter', 'Glass needle', 'Broken oar', 'Harpoon', 'Bell clapper', 'Firework rocket', 'Fishing net'];
export const PLACES = ['Ferry landing', 'Glassworks', 'Mask workshop', 'Bell tower', 'Fish market', 'Puppet theatre', 'Salt store'];
export const CARDS = [...SUSPECTS, ...THINGS, ...PLACES];
export const kindOf = c => Math.floor(c / 7), of = k => Array.from({ length: 7 }, (_, i) => k * 7 + i);
export const BRIDGES = [[1, 2], [2, 5], [5, 6], [6, 0], [0, 4], [4, 1], [3, 2], [3, 4], [3, 6]];
/** With dice each bridge is a path of this many steps. A pawn stands in a place (a number) or on a path: [a, b, k], k steps from a to b. */
export const STEPS = [9, 5, 5, 7, 8, 7, 8, 3, 6], DICE = 3;
export const steps = (a, b) => STEPS[BRIDGES.findIndex(e => e.includes(a) && e.includes(b))];
/** A full purse of boat tickets: with dice there is only one. */
export const purse = st => (st.walk === DICE ? 1 : BOATS);
const near = p => BRIDGES.filter(b => b.includes(p)).map(b => (b[0] === p ? b[1] : b[0]));

/* ---------- who is who ---------- */
export const teamOf = (st, id) => st.teams.findIndex(m => m.includes(id));
const around = (s, st, i) => st.teams[i].filter(id => C.here(s, id));
/** Still looking for the truth: somebody is at the table and they have not named the wrong one. */
export const hunting = (s, st, i) => !st.out.includes(i) && around(s, st, i).length > 0;
export const hand = (s, st, i) => open(s, st.hands[i]) || [];
export const truth = (s, st) => open(s, st.sol) || [];
/** The team that has to do something now: to answer, or to play its turn. */
export const acting = st => (st.ph === 'show' ? st.q.by : st.turn);
/** The player that has to do something now. Members of a team take turns. */
export function turn(s) {
  const st = s.table?.st; if (!st || st.ph === 'over') return null;
  const i = acting(st), up = around(s, st, i); if (!up.length) return st.teams[i][0] || null;
  return st.ph === 'show' ? up[0] : up[Math.floor(st.t / st.teams.length) % up.length];
}
/** With dice: the places team i can head for, { place: steps to get there }. */
export function ahead(st, i) {
  const at = st.pos[i]; if (Array.isArray(at)) { const [a, b, k] = at; return { [a]: k, [b]: steps(a, b) - k }; }
  return Object.fromEntries(near(at).map(p => [p, steps(at, p)]));
}
/** Where team i can go: on foot and by boat. With dice the boat goes instead of the roll, and after it one walks. */
export function reach(st, i) {
  const at = st.pos[i];
  if (st.walk === DICE) return st.roll ? { walk: Object.keys(ahead(st, i)).map(Number), boat: [] } : { walk: [], boat: st.boats[i] ? PLACES.map((_, p) => p).filter(p => p !== at) : [] };
  const walk = new Set(near(at)); if (st.walk === 2) for (const p of near(at)) for (const q of near(p)) walk.add(q);
  walk.delete(at);
  return { walk: [...walk], boat: st.boats[i] ? PLACES.map((_, p) => p).filter(p => p !== at && !walk.has(p)) : [] };
}

/* ---------- the round ---------- */
export function start(s) {
  const n = C.seats(s).length; if (!C.isLeader(s) || n < MIN) return null;
  return C.change(s, t => {
    const order = seating(s, t.st?.teams?.[0]?.[0] ?? null), many = n > ALONE ? TEAMS : n;
    const teams = Array.from({ length: many }, (_, i) => order.filter((_, k) => k % many === i)); if (n === 2) teams.push([]);
    const sol = [0, 1, 2].map(k => C.oneOf(of(k))), deck = C.shuffle(CARDS.map((_, c) => c).filter(c => !sol.includes(c)));
    // open cards lie on the table for everybody, and the rest divides equally
    const base = t.opts.open === 2 ? 3 : 0, spare = t.opts.open ? deck.splice(0, base + (deck.length - base) % teams.length).sort((a, b) => a - b) : [];
    const hands = teams.map((_, i) => deck.filter((_, k) => k % teams.length === i).sort((a, b) => a - b));
    // the longer hands go to those who start last
    hands.reverse();
    t.st = { ph: 'go', r: (t.st?.r || 0) + 1, t: 0, turn: 0, teams, sol: seal(s, sol), hands: hands.map(h => seal(s, h)), pos: teams.map(() => LANDING), boats: teams.map(() => purse({ walk: t.opts.walk })), roll: null,
      walk: t.opts.walk, notes: t.opts.notes, open: spare, wrong: t.opts.wrong, skip: teams.map(() => 0), out: [], asks: [], acc: [], q: null, last: 0, won: null };
    C.note(t, 'start'); t.past = [];
  }, false);
}
/** Nobody else is looking any more: the one who has the turn must name the three, without moving or asking. */
export const last = s => { const st = s.table?.st; return !!st?.last && st.teams.filter((_, i) => hunting(s, st, i)).length < 2; };
const mine = (s, ph) => { const st = s.table?.st; return st && ph.includes(st.ph) && may(s, turn(s)); };
/** Two dice, rolled once a turn. What has been rolled stays rolled. */
export function roll(s) {
  const st = s.table?.st; if (!mine(s, ['go']) || st.walk !== DICE || st.roll || last(s)) return null;
  return C.change(s, t => { t.st.roll = [1 + C.rand(6), 1 + C.rand(6)]; t.past = []; }, false);
}
export function go(s, p) {
  const st = s.table?.st; if (!mine(s, ['go']) || last(s)) return null;
  const r = reach(st, st.turn), boat = r.boat.includes(p); if (!boat && !r.walk.includes(p)) return null;
  return C.change(s, t => {
    const q = t.st, i = q.turn, from = q.pos[i];
    if (q.walk === DICE && !boat) {
      const n = q.roll[0] + q.roll[1];
      if (n < ahead(q, i)[p]) { // still on the way: no question this turn
        q.pos[i] = !Array.isArray(from) ? [from, p, n] : from[1] === p ? [from[0], p, from[2] + n] : [from[0], from[1], from[2] - n];
        q.ph = 'done'; return;
      }
    }
    q.pos[i] = p; q.ph = 'ask'; if (boat) q.boats[i]--;
    if (p === LANDING && !(boat && q.walk === DICE)) q.boats[i] = Math.min(purse(q), q.boats[i] + 1);
  });
}
/** st.q is the question on the table: { i who asks, c three cards, none teams with nothing, by who answers (-1 nobody), x the card shown, sealed }. */
function shown(s, t, c) {
  const st = t.st; st.q.x = c == null ? null : seal(s, c); st.ph = 'done';
  st.asks.push([st.q.i, ...st.q.c, st.q.by, st.q.x || 0]);
  C.note(t, 'ask', who(st, st.q.i), st.q.c, st.q.by < 0 ? 0 : who(st, st.q.by) || 1, st.q.x || 0, st.r);
  t.past = []; // what has been seen cannot be unseen
}
const who = (st, i) => st.teams[i][0] || 0;
export function ask(s, a, b) {
  const st0 = s.table?.st; if (!mine(s, ['ask']) || kindOf(a) !== 0 || kindOf(b) !== 1 || !Number.isInteger(a) || !Number.isInteger(b)) return null;
  const i = st0.turn, c = [a, b, 14 + st0.pos[i]], n = st0.teams.length, none = []; let by = -1;
  for (let k = 1; k < n && by < 0; k++) { const j = (i + k) % n; if (hand(s, st0, j).some(x => c.includes(x))) by = j; else none.push(j); }
  const auto_ = by >= 0 && !around(s, st0, by).length;
  return C.change(s, t => {
    t.st.q = { i, c, none, by, x: null }; t.st.ph = 'show';
    if (none.length) t.past = []; if (by < 0) shown(s, t, null); else if (auto_) shown(s, t, C.oneOf(choices(s, t.st)));
  }, by >= 0 && !auto_ && !none.length); // once somebody has passed, something is known: no way back
}
/** The cards the one who answers may show. */
export const choices = (s, st) => (st.q?.by >= 0 ? hand(s, st, st.q.by).filter(c => st.q.c.includes(c)) : []);
export function show(s, c) {
  const st = s.table?.st; if (!st || st.ph !== 'show' || s.table.ended || !choices(s, st).includes(c) || !(st.teams[st.q.by].includes(s.me) || C.isLeader(s))) return null;
  return C.change(s, t => shown(s, t, c), false);
}
function next(s, t) {
  const st = t.st, n = st.teams.length, left = st.teams.map((_, i) => i).filter(i => hunting(s, st, i));
  if (!left.length) { over(s, t, null); return; }
  for (;;) {
    st.turn = (st.turn + 1) % n; st.t++; if (!left.includes(st.turn)) continue;
    if (!st.skip?.[st.turn]) break;
    st.skip[st.turn] = 0; // the turn missed for a wrong accusation
  }
  st.ph = 'go'; st.q = null; st.roll = null; st.last = left.length === 1 ? 1 : 0;
}
function over(s, t, i) {
  const st = t.st; st.ph = 'over'; st.won = i; if (i != null) for (const id of st.teams[i]) C.add(t, id, 1);
  C.note(t, 'over', i == null ? 0 : who(st, i), truth(s, st)); t.past = [];
}
export const pass = s => (mine(s, ['ask', 'done']) ? C.change(s, t => next(s, t)) : null);
export function accuse(s, a, b, p) {
  const c = [a, b, p]; if (!mine(s, ['go', 'ask', 'done']) || !c.every((x, k) => Number.isInteger(x) && kindOf(x) === k)) return null;
  return C.change(s, t => {
    const st = t.st, i = st.turn, right = truth(s, st).every((x, k) => x === c[k]);
    st.acc.push([i, ...c]); C.note(t, 'accuse', who(st, i), c, right ? 1 : 0);
    if (right) over(s, t, i); else { if (st.wrong) st.skip[i] = 1; else st.out.push(i); next(s, t); }
    t.past = [];
  }, false);
}

/* ---------- what can be known ---------- */
/** What team i knows for certain: has[c][j] is 1 when team j holds card c, -1 when it does not, 0 when open.
    level 2: with the answers everybody heard; 1: only the cards seen; 0: nothing. */
export function facts(s, st, i, level = 2) {
  const n = st.teams.length, has = CARDS.map(() => Array(n).fill(0)), own = (c, j) => { has[c] = has[c].map((_, k) => (k === j ? 1 : -1)); };
  if (!level || i < 0) return has;
  for (const c of st.open || []) has[c] = has[c].map(() => -1);
  const cards = hand(s, st, i); CARDS.forEach((_, c) => { if (cards.includes(c)) own(c, i); else has[c][i] = -1; });
  for (const [a, x, y, z, by, sealed] of st.asks) if (a === i && by >= 0) own(open(s, sealed), by);
  if (level < 2) return has;
  for (const q of [...st.asks, ...(st.q && st.ph === 'show' ? [[st.q.i, ...st.q.c, st.q.by]] : [])]) for (let k = 1; k < n; k++) {
    const j = (q[0] + k) % n; if (j === q[4]) break;
    for (const c of q.slice(1, 4)) if (has[c][j] === 0) has[c][j] = -1;
  }
  return has;
}
/** The hidden card of kind k, if `has` leaves no doubt: nobody holds it, or all the others are held. Else null. `shut`: the open cards. */
export function found(has, k, shut = []) {
  const list = of(k).filter(c => !shut.includes(c)), no = list.find(c => has[c].every(v => v === -1)); if (no != null) return no;
  const open_ = list.filter(c => !has[c].includes(1)); return open_.length === 1 ? open_[0] : null;
}

/* ---------- a sensible move ---------- */
export function auto(s) {
  const st = s.table?.st; if (!st || st.ph === 'over') return null;
  if (st.ph === 'show') return show(s, C.oneOf(choices(s, st)));
  const i = st.turn; if (!hunting(s, st, i)) return C.isLeader(s) ? C.change(s, t => next(s, t), false) : null;
  const has = facts(s, st, i), sure = [0, 1, 2].map(k => found(has, k, st.open)), maybe = k => (sure[k] != null ? [sure[k]] : of(k).filter(c => !has[c].includes(1) && !st.open?.includes(c)));
  if (sure.every(c => c != null) || (last(s) && st.ph !== 'done')) return accuse(s, ...[0, 1, 2].map(k => C.oneOf(maybe(k))));
  if (st.ph === 'done') return pass(s);
  if (st.ph === 'go') {
    if (st.walk === DICE) {
      const good = p => maybe(2).includes(14 + p), boat = reach(st, i).boat.filter(good);
      if (!st.roll) return boat.length && !C.rand(3) ? go(s, C.oneOf(boat)) : roll(s);
      const n = st.roll[0] + st.roll[1], way = ahead(st, i), all = Object.keys(way).map(Number), in_ = all.filter(p => way[p] <= n);
      return go(s, C.oneOf([in_.filter(good), in_, all.filter(good), all].find(l => l.length)));
    }
    const r = reach(st, i), good = l => l.filter(p => maybe(2).includes(14 + p)), list = [good(r.walk), good(r.boat), r.walk].find(l => l.length);
    return go(s, C.oneOf(list));
  }
  return ask(s, C.oneOf(maybe(0)), C.oneOf(maybe(1)));
}
