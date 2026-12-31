// Cards drawn as HTML for the flat screens, and as pictures for the 3D room.
import { RANKS, SUITS, paint as paintCard, SIGNS } from '../shared/french.js';
import { tr } from '../shared/lang.js';
export { SIGNS, SUITS };
const red = c => [1, 2].includes(c & 3);
export const suit = h => `<span class="suit ${h === 1 || h === 2 ? 'red' : ''}">${SUITS[h]}\uFE0E</span>`;
export const face = (c, cls = '') => (c == null ? `<span class="pc back ${cls}" aria-label="Hidden card"></span>` : `<span class="pc ${red(c) ? 'red' : ''} ${cls}">${RANKS[c >> 2]}<span>${SUITS[c & 3]}\uFE0E</span></span>`);
export const cardName = c => `${RANKS[c >> 2]}${SUITS[c & 3]}`;
/** A big card with a secret on it: tap to turn it. `inner` is only put in the page while it is face up. */
export const secretCard = (open, inner, hint) => `<button type="button" class="secret ${open ? 'open' : ''}" data-do="peek">${open ? inner : `<b>?</b><span>${hint}</span>`}</button>`;
/** For the room: a number is a playing card, null the back, text like "🐺|Werewolf|#6b3fa0" a drawn card. */
export function paint(c) {
  if (typeof c !== 'string') return paintCard(c);
  const [icon, words, color] = c.split('|'), e = document.createElement('canvas'); e.width = 400; e.height = 560; const x = e.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 560); x.fillStyle = color || '#102a3a'; x.beginPath(); x.roundRect(22, 22, 356, 516, 26); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (icon) { x.font = '150px system-ui,sans-serif'; x.fillText(icon, 200, 150); }
  const parts = tr(words).split(' '), lines = []; for (const w of parts) { if (lines.length && (lines.at(-1) + ' ' + w).length < 9) lines[lines.length - 1] += ' ' + w; else lines.push(w); }
  let size = 116; do { x.font = `900 ${size}px Nunito,system-ui,sans-serif`; size -= 4; } while (size > 24 && lines.some(l => x.measureText(l).width > 320));
  lines.forEach((l, i) => x.fillText(l, 200, (icon ? 310 : 230) + (i - (lines.length - 1) / 2) * (size + 8))); return e;
}
