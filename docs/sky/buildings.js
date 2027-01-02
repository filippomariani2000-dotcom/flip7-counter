// Original inline-SVG pictures for the buildings of Sky Marvels. Strings only, no DOM.
// Keyed by card name, so reordering cards cannot break them. Everything stands on y = 46 in a 72 x 48 box.
import { CARDS } from './cards.js';

// ---- shape helpers
const INK = '#2b1d33', W = '#fff', CREAM = '#fff1d8', WOOD = '#a0622f', DARK = '#6b4322', STONE = '#b9bfd0',
  RED = '#e8604c', GOLD = '#ffd23f', ORANGE = '#f4a62a', TEAL = '#0c9a8a', BLUE = '#4f93e0', AQUA = '#8fd0f5',
  GEM = '#5fd6ee', GREEN = '#6cbf4b', LEAF = '#3f8f3a', VIOLET = '#9a7df0', PLUM = '#5b3fa3', PINK = '#ff7aa8', COPPER = '#e8731c';
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const E = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const R = (x, y, w, h, f, r = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const L = (d, c = INK, w = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const each = (a, f) => a.map(v => f(...[].concat(v))).join('');
const flip = (s, ax = 72) => `<g transform="matrix(-1 0 0 1 ${ax} 0)">${s}</g>`;

// ---- common things
const ground = (f = GREEN, x = 3, w = 66) => R(x, 42, w, 4, f, 2);
const water = (y = 41) => R(2, y, 68, 46 - y, BLUE, 2.5) + L(`M8 ${y + 2.5}h7M30 ${y + 3}h8M56 ${y + 2.5}h7`, W, .9);
const door = (x, y = 46, w = 7, h = 11, f = DARK) => P(`M${x} ${y}V${y - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}Z`, f);
const house = (x, w, h, roof, wall = CREAM, rh = 10, y = 46) =>
  R(x, y - h, w, h, wall) + P(`M${x - 3} ${y - h}L${x + w / 2} ${y - h - rh}L${x + w + 3} ${y - h}Z`, roof);
const flag = (x, y, h = 10, f = RED) => L(`M${x} ${y}v${-h}`, INK, 1.2) + P(`M${x} ${y - h}l9 2.5l-9 2.5Z`, f);
const tree = (x, y, r, f = LEAF) => R(x - 1.2, y - r, 2.4, r + 1, DARK) + C(x, y - r - r * .6, r, f);
const smoke = (x, y) => C(x, y, 3, W) + C(x + 4, y - 3, 2.4, W);
const gem = (x, y, s, f = GEM) => P(`M${x - s} ${y}L${x - s * .55} ${y - s * 1.7}L${x} ${y - s * 2.5}L${x + s * .55} ${y - s * 1.7}L${x + s} ${y}Z`, f) + L(`M${x} ${y - s * 2.3}V${y}`, W, .8);
const star = (x, y, r, f = GOLD) => P('M' + Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI * i / 5, q = i % 2 ? r * .45 : r;
  return `${+(x + q * Math.sin(a)).toFixed(1)} ${+(y - q * Math.cos(a)).toFixed(1)}`;
}).join('L') + 'Z', f);
const bell = (x, y, s, f = ORANGE) => P(`M${x} ${y}q${-s * .7} 0 ${-s * .7} ${s}l${-s * .35} ${s * .5}h${s * 2.1}l${-s * .35} ${-s * .5}q0 ${-s} ${-s * .7} ${-s}Z`, f) + C(x, y + s * 1.9, s * .3, DARK);
const lantern = (x, y, f = ORANGE, s = 1) => R(x - 2.5 * s, y, 5 * s, 2 * s, DARK) + E(x, y + 6 * s, 4 * s, 4.5 * s, f) + R(x - 2 * s, y + 10 * s, 4 * s, 1.8 * s, DARK) + E(x, y + 6 * s, 1.4 * s, 2.8 * s, '#fff3a6');
const balloon = (x, y, r, f, g = CREAM) => P(`M${x} ${y - r}C${x + r * 1.35} ${y - r} ${x + r * 1.15} ${y + r * .4} ${x + r * .3} ${y + r}H${x - r * .3}C${x - r * 1.15} ${y + r * .4} ${x - r * 1.35} ${y - r} ${x} ${y - r}Z`, f) +
  E(x, y - r * .1, r * .4, r * .9, g);
// an airship hull (envelope) and its hanging basket or boat
const blimp = (x, y, rx, ry, f, fin = f) => P(`M${x - rx + 4} ${y}l-8 ${-ry}v${ry * 2}Z`, fin) + E(x, y, rx, ry, f);
const gondola = (x, y, w, h, f = WOOD) => P(`M${x - w / 2} ${y}H${x + w / 2}Q${x + w / 2 - 2} ${y + h} ${x + w / 2 - 7} ${y + h}H${x - w / 2 + 6}Q${x - w / 2 + 1} ${y + h} ${x - w / 2} ${y}Z`, f);
const sail = (x, top, bot, w, f) => P(`M${x} ${top}Q${x + w * 1.25} ${(top + bot) / 2} ${x} ${bot}Z`, f);
const cloud = (x, y, s, f = W) => P(`M${x} ${y}q${-1 * s} ${-7 * s} ${7 * s} ${-7 * s}q${3 * s} ${-9 * s} ${13 * s} ${-5 * s}q${10 * s} ${-3 * s} ${10 * s} ${5 * s}q${8 * s} 0 ${5 * s} ${7 * s}Z`, f);
const awning = (x, y, w, a, b = CREAM, n = 4) => Array.from({ length: n }, (_, i) => {
  const s = w / n, l = x + i * s;
  return P(`M${l} ${y}h${s}v5q${-s / 2} ${3.5} ${-s} 0Z`, i % 2 ? b : a);
}).join('');
const person = (x, f, y = 46) => P(`M${x - 4} ${y}q0-9 4-9t4 9Z`, f) + C(x, y - 12, 3, '#f4b98a');

const ART = {
  // ---- work
  'Driftwood Raft': () => water(37) + each([[12, 35], [24, 34], [36, 35], [48, 34]], (x, y) => R(x, y, 13, 8, WOOD, 4) + C(x + 3.5, y + 4, 2.4, '#e9bd7e')) +
    R(34, 9, 3, 26, DARK) + P('M37 11Q54 15 52 29L37 30Z', CREAM) + P('M34 14L20 29H34Z', '#e9d3a8') + flag(35.5, 9, 5),
  'Kettle Smithy': () => ground(STONE) + house(6, 24, 20, '#7a4a5a', CREAM, 11) + R(9, 13, 6, 10, STONE) + smoke(13, 8) + door(13, 46, 10, 15, '#f4762a') +
    P('M38 29Q38 20 50 20T62 29V34Q62 41 50 41T38 34Z', COPPER) + P('M62 28L70 21L68 31L62 35Z', COPPER) + L('M41 23Q50 6 59 23', DARK, 2.6) + R(46, 17, 8, 4, DARK, 2) + R(40, 40, 20, 5, INK) + L('M42 29q1-4 5-5', '#ffd9a8', 2),
  'Crystal Hollow': () => P('M3 46Q4 12 36 9Q68 12 69 46Z', '#a9775a') + P('M17 46Q18 22 36 21Q54 22 55 46Z', '#3a2552') +
    gem(27, 45, 6) + gem(44, 45, 7, VIOLET) + gem(36, 46, 8.5) + gem(9, 44, 3.5, VIOLET) + P('M14 20Q36 1 58 20Q46 13 36 14T14 20Z', GREEN),
  'Weavers\' Loft': () => ground() + house(10, 52, 30, PLUM, CREAM, 14) + R(15, 22, 24, 22, WOOD) + R(18, 24, 18, 18, W, 0) +
    each([[20, RED], [24, GOLD], [28, TEAL], [32, PINK]], (x, f) => R(x, 24, 3, 18, f, 0)) + R(16, 32, 22, 3.5, DARK) + door(48, 46, 10, 17) + C(36, 11, 3.5, AQUA),
  'Tinkers\' Yard': () => ground('#c9a06a') + house(4, 26, 18, TEAL, CREAM, 10) + door(12, 46, 9, 13) +
    gearAt(47, 29, 11, ORANGE) + gearAt(63, 39, 6, STONE) + L('M35 43L40 31', RED, 3.5) + P('M37 27q-1 6 5 6q5-2 3-7l-2 4l-4-1v-4Z', RED) + flag(47, 16, 8, GOLD),
  'Lace Lantern Shop': () => ground(STONE) + house(12, 36, 25, '#a8508a', CREAM, 12) + awning(11, 22, 38, PINK, W, 5) + R(17, 31, 13, 10, GEM) + door(35, 46, 9, 14) +
    L('M48 17H62', DARK, 2) + L('M59 17v4') + lantern(59, 21, ORANGE, 1.25) + lantern(23, 29, PINK, .65),
  'Mast Yard': () => ground('#c9a06a') + R(21, 5, 4, 38, WOOD) + R(45, 11, 4, 32, WOOD) + R(9, 12, 28, 3, DARK) + R(37, 18, 21, 3, DARK) +
    P('M11 15H35Q32 26 23 25T11 15Z', CREAM) + flag(23, 7, 5) + flag(47, 12, 7, TEAL) +
    each([[38, 40], [50, 40], [44, 34]], (x, y) => R(x, y - 1, 20, 6, WOOD, 3) + C(x + 3, y + 2, 2, '#e9bd7e')) + L('M23 20L6 43M47 22L33 43', DARK, .9),
  'Lens Foundry': () => ground(STONE) + house(5, 30, 20, '#b3502c', '#d9ccc0', 10) + R(24, 8, 7, 14, '#c0614a') + smoke(29, 4) + door(14, 46, 12, 14, ORANGE) +
    R(48, 31, 5, 13, DARK) + R(42, 43, 17, 3, DARK) + C(50.5, 20, 14, ORANGE) + C(50.5, 20, 10, '#c5f4ff') + L('M44 19q1-6 7-7', W, 3),
  'Toy Workshop': () => ground() + house(6, 30, 22, RED, CREAM, 13) + door(16, 46, 10, 15, TEAL) + C(21, 19, 3.5, AQUA) +
    R(42, 32, 13, 13, GOLD) + R(55, 32, 13, 13, BLUE) + R(48, 20, 13, 12, RED) + star(48.5, 38.5, 4, RED) + C(61.5, 38.5, 3.5, W) + P('M51 29l3.5-6l3.5 6Z', GREEN),
  'Bell Tent': () => ground() + R(34.8, 3, 2.4, 9, DARK) + P('M36 7Q44 27 66 32V43H6V32Q28 27 36 7Z', CREAM) + P('M36 7Q34 29 22 43H13Q24 26 36 7ZM36 7Q38 29 50 43H59Q48 26 36 7Z', RED) +
    P('M36 22L27 43H45Z', DARK) + bell(36, 26, 5) + flag(36, 7, 5, GOLD) + L('M6 32L3 45M66 32L69 45', DARK, 1),
  // ---- trade
  'Ferry Landing': () => water(38) + R(3, 30, 30, 5, WOOD) + R(6, 35, 3.5, 10, DARK) + R(25, 35, 3.5, 10, DARK) + R(8, 13, 3, 17, DARK) + lantern(15, 13, ORANGE, .8) + L('M9 14h7', DARK, 1.6) +
    P('M34 33H68L62 43H40Z', RED) + R(42, 22, 18, 11, CREAM) + R(40, 18, 22, 5, TEAL, 2) + C(47, 27.5, 2.5, AQUA) + C(55, 27.5, 2.5, AQUA),
  'Rope Bridge': () => P('M2 46V18H17L14 32L17 46Z', '#a9775a') + P('M70 46V18H55L58 32L55 46Z', '#a9775a') + R(2, 15, 15, 4, GREEN, 2) + R(55, 15, 15, 4, GREEN, 2) +
    L('M14 8Q36 30 58 8', DARK, 1.6) + L('M14 19Q36 44 58 19', DARK, 2) + L('M20 13V25M28 17V30M36 19V31.5M44 17V30M52 13V25', DARK, 1) +
    each([[19, 24], [25, 27.5], [32, 29.5], [39, 29.5], [46, 27.5], [52, 24]], (x, y) => R(x - 2.5, y, 5.5, 3.5, '#e9bd7e')) + R(11, 5, 4, 13, DARK) + R(57, 5, 4, 13, DARK),
  'Tea Balloon': () => P('M21 15Q10 13 12 22Q14 30 24 28L23 24Q17 25 16 20T22 19Z', TEAL) + P('M48 22L62 10L66 13L52 30Z', TEAL) + E(36, 20, 16, 15, '#14b3a0') + R(27, 2, 18, 5, TEAL, 2.5) + C(36, 2.8, 2.2, GOLD) +
    L('M21 20q15 6 30 0', CREAM, 3) + L('M27 33L31 38M45 33L41 38', DARK, 1) + R(29, 37, 14, 7, WOOD, 2) + L('M62 7q-3-3 0-5', W, 1.8),
  'Toll Gate': () => ground(STONE) + house(5, 16, 28, RED, STONE, 10) + door(9, 46, 8, 13) + R(10, 22, 6, 6, GOLD) + R(59, 30, 5, 13, DARK) +
    R(20, 29, 47, 5, W) + P('M27 29h6l-3 5h-6ZM39 29h6l-3 5h-6ZM51 29h6l-3 5h-6Z', RED) + C(22, 31.5, 4, DARK) + C(44, 17, 8, GOLD) + C(44, 17, 4.5, '#ffe48a') + L('M44 14.5v5', '#a86e00', 2),
  // ---- garden
  'Picnic Meadow': () => P('M3 46Q6 27 36 31Q62 25 69 46Z', GREEN) + tree(13, 32, 9) + P('M27 36H58L64 45H21Z', W) + P('M34 36h8l-1 9h-9ZM50 36h8l3 9h-10Z', RED) +
    P('M41 33H54L52 41H43Z', WOOD) + L('M43 33Q47.5 24 52 33', DARK, 2) + C(33, 39, 2.6, RED) + each([[62, 32], [25, 30]], (x, y) => C(x, y, 2.4, PINK) + C(x, y, .8, GOLD)),
  'Moss Terrace': () => R(5, 35, 62, 11, STONE) + R(15, 24, 42, 11, STONE) + R(25, 13, 22, 11, STONE) +
    each([[5, 33, 62], [15, 22, 42], [25, 11, 22]], (x, y, w) => P(`M${x} ${y + 2}q2-4 6-2h${w - 12}q4-2 6 2v2q-3 5-6 0q-3 3-6 0L${x} ${y + 4}Z`, GREEN)) +
    P('M31 46L33 35h6l2 11Z', '#e9d3a8') + tree(36, 11, 4),
  'Chime Court': () => ground('#c9b6a0') + R(9, 13, 5, 30, WOOD) + R(58, 13, 5, 30, WOOD) + P('M4 14Q36 -2 68 14L64 17H8Z', RED) +
    each([[21, 14], [28.5, 19], [36, 23], [43.5, 17], [51, 12]], (x, h) => L(`M${x} 14v5`, DARK, .8) + R(x - 2.3, 18, 4.6, h, '#ffcf5a', 2.3)),
  'Rain Fountain': () => cloud(21, 14, 1) + L('M26 17l-2 5M36 17l-2 5M46 17l-2 5M31 23l-2 4M42 23l-2 4', '#2f7fd8', 2) +
    P('M22 27H50Q46 34 36 34T22 27Z', STONE) + E(36, 27, 14, 2.5, AQUA) + R(33, 33, 6, 7, STONE) + P('M10 37H62L57 46H15Z', STONE) + E(36, 37, 26, 3, AQUA) + L('M23 29Q17 30 16 36M49 29Q55 30 56 36', '#2f8fd8', 2),
  'Kite Square': () => ground('#c9b6a0') + house(4, 14, 14, TEAL, CREAM, 8) + door(8, 46, 6, 9) +
    L('M36 44L30 20M46 44L55 16', INK, .8) + kite(30, 14, 10, RED, GOLD) + kite(55, 12, 9, VIOLET, PINK) + person(36, BLUE) + person(46, ORANGE),
  // ---- wind
  'Paper Glider': () => cloud(6, 45, .9) + L('M3 22h10M5 29h12M10 36h9', W, 2) + P('M69 8L14 19L32 26Z', W) + P('M69 8L32 26L36 40L43 30Z', '#cfe6fb') + P('M69 8L43 30L56 35Z', W) + P('M32 26L36 40L43 30Z', '#8ebbe6'),
  'Patchwork Skiff': () => R(34, 4, 2.5, 30, DARK) + P('M38 5Q62 14 58 29H38Z', CREAM) + P('M38 12h10v8h-10Z', RED) + P('M48 20h10l-1 9h-9Z', TEAL) + P('M38 20h10v9h-10Z', GOLD) +
    P('M33 9L16 29H33Z', PINK) + gondola(35, 31, 46, 11) + L('M16 36h37', DARK, .8) + R(27, 33, 8, 6, VIOLET),
  'Barrel Boat': () => R(34.5, 3, 2.5, 22, DARK) + sail(37, 5, 22, 18, CREAM) + flag(35.5, 4, 2) +
    P('M12 24Q36 19 60 24Q68 33 60 41Q36 46 12 41Q4 33 12 24Z', WOOD) + L('M20 22.5Q16 33 20 42.5M52 22.5Q56 33 52 42.5', '#4a4458', 3) + L('M30 22q-2 11 0 22M42 22q2 11 0 22', DARK, .8) + C(36, 32, 5, AQUA),
  'Copper Propeller': () => gondola(30, 28, 38, 13, COPPER) + L('M15 33h29', '#ffd9a8', 1.6) + R(27, 16, 3, 13, DARK) + P('M28 17Q14 18 11 11Q20 6 28 14Z', ORANGE) + P('M29 17Q43 18 46 11Q37 6 29 14Z', ORANGE) +
    R(48, 31, 9, 5, DARK) + E(59, 24, 4, 10, ORANGE) + E(59, 42, 4, 5, ORANGE) + C(59, 34, 3.5, GOLD),
  // ---- work, later eras
  'Great Sawmill': () => ground('#c9a06a') + house(20, 46, 23, '#b3382c', '#d99a58', 14) + R(30, 27, 26, 19, DARK) +
    L(Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `M${(43 + 11 * Math.cos(a)).toFixed(1)} ${(34 + 11 * Math.sin(a)).toFixed(1)}l${(3.5 * Math.cos(a + .9)).toFixed(1)} ${(3.5 * Math.sin(a + .9)).toFixed(1)}`; }).join(''), STONE, 2) +
    C(43, 34, 11, '#e4e8f2') + C(43, 34, 3, DARK) + each([[3, 39], [15, 39], [9, 32]], (x, y) => R(x, y, 13, 7, WOOD, 3.5) + C(x + 3.5, y + 3.5, 2.4, '#e9bd7e')),
  'Twin Furnaces': () => ground(STONE) + each([7, 41], x => P(`M${x} 44L${x + 4} 16H${x + 20}L${x + 24} 44Z`, '#c0614a') + R(x + 7, 7, 10, 10, '#8a4434') + smoke(x + 12, 5) +
    door(x + 6, 44, 12, 16, '#f4762a') + P(`M${x + 12} 31q6 7 0 12q-6-5 0-12Z`, GOLD) + L(`M${x + 4} 23h16`, INK, .8)),
  'Prism Mine': () => P('M2 46L20 12L34 30L46 6L70 46Z', '#8d6f8a') + door(13, 46, 22, 24, '#3a2552') + L('M13 46V29H35V46', WOOD, 3) +
    gem(55, 43, 7) + gem(64, 45, 4.5, PINK) + gem(46, 45, 4.5, GOLD) + gem(46, 14, 4, VIOLET) + R(16, 35, 15, 7, STONE) + gem(23.5, 35, 3.5) + C(19, 43, 2.6, DARK) + C(28, 43, 2.6, DARK),
  'Dye House': () => ground(STONE) + L('M4 9H68', DARK, 1.6) + each([[8, RED], [21, GOLD], [34, TEAL], [47, VIOLET], [58, PINK]], (x, f) => P(`M${x} 9h9v17q-4.5 4-9 0Z`, f)) +
    each([[6, RED], [28, TEAL], [50, VIOLET]], (x, f) => P(`M${x} 32h17l-2 13H${x + 2}Z`, WOOD) + E(x + 8.5, 32, 8.5, 2.6, f) + L(`M${x + 1} 39h15`, DARK, 1)),
  'Inventors\' Hall': () => ground(STONE) + R(10, 22, 52, 22, CREAM) + P('M22 22Q22 5 36 5T50 22Z', TEAL) + R(34, 1.5, 4, 5, GOLD) + R(6, 20, 60, 4, '#d9a05a') +
    gearAt(36, 32, 9, ORANGE) + each([14, 51], x => door(x, 40, 7, 12, AQUA)) + L('M50 12L62 3', INK, 2.2) + C(63, 3, 2.6, RED),
  'Cloud Mill': () => cloud(9, 46, 1.5) + P('M26 38L29 17H45L48 38Z', CREAM) + P('M27 18L37 9L47 18Z', RED) + door(33, 38, 8, 10) +
    each([45, 135, 225, 315], a => `<g transform="rotate(${a} 37 19)">${P('M37 18H55V25H42Z', AQUA) + L('M37 19h18', DARK, 1.6)}</g>`) + C(37, 19, 3, DARK) + cloud(3, 46, .8, '#eaf6ff') + cloud(44, 46, .7, '#eaf6ff'),
  // ---- trade, later
  'Balloon Harbour': () => water(40) + R(4, 34, 64, 5, WOOD) + R(10, 39, 3, 6, DARK) + R(58, 39, 3, 6, DARK) + R(33, 14, 6, 20, CREAM) + P('M29 15L36 6L43 15Z', RED) +
    L('M16 21L34 30M56 17L38 28', DARK, .9) + balloon(15, 12, 10, RED) + balloon(58, 10, 9, VIOLET, GOLD) + R(12, 22, 7, 5, WOOD) + R(55, 20, 7, 5, WOOD) + R(46, 28, 8, 6, GOLD),
  'Spice Carousel': () => ground('#c9b6a0') + R(34.5, 12, 3, 31, GOLD) + P('M8 19Q30 15 36 5Q42 15 64 19Z', COPPER) + P('M36 5L24 19H48Z', GOLD) + awning(8, 19, 56, RED, GOLD, 7) +
    E(36, 42, 28, 3.5, WOOD) + each([[15, RED], [29, GOLD], [43, GREEN], [57, '#b3502c']], (x, f) => P(`M${x - 6} 34Q${x} 22 ${x + 6} 34Z`, f) + P(`M${x - 6} 33h12l-2 8h-8Z`, CREAM)),
  'Swap Market': () => ground(STONE) + each([[4, TEAL], [42, RED]], (x, f) => R(x + 1, 21, 2.5, 24, DARK) + R(x + 22, 21, 2.5, 24, DARK) + awning(x, 14, 26, f) + R(x, 11, 26, 4, f) + R(x + 2, 34, 22, 11, WOOD)) +
    C(11, 31, 3.5, GOLD) + C(19, 31, 3.5, RED) + R(47, 28, 7, 6, VIOLET) + R(57, 29, 6, 5, GEM) + P('M29 24h9v-3l6 5l-6 5v-3h-9ZM43 36h-9v-3l-6 5l6 5v-3h9Z', GOLD),
  'Auction Gondola': () => blimp(38, 12, 24, 9, PLUM, GOLD) + L('M24 20L27 28M52 20L49 28', DARK, 1) + gondola(38, 29, 42, 13, '#b0532c') + R(25, 25, 26, 5, GOLD) +
    L('M27 35h22', GOLD, 1.5) + `<g transform="rotate(-35 61 24)">${R(56, 19, 11, 7, WOOD, 2) + R(60, 26, 3, 11, DARK)}</g>` + R(31, 14.5, 14, 6, CREAM) + C(38, 17.5, 1.8, GOLD),
  'Peddlers\' Arcade': () => ground(STONE) + R(5, 14, 62, 30, '#e8c28a') + R(2, 10, 68, 6, TEAL) + each([9, 29, 49], x => door(x, 44, 14, 24, '#5a3a4a')) +
    awning(8, 25, 16, RED) + awning(28, 25, 16, GOLD) + awning(48, 25, 16, VIOLET) + R(11, 38, 10, 6, WOOD) + R(31, 38, 10, 6, WOOD) + R(51, 38, 10, 6, WOOD) + C(16, 36, 2.4, GOLD) + C(36, 36, 2.4, GEM) + C(56, 36, 2.4, RED) + flag(36, 10, 8, GOLD),
  // ---- garden, later
  'Mirror Pond': () => E(36, 35, 34, 11, STONE) + E(36, 35, 30, 8.8, '#a9defa') +
    tree(36, 28, 8.5) + `<g opacity=".5" stroke="none">${E(36, 38.5, 7.5, 4.8, LEAF) + R(34.8, 28.5, 2.4, 7, DARK)}</g>` + L('M12 35h14M47 35h13M20 39h7M46 39h8', W, 1.5) +
    P('M50 25q-2 7 7 6q8-1 7-5q-4 3-7 0V19q0-4-4-2l-3 2l4 1v6Z', W) + flip(P('M50 25q-2 7 7 6q8-1 7-5q-4 3-7 0V19q0-4-4-2l-3 2l4 1v6Z', W), 72) + L('M9 30v-9M13 31v-7', LEAF, 1.6) + E(9, 21, 1.6, 3.5, DARK),

  'Hedge Maze': () => P('M12 14H60L68 46H4Z', '#a6d96a') + L('M14 17H30M40 17H58L65 43H42M30 43H7L14 17', LEAF, 5) +
    L('M20 24H45M53 24V37H42M19 24L16 36H31M27 30H44V24M36 37V43', LEAF, 4.5) + C(36, 30.5, 2.5, GOLD) + tree(7, 15, 4) + tree(65, 15, 4),
  'Sundial Plaza': () => E(36, 38, 33, 8, '#d9c2a0') + E(36, 35, 25, 8, CREAM) + L('M14 35h4M54 35h4M36 28.5v2M22 30l3 1.5M50 30l-3 1.5M22 40l3-1.5M50 40l-3-1.5M36 40v2', INK, 1.4) +
    P('M36 35L54 40L38 38Z', '#8d7bc4') + P('M36 36V8L49 36Z', ORANGE) + C(11, 11, 6, GOLD) + L('M11 1v2M11 19v2M1 11h2M19 11h2M4 4l1.5 1.5M18 4l-1.5 1.5', GOLD, 1.8),
  'Ribbon Bandstand': () => ground() + R(11, 34, 50, 9, CREAM) + R(15, 19, 3, 16, W) + R(54, 19, 3, 16, W) + P('M7 20Q30 16 36 6Q42 16 65 20Z', VIOLET) + C(36, 5, 2.5, GOLD) +
    L('M9 21q9 11 18 0q9 11 18 0q9 11 18 0', PINK, 2.4) + E(30, 31, 5, 4, ORANGE) + L('M34 30L43 24', ORANGE, 2.6) + L('M46 34V26l5-2', INK, 1.6) + E(44.5, 34, 2.4, 1.8, INK) + L('M9 22q-5 8 1 14M63 22q5 8-1 14', PINK, 1.8),
  'Butterfly House': () => ground() + R(12, 27, 48, 17, '#d5f4ff') + P('M12 27Q14 6 36 6T60 27Z', '#bfeaff') + L('M36 6V44M23 11Q20 20 22 44M49 11Q52 20 50 44M12 27H60', TEAL, 1.2) + R(34.5, 2, 3, 5, GOLD) +
    butterfly(28, 22, 1.25, ORANGE) + butterfly(48, 32, 1, PINK) + butterfly(64, 10, .9, VIOLET) + butterfly(8, 18, .75, GOLD),
  'Weathercock Tower': () => ground(STONE) + P('M26 44L28 22H44L46 44Z', '#d99a78') + P('M23 23L36 11L49 23Z', PLUM) + door(32, 44, 8, 11) + C(36, 28, 3.5, CREAM) +
    L('M36 12V7M28 10h16', INK, 1.4) + P('M31 7Q31 2 36 4Q37 0 40 1L43 2.5L40 3.5Q41 8 35 8Z', GOLD) + P('M31 7L26 1L28 8Z', GOLD) + P('M39 1l2-1v2Z', RED) + tree(13, 43, 6) + tree(59, 43, 6),
  // ---- wind, later
  'Racing Gondola': () => L('M2 12h11M1 22h9M3 34h10', W, 2) + blimp(43, 14, 26, 8, RED, GOLD) + L('M25 13h38', W, 2.6) + L('M31 21L34 30M55 21L52 30', DARK, 1) +
    P('M22 30H58L70 34Q58 41 48 41H30Z', GOLD) + C(38, 28, 3.5, '#f4b98a') + P('M39 27L27 24L31 29Z', TEAL) + L('M30 35h28', RED, 1.6),
  'Swallow Clipper': () => R(30, 4, 2.4, 28, DARK) + R(47, 9, 2.4, 23, DARK) + sail(32, 5, 27, 14, W) + sail(49, 11, 28, 12, W) + sail(16, 13, 28, 10, CREAM) +
    P('M12 31H52Q62 31 69 24Q68 41 50 43H26L18 39L3 45L9 37L3 29Z', '#2f4d8f') + L('M16 35h38', W, 1.4) + flag(31, 5, 3),
  'Gear Galleon': () => R(21, 6, 2.4, 22, DARK) + R(38, 2, 2.4, 26, DARK) + R(55, 9, 2.4, 19, DARK) + each([[12, 8, 18, 14], [28, 5, 23, 19], [48, 11, 17, 12]], (x, y, w, h) => P(`M${x} ${y}h${w}q3 ${h / 2} 0 ${h}h${-w}q3 ${-h / 2} 0 ${-h}Z`, CREAM)) +
    P('M5 24H17V29H52V23H68L61 43Q36 47 14 43Z', WOOD) + gearAt(36, 36, 8.5, GOLD) + C(19, 36, 2.4, AQUA) + C(54, 35, 2.4, AQUA),
  'Bellows Barge': () => blimp(28, 13, 17, 9, TEAL, GOLD) + L('M20 21v9M36 21v9', DARK, 1) + P('M4 31H54L50 42H10Z', WOOD) + L('M8 36h43', DARK, .9) +
    P('M50 29L69 15L71 33Z', RED) + L('M54 28L70 21M54 29L70 28', DARK, 1.2) + L('M50 29L68 13M50 30L71 35', DARK, 2.6) + smoke(5, 24) + R(14, 25, 10, 6, CREAM) + R(30, 23, 10, 8, '#d99a58'),
  // ---- trade, stars
  'Cloud Bank': () => cloud(3, 46, 1.8) + R(18, 20, 36, 18, CREAM) + P('M14 21L36 6L58 21Z', GOLD) + each([21, 29.5, 40, 48.5], x => R(x - 1, 22, 4, 15, W)) + R(15, 37, 42, 4, STONE) +
    C(36, 15, 4, '#ffe48a') + C(8, 20, 5, GOLD) + C(64, 14, 5, GOLD) + cloud(5, 46, .65, '#eaf6ff') + cloud(43, 46, .65, '#eaf6ff'),
  'Lantern Bazaar': () => ground('#c9b6a0') + R(5, 10, 3, 34, DARK) + R(64, 10, 3, 34, DARK) + L('M7 11Q36 23 65 11', DARK, 1.2) +
    lantern(16, 13, RED, .8) + lantern(29, 16.5, GOLD, .8) + lantern(43, 16.5, TEAL, .8) + lantern(56, 13, PINK, .8) +
    each([[10, VIOLET], [40, ORANGE]], (x, f) => R(x + 1, 36, 20, 9, WOOD) + P(`M${x} 36l4-7h14l4 7Z`, f) + C(x + 7, 40, 2.4, GOLD) + C(x + 15, 40, 2.4, GEM)),
  'Merchants\' Mast': () => ground('#c9a06a') + R(34, 4, 4, 40, WOOD) + R(15, 12, 42, 3, DARK) + flag(36, 6, 5, GOLD) + P('M38 16H54Q58 24 54 32H38Z', CREAM) + C(46, 24, 5, GOLD) + L('M46 21.5v5', '#a86e00', 1.8) +
    R(25, 21, 20, 5, DARK, 2) + L('M19 15v12', DARK, 1) + R(13, 26, 12, 9, TEAL) + R(6, 35, 13, 10, RED) + R(20, 37, 10, 8, VIOLET) + R(47, 36, 12, 9, ORANGE) + E(64, 40, 5, 6, '#d9b98a'),
  // ---- garden, stars
  'Moonflower Dome': () => ground(PLUM) + P('M8 43Q8 9 36 9T64 43Z', '#c9d8ff') + L('M36 9V43M19 17Q30 28 28 43M53 17Q42 28 44 43', VIOLET, 1.2) + P('M37 8Q27 6 31 0Q32 6 40 4Z', GOLD) +
    L('M36 43V31', LEAF, 2.4) + each([0, 60, 120, 180, 240, 300], a => `<g transform="rotate(${a} 36 28)">${E(36, 21.5, 3.8, 6.5, W)}</g>`) + C(36, 28, 4, GOLD) + E(28, 40, 6, 2.5, GREEN) + E(44, 40, 6, 2.5, GREEN),
  'Waterwheel Park': () => water(40) + tree(57, 40, 9) + tree(67, 41, 5, GREEN) + house(3, 14, 22, RED, CREAM, 9) + R(8, 24, 24, 5, WOOD) + L('M29 27q5 5 3 12', AQUA, 4) +
    C(34, 28, 16, WOOD) + C(34, 28, 11.5, '#c8e8fb') + L('M34 12V44M18 28H50M22.5 16.5L45.5 39.5M45.5 16.5L22.5 39.5', DARK, 2) + C(34, 28, 3.5, GOLD) + water(42),
  'Amphitheatre of Echoes': () => P('M3 20H15V25Q36 40 57 25V20H69V24Q66 46 36 46T3 24Z', '#d9c2a0') + L('M8 26Q14 41 36 41T64 26M13 27Q20 36 36 36T59 27', '#a8855f', 1.6) +
    each([5, 11, 61, 67], x => R(x - 2, 7, 4, 13, W)) + R(2, 4, 14, 4, '#e9d3a8') + R(56, 4, 14, 4, '#e9d3a8') + E(36, 31, 11, 3.5, CREAM) + person(36, RED, 31) + L('M28 17q8-6 16 0M24 12q12-9 24 0M20 7q16-11 32 0', PLUM, 2),

  'Tapestry Gallery': () => ground(STONE) + R(7, 12, 58, 32, CREAM) + P('M3 13L36 1L69 13Z', PLUM) + each([[11, RED, GOLD], [29, TEAL, W], [47, VIOLET, PINK]], (x, f, g) =>
    R(x - 1, 17, 16, 2.5, DARK) + P(`M${x} 19h14v19l-3.5-3l-3.5 3l-3.5-3l-3.5 3Z`, f) + P(`M${x + 7} 22l4.5 6l-4.5 6l-4.5-6Z`, g)) + star(36, 8, 3.5),
  'Palace of Breezes': () => cloud(4, 46, 1.75) + R(16, 24, 40, 17, CREAM) + R(8, 17, 11, 24, W) + R(53, 17, 11, 24, W) + P('M6 18Q8 9 13.5 5Q19 9 21 18Z', TEAL) + P('M51 18Q53 9 58.5 5Q64 9 66 18Z', TEAL) +
    P('M25 25Q24 12 36 8Q48 12 47 25Z', GOLD) + flag(36, 8, 6, PINK) + flag(13.5, 5, 3, RED) + flag(58.5, 5, 3, RED) + door(31, 41, 10, 13, PLUM) + each([22, 45], x => door(x, 37, 5, 8, AQUA)),
  'Aurora Gardens': () => L('M4 20Q18 2 34 12T68 6', '#6ef0a8', 5) + L('M4 27Q20 10 36 19T68 15', '#7fd8ff', 4) + L('M8 11Q22 0 32 5', '#d59aff', 3) + ground(PLUM) +
    tree(12, 42, 7, TEAL) + tree(60, 42, 7, TEAL) + tree(23, 43, 4, GREEN) + tree(49, 43, 4, GREEN) + P('M29 44V33Q29 24 36 22Q43 24 43 33V44Z', '#d5c8ff') + door(33, 44, 6, 10, PLUM) + star(36, 19, 4) + each([[17, 45], [30, 45], [44, 45], [55, 45]], (x, y) => C(x, y - 3, 2, PINK)),
  'Thunder Schooner': () => cloud(3, 14, .85, '#6a6488') + cloud(44, 12, .7, '#6a6488') + P('M13 13L7 23h5l-3 10l11-14h-6l4-6Z', GOLD) + P('M60 11l-4 8h4l-3 8l10-11h-5l3-5Z', GOLD) +
    R(30, 4, 2.4, 29, DARK) + R(45, 8, 2.4, 25, DARK) + sail(32, 5, 28, 14, '#7a6cc0') + sail(47, 10, 28, 13, '#7a6cc0') + P('M29 10L17 29H29Z', CREAM) + P('M9 31H66L56 43H22Z', '#4d3c80') + L('M15 35h45', GOLD, 1.6) + flag(31, 5, 3, GOLD),
  'Comet Chaser': () => P('M2 40Q24 32 44 14L52 24Q30 34 2 40Z', ORANGE) + P('M8 38Q28 30 45 18L48 22Q32 31 8 38Z', GOLD) + star(55, 13, 11, '#fff3a6') + blimp(42, 32, 15, 6, BLUE, RED) + gondola(44, 39, 20, 6, CREAM) + star(14, 12, 4, W) + star(68, 36, 3, W),
  'Feather Frigate': () => R(33, 5, 2.6, 28, DARK) + each([[34, 10, -52, TEAL], [34, 16, -75, PINK], [35, 10, 48, GEM], [35, 17, 72, GOLD]], (x, y, a, f) => `<g transform="translate(${x} ${y + 12}) rotate(${a})">${P('M0 0Q-8-10 0-27Q8-10 0 0Z', f) + L('M0 0V-22', W, .9)}</g>`) +
    P('M8 33H62Q68 30 68 25Q73 38 58 43H22Q12 41 8 33Z', '#a8508a') + L('M14 37h46', GOLD, 1.6) + flag(34.5, 7, 4, RED),
  'Flying Lighthouse': () => P('M14 36H58L50 42L44 41L37 46L30 41L21 42Z', '#a9775a') + R(12, 33, 48, 4, GREEN, 2) + P('M28 34L31 14H41L44 34Z', W) + P('M30.2 19H41.8L42.5 25H29.4ZM28.8 29H43.2L43.7 34H28.2Z', RED) +
    R(28, 12, 16, 3, DARK) + R(31, 6, 10, 7, GOLD) + P('M29 7L36 1L43 7Z', RED) + P('M30 9L4 2V17ZM42 9L68 2V17Z', '#fff3a6') + balloon(11, 24, 6, VIOLET) + balloon(61, 24, 6, TEAL) + L('M11 30L18 34M61 30L54 34', DARK, .9),
  // ---- feasts
  'Makers\' Supper': () => ground(STONE) + person(15, TEAL, 38) + person(36, RED, 38) + person(57, VIOLET, 38) + R(5, 32, 62, 5, CREAM) + R(10, 37, 4, 8, DARK) + R(58, 37, 4, 8, DARK) +
    P('M19 31q0-7 7-7t7 7Z', ORANGE) + R(43, 25, 5, 7, GOLD) + E(54, 31, 6, 2, W) + L('M45.5 22v-3', RED, 2.5) + L('M23 20q-2-3 0-5M29 20q2-3 0-5', W, 1.6) + L('M36 2v5', INK, 1) + lantern(36, 6, RED, .9),
  'Bazaar Night': () => R(2, 3, 68, 43, '#3d2f6e', 6) + P('M59 7q8 2 6 11q-9 2-11-5q6 0 5-6Z', '#fff3a6') + star(9, 11, 2.5, W) + star(45, 8, 2, W) + ground('#8a6a8a') +
    each([[6, RED], [27, GOLD], [48, TEAL]], (x, f) => R(x + 2, 31, 14, 13, '#ffd98a') + P(`M${x} 32L${x + 9} 20L${x + 18} 32Z`, f) + awning(x, 31, 18, f, CREAM, 3)) + L('M6 16Q22 24 36 17T52 22', GOLD, .9) + each([[14, 20], [25, 20.5], [36, 17], [44, 19]], (x, y) => C(x, y + 1.5, 2.2, ORANGE)),
  'Blossom Week': () => ground() + P('M32 45Q36 34 33 26L26 20L29 18L35 23L37 14L40 15L39 25L47 20L49 23L40 30Q38 38 42 45Z', DARK) +
    each([[24, 17, 10], [48, 17, 10], [36, 11, 10.5], [15, 25, 7], [57, 26, 7]], (x, y, r) => C(x, y, r, '#ffa8c8')) + each([[22, 15], [36, 9], [49, 19], [30, 22], [43, 12], [15, 25], [57, 25]], (x, y) => C(x, y, 2.3, W) + C(x, y, .8, GOLD)) +
    each([[11, 37], [60, 39], [22, 34], [53, 33]], (x, y) => E(x, y, 2.4, 1.6, PINK)),
  'Captains\' Ball': () => ground('#8a4fbf') + L('M4 6Q36 18 68 6', DARK, 1) + each([[12, RED], [24, GOLD], [36, TEAL], [48, PINK], [60, VIOLET]], (x, f) => P(`M${x - 4} ${x === 36 ? 12 : x === 12 || x === 60 ? 8.5 : 11}h8l-4 7Z`, f)) +
    P('M13 44L22 26L31 44Z', RED) + C(22, 24, 4.5, '#f4b98a') + R(46, 29, 12, 15, '#2f4d8f') + C(52, 25, 4.5, '#f4b98a') + P('M43 22Q52 10 61 22Z', INK) + C(52, 19, 1.8, GOLD) + L('M52 31v10', GOLD, 1.4) +
    L('M27 32L37 29L46 32', '#f4b98a', 2.6) + L('M36 24v-6l5 1.5', INK, 1.4) + E(34.5, 24, 2, 1.6, INK),
  'Night of Telescopes': () => R(2, 3, 68, 43, '#3d2f6e', 6) + star(12, 12, 4) + star(30, 9, 2.5, W) + star(60, 25, 3, W) + C(58, 12, 6, '#fff3a6') + P('M3 42Q36 30 69 42Q68 46 63 46H9Q4 46 3 42Z', '#6a9a5a') +
    L('M31 30L22 44M31 30L40 44M31 30v13', '#e9bd7e', 2.4) + `<g transform="rotate(-28 31 27)">${R(16, 24, 22, 8, ORANGE) + R(38, 22.5, 9, 11, GOLD) + R(12, 25.5, 5, 5, STONE)}</g>` + person(53, RED, 44),
  'Procession of Giants': () => ground('#c9b6a0') + each([[15, 1, RED, GOLD], [37, 0, TEAL, PINK], [59, 2, VIOLET, ORANGE]], (x, d, f, g) =>
    R(x - 5, 37 + d, 3, 8 - d, DARK) + R(x + 2, 37 + d, 3, 8 - d, DARK) + P(`M${x - 9} ${39 + d}Q${x - 7} ${18 + d} ${x} ${18 + d}T${x + 9} ${39 + d}Z`, f) + C(x, 13 + d * 2, 8, '#f4b98a') +
    P(`M${x - 7} ${9 + d * 2}l1-7l3 4l3-5l3 5l3-4l1 7Z`, g) + C(x - 3, 13 + d * 2, 1.1, INK) + C(x + 3, 13 + d * 2, 1.1, INK) + L(`M${x - 3} ${17 + d * 2}q3 2.5 6 0`, INK, 1.2)),
  'Carnival of Colours': () => ground('#c9b6a0') + R(34.5, 12, 3, 32, DARK) + P('M36 9Q12 11 8 29Q22 23 36 27Q50 23 64 29Q60 11 36 9Z', W) + P('M36 9Q20 12 20 26Q28 24 36 27Z', RED) + P('M36 9Q52 12 52 26Q44 24 36 27Z', BLUE) + P('M36 9L8 29Q14 25 20 26Q22 13 36 9Z', GOLD) + P('M36 9L64 29Q58 25 52 26Q50 13 36 9Z', GREEN) + flag(36, 9, 6, PINK) +
    each([[12, 38, PINK], [22, 34, TEAL], [50, 35, ORANGE], [61, 39, VIOLET]], (x, y, f) => L(`M${x} ${y}V44`, INK, .7) + E(x, y - 1, 4, 5, f)) + each([[7, 7, RED], [17, 4, TEAL], [56, 5, ORANGE], [66, 13, VIOLET], [27, 35, GOLD], [45, 33, RED]], (x, y, f) => R(x - 1.5, y - 1.5, 3.4, 3.4, f)),
  'Good Neighbours\' Day': () => ground() + house(4, 18, 18, RED, CREAM, 11) + house(50, 18, 18, TEAL, CREAM, 11) + door(9, 46, 8, 11) + door(55, 46, 8, 11) +
    L('M13 17Q36 30 59 17', DARK, 1) + P('M21 21h7l-4 6ZM32 23h8l-4 7ZM44 21h7l-3 6Z', GOLD) + person(30, VIOLET) + person(42, ORANGE) + L('M32 38L40 38', '#f4b98a', 2.4) +
    P('M36 16c-9-6-6-13-2-12q2 .5 2 3q0-2.500 2-3c4-1 7 6-2 12Z', PINK),
};

// declared as functions so the table above may use them
function gearAt(x, y, r, f) {
  return L(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `M${(x + c * r * .8).toFixed(1)} ${(y + s * r * .8).toFixed(1)}l${(c * r * .32).toFixed(1)} ${(s * r * .32).toFixed(1)}`; }).join(''), f, +(r * .36).toFixed(1)) +
    C(x, y, r * .85, f) + C(x, y, r * .35, CREAM);
}
function kite(x, y, s, a, b) {
  return P(`M${x} ${y - s}L${x + s * .75} ${y}L${x} ${y + s}L${x - s * .75} ${y}Z`, a) + P(`M${x} ${y - s}L${x + s * .75} ${y}H${x}ZM${x} ${y}V${y + s}L${x - s * .75} ${y}Z`, b);
}
function butterfly(x, y, s, f) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${P('M0 0Q-9-9-8-1Q-9 2-4 2Q-7 7-2 6L0 2L2 6Q7 7 4 2Q9 2 8-1Q9-9 0 0Z', f) + L('M0-2v7M0-2l-2-3M0-2l2-3', INK, 1.1)}</g>`;
}

// ---- constellations: chains of points "x,y x,y ..." inside the dark panel
const SKY = {
  'The Kettle': ['22,20 20,35 27,40 45,40 52,35 50,20 22,20', '26,20 29,9 43,9 46,20', '52,30 59,26 63,17', '22,25 11,20 14,31 21,33'],
  'The Heron': ['62,14 48,9 40,13 44,20 38,26 27,25 12,34', '38,26 44,32 34,35 27,25', '34,35 35,41 30,42', '44,32 47,41 52,42'],
  'The Ladder': ['24,40 31,7', '42,40 49,7', '26,32 44,32', '28,23 46,23', '30,14 48,14'],
  'The Fox': ['14,14 23,18 32,11 30,23 22,32 13,24 14,14', '30,23 45,24 49,40', '22,32 27,40', '45,24 56,30 63,20 60,11 52,21 45,24'],
  'The Compass': ['36,6 41,18 55,23 41,28 36,40 31,28 17,23 31,18 36,6', '36,23 44,14', '36,23 28,32'],
  'The Whale': ['11,27 16,18 31,15 46,21 55,27 62,19 57,13', '55,27 66,27 62,19', '55,27 45,35 27,38 15,34 11,27', '30,15 28,9 22,6', '28,9 35,6'],
  'The Key': ['18,14 28,12 33,21 28,31 18,29 13,21 18,14', '33,21 48,22 61,23', '52,22 52,33', '61,23 61,35'],
  'The Umbrella': ['10,25 18,12 36,6 54,12 62,25 49,21 36,25 23,21 10,25', '36,6 36,25 36,37 32,42 27,37'],
  'The Snail': ['9,40 27,40 51,40 62,34 61,23 66,14', '61,23 56,15', '27,40 18,29 22,14 36,9 48,17 47,30 36,33 29,27 33,19 40,22'],
};
const constellation = (chains, dots) => R(3, 2, 66, 44, '#3b2a6b" fill-opacity=".82', 8) +
  `<g stroke="none">${chains.map(c => L('M' + c.replace(/ /g, 'L'), '#cbbcf5', 1.1)).join('')}` +
  [...new Set(chains.join(' ').split(' '))].map(p => { const [x, y] = p.split(',').map(Number); return star(x, y, 2.9, '#fff3a6'); }).join('') +
  Array.from({ length: dots }, (_, i) => C(64 - i * 4.5, 42, 1.4, '#fff')).join('') + '</g>';

const plain = () => ground() + house(22, 28, 20, RED) + door(32, 46, 8, 12);

export function building(i) {
  const card = CARDS[i], name = card?.name;
  const body = Object.hasOwn(SKY, name) ? constellation(SKY[name], card.e + 1) : Object.hasOwn(ART, name) ? ART[name]() : plain();
  return `<svg class="bd" viewBox="0 0 72 48" aria-hidden="true"><g stroke="${INK}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
