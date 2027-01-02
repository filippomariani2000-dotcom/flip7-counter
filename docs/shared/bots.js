// Bots at the table. The leader's phone plays for them; for the others they are players like any other. No DOM.
// A bot is an ordinary player document whose `dev` is 'bot1' (easy) or 'bot2' (normal), so older phones understand it too.
// How a bot plays is in the game's own bot.js; its about.js says `bots: 2` (two levels), 1 (one level, where skill means nothing) or nothing.
export const level = p => (p?.dev === 'bot1' ? 1 : p?.dev === 'bot2' ? 2 : 0);
export const LEVELS = ['', 'easy bot', 'normal bot'];
const FACE = '🤖 ', NAMES = ['Bip', 'Pixel', 'Otto', 'Zeta', 'Turbo', 'Molla', 'Pepe', 'Dado', 'Nuvola', 'Tappo', 'Rocco', 'Lampo', 'Gigi', 'Vite', 'Tuono', 'Briciola', 'Fischio', 'Bullone', 'Zucca', 'Sasso'];
/** A name nobody at the table has. */
export function freeName(taken) {
  for (let k = 1; ; k++) { const free = NAMES.map(n => FACE + n + (k > 1 ? ` ${k}` : '')).filter(n => !taken.includes(n)); if (free.length) return free[Math.floor(Math.random() * free.length)]; }
}
/* When the table moves to another game its bots come along: a note on the leader's phone. */
export const carry = (code, ps) => { try { localStorage.setItem('hop.bots', JSON.stringify({ code, list: ps.filter(level).map(p => [p.name, level(p), p.look || null]) })); } catch {} };
export function carried(code) { try { const b = JSON.parse(localStorage.getItem('hop.bots')); return b?.code === code && Array.isArray(b.list) ? b.list : []; } catch { return []; } }
/** When to play: waits a little after every change, so that everybody can follow. Call it all the time; true means now. */
export function pace(wait = 1300) {
  let seen = null, at = 0;
  return key => { const t = Date.now(); if (key !== seen) { seen = key; at = t + wait * (0.75 + Math.random() * 0.5); return false; } if (t < at) return false; at = t + 350; return true; };
}
/** The sheet of the leader. `many`: how many levels; `note`: what these bots can't do. Actions: addbot <level>, botlevel <id>, dropbot <id>. */
export const sheetHtml = (ps, { btn, esc, many, note }) => `<p class="note">${note || 'They fill empty seats, so you can also play alone. They only know what a player in their seat can see.'}</p>
  ${ps.filter(level).map(p => `<div class="seat"><span>${esc(p.name)}</span>${many > 1 ? `<button type="button" data-do="botlevel" data-arg="${p.id}">${level(p) === 1 ? 'Easy' : 'Normal'}</button>` : ''}<button type="button" data-do="dropbot" data-arg="${p.id}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join('')}
  ${many > 1 ? `<div class="two">${btn('addbot', 'Add an easy bot', 'soft', 1)}${btn('addbot', 'Add a normal bot', 'soft', 2)}</div>` : btn('addbot', 'Add a bot', 'soft', 2)}
  <p class="note">A bot that comes in during a round plays from the next one.</p>${btn('close', 'Done')}`;
