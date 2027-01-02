// The three isles: eighteen villages, the roads and the boats between them. Own places, own shape. No DOM.
/** Villages 0-5 are on the first isle, 6-11 on the second, 12-17 on the third. x and y are places on a 390 x 332 map. */
export const VILLAGES = [
  ['Nebbia', 42, 46, 0], ['Tordo', 108, 38, 1], ['Gancio', 166, 84, 2], ['Muschio', 40, 116, 0], ['Lumaca', 104, 112, 1], ['Ancora', 76, 180, 0],
  ['Fico', 234, 42, 3], ['Sirena', 300, 38, 2], ['Vespa', 350, 86, 0], ['Cicala', 236, 116, 2], ['Origano', 298, 112, 3], ['Tufo', 346, 174, 3],
  ['Grotta', 152, 208, 1], ['Campana', 222, 200, 2], ['Sughero', 60, 268, 2], ['Rospo', 136, 284, 3], ['Fionda', 212, 280, 1], ['Civetta', 298, 256, 1],
].map(([name, x, y, herb], i) => ({ name, x, y, herb, isle: Math.floor(i / 6) }));
export const HERBS = ['🌿', '🍄', '🍯', '🍋'], HERB_NAMES = ['mint', 'mushroom', 'honey', 'lemon'];
/** What never grows on each isle; the remedy of that isle always needs it. */
export const MISSING = [3, 1, 0];
export const ROADS = [[0, 1], [0, 3], [1, 2], [1, 4], [2, 4], [3, 4], [3, 5], [4, 5], [6, 7], [6, 9], [7, 8], [7, 10], [9, 10], [8, 11], [10, 11], [12, 13], [12, 14], [12, 15], [14, 15], [15, 16], [13, 16], [16, 17], [13, 17]];
export const BOATS = [[2, 6], [5, 12], [9, 13], [11, 17]];
export const HOME = 13; // the first kitchen, where everybody starts
export const NEAR = VILLAGES.map((_, v) => [...ROADS, ...BOATS].filter(e => e.includes(v)).map(([a, b]) => (a === v ? b : a)));
/** Steps from every village to every other. */
export const DIST = VILLAGES.map((_, from) => {
  const d = Array(VILLAGES.length).fill(-1), q = [from]; d[from] = 0;
  for (const v of q) for (const n of NEAR[v]) if (d[n] < 0) { d[n] = d[v] + 1; q.push(n); }
  return d;
});

/* ---------- the big map: ten villages on each isle, longer roads and five boats ---------- */
const BIG = [
  ['Nebbia', 38, 44, 0], ['Tordo', 98, 36, 1], ['Gancio', 158, 52, 2], ['Muschio', 34, 106, 1], ['Lumaca', 94, 98, 0], ['Timone', 154, 114, 1], ['Cardo', 42, 168, 2], ['Ortica', 104, 158, 0], ['Ancora', 62, 224, 1], ['Fanale', 124, 214, 0],
  ['Fico', 228, 38, 3], ['Sirena', 290, 44, 2], ['Vespa', 350, 38, 0], ['Cicala', 222, 100, 0], ['Origano', 286, 106, 3], ['Pigna', 352, 100, 2], ['Melone', 236, 162, 3], ['Corvo', 300, 168, 0], ['Scoglio', 354, 164, 3], ['Tufo', 332, 226, 2],
  ['Campana', 194, 228, 2], ['Lanterna', 256, 232, 1], ['Grotta', 40, 292, 1], ['Sughero', 104, 284, 2], ['Riccio', 166, 290, 3], ['Bottone', 228, 296, 1], ['Civetta', 294, 290, 3], ['Tamburo', 352, 300, 2], ['Rospo', 72, 352, 3], ['Fionda', 262, 354, 1],
];
/** Everything about a map in one place: isles of `each` villages, steps between them, and the numbers of a game played on it. */
function atlas(villages, each, home, roads, boats, hull, high, more) {
  const near = villages.map((_, v) => [...roads, ...boats].filter(e => e.includes(v)).map(([a, b]) => (a === v ? b : a)));
  const dist = villages.map((_, from) => { const d = Array(villages.length).fill(-1), q = [from]; d[from] = 0; for (const v of q) for (const n of near[v]) if (d[n] < 0) { d[n] = d[v] + 1; q.push(n); } return d; });
  return { villages, each, home, roads, boats, near, dist, hull, high, ...more };
}
/** New sick on each day, per difficulty: one number for every third of the game. `first` are the sick villages of each isle at the start. */
export const MAPS = [
  atlas(VILLAGES, 6, HOME, ROADS, BOATS, [[0, 1, 2, 4, 5, 3], [6, 7, 8, 11, 10, 9], [12, 13, 17, 16, 15, 14]], 318, { turns: 24, kitchens: 3, surges: [5, 10, 15, 20], need: 6, most: 2,
    levels: [{ cases: [2, 2, 3], first: [2, 1], help: 3 }, { cases: [2, 3, 3], first: [2, 2], help: 2 }, { cases: [3, 3, 4], first: [3, 2], help: 2 }] }),
  atlas(BIG.map(([name, x, y, herb], i) => ({ name, x, y, herb, isle: Math.floor(i / 10) })), 10, 20,
    [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 6], [4, 5], [4, 7], [6, 7], [6, 8], [7, 9], [8, 9], [10, 11], [11, 12], [10, 13], [11, 14], [12, 15], [13, 14], [14, 17], [15, 18], [13, 16], [16, 17], [17, 19], [18, 19],
      [20, 21], [20, 24], [21, 25], [21, 26], [22, 23], [23, 24], [24, 25], [25, 29], [26, 27], [27, 29], [22, 28], [23, 28]],
    [[2, 10], [8, 22], [9, 20], [16, 20], [19, 27]], [[0, 1, 2, 5, 9, 8, 6, 3], [10, 11, 12, 15, 18, 19, 17, 16, 13], [22, 23, 24, 20, 21, 26, 27, 29, 28]], 390, { big: 1, turns: 30, kitchens: 4, surges: [6, 12, 18, 24], need: 8, most: 3,
      levels: [{ cases: [2, 3, 3], first: [2, 1, 1], help: 4 }, { cases: [3, 3, 3], first: [2, 1, 1], help: 3 }, { cases: [3, 3, 4], first: [3, 2, 1], help: 3 }] }),
];
/** The map a game is played on. Games begun before there were two have the small one. */
export const mapOf = st => MAPS[st?.big ? 1 : 0];

/* ---------- the land: trees and hills where there is room for them, always in the same places ---------- */
const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
const off = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy); };
/** [x, y, isle, kind] for each tree or hill, and [x, y] for each wave. */
export function scenery(m) {
  const v = m.villages, land = [], waves = [], polys = m.hull.map(h => h.map(i => v[i])), ways = [...m.roads, ...m.boats].map(([a, b]) => [v[a], v[b]]);
  for (let y = 12, i = 0; y < m.high; y += 11) for (let x = 10 + (i % 2) * 6; x < 384; x += 12, i++) {
    const p = { x: x + (i * 7) % 5, y: y + (i * 5) % 6 }, edge = polys.map(q => (inside(p, q) ? 0 : Math.min(...q.map((a, j) => off(p, a, q[(j + 1) % q.length]))))), coast = Math.min(...edge), isle = coast < 17 ? edge.indexOf(coast) : -1;
    if (v.some(a => Math.abs(a.x - p.x) < 30 && p.y - a.y > -24 && p.y - a.y < 40) || ways.some(([a, b]) => off(p, a, b) < 9)) continue;
    if (isle >= 0) { if (!land.some(l => Math.hypot(l[0] - p.x, l[1] - p.y) < 14)) land.push([p.x, p.y, isle, i % 3]); } else if (coast > 38 && !waves.some(l => Math.hypot(l[0] - p.x, l[1] - p.y) < 30)) waves.push([p.x, p.y]);
  }
  return { land, waves };
}
