// For the tests of the bots: tables of bots only, dice that fall the same way again, and matches between the two levels.
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {}, documentElement: {} } });
export const C = await import('../../docs/party/core.js');
const real = crypto.getRandomValues.bind(crypto), dice = Math.random;
/** Runs fn with the same chance every time. */
export function seeded(seed, fn) {
  let h = seed >>> 0 || 1; const next = () => { h = h + 0x6d2b79f5 >>> 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0; };
  crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = next(); return a; }; Math.random = () => next() / 2 ** 32;
  try { return fn(); } finally { crypto.getRandomValues = real; Math.random = dice; }
}
/** A table with one bot for each level given. Its leader has no seat in the round, so that bots play everything. */
export function table(G, levels, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts); C.join(s, 'aaaaaaaa', 'Anna', 'dev', 1); C.claim(s);
  const ids = levels.map(l => C.addBot(s, l).id); s.players.aaaaaaaa.dev = 'bot2'; C.setBot(s, 'aaaaaaaa', 2); // for start()
  s.players.aaaaaaaa.left = 1; s.me = ids[0]; s.table.host = ids[0]; return { s, ids };
}
/** Lets the bots play until the round is over; throws when they get stuck. `lead(s)` does what the leader taps between phases, if anything. */
export function round(G, bot, s, { max = 5000, lead = () => null } = {}) {
  if (!G.start(s)) throw Error('no start');
  for (let i = 0; i < max; i++) { if (s.table.st.ph === 'over') return i; if (!C.botStep(s, bot) && !lead(s)) throw Error(`stuck in ${s.table.st.ph}`); }
  throw Error('endless');
}
