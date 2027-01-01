// Original inline-SVG art for Sky Marvels. Strings only, no DOM.
import { MARVELS } from './cards.js';

export const KIND_COLOR = { work: '#9a5b13', trade: '#0c7a70', garden: '#3f7d1f', wind: '#b3382c', star: '#5b3fa3', feast: '#b02a72' };

// ---- shape helpers
const INK = '#2b1d33';
const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const E = (x, y, rx, ry, f) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const R = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
// Fine detail: drawn on finished work only.
const D = s => s.replace(/<(path|circle|ellipse|rect) /g, '<$1 class="d" ');
const each = (a, f) => a.map(v => f(...[].concat(v))).join('');
const star = (x, y, r, f) => P('M' + Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI * i / 5, q = i % 2 ? r * .45 : r;
  return `${+(x + q * Math.sin(a)).toFixed(1)} ${+(y - q * Math.cos(a)).toFixed(1)}`;
}).join('L') + 'Z', f);

// ---- icons
const svg = (cls, body, line = INK, w = 1.4) =>
  `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

const GOOD = {
  t: // a log lying aslant
    P('M2.500 13.500L13.500 3.500Q18 1.500 21 5.500Q23 9 20.500 11.500L10 21Z', '#8a5228') + E(6.300, 17.200, 4.600, 5.200, '#e9bd7e') +
    C(6.300, 17.200, 1.800, 'none') + L('M10 11L15 6.500M13.500 14L19 9', '#5a3214', 1.300),
  c: // a stacked-up ingot
    P('M6.500 6H17.500L19.500 11H4.500Z', '#ffc271') + P('M4.500 11H19.500L22.500 20H1.500Z', '#e8731c') + L('M7 14.500H12', '#ffd9a8', 1.600),
  x: // a pointed gem
    P('M12 1L20 8V16L12 23L4 16V8Z', '#27cbe8') + P('M12 1L15.500 8.500L12 23L8.500 8.500Z', '#a9f2ff') + L('M4 8L8.500 8.500H15.500L20 8', INK, 1),
  s: // a bolt of cloth with its end hanging loose
    P('M4 8H15V22L12.500 20L10 22L7 20L4 22Z', '#f2557a') + R(2.500, 3, 19, 8, 4, '#e0325c') + E(18, 7, 3.500, 4, '#ffb3c4') +
    C(18, 7, 1.200, '#e0325c') + L('M7 14V18M11.500 14V18', '#ffc6d2', 1.400),
};
export const good = g => svg(`good g-${g}`, GOOD[g]);

const W = '#fff';
const KIND_ICON = {
  work: P('M10 2H14L14.600 5L17 6L19.600 4.400L21.600 7.600L19.400 9.800L19.800 12L22.500 13L21.400 16.600L18.400 16.200L16.800 18L17.500 21L14 22.300L12.500 19.700H10.500L8.600 22L5.500 20.300L6.500 17.400L5 15.700L2 16L1.300 12.300L4.100 11L4.400 9L2.400 6.800L4.700 3.900L7.300 5.600L9.400 4.800Z', W) + C(12, 12, 3.500, 'none'),
  trade: P('M4 3H20L23 9Q21 12 18.500 9.500Q16 12.500 14 9.500Q12 12.500 10 9.500Q8 12.500 5.500 9.500Q3 12 1 9Z', W) + R(3.500, 15, 17, 7, 1, W) + L('M5 12V15M19 12V15', W, 2),
  garden: R(10, 14, 4, 8, 1, W) + P('M12 1.500Q18 1.500 18 7Q23 9 21 13.500Q19 17 12 16Q5 17 3 13.500Q1 9 6 7Q6 1.500 12 1.500Z', W),
  wind: E(12, 8, 11, 6.500, W) + L('M7 13.500L9 17M17 13.500L15 17', W, 1.600) + P('M7 17H17L15 21.500H9Z', W),
  star: star(12, 12.500, 11, W),
  feast: L('M12 1V4', W, 2) + R(7, 3.500, 10, 3, 1, W) + E(12, 13, 8.500, 7, W) + R(8, 19, 8, 3, 1, W) + L('M12 7V19', INK, .8),
};
const coin = (x, y, r) => C(x, y, r, '#ffc93c') + C(x, y, r * .6, '#ffe48a');
const ICON = {
  coin: coin(12, 12, 10.500) + L('M12 8.500V15.500', '#a86e00', 2.200),
  point: P('M6 13L3 22L7 20.500L9 23L12 15L15 23L17 20.500L21 22L18 13Z', '#3b78d8') + C(12, 9.500, 8.500, '#3fa34d') +
    C(12, 9.500, 5.500, '#fff6d6') + L('M10 12.500Q8 10 10 6.500M14 12.500Q16 10 14 6.500', '#2f7d2a', 1.800),
  sail: P('M11 2Q3 7 3 14H11Z', '#fff4dc') + P('M13.500 4Q20 8 21 14H13.500Z', '#f2704f') + L('M12.200 2V17', INK, 1.800) + P('M2 16H22Q20 22 15 22H9Q4 22 2 16Z', '#a8652f'),
  star: star(12, 12.500, 11, '#ffd23f'),
  race: L('M4 2V22', INK, 2.400) + R(5, 3, 16, 12, 1, W) + D(P('M5 3H10.300V7H5ZM15.600 3H21V7H15.600ZM10.300 7H15.600V11H10.300ZM5 11H10.300V15H5ZM15.600 11H21V15H15.600Z', INK)),
  left: P('M11 3L2 12L11 21V15.500H22V8.500H11Z', '#ffd23f'),
  right: P('M13 3L22 12L13 21V15.500H2V8.500H13Z', '#ffd23f'),
  deal: L('M2 9Q12 15 22 9', '#8a5228', 1.800) + L('M2 4Q12 10 22 4M6 7V12M18 7V12', '#8a5228', 1.200) + L('M2 2V12M22 2V12', INK, 2) +
    coin(12, 17, 6) + L('M11 15.500L12.500 14.500V19.500', INK, 1.300),
  sell: coin(13, 6.500, 5.500) + P('M1 14H6Q10 13 13 15.500H16Q18 17 15.500 18H11L16 18.500L21 15Q24 15.500 22.500 17.500L16 22.500H6L1 21Z', '#f4b98a'),
  part: P('M2 22V12Q2 2 12 2Q22 2 22 12V22H16V13Q16 8 12 8Q8 8 8 13V22Z', '#c9b6f2') + L('M3 15H7M17 15H21M5 7.500L9 10M19 7.500L15 10M12 3V7', '#6a55a8', 1.200),
  back: R(4, 1, 16, 22, 3, '#3d6fc4') + R(6.500, 3.500, 11, 17, 1.500, '#8fd0f5') + P('M8 13H16L14 16L12 18.500L10 16Z', '#9a6a48') + P('M8 13Q12 10 16 13Z', '#6cbf4b') + star(12, 7.500, 2.800, '#ffd23f'),
  kinds: Object.values(KIND_COLOR).map((c, i) => C(5 + 7 * (i % 3), i < 3 ? 8 : 16, 3.200, c)).join(''),
};
export const icon = name => name === 'kinds' ? svg('i-kinds', ICON.kinds, W, .8)
  : KIND_ICON[name] ? svg(`i-${name}`, KIND_ICON[name], INK, .6) : svg(`i-${name}`, ICON[name]);

// ---- marvels: 320 x 180, three parts each
const cloud = (x, y, s) => `<g opacity=".55" transform="translate(${x} ${y}) scale(${s})">${P('M0 12Q0 4 9 5Q13-4 24 1Q36-2 36 8Q44 9 42 14H2Z', W)}</g>`;
const house = (x, y, roof, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${R(-9, -14, 18, 15, 2, '#fff1d8') + P('M-13-12L0-25L13-12Z', roof) + R(-3, -8, 6, 9, 2, '#8a5a3a')}</g>`;
const scene = roofs => `<rect width="320" height="180" fill="#6fbbea"/><rect y="95" width="320" height="85" fill="#93d0f2"/>` +
  cloud(14, 20, 1) + cloud(262, 48, .9) + cloud(8, 104, .7) +
  `<g stroke="${INK}" stroke-width="1.2" stroke-linejoin="round">` +
  P('M18 152L40 166L62 164L90 176L130 171L160 180L196 170L232 175L258 163L284 165L302 152Z', '#a9775a') +
  P('M62 164L90 176L100 160ZM160 180L196 170L170 158ZM258 163L284 165L270 154Z', '#8d5f47') +
  R(12, 144, 296, 12, 6, '#6cbf4b') + each(roofs, house) + '</g>';

const bell = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${L('M0-9V0', '#6b4322', 3) + P('M-4 0Q-11 2-11 14L-15 21H15L11 14Q11 2 4 0Z', '#f4a62a') + C(0, 23, 3.500, '#b96a14') + D(L('M-6 6Q-7 11-7 15', '#ffe0a0', 2.500))}</g>`;
const beast = (x, y, body, mane) => `<g transform="translate(${x} ${y})">${R(-1.500, -30, 3, 54, 1, '#ffd23f') + E(0, 4, 15, 9, body) + E(13, -7, 7, 7, body) +
  P('M10-13L12-21L16-13Z', mane) + P('M-13 2Q-24 0-21 14Q-17 8-12 9Z', mane) + R(-10, 9, 4, 13, 2, body) + R(5, 9, 4, 13, 2, body) + D(C(15, -8, 1.600, INK) + R(-7, -4, 12, 7, 2, mane))}</g>`;

// Each: roofs [x, y, colour, scale], optional fixed scenery, then the three parts.
const ART = [
  { // Lantern Whale
    roofs: [[40, 146, '#e8604c'], [68, 146, '#5b3fa3', .7], [282, 146, '#0c9a8a']],
    back: L('M135 118L128 146M185 118L192 146', '#7a5636', 5),
    parts: [
      P('M104 84Q72 86 58 66Q30 72 18 44Q42 40 56 52Q54 28 76 16Q88 40 70 58Q82 70 106 62Z', '#3f7fd0') + D(L('M30 49Q46 50 58 62M72 27Q72 45 64 55', '#9cc8f5', 2.500)),
      P('M100 74Q104 36 160 34Q232 32 234 82Q232 122 172 122Q112 122 100 74Z', '#4f93e0') + P('M108 91Q150 104 233 89Q224 121 172 121Q125 121 108 91Z', '#cfe6fb') +
        P('M148 88Q140 112 166 110Q168 96 162 90Z', '#3f7fd0') + D(C(208, 70, 6, W) + C(209.500, 71, 3.200, INK) + L('M210 88Q220 93 230 85', INK, 2) + L('M135 106Q170 118 205 106M150 114Q170 119 190 114', '#8ebbe6', 2) + L('M168 33Q164 20 154 18M169 33Q174 20 186 19', W, 3)),
      C(274, 86, 31, '#fff3a6') + L('M206 38Q242 2 274 48', '#7a5636', 5) + R(261, 47, 26, 11, 4, '#b96a14') + E(274, 83, 22, 27, '#ffb52e') + R(262, 108, 24, 9, 3, '#b96a14') +
        L('M274 117V128', '#e8604c', 4) + D(E(274, 83, 9, 25, '#ffd96b') + E(274, 85, 4, 10, '#fff8d0')),
    ],
  },
  { // Upside-Down Orchard
    roofs: [[38, 146, '#e8604c'], [282, 146, '#5b3fa3'], [256, 146, '#e8a23c', .7]],
    back: L('M60 30V146M260 30V146', '#e9d3a8', 2),
    parts: [
      L('M152 38Q128 34 118 20T84 14M168 38Q192 34 202 20T236 14M156 36Q146 22 148 6M166 36Q176 22 172 5M118 20Q118 10 128 5M202 20Q204 10 194 6M100 14Q96 24 82 28M220 14Q224 24 238 28', '#8a5228', 6) +
        P('M58 40Q66 24 98 32Q120 22 160 30Q200 22 222 32Q254 24 262 40Q250 56 160 54Q70 56 58 40Z', '#8b5e3c') + D(C(92, 42, 4, '#b98a62') + C(132, 38, 3, '#b98a62') + C(206, 43, 4, '#b98a62') + C(236, 38, 2.500, '#b98a62')),
      P('M150 43H170L168 66Q196 70 232 66L234 76Q194 86 170 80L170 100H150V80Q126 86 86 76L88 66Q124 70 152 66Z', '#a0622f') +
        each([[86, 72, 22], [118, 82, 17], [160, 102, 22], [202, 82, 17], [234, 72, 22]], (x, y, r) => E(x, y, r * 1.250, r * .8, '#4fa838') + D(E(x - 5, y - 3, r * .6, r * .3, '#8fd06a'))),
      each([[72, 108, '#e8453c'], [106, 118, '#ffb020'], [140, 132, '#e8453c'], [180, 132, '#ffb020'], [214, 118, '#e8453c'], [248, 108, '#ffb020']], (x, y, f) =>
        L(`M${x} ${y - 20}V${y - 9}`, '#5a3a1c', 2.500) + C(x, y, 11, f) + D(E(x - 4, y - 4, 3, 2, '#fff6c8') + P(`M${x} ${y - 10}q7-8 12-2q-6 5-12 2Z`, '#6cbf4b'))),
    ],
  },
  { // Thousand Bells
    roofs: [[36, 146, '#5b3fa3', .8], [284, 146, '#e8604c', .8]],
    parts: [
      R(96, 42, 13, 104, 3, '#b0703a') + R(211, 42, 13, 104, 3, '#b0703a') + R(90, 140, 25, 9, 3, '#8a8296') + R(205, 140, 25, 9, 3, '#8a8296') +
        P('M76 46Q120 34 160 8Q200 34 244 46L240 54H80Z', '#d8473a') + R(90, 54, 140, 9, 3, '#8a5228') + C(160, 9, 6, '#ffd23f'),
      bell(129, 72, .9) + bell(160, 72, 1.350) + bell(191, 72, .9) + bell(138, 112, .75) + bell(182, 112, .75),
      each([0, 1], i => `<g${i ? ' transform="matrix(-1 0 0 1 320 0)"' : ''}>${L('M78 74Q65 94 78 114', '#fff3a6', 6) + L('M61 62Q40 94 61 126', '#ffd23f', 6) + L('M44 51Q15 94 44 137', '#ffb52e', 6)}</g>`),
    ],
  },
  { // Crystal Staircase
    roofs: [[264, 146, '#e8604c'], [290, 146, '#0c9a8a', .75]],
    parts: [
      each([[30, 132], [52, 119], [74, 106], [96, 93]], (x, y) => R(x, y, 26, 147 - y, 3, '#5fd6ee') + D(R(x, y, 26, 5, 2, '#d5faff') + L(`M${x + 7} ${y + 10}L${x + 18} 140`, '#a9ecfa', 3))),
      R(128, 80, 74, 13, 4, '#9a7df0') + P('M134 93H152L143 146ZM178 93H196L187 146Z', '#b9a4f7') + L('M134 80V64M156 80V64M178 80V64M198 80V64', '#ffd23f', 3) + L('M132 64H200', '#ffd23f', 4) +
        D(R(132, 82, 66, 3, 1, '#d9ccff') + star(165, 106, 8, '#fff3a6')),
      P('M210 86L220 70H234V55H248L272 55L280 80L262 100L230 100Z', '#7ee0f2') + P('M238 55L246 22L256 6L266 22L272 55Z', '#ff9fd0') + P('M222 70L226 38L233 28L240 40L238 55H234V70Z', '#9a7df0') + P('M272 55L276 34L284 26L290 40L280 80Z', '#9a7df0') +
        D(P('M256 6L261 22L258 55H250Z', '#ffd3ea') + star(292, 14, 8, '#fff3a6') + star(218, 20, 5, '#fff3a6')),
    ],
  },
  { // Giant's Kite
    roofs: [[236, 146, '#e8604c'], [262, 146, '#5b3fa3', .75], [288, 146, '#0c9a8a', .9]],
    back: L('M198 130L244 146', '#f4ead0', 2),
    parts: [
      L('M188 130Q170 152 140 134T90 128T34 92', '#ff7aa8', 5) + each([[158, 142, '#ffd23f'], [116, 131, '#5fd6ee'], [76, 123, '#a6e05a'], [46, 104, '#ffd23f']], (x, y, f) => P(`M${x} ${y}l-11-10v20ZM${x} ${y}l11-10v20Z`, f)),
      P('M198 2L262 60L198 134L134 60ZM198 13L147 60L198 120L249 60Z', '#a0622f').replace('/>', ' fill-rule="evenodd"/>') + R(194, 12, 8, 110, 2, '#a0622f') + R(146, 56, 104, 8, 2, '#a0622f') + C(198, 60, 7, '#ffd23f'),
      P('M192 19V54H153Z', '#f2557a') + P('M204 19L243 54H204Z', '#ffd23f') + P('M153 66H192V111Z', '#5fd6ee') + P('M204 66H243L204 111Z', '#9a7df0') + D(star(181, 42, 6, W) + C(216, 81, 5, W)),
    ],
  },
  { // Clockwork Moon
    roofs: [[284, 146, '#e8604c'], [30, 146, '#0c9a8a', .75]],
    parts: [
      each([[65, 118, 27, '#d98e32'], [49, 72, 18, '#b9bfd0'], [95, 83, 13, '#e8604c']], (x, y, r, f) =>
        L(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `M${(x + c * r * .9).toFixed(1)} ${(y + s * r * .9).toFixed(1)}l${(c * r * .28).toFixed(1)} ${(s * r * .28).toFixed(1)}`; }).join(''), f, r * .34) + C(x, y, r, f) + D(C(x, y, r * .38, '#fff1d8') + C(x, y, r * .14, INK))),
      P('M122 146L128 92H184L190 146Z', '#8d7bc4') + C(156, 96, 35, '#ffd23f') + C(156, 96, 27, '#fffaf0') + D(L('M156 73V78M156 114V119M133 96H138M174 96H179M140 80L143 83M172 80L169 83M140 112L143 109M172 112L169 109', INK, 2.500) + L('M156 96V79M156 96L170 104', '#d8473a', 4) + C(156, 96, 4, INK) + R(149, 134, 14, 12, 6, '#4d3c80')),
      L('M250 100V146', '#b9bfd0', 8) + C(248, 55, 47, '#fff0a8') + D(C(232, 40, 10, '#f0d878') + C(268, 66, 13, '#f0d878') + C(236, 78, 6, '#f0d878') + C(270, 30, 5, '#f0d878') + L('M236 57q6 6 12 0', INK, 2.500) + star(188, 22, 7, W) + star(306, 106, 5, W)),
    ],
  },
  { // Singing Waterfall
    roofs: [[38, 146, '#e8604c'], [66, 146, '#5b3fa3', .75], [288, 146, '#0c9a8a', .85]],
    back: P('M98 146L108 62L126 52H142V72H178V52H194L212 62L222 146Z', '#a9775a') + P('M104 62Q126 40 144 56H142L108 64ZM176 56Q196 40 214 62L194 54Z', '#6cbf4b') + P('M112 80L126 100L108 118ZM208 84L196 108L214 124Z', '#8d5f47'),
    parts: [
      E(160, 150, 84, 15, '#2f8fd8') + E(160, 148, 66, 9, '#63b8f0') + D(L('M100 150h18M204 152h18M146 159h28', W, 2.500) + E(102, 141, 9, 4, '#6cbf4b') + C(104, 138, 3.500, '#ff9fd0')),
      P('M142 52Q160 46 178 52L182 140Q172 150 160 143Q148 150 138 140Z', '#a4e4ff') + D(L('M150 62V130M161 58V118M171 66V134', W, 3.500) + L('M200 104v-18l12-3v17', INK, 3) + E(197, 105, 4, 3, INK) + E(209, 101, 4, 3, INK) + L('M118 96v-16q8 2 8 9', INK, 3) + E(115, 96, 4, 3, INK)),
      each(['#f25555', '#ff9b30', '#ffe14a', '#5cc95a', '#4a8fe8', '#9a6ae0'].map((c, i) => [c, i]), (c, i) => {
        const r = 128 - i * 7; return L(`M${160 - r} 138A${r} ${r + 2} 0 0 1 ${160 + r} 138`, c, 7.200);
      }),
    ],
    order: [2, 0, 1], // the rainbow stands behind the rock
  },
  { // Wandering Carousel
    roofs: [[30, 146, '#5b3fa3', .85], [292, 146, '#e8604c', .85]],
    parts: [
      E(160, 140, 106, 13, '#8a4fbf') + R(54, 128, 212, 12, 0, '#b476e0') + E(160, 128, 106, 12, '#f0c9ff') + D(each([72, 104, 136, 184, 216, 248], x => C(x, 140, 4, '#ffd23f'))) + L('M92 150l-7 8M228 150l7 8', '#6b4322', 6),
      beast(99, 101, '#fff1d8', '#e8604c') + beast(160, 103, '#f2a23c', '#7a4a2a') + beast(221, 101, '#8fd0f5', '#5b3fa3'),
      P('M48 66Q120 48 160 18Q200 48 272 66Z', '#f2557a') + P('M160 18L104 66H132ZM160 18L188 66H216Z', '#fff1d8') +
        P('M48 66H272Q258 84 244 69Q230 84 216 69Q202 84 188 69Q174 84 160 69Q146 84 132 69Q118 84 104 69Q90 84 76 69Q62 84 48 66Z', '#ffd23f') + L('M160 18V5', '#8a5228', 3) + P('M160 4L182 9L160 15Z', '#3fa34d'),
    ],
  },
];

// An unfinished part: the same shapes, pale, with a dashed edge.
const ghost = (s, edge) => s.replace(/<(path|circle|ellipse|rect) class="d"[^>]*\/>/g, '').replace(/<(path|circle|ellipse|rect) ([^>]*)\/>/g, (_, tag, a) => {
  const line = a.includes('fill="none"'), w = +(/stroke-width="([\d.]+)"/.exec(a)?.[1] || 0);
  const geo = a.replace(/ (fill|stroke|stroke-width|stroke-linecap)="[^"]*"/g, '');
  return line ? `<${tag} ${geo} fill="none" stroke="${edge}" stroke-opacity=".9" stroke-width="${Math.min(w, 3)}" stroke-dasharray="5 4"/>`
    : `<${tag} ${geo} fill="#fff" fill-opacity=".35" stroke="${edge}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
});

export function marvel(m, built, next = null) {
  const a = ART[m];
  const part = i => {
    const done = built.includes(i), cls = `part p${i} ${done ? 'done' : 'ghost'}${next === i ? ' next' : ''}`;
    return `<g class="${cls}" stroke-linejoin="round"${done ? ` stroke="${INK}" stroke-width="1.4"` : ''}>${done ? a.parts[i] : ghost(a.parts[i], next === i ? '#fff06a' : '#fff')}</g>`;
  };
  const back = a.back ? `<g stroke="${INK}" stroke-width="1.2" stroke-linejoin="round">${a.back}</g>` : '';
  // `order` lists the parts from back to front; a part that comes before the fixed scenery in it is drawn behind it.
  const body = a.order ? part(a.order[0]) + back + a.order.slice(1).map(part).join('') : back + [0, 1, 2].map(part).join('');
  return `<svg class="mv" viewBox="0 0 320 180" width="100%" role="img" aria-label="${MARVELS[m].name.replace(/'/g, '&#39;')}">${scene(a.roofs)}${body}</svg>`;
}
