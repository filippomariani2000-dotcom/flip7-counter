// Italian cards drawn in code: 40 faces and a back, 200 by 320. Used by the normal view and the 3D table.
import { italian as cardName } from './suits.js';
export { cardName };
const W = 200, H = 320, INK = '#1d2733', GOLD = '#f2b51d', RED = '#d1352b', BLUE = '#2567b0', GREEN = '#2f8f46', WOOD = '#8a5429';
const SHOW = ['1', '2', '3', '4', '5', '6', '7', 'F', 'C', 'R'];

function path(x, fill, f, line = 3) { x.beginPath(); f(x); x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = INK; x.lineWidth = line; x.lineJoin = 'round'; x.stroke(); } }
const disc = (x, fill, cx, cy, r, line) => path(x, fill, p => p.arc(cx, cy, r, 0, 7), line);
// Each suit is drawn in a box 60 wide and 60 high around the middle.
const SUIT = [
  x => { // cups
    path(x, RED, p => { p.moveTo(-9, 26); p.lineTo(9, 26); p.lineTo(4, 8); p.lineTo(-4, 8); p.closePath(); });
    path(x, GOLD, p => { p.moveTo(-17, 28); p.quadraticCurveTo(0, 18, 17, 28); p.closePath(); });
    path(x, GOLD, p => { p.moveTo(-23, -22); p.bezierCurveTo(-24, 18, 24, 18, 23, -22); p.closePath(); });
    path(x, BLUE, p => { p.ellipse(0, -22, 23, 6, 0, 0, 7); }); path(x, RED, p => { p.moveTo(-20, -6); p.quadraticCurveTo(0, 5, 20, -6); p.lineTo(17, 1); p.quadraticCurveTo(0, 11, -17, 1); p.closePath(); }, 0);
  },
  x => { // coins
    disc(x, GOLD, 0, 0, 27); disc(x, '#fff3c4', 0, 0, 19, 2); for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); path(x, i % 2 ? RED : BLUE, p => { p.moveTo(0, -3); p.lineTo(4.5, -11); p.lineTo(0, -17); p.lineTo(-4.5, -11); p.closePath(); }, 0); x.restore(); } disc(x, GOLD, 0, 0, 5.5, 2);
  },
  x => { // swords
    path(x, '#a9d3ee', p => { p.moveTo(-5, 10); p.lineTo(-5, -22); p.lineTo(0, -31); p.lineTo(5, -22); p.lineTo(5, 10); p.closePath(); }); path(x, BLUE, p => p.rect(-1, -22, 2, 30), 0);
    path(x, GOLD, p => p.roundRect(-16, 9, 32, 7, 3)); path(x, RED, p => p.roundRect(-3.5, 16, 7, 10, 2)); disc(x, GOLD, 0, 28, 4.5);
  },
  x => { // clubs
    path(x, WOOD, p => { p.moveTo(-5, 30); p.lineTo(5, 30); p.bezierCurveTo(7, 8, 15, -8, 12, -22); p.bezierCurveTo(8, -34, -8, -34, -12, -22); p.bezierCurveTo(-15, -8, -7, 8, -5, 30); p.closePath(); });
    path(x, GREEN, p => { p.moveTo(9, -4); p.quadraticCurveTo(26, -14, 25, 2); p.quadraticCurveTo(15, 7, 9, -4); }, 2.5); path(x, GREEN, p => { p.moveTo(-9, -12); p.quadraticCurveTo(-27, -20, -25, -4); p.quadraticCurveTo(-14, 0, -9, -12); }, 2.5);
    for (const [a, b] of [[-3, -18], [5, -10], [-2, 2], [1, 16]]) disc(x, '#5c3517', a, b, 2, 0);
  },
];
function suit(x, s, cx, cy, k, turn = 0) { x.save(); x.translate(cx, cy); x.scale(k, k); x.rotate(turn); SUIT[s](x); x.restore(); }
const SPOTS = { 2: [[0, -72], [0, 72]], 3: [[0, -92], [0, 0], [0, 92]], 4: [[-38, -68], [38, -68], [-38, 68], [38, 68]], 5: [[-40, -80], [40, -80], [0, 0], [-40, 80], [40, 80]], 6: [[-38, -88], [38, -88], [-38, 0], [38, 0], [-38, 88], [38, 88]], 7: [[-38, -72], [38, -72], [0, -34], [-38, 14], [38, 14], [-38, 94], [38, 94]] };

function figure(x, s, kind) {
  const robe = [RED, '#e08a1e', BLUE, GREEN][s], trim = [BLUE, RED, GOLD, GOLD][s], y = kind === 1 ? -14 : 0;
  x.save(); x.translate(100, 172);
  if (kind === 1) { // the knight's horse
    path(x, '#f4efe6', p => { p.moveTo(-66, 116); p.lineTo(-66, 62); p.quadraticCurveTo(-60, 36, -22, 40); p.lineTo(20, 40); p.quadraticCurveTo(34, 18, 40, 2); p.lineTo(50, -12); p.lineTo(56, 0); p.quadraticCurveTo(74, 14, 78, 30); p.quadraticCurveTo(74, 42, 58, 36); p.quadraticCurveTo(58, 56, 54, 72); p.lineTo(54, 116); p.lineTo(38, 116); p.lineTo(36, 84); p.lineTo(-44, 84); p.lineTo(-48, 116); p.closePath(); });
    path(x, WOOD, p => { p.moveTo(40, 2); p.quadraticCurveTo(24, 16, 22, 40); p.lineTo(34, 40); p.quadraticCurveTo(38, 20, 46, 8); p.closePath(); }, 2); disc(x, INK, 57, 15, 3, 0); path(x, trim, p => p.roundRect(-36, 38, 46, 28, 6));
  } else { // robe down to the ground
    path(x, robe, p => { p.moveTo(-26, 0); p.quadraticCurveTo(-58, 70, -56, 116); p.lineTo(56, 116); p.quadraticCurveTo(58, 70, 26, 0); p.closePath(); }); path(x, trim, p => { p.moveTo(-10, 6); p.lineTo(10, 6); p.lineTo(17, 116); p.lineTo(-17, 116); p.closePath(); }, 2);
    if (kind === 2) path(x, '#fff', p => p.roundRect(-57, 104, 114, 13, 5), 2.5);
  }
  path(x, robe, p => { p.moveTo(-34, 50 + y); p.lineTo(-38, -10 + y); p.quadraticCurveTo(-34, -34 + y, 0, -34 + y); p.quadraticCurveTo(34, -34 + y, 38, -10 + y); p.lineTo(34, 50 + y); p.closePath(); });
  path(x, trim, p => p.rect(-35, 24 + y, 70, 9), 2); if (kind === 2) path(x, '#fff', p => { p.moveTo(-32, -24 + y); p.quadraticCurveTo(0, 14 + y, 32, -24 + y); p.quadraticCurveTo(0, -42 + y, -32, -24 + y); }, 2.5);
  path(x, '#6b3d1e', p => p.ellipse(0, -60 + y, 27, 29, 0, 0, 7)); disc(x, '#f6cfa6', 0, -58 + y, 22); for (const a of [-8, 8]) disc(x, INK, a, -60 + y, 2.6, 0); x.beginPath(); x.arc(0, -53 + y, 8, 0.4, 2.74); x.lineWidth = 2.5; x.stroke();
  if (kind === 2) { path(x, '#d9d9d9', p => { p.moveTo(-19, -50 + y); p.quadraticCurveTo(0, -8 + y, 19, -50 + y); p.quadraticCurveTo(0, -40 + y, -19, -50 + y); }, 2.5); path(x, GOLD, p => { p.moveTo(-27, -76 + y); p.lineTo(-31, -108 + y); p.lineTo(-14, -92 + y); p.lineTo(0, -114 + y); p.lineTo(14, -92 + y); p.lineTo(31, -108 + y); p.lineTo(27, -76 + y); p.closePath(); }); disc(x, RED, 0, -85 + y, 5, 2); }
  else { path(x, trim, p => { p.moveTo(-30, -74 + y); p.quadraticCurveTo(0, -108 + y, 30, -74 + y); p.closePath(); }); path(x, '#fff', p => { p.moveTo(18, -84 + y); p.quadraticCurveTo(48, -118 + y, 40, -76 + y); p.quadraticCurveTo(32, -70 + y, 18, -84 + y); }, 2.5); }
  path(x, robe, p => { p.moveTo(-36, -14 + y); p.lineTo(-58, 10 + y); p.lineTo(-48, 22 + y); p.lineTo(-30, 8 + y); p.closePath(); }); disc(x, '#f6cfa6', -54, 16 + y, 8);
  suit(x, s, -56, -14 + y, 0.95); x.restore();
}
function draw(x, c) {
  const s = Math.floor(c / 10), n = c % 10;
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.strokeStyle = '#c9bfa8'; x.lineWidth = 3; x.strokeRect(9, 9, W - 18, H - 18);
  if (n === 0) { suit(x, s, 100, 168, 2.7); }
  else if (n < 7) for (const [a, b] of SPOTS[n + 1]) suit(x, s, 100 + a, 172 + b * 0.98, n < 3 ? 1.25 : n === 6 ? 0.92 : 1.02);
  else figure(x, s, n - 7);
  // A big number in the corner, readable on a small phone.
  x.fillStyle = '#fffdf6'; x.beginPath(); x.roundRect(4, 4, 50, 54, 12); x.fill(); x.fillStyle = [RED, '#a86a00', BLUE, '#23713a'][s]; x.font = '900 50px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SHOW[n], 29, 33);
}
function back(x) {
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.fillStyle = '#a63d12'; x.beginPath(); x.roundRect(12, 12, W - 24, H - 24, 10); x.fill(); x.save(); x.clip(); x.strokeStyle = '#e08a4a'; x.lineWidth = 5;
  for (let i = -H; i < W + H; i += 34) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.moveTo(i, H); x.lineTo(i + H, 0); x.stroke(); } x.restore(); disc(x, '#fffdf6', 100, 160, 34, 0); suit(x, 1, 100, 160, 0.95);
}
/** A fresh canvas with a card on it; null is the back. */
export function paint(c) { const e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d'); c == null ? back(x) : draw(x, c); return e; }

// The normal view shows cards as elements with a picture behind them, made once each.
let sheet = null; const made = new Set();
export function html(c, cls = '', shift = 0) {
  const k = c == null ? 'x' : c;
  if (!made.has(k)) { made.add(k); sheet ||= document.head.appendChild(document.createElement('style')); sheet.append(`.it-${k}{background-image:url(${paint(c).toDataURL()})}`); }
  return `<span class="it it-${k} ${cls}"${shift ? ` style="margin-left:${shift}px"` : ''} role="img" aria-label="${c == null ? 'Hidden card' : cardName(c)}"></span>`;
}
/** The four suits, for the pictures on the walls of the 3D room. */
export const SIGNS = SUIT.map(f => x => { x.scale(2.1, 2.1); f(x); });
