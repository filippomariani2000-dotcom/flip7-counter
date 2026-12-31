// The points of a hand of Flip 7, for the counter and for the game with virtual cards.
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
