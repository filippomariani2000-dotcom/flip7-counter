// Moving the whole table from one game to another without scanning again: every game keeps the
// same table code, the leader leaves a note saying where to go, and each phone follows on a tap.
export const NAMES = { flip7: 'Flip 7 counter', flip: 'Flip 7, virtual cards', chips: 'Poker chips', poker: 'Poker',
  bus: 'Ride the Bus', horses: 'Horse race', likely: 'Most likely to', impostor: 'Impostor', werewolf: 'Werewolf', forehead: 'Word on your forehead',
  scopa: 'Scopa', briscola: 'Briscola', scala: 'Scala 40', ruba: 'Rubamazzetto', battleship: 'Battleship', dice: "Liar's dice", memory: 'Memory' };
export const cleanGo = g => (g && Object.hasOwn(NAMES, g.to) && Number.isSafeInteger(g.n) && g.n > 0 ? { to: g.to, n: g.n } : null);
const get = k => { try { return JSON.parse(localStorage.getItem('hop.' + k)); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem('hop.' + k, JSON.stringify(v)); } catch {} };
/** True for a move this phone has not made yet. */
export const isNew = (code, go, here) => !!go && go.to !== here && go.n > (get('n.' + code) || 0);
export function goTo(to, code, name, lead, n) {
  set('n.' + code, n); set('in', { to, code, name, lead, n, t: Date.now() });
  location.assign(new URL(to === 'flip7' ? 'index.html' : `${to}/index.html`, new URL('.', import.meta.url)).href + '#' + code);
}
/** What this phone was doing when it landed here, once. */
export function arrival(here, code) {
  const a = get('in');
  if (!a || a.to !== here || a.code !== code || Date.now() - a.t > 6e5) return null;
  try { localStorage.removeItem('hop.in'); } catch {}
  return a;
}
