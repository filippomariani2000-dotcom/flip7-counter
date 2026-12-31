// The cards of virtual Flip 7, our own drawing: as HTML for the flat screens and as pictures for the 3D room.
import { tr } from '../shared/lang.js';
import { value } from './game.js';
const HUES = ['#d8cfe6', '#ffd23f', '#ff9a4d', '#ff7f9f', '#6fc3ff', '#5fd3a5', '#c39bff', '#ff8468', '#a9dc62', '#ffb35c', '#ff9fcb', '#66d0dc', '#b8b0ff', '#ff6f61'], INK = '#27163f', PAPER = '#fff8e6';
// what is written big, and the name underneath
const ACTIONS = { FZ: ['❄', 'Freeze', '#bfe6ff'], F3: ['3×', 'Flip Three', '#ffe16b'], F4: ['4×', 'Flip Four', '#ffb0a0'], SC: ['♥', 'Second Chance', '#ffc0cb'], J1: ['+1', 'Just One More', '#ffe16b'], SW: ['⇄', 'Swap', '#bdf0d3'], ST: ['☞', 'Steal', '#e3c8ff'], DI: ['✕', 'Discard', '#d5dce2'] };
const SPECIAL = { U7: 'Unlucky 7', L13: 'Lucky 13' }, SIGN = { P: '+', M: '−', X: '×', H: '÷' };
export const nameOf = (c, v = 0) => ACTIONS[c]?.[1] || SPECIAL[c] || (c === '0' && v ? 'The Zero' : SIGN[c[0]] ? SIGN[c[0]] + c.slice(1) : c);
/** What a card looks like: big sign, small name, colour, and whether it is a number card. */
function look(c) {
  if (ACTIONS[c]) return { big: ACTIONS[c][0], small: ACTIONS[c][1], hue: ACTIONS[c][2] };
  if (SIGN[c[0]]) return { big: SIGN[c[0]] + c.slice(1), small: '', hue: 'PX'.includes(c[0]) ? '#ffc62b' : '#8a1033', light: !'PX'.includes(c[0]) };
  const n = value(c); return { big: String(n), small: SPECIAL[c] || '', hue: c === 'U7' ? INK : HUES[n], light: c === 'U7', num: 1 };
}
export function html(c, cls = '', v = 0) {
  if (c == null) return `<span class="fc back ${cls}" aria-label="Hidden card"></span>`;
  const l = look(c);
  return `<span class="fc ${l.num ? 'num' : 'act'} ${l.light ? 'light' : ''} ${cls}" style="--h:${l.hue}" role="img" aria-label="${nameOf(c, v)}"><b>${l.big}\uFE0E</b>${l.small ? `<small>${l.small}</small>` : ''}</span>`;
}
/** 200 by 280, for the 3D table; null is the back. */
export function paint(c) {
  const e = document.createElement('canvas'), W = 200, H = 280; e.width = W; e.height = H; const x = e.getContext('2d'), back = c == null, l = back ? { hue: INK } : look(c);
  x.fillStyle = PAPER; x.fillRect(0, 0, W, H); x.fillStyle = l.hue; x.beginPath(); x.roundRect(12, 12, W - 24, H - 24, 16); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (back) { x.strokeStyle = '#ffc62b'; x.lineWidth = 7; for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(30 + i * 17, 34 + i * 25, W - 60 - i * 34, H - 68 - i * 50, 14); x.stroke(); } return e; }
  const ink = l.light ? '#fff' : INK; x.save(); x.beginPath(); x.roundRect(12, 12, W - 24, H - 24, 16); x.clip(); x.fillStyle = 'rgb(255 255 255/.24)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(0, H * 0.72); x.fill(); x.restore();
  x.fillStyle = ink; let size = l.big.length > 2 ? 92 : l.big.length > 1 ? 112 : 158; const font = (n, t) => { do { x.font = `900 ${n}px Nunito,system-ui,sans-serif`; n -= 3; } while (n > 12 && x.measureText(t).width > W - 48); };
  font(size, l.big); x.fillText(l.big + '\uFE0E', W / 2, l.small ? 122 : 148);
  if (l.small) { const w = tr(l.small).split(' '), half = Math.ceil(w.length / 2), lines = w.length > 1 && !l.num ? [w.slice(0, half).join(' '), w.slice(half).join(' ')] : [w.join(' ')]; const long = lines.reduce((p, q) => (q.length > p.length ? q : p)); font(34, long); lines.forEach((t, i) => x.fillText(t, W / 2, 222 + (i - (lines.length - 1) / 2) * 32)); }
  // Cards overlap on the table: the corner on the left always shows.
  if (l.num || !l.small) { x.textAlign = 'left'; x.font = '900 40px Nunito,system-ui,sans-serif'; x.fillText(l.big, 21, 42); }
  return e;
}
const sign = (t, hue) => x => { x.fillStyle = hue; x.beginPath(); x.roundRect(-50, -68, 100, 136, 14); x.fill(); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 92px Nunito,system-ui,sans-serif'; x.fillText(t, 0, 6); };
export const SIGNS = [sign('7', '#ff8468'), sign('12', '#b8b0ff'), sign('0', '#d8cfe6'), sign('5', '#5fd3a5')];
