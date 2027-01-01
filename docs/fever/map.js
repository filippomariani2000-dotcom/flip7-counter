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
