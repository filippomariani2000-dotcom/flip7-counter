import { cleanGo } from './hop.js';
// Pure Flip 7 rules and state. No DOM, no network: tested in test/game.test.mjs.
// Version of the game, chosen when a game starts and stored as room.v.
export const ORIGINAL = 0, VENGEANCE = 1, BRUTAL = 2;
const upTo = n => Array.from({ length: n + 1 }, (_, i) => i);
const NUMBERS = [upTo(12), upTo(13), upTo(13)];
const MODS = [['+2', '+4', '+6', '+8', '+10', 'x2'], ['-2', '-4', '-6', '-8', '-10', '/2'], ['-2', '-4', '-6', '-8', '-10', '/2']];
export const deck = v => ({ numbers: NUMBERS[v], mods: MODS[v] });
/** Lowest and highest possible score in one round. */
export const LIMITS = [
  [0, 171],   // (12+11+10+9+8+7+6) x2 + 30 + 15
  [0, 91],    // 13+13+12+11+10+9+8 + 15
  [-45, 91],  // bust with every minus card, and hit by someone's Flip 7
];
export const TARGET = 200;

// c: number cards, m: modifiers, s: play|stop|bust, sc: second chance,
// o: total typed by hand, hit: in Brutal Mode, who loses 15 to this player's Flip 7
export const emptyEntry = () => ({ c: [], m: [], s: 'play', sc: 0, o: null, hit: null });
export const isFlip7 = e => !!e && e.o == null && e.c.length >= 7;

/** Points of one hand. e.o is a total typed by hand and wins over cards. */
export function score(e, v = ORIGINAL) {
  if (!e) return 0;
  if (e.o != null) return e.o;
  const bust = e.s === 'bust', f7 = isFlip7(e);
  if (bust && v !== BRUTAL) return 0;
  if (v !== ORIGINAL && !bust && e.c.includes(0) && !f7) return 0; // The Zero
  let n = bust ? 0 : e.c.reduce((a, b) => a + b, 0);
  if (e.m.includes('x2')) n *= 2;                                  // x2 and /2 touch number cards only
  if (e.m.includes('/2')) n = Math.floor(n / 2);
  for (const m of e.m) if (m !== 'x2' && m !== '/2') n += +m;      // then the + or - cards
  if (v !== BRUTAL) n = Math.max(0, n);
  return n + (f7 && !e.hit ? 15 : 0);                              // the bonus comes last
}

export function breakdown(e, v = ORIGINAL) {
  if (!e || e.o != null || (!e.c.length && !e.m.length)) return '';
  const f7 = isFlip7(e);
  if (e.s === 'bust') return ['Bust', ...(v === BRUTAL ? e.m.filter(m => m !== '/2').map(m => m.replace('-', '−')) : [])].join(' ');
  if (v !== ORIGINAL && e.c.includes(0) && !f7) return 'The Zero: no points unless you Flip 7';
  const nums = e.c.join('+') || '0', half = e.m.includes('/2'), op = e.m.includes('x2') ? '×2' : half ? '÷2' : '';
  let t = op ? (e.c.length > 1 ? `(${nums})${op}` : nums + op) : nums;
  for (const m of e.m) if (m !== 'x2' && m !== '/2') t += ' ' + m.replace('-', '−');
  return t + (f7 && !e.hit ? ' +15 Flip 7' : '');
}

// game = { mode:'solo'|'live', code, me, room:{rev,by,g,round,target,v}, players:{id:player} }
// player = { id, rev, by, g, name, at, del, rounds:{1:entry} }
export const roundsOf = (game, p) => (p.g === game.room.g ? p.rounds : {});
export const entryOf = (game, p, r = game.room.round) => roundsOf(game, p)[r] || null;
export const seats = game => Object.values(game.players).filter(p => !p.del)
  .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

export const version = game => game?.room.v || ORIGINAL; // games saved before Vengeance have no v

/** One player's points in a round, including 15 lost to somebody else's Flip 7 in Brutal Mode. */
export function points(game, p, r = game.room.round) {
  const v = version(game), e = entryOf(game, p, r);
  let n = score(e, v);
  if (v === BRUTAL && e?.o == null)
    for (const q of seats(game)) { const f = entryOf(game, q, r); if (q !== p && isFlip7(f) && f.hit === p.id) n -= 15; }
  return n;
}
/** Points banked before the current round. */
export function saved(game, p) {
  let t = 0;
  for (let r = 1; r < game.room.round; r++) t += points(game, p, r);
  return t;
}
export const live = (game, p) => points(game, p);
export const total = (game, p) => saved(game, p) + live(game, p);

export function flipper(game) { return seats(game).find(p => isFlip7(entryOf(game, p))) || null; }
export const isDone = e => !!e && (e.o != null || e.s !== 'play' || isFlip7(e));

export function roundOver(game) {
  const ps = seats(game);
  if (!ps.length) return false;
  if (game.mode === 'solo') return ps.every(p => entryOf(game, p)?.o != null);
  return !!flipper(game) || ps.every(p => isDone(entryOf(game, p)));
}

/** The winner once a round is complete: first past the target, ties play on. */
export function winner(game) {
  const between = game.mode === 'solo' && game.room.round > 1
    && seats(game).every(p => !entryOf(game, p));
  if (!between && !roundOver(game)) return null;
  const s = seats(game).map(p => [total(game, p), p]).sort((a, b) => b[0] - a[0]);
  if (!s.length || s[0][0] < game.room.target) return null;
  return s[1] && s[1][0] === s[0][0] ? null : s[0][1];
}

/** Last writer wins; ties break on writer id so that every phone agrees. */
export const newer = (a, b) => !b || a.rev > b.rev || (a.rev === b.rev && a.by > b.by);

// Anything from the network is rebuilt field by field.
const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const ID = /^[a-z0-9]{8}$/;
export const cleanName = v => str(v, 14);

function cleanEntry(e) {
  if (!e || typeof e !== 'object') return emptyEntry();
  const c = Array.isArray(e.c) ? e.c.filter((n, i) => NUMBERS[1].includes(n) && (e.c.indexOf(n) === i || (n === 13 && e.c.indexOf(13, e.c.indexOf(13) + 1) === i))).slice(0, 7) : [];
  const m = Array.isArray(e.m) ? [...MODS[0], ...MODS[1]].filter(x => e.m.includes(x)) : [];
  return { c, m, s: ['stop', 'bust'].includes(e.s) ? e.s : 'play', sc: e.sc ? 1 : 0, o: int(e.o, LIMITS[2][0], LIMITS[0][1], null), hit: ID.test(e.hit || '') ? e.hit : null };
}
export function cleanDoc(d) {
  if (!d || typeof d !== 'object') return null;
  const rev = int(d.rev, 1, 1e9, 0), by = str(d.by, 12), g = int(d.g, 1, 1e6, 0);
  if (!rev || !by || !g) return null;
  if (d.id === 'room') return { id: 'room', rev, by, g, round: int(d.round, 1, 500, 1), target: int(d.target, 20, 2000, TARGET), v: int(d.v, 0, 2, ORIGINAL), ...(cleanGo(d.go) && { go: cleanGo(d.go) }) };
  if (!ID.test(d.id || '')) return null;
  const rounds = {};
  if (d.rounds && typeof d.rounds === 'object')
    for (const [r, e] of Object.entries(d.rounds).slice(0, 500)) if (/^[1-9]\d{0,2}$/.test(r)) rounds[r] = cleanEntry(e);
  return { id: d.id, rev, by, g, name: cleanName(d.name) || 'Player', at: int(d.at, 0, 1e14, 0), del: d.del ? 1 : 0, rounds };
}

// No 0/O, 1/I/L: easy to read out across a table.
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LEN = 6;
export function newCode() {
  let s = '';
  while (s.length < CODE_LEN) for (const b of crypto.getRandomValues(new Uint8Array(12)))
    if (b < 248 && s.length < CODE_LEN) s += ABC[b % 31];
  return s;
}
// The other games also use L in their codes, and a table that moves here keeps its code.
export const cleanCode = v => [...String(v || '').toUpperCase()].filter(c => c === 'L' || ABC.includes(c)).join('').slice(0, CODE_LEN);

/** Columns that make n tiles as large and evenly shaped as possible in w x h. */
export function bestGrid(n, w, h) {
  let best = [1, -1];
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), size = Math.min(w / c / 1.25, h / rows);
    if (size > best[1] + .01) best = [c, size];
  }
  return best[0];
}
