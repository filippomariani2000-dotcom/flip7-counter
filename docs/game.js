// Pure Flip 7 rules and state. No DOM, no network: tested in test/game.test.mjs.
export const NUMBERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const MODS = ['+2', '+4', '+6', '+8', '+10', 'x2'];
export const MAX_ROUND = 171; // (12+11+10+9+8+7+6) x2 + 30 + 15
export const TARGET = 200;

export const emptyEntry = () => ({ c: [], m: [], s: 'play', sc: 0, o: null });
export const isFlip7 = e => !!e && e.o == null && e.c.length >= 7;

/** Points for one player's round. e.o is a total typed by hand and wins over cards. */
export function score(e) {
  if (!e) return 0;
  if (e.o != null) return e.o;
  if (e.s === 'bust') return 0;
  let n = e.c.reduce((a, b) => a + b, 0);
  if (e.m.includes('x2')) n *= 2;               // x2 doubles number cards only
  for (const m of e.m) if (m !== 'x2') n += +m; // then the + cards
  return n + (isFlip7(e) ? 15 : 0);             // the bonus is never doubled
}

export function breakdown(e) {
  if (!e || e.o != null || (!e.c.length && !e.m.length)) return '';
  const nums = e.c.join('+') || '0', x2 = e.m.includes('x2');
  let t = x2 ? (e.c.length > 1 ? `(${nums})×2` : `${nums}×2`) : nums;
  for (const m of e.m) if (m !== 'x2') t += ` ${m}`;
  return t + (isFlip7(e) ? ' +15 Flip 7' : '');
}

// game = { mode:'solo'|'live', code, me, room:{rev,by,g,round,target}, players:{id:player} }
// player = { id, rev, by, g, name, at, del, rounds:{1:entry} }
export const roundsOf = (game, p) => (p.g === game.room.g ? p.rounds : {});
export const entryOf = (game, p, r = game.room.round) => roundsOf(game, p)[r] || null;
export const seats = game => Object.values(game.players).filter(p => !p.del)
  .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

/** Points banked before the current round. */
export function saved(game, p) {
  let t = 0;
  for (const [r, e] of Object.entries(roundsOf(game, p))) if (+r < game.room.round) t += score(e);
  return t;
}
export const live = (game, p) => score(entryOf(game, p));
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
export const cleanName = v => str(v, 14);

function cleanEntry(e) {
  if (!e || typeof e !== 'object') return emptyEntry();
  const c = Array.isArray(e.c) ? [...new Set(e.c)].filter(n => NUMBERS.includes(n)).slice(0, 7) : [];
  const m = Array.isArray(e.m) ? MODS.filter(x => e.m.includes(x)) : [];
  return { c, m, s: ['stop', 'bust'].includes(e.s) ? e.s : 'play', sc: e.sc ? 1 : 0, o: int(e.o, 0, MAX_ROUND, null) };
}
export function cleanDoc(d) {
  if (!d || typeof d !== 'object') return null;
  const rev = int(d.rev, 1, 1e9, 0), by = str(d.by, 12), g = int(d.g, 1, 1e6, 0);
  if (!rev || !by || !g) return null;
  if (d.id === 'room') return { id: 'room', rev, by, g, round: int(d.round, 1, 500, 1), target: int(d.target, 20, 2000, TARGET) };
  if (!/^[a-z0-9]{8}$/.test(d.id || '')) return null;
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
export const cleanCode = v => [...String(v || '').toUpperCase()].filter(c => ABC.includes(c)).join('').slice(0, CODE_LEN);

/** Columns that make n tiles as large and evenly shaped as possible in w x h. */
export function bestGrid(n, w, h) {
  let best = [1, -1];
  for (let c = 1; c <= n; c++) {
    const rows = Math.ceil(n / c), size = Math.min(w / c / 1.25, h / rows);
    if (size > best[1] + .01) best = [c, size];
  }
  return best[0];
}
