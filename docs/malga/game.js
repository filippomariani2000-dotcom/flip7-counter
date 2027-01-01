// Malga: a mountain farm through the seasons. Players send helpers, one at a time, to the places of the village; the first
// to reach a place gets the most. After every autumn comes winter, when people and animals must be fed. No DOM.
// Rules of our own: the texts in rules.js must say what this file does.
import * as C from '../party/core.js';
import { seating, after, may } from '../table/common.js';
export const MIN = 1, SUGGESTED = [2, 5];
export const OPTS = {
  big: { label: 'Farm', def: 0, vals: [[0, 'Classic'], [1, 'Grand: 1 year more, everything bigger']] },
  years: { label: 'Length', def: 3, vals: [[2, 'Short: 2 years'], [3, 'Normal: 3 years'], [4, 'Long: 4 years']] },
  map: { label: 'Mountain', def: 0, vals: [[0, 'The same for all'], [1, 'Different for each farm']] },
  fair: { label: 'Village prizes', def: 1, vals: [[1, 'Three, drawn by chance'], [0, 'None']] },
};
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
/* ---------- pieces ---------- */
// Goods: wood, stone, wild food, rye, milk, cheese, hay, coins. The grand farm (`big` on the table and on each farm) adds apples and pigs,
// a level by the river, orchards, talents, requests, feasts, firewood, more places, workshops and prizes. In the classic game none of that exists.
export const GOODS = ['w', 's', 'f', 'r', 'm', 'c', 'h', 'o'];
export const KINDS = ['g', 's', 'k']; // goats, sheep, cows
export const kinds = f => (f.big ? [...KINDS, 'p'] : KINDS), goods = f => (f.big ? ['w', 's', 'f', 'a', 'r', 'm', 'c', 'h', 'o'] : GOODS);
export const PRICE = { g: 2, s: 2, k: 4, p: 3 }, EATS = { g: 1, s: 1, k: 2, p: 1 }, MILK = { g: 1, s: 0, k: 2, p: 0 }, WORTH = { g: 2, s: 2, k: 3, p: 2 };
/** What lies on a plot. The plots are 0..11: 0-3 high, 4-7 slope, 8-11 valley; 12-15 by the river in the grand farm. */
export const GRASS = 0, TREES = 1, ROCKS = 2, FIELD = 3, SOWN = 4, MEADOW = 5, PASTURE = 6, ORCHARD = 7;
export const WIDE = 4, HIGH = i => i < 4, VALLEY = i => i >= 8, RIVER = i => i >= 12;
export const wild = p => p <= ROCKS;
export const beside = (i, n = 12) => [i % WIDE ? i - 1 : -1, i % WIDE < WIDE - 1 ? i + 1 : -1, i - WIDE, i + WIDE].filter(j => j >= 0 && j < n);
/** The workshops: what they cost, the points on them; what they do is in the code below, by name. */
export const SHOPS = {
  oven: { cost: { w: 1, s: 2 }, pts: 2 }, cellar: { cost: { s: 3 }, pts: 1 }, loft: { cost: { w: 3 }, pts: 1 }, stall: { cost: { w: 3, s: 1 }, pts: 1 },
  saw: { cost: { w: 1, s: 1 }, pts: 1 }, hoist: { cost: { w: 2 }, pts: 1 }, bees: { cost: { w: 2 }, pts: 1 }, mill: { cost: { w: 2, s: 2 }, pts: 2 },
  kettle: { cost: { s: 1, o: 2 }, pts: 1 }, wheel: { cost: { w: 2, s: 1 }, pts: 1 }, chapel: { cost: { w: 2, s: 4 }, pts: 6 }, guests: { cost: { w: 3, s: 2 }, pts: 1 },
  herbs: { cost: { w: 1, s: 1 }, pts: 1 }, fence: { cost: { w: 1, s: 1 }, pts: 1 }, school: { cost: { w: 3, s: 2 }, pts: 0 }, tower: { cost: { w: 1, s: 3 }, pts: 1 },
  stand: { cost: { w: 2 }, pts: 1 }, dog: { cost: { w: 1, o: 2 }, pts: 1 },
  // only in the grand farm
  press: { big: 1, cost: { w: 2, s: 1 }, pts: 1 }, sty: { big: 1, cost: { w: 2 }, pts: 1 }, cart: { big: 1, cost: { w: 2, o: 1 }, pts: 1 }, loom: { big: 1, cost: { w: 2, s: 1 }, pts: 1 },
  pond: { big: 1, cost: { s: 2 }, pts: 1 }, shed: { big: 1, cost: { w: 2, s: 1 }, pts: 1 }, table: { big: 1, cost: { w: 3 }, pts: 1 }, graft: { big: 1, cost: { w: 1, o: 1 }, pts: 1 },
  well: { big: 1, cost: { s: 2 }, pts: 1 }, dial: { big: 1, cost: { w: 1, s: 2 }, pts: 0 }, bridge: { big: 1, cost: { w: 1, s: 3 }, pts: 1 }, sign: { big: 1, cost: { w: 1 }, pts: 1 },
};
/** What a family is good at, one for the whole game: in the grand farm each player picks one of three. */
export const TALENTS = ['woodman', 'mason', 'picker', 'herder', 'cheeser', 'trader', 'host', 'sower', 'carter', 'mower', 'saver', 'cook'];
/** The requests of the village: [what to bring, points, coins]. */
export const REQUESTS = [
  [{ c: 2 }, 2, 2], [{ c: 4 }, 5, 1], [{ r: 4 }, 3, 1], [{ r: 6 }, 5, 1], [{ a: 3 }, 3, 1], [{ a: 5 }, 5, 1], [{ f: 4 }, 2, 1], [{ h: 4 }, 3, 1], [{ w: 4 }, 3, 0], [{ w: 6 }, 4, 2],
  [{ s: 3 }, 3, 1], [{ s: 5 }, 5, 1], [{ m: 3 }, 3, 1], [{ r: 2, c: 1 }, 3, 1], [{ a: 2, c: 2 }, 5, 0], [{ a: 2, r: 2 }, 3, 2], [{ w: 2, s: 2 }, 3, 1], [{ f: 1, a: 1, r: 1, c: 1 }, 4, 1], [{ w: 2, h: 3 }, 3, 1], [{ f: 2, m: 2 }, 3, 1],
];
/** Points of a feast with 0, 1, 2… different foods. */
export const FEAST = [0, 0, 2, 4, 7, 10], FOODS = ['f', 'a', 'r', 'm', 'c'], PEDLAR = ['w', 's', 'f', 'h', 'a'], LOAD = 4;
/** The places. `in`: the seasons when they are open (all year if left out). `gain`: what the 1st, 2nd… helper there gets. */
export const PLACES = {
  sow: { in: [0] }, mow: { in: [1] }, alp: { in: [1] }, dairy: { in: [1, 2] }, fair: { in: [2] },
  woods: { good: 'w', gain: [4, 3, 2] }, quarry: { good: 's', gain: [3, 2, 1] }, forage: { good: 'f', gain: [4, 3, 2] },
  land: { gain: [2, 1] }, build: {}, rooms: {}, welcome: {}, stock: {}, inn: {}, work: {},
  pedlar: { in: [0, 1], big: 1 }, apples: { in: [2], big: 1 }, feast: { in: [2], big: 1 }, deliver: { gain: [2, 1], big: 1 },
};
export const ROOM = { w: 3, s: 1 }, WELCOME = 2, MAXPPL = 5, WORK = 2, INN = 1, FENCE = 2, CHURN = [6, 4], SAPLING = 1, TIP = 2, FEED = 2, HUNGER = 2;
/** The prizes of the village: most of something at the end. */
export const PRIZES = {
  cheese: f => f.g.c, animals: f => herd(f), cows: f => f.an.k, goats: f => f.an.g, sheep: f => f.an.s, fields: f => plots(f, FIELD, SOWN), meadows: f => plots(f, MEADOW),
  people: f => f.ppl, workshops: f => f.b.length, coins: f => f.g.o,
  orchards: f => plots(f, ORCHARD), pigs: f => f.an.p || 0, requests: f => f.rq || 0, feasts: f => f.fp || 0,
};
export const GRAND_PRIZES = ['orchards', 'pigs', 'requests', 'feasts'];
const GIFTS = [['w', 2], ['s', 1], ['f', 2], ['h', 2], ['o', 2], ['c', 1]];
export const nth = (a, i) => a[Math.min(i, a.length - 1)];

/* ---------- looking at a farm ---------- */
/** A workshop or the talent of a farm. */
export const has = (f, b) => f.b.includes(b) || f.t === b;
export const maxPeople = f => (f.big ? 7 : MAXPPL);
export const roomCost = f => (has(f, 'mason') ? { w: 1, s: 1 } : ROOM), welcomeCost = f => (has(f, 'host') ? 0 : WELCOME), workPay = f => WORK + (has(f, 'trader') ? 1 : 0), innPay = f => INN + (has(f, 'sign') ? 2 : 0);
/** What workshops and talents add to a place that gives goods. */
export const extra = (f, a) => (a === 'woods' ? has(f, 'saw') + has(f, 'woodman') : a === 'quarry' ? +has(f, 'hoist') : a === 'forage' ? +has(f, 'picker') : 0);
export const landSteps = (f, i) => (has(f, 'shed') ? 2 : nth(PLACES.land.gain, i)), loads = (f, i) => nth(PLACES.deliver.gain, i) + (has(f, 'cart') ? 1 : 0);
export const plots = (f, ...k) => f.p.filter(p => k.includes(p)).length;
export const herd = f => f.an.g + f.an.s + f.an.k + (f.an.p || 0);
const highPlaces = f => f.p.reduce((n, p, i) => n + (p === PASTURE && HIGH(i) ? 3 : 0), 0);
/** How many animals have a place: 2 on a pasture, 3 if it lies high, 3 more in the big stall. */
export const room = f => plots(f, PASTURE) * 2 + highPlaces(f) / 3 + (has(f, 'stall') ? 3 : 0) + (has(f, 'herder') ? 2 : 0);
const manure = (f, i) => (beside(i, f.p.length).some(j => f.p[j] === PASTURE) ? 1 : 0);
/** Rye a sown field gives; `i` is its plot. */
export const ryeOf = (f, i) => (RIVER(i) ? 4 : VALLEY(i) ? 3 : 2) + manure(f, i) + (has(f, 'mill') ? 1 : 0);
export const hayOf = (f, i) => 2 + manure(f, i) + (has(f, 'loft') ? 1 : 0);
/** Apples from an orchard: 1 more beside a meadow, where the bees are. */
export const applesOf = (f, i) => 2 + (beside(i, f.p.length).some(j => f.p[j] === MEADOW) ? 1 : 0) + (has(f, 'graft') ? 1 : 0);
const sum = (f, kind, of) => f.p.reduce((n, p, i) => n + (p === kind ? of(f, i) : 0), 0);
export const hayAll = f => sum(f, MEADOW, hayOf), ryeAll = f => sum(f, SOWN, ryeOf), applesAll = f => sum(f, ORCHARD, applesOf);
export const milkAll = f => kinds(f).reduce((n, k) => n + f.an[k] * MILK[k], 0);
/** The extra milk of a walk up to the high pastures: one for each goat or cow that fits there. */
export const alpMilk = f => Math.min(highPlaces(f), f.an.g + f.an.k);
export const pays = (f, cost) => Object.entries(cost).every(([k, n]) => f.g[k] >= n);
const spend = (f, cost) => { for (const [k, n] of Object.entries(cost)) f.g[k] -= n; };
export const eats = (f, k) => (k === 'p' && has(f, 'sty') ? 0 : EATS[k]);
/** What winter asks: food for the people, hay for the animals, and what there is for it now. */
export function needs(f) {
  return { food: Math.max(0, f.ppl * FEED - (has(f, 'herbs') ? 2 : 0)), hay: Math.max(0, kinds(f).reduce((n, k) => n + f.an[k] * eats(f, k), 0) - (has(f, 'well') ? 2 : 0)), wood: f.big ? Math.ceil(f.ppl / 2) : 0, have: f.g.m + f.g.f + (f.g.a || 0) + f.g.r * (has(f, 'oven') ? 2 : 1) + f.g.c * 2 + f.g.o, hayHave: f.g.h };
}
/** The meal of winter: milk first (it does not keep), then wild food, apples, rye, cheese (feeds 2) and coins. Never more than needed,
    and a coin rather than a cheese for the last mouth. Returns { eat: { good: n }, miss }. */
export function meal(f) {
  let n = needs(f).food; const eat = {}, take = (k, v) => { const u = Math.min(f.g[k], Math.ceil(n / v)); if (u > 0) { eat[k] = (eat[k] || 0) + u; n = Math.max(0, n - u * v); } };
  take('m', 1); take('f', 1); if (f.big) take('a', 1); take('r', has(f, 'oven') ? 2 : 1);
  if (n % 2 && f.g.o > 0 && f.g.c * 2 >= n - 1) { const c = (n - 1) / 2; if (c) eat.c = c; eat.o = 1; n = 0; } else { take('c', 2); take('o', 1); }
  return { eat, miss: n };
}
/** Cows, goats, sheep, then pigs. */
const fed = f => (f.big ? ['k', 'g', 's', 'p'] : ['k', 'g', 's']);
/** The hay of winter: cows, goats, sheep are fed in this order; who gets none leaves the farm. */
export function fodder(f) {
  const grass = has(f, 'well') ? 2 : 0, lost = {}; let h = f.g.h + grass;
  for (const k of fed(f)) { const e = eats(f, k), n = e ? Math.min(f.an[k], Math.floor(h / e)) : f.an[k]; h -= n * e; lost[k] = f.an[k] - n; }
  return { used: Math.max(0, f.g.h + grass - h - grass), lost };
}
/** Young born in spring: one for every two of a kind, while there is room; cows first.
    Two pigs or more have one for each pig. */
export function young(f) {
  let free = room(f) - herd(f); const born = {};
  for (const k of fed(f)) { const n = Math.max(0, Math.min(free, k === 'p' ? (f.an.p > 1 ? f.an.p : 0) : Math.floor(f.an[k] / 2))); born[k] = n; free -= n; }
  if (has(f, 'dog') && free > 0) { const k = fed(f).reduce((a, b) => (f.an[b] > f.an[a] ? b : a)); if (f.an[k]) born[k]++; }
  return born;
}

/* ---------- points ---------- */
/** The lines of the final score of a farm, without the prizes: { name: points }. */
export function points(f) {
  const levels = Array.from({ length: f.p.length / WIDE }, (_, r) => f.p.slice(r * WIDE, r * WIDE + WIDE)), full = levels.filter(l => !l.some(wild)), rows = full.length, sets = Math.min(f.an.g, f.an.s, f.an.k);
  return {
    people: f.ppl * 3, rooms: f.beds - 2, plots: f.p.length - f.p.filter(wild).length, rows: rows * (has(f, 'tower') ? 4 : 2), animals: kinds(f).reduce((n, k) => n + f.an[k] * WORTH[k], 0) + (has(f, 'loom') ? f.an.s : 0), sets: sets * 3,
    cheese: f.g.c + (has(f, 'cellar') ? Math.min(6, f.g.c) : 0), coins: Math.floor(f.g.o / 3), workshops: f.b.reduce((n, b) => n + SHOPS[b].pts, 0) + (has(f, 'school') ? f.ppl : 0) + (has(f, 'dial') ? f.b.length : 0) + (has(f, 'bridge') && !f.p.slice(12).some(wild) ? 4 : 0), hunger: 0 - f.hun * HUNGER,
    ...(f.big ? { mixed: full.filter(l => new Set(l.map(p => (p === SOWN ? FIELD : p))).size > 2).length * 3, requests: f.rp, feasts: f.fp, cold: 0 - f.cold } : {}),
  };
}
/** Who gets each prize: { prize: { id: points } }. Most: 4 points; second: 2, with three or more players. A tie gives everybody the same. */
export function prizes(st) {
  const ids = st.order, out = {};
  for (const p of st.prizes) {
    const v = Object.fromEntries(ids.map(id => [id, PRIZES[p](st.f[id])])), most = Math.max(...Object.values(v)), o = out[p] = {}; if (!most) continue;
    const first = ids.filter(id => v[id] === most); for (const id of first) o[id] = 4;
    const next = Math.max(0, ...ids.filter(id => v[id] < most).map(id => v[id])); if (ids.length > 2 && first.length === 1 && next) for (const id of ids) if (v[id] === next) o[id] = 2;
  }
  return out;
}
/** { id: { ...lines, prizes, total } } as the farms are now. */
export function totals(st) {
  const won = prizes(st);
  return Object.fromEntries(st.order.map(id => { const l = { ...points(st.f[id]), prizes: Object.values(won).reduce((n, p) => n + (p[id] || 0), 0) }; return [id, { ...l, total: Object.values(l).reduce((a, b) => a + b, 0) }]; }));
}
/** The best farms; with the same points, more coins win. */
export function best(st) { const t = totals(st), v = id => t[id].total * 1000 + st.f[id].g.o, top = Math.max(...st.order.map(v)); return st.order.filter(id => v(id) === top); }

/* ---------- the village ---------- */
export const season = st => st.r % 3, year = st => Math.floor(st.r / 3) + 1;
export const open = (st, a) => (!PLACES[a].big || !!st.big) && (!PLACES[a].in || PLACES[a].in.includes(season(st)));
/** The places of this game. */
export const places = st => Object.keys(PLACES).filter(a => st.big || !PLACES[a].big);
/** How many helpers fit in a place. Infinity for the day's work. */
export function slots(st, a) {
  const n = st.order.length;
  if (a === 'work') return Infinity; if (a === 'inn') return 1;
  if (a === 'welcome') return Math.ceil(n / 3); if (['build', 'rooms', 'stock', 'alp', 'feast'].includes(a)) return Math.ceil(n / 2);
  return Math.max(2, Math.ceil(n * 0.6));
}
export const taken = (st, a) => st.at[a] || [];
/** What the next helper in woods, quarry or forage finds (without workshops). */
export const yields = (st, a, i = taken(st, a).length) => nth(PLACES[a].gain, i) + (a === 'forage' && season(st) === 2 ? 1 : 0);
const canShape = (f, i) => wild(f.p[i]);
/** What plot i may become: fields not up high; a pasture costs wood, an orchard 1 coin. No pastures by the river. Clearing trees gives 1 wood first. */
export function shapes(f, i) {
  if (!canShape(f, i)) return []; const w = f.g.w + (f.p[i] === TREES ? 1 : 0);
  return [...(HIGH(i) ? [] : [FIELD]), MEADOW, ...(!RIVER(i) && w >= (has(f, 'fence') ? 0 : FENCE) ? [PASTURE] : []), ...(f.big && !HIGH(i) && f.g.o >= SAPLING ? [ORCHARD] : [])];
}
export const canBuy = (st, f) => st.shop.filter(b => !has(f, b) && pays(f, SHOPS[b].cost));
export const canStock = f => (herd(f) < room(f) ? kinds(f).filter(k => f.g.o >= PRICE[k]) : []);
/** What can be sold at the fair: [thing, price], only what the farm has. */
export const sells = f => [['c', has(f, 'stand') ? 4 : 3], ['r', 1], ['a', 1], ['g', 2], ['s', 3], ['k', 5], ['p', 3]].filter(([k], i) => (i < 3 ? f.g[k] : f.an[k]) > 0);
/** The requests on show that a farm can bring now, by number. */
export const canBring = (st, f) => (st.req || []).filter(q => pays(f, REQUESTS[q][0]));
/** Foods that can still go on the table of this feast. */
export const dishes = (f, used = []) => FOODS.filter(k => f.g[k] > 0 && !used.includes(k));
export const canCarry = f => (f.g.o > 0 ? PEDLAR : []);
/** Why player `id` cannot go to place a now: a short code, or '' when they can. */
export function barred(st, id, a) {
  const f = st.f[id]; if (!PLACES[a]) return 'closed'; if (!open(st, a)) return 'closed'; if (taken(st, a).length >= slots(st, a)) return 'full';
  if (a === 'sow' && !plots(f, FIELD)) return 'nofield'; if (a === 'mow' && !plots(f, MEADOW)) return 'nomeadow';
  if (a === 'alp') return !highPlaces(f) ? 'nohigh' : !alpMilk(f) ? 'nomilkers' : '';
  if (a === 'dairy' && !f.g.m) return 'nomilk'; if (a === 'fair' && !sells(f).length) return 'nosale';
  if (a === 'land' && !f.p.some(wild)) return 'noplot'; if (a === 'build' && !canBuy(st, f).length) return 'nobuild';
  if (a === 'deliver' && !canBring(st, f).length) return 'norequest'; if (a === 'pedlar' && !canCarry(f).length) return 'nocoins'; if (a === 'apples' && !plots(f, ORCHARD)) return 'noorchard'; if (a === 'feast' && dishes(f).length < 2) return 'nofeast';
  if (a === 'rooms') return f.beds >= maxPeople(f) ? 'maxrooms' : pays(f, roomCost(f)) ? '' : 'norooms';
  if (a === 'welcome') return f.ppl >= maxPeople(f) ? 'maxppl' : f.ppl >= f.beds ? 'nobed' : f.g.o < welcomeCost(f) ? 'nocoins' : '';
  if (a === 'stock') return herd(f) >= room(f) ? 'noroom' : !canStock(f).length ? 'nocoins' : '';
  return '';
}

/* ---------- the game ---------- */
const mountain = (n = 3) => Array.from({ length: n }).flatMap(() => C.shuffle([GRASS, GRASS, TREES, ROCKS]));
export function start(s) {
  if (!C.isLeader(s) || s.table.ended || (s.table.st && s.table.st.ph !== 'over') || C.seats(s).length < MIN) return null;
  const ids = seating(s), o = s.table.opts, big = o.big ? 1 : 0, lv = 3 + big, same = mountain(lv), names = Object.keys(SHOPS).filter(b => big || !SHOPS[b].big);
  return C.change(s, t => {
    const deck = C.shuffle(ids.length > 5 ? [...names, ...names] : names);
    const farm = i => { const p = o.map ? mountain(lv) : [...same]; p[11] = PASTURE; return { g: { w: 2, s: 1, f: 2, r: 0, m: 0, c: 0, h: 1, o: purse(i) }, p, an: { g: 1, s: 0, k: 0 }, ppl: 2, beds: 2, b: [], hun: 0 }; };
    const grand = i => { const f = farm(i); f.g.a = 0; f.an.p = 0; return { ...f, big, t: 0, rq: 0, rp: 0, fp: 0, cold: 0 }; };
    t.st = { ph: 'play', r: -1, years: o.years + big, order: ids, first: ids[0], next: null, turn: null, left: {}, at: {}, gift: null, doing: null, shop: [], deck, prizes: o.fair && ids.length > 1 ? C.shuffle(Object.keys(PRIZES).filter(p => big || !GRAND_PRIZES.includes(p))).slice(0, 3 + big) : [], news: [], f: Object.fromEntries(ids.map((id, i) => [id, (big ? grand : farm)(i)])) };
    if (big) {
      const all = C.shuffle(TALENTS); t.st.big = 1; t.st.rdeck = C.shuffle(REQUESTS.map((_, q) => q)); t.st.req = t.st.rdeck.splice(0, 4);
      t.st.deal = Object.fromEntries(ids.map((id, i) => [id, [0, 1, 2].map(k => all[(i * 3 + k) % all.length])]));
    }
    fillShop(t.st); C.note(t, 'start', ids[0]); dawn(t); if (big) t.st.doing = { a: 'talent', n: 1, k: 0 };
  });
}
function fillShop(st) { while (st.shop.length < (st.big ? 6 : 5)) { const i = st.deck.findIndex(b => !st.shop.includes(b)); if (i < 0) break; st.shop.push(st.deck.splice(i, 1)[0]); } }
/** Seat i starts with this many coins: those who come later find less. */
const purse = i => 3 + Math.min(2, i);
/** A new season: young in spring, a coin from guests, a basket somewhere, and everybody's helpers are free again. */
function dawn(t) {
  const st = t.st; st.r++; st.at = {}; if (st.r) st.first = st.next || st.order[1 % st.order.length]; st.next = null; // the inn, or the next one round the table
  const i = st.order.indexOf(st.first); st.order = [...st.order.slice(i), ...st.order.slice(0, i)];
  C.note(t, 'season', st.r, st.first);
  for (const id of st.order) {
    const f = st.f[id]; st.left[id] = f.ppl; if (has(f, 'guests')) f.g.o++; if (season(st) === 0 && st.r && has(f, 'saver')) f.g.o += 3;
    if (season(st) === 0 && st.r) { const b = young(f); if (Object.values(b).some(Boolean)) { for (const k of kinds(f)) f.an[k] += b[k]; const e = ['young', id, ...kinds(f).map(k => b[k])]; C.note(t, ...e); st.news.push(e); } }
  }
  const where = C.oneOf(places(st).filter(a => open(st, a) && a !== 'work')), [g, n] = C.oneOf(GIFTS); st.gift = [where, g, n];
  st.turn = st.order[0];
}
const give = (f, k, n) => { f.g[k] += n; };
/** Sends a helper of whoever has the turn to place a. */
export function place(s, a) {
  const st0 = s.table?.st; if (st0?.ph !== 'play' || st0.doing || !may(s, st0.turn) || barred(st0, st0.turn, a)) return null;
  return C.change(s, t => {
    const st = t.st, id = st.turn, f = st.f[id], i = taken(st, a).length, got = {}, plus = (k, n) => { if (n) { give(f, k, n); got[k] = (got[k] || 0) + n; } };
    st.at[a] = [...taken(st, a), id]; st.left[id]--;
    const basket = st.gift && st.gift[0] === a ? st.gift : null; if (basket) { plus(basket[1], basket[2]); st.gift = null; }
    let n = 0;
    if (PLACES[a].good) plus(PLACES[a].good, yields(st, a, i) + extra(f, a));
    else if (a === 'work') plus('o', workPay(f));
    else if (a === 'inn') { plus('o', innPay(f)); st.next = id; }
    else if (a === 'sow') { n = plots(f, FIELD); f.p = f.p.map(p => (p === FIELD ? SOWN : p)); plus('r', (i ? 0 : 1) + (has(f, 'sower') ? n : 0)); }
    else if (a === 'mow') { plus('h', hayAll(f) + (i ? 0 : 2) + (has(f, 'mower') ? 2 : 0)); }
    else if (a === 'apples') plus('a', applesAll(f) + (i ? 0 : 2) + (has(f, 'picker') ? 1 : 0));
    else if (a === 'alp') plus('m', alpMilk(f));
    else if (a === 'dairy') { n = Math.min(f.g.m, nth(CHURN, i)); f.g.m -= n; plus('c', n + has(f, 'kettle') + has(f, 'cheeser')); }
    else if (a === 'rooms') { spend(f, roomCost(f)); f.beds++; }
    else if (a === 'welcome') { f.g.o -= welcomeCost(f); f.ppl++; }
    else st.doing = { a, n: a === 'land' ? landSteps(f, i) : a === 'stock' ? 2 : a === 'build' ? 1 : a === 'deliver' ? loads(f, i) : a === 'pedlar' ? LOAD : 99, k: 0, ...(a === 'feast' ? { on: [] } : {}) };
    C.note(t, 'go', id, a, got, n, basket ? 1 : 0);
    if (!st.doing) pass(t);
  });
}
/** One step of what the helper does there: a plot and its use, a workshop, an animal, something sold. */
export function step(s, v, w) {
  const st0 = s.table?.st, d0 = st0?.doing, f0 = st0?.f[st0.turn]; if (!d0 || st0.ph !== 'play' || !may(s, st0.turn)) return null;
  const good = d0.a === 'land' ? Number.isInteger(v) && v >= 0 && v < f0.p.length && shapes(f0, v).includes(w) : d0.a === 'build' ? canBuy(st0, f0).includes(v) : d0.a === 'stock' ? canStock(f0).includes(v) : d0.a === 'talent' ? st0.deal[st0.turn].includes(v) : d0.a === 'deliver' ? canBring(st0, f0).includes(v) : d0.a === 'pedlar' ? canCarry(f0).includes(v) : d0.a === 'feast' ? dishes(f0, d0.on).includes(v) : sells(f0).some(e => e[0] === v);
  if (!good) return null;
  return C.change(s, t => {
    const st = t.st, d = st.doing, id = st.turn, f = st.f[id];
    if (d.a === 'land') {
      const was = f.p[v]; if (was === TREES) give(f, 'w', 1); if (was === ROCKS) give(f, 's', 1); if (w === PASTURE && !has(f, 'fence')) f.g.w -= FENCE; if (w === ORCHARD) f.g.o -= SAPLING;
      f.p[v] = w; C.note(t, 'plot', id, v, was, w);
    } else if (d.a === 'build') { spend(f, SHOPS[v].cost); f.b.push(v); st.shop = st.shop.filter(b => b !== v); fillShop(st); C.note(t, 'shop', id, v); }
    else if (d.a === 'stock') { f.g.o -= PRICE[v]; f.an[v]++; C.note(t, 'buy', id, v, PRICE[v]); }
    else if (d.a === 'talent') { f.t = v; C.note(t, 'talent', id, v); }
    else if (d.a === 'deliver') {
      const [need, pts, tip] = REQUESTS[v]; spend(f, need); f.rq++; f.rp += pts; give(f, 'o', tip + (has(f, 'carter') ? TIP : 0));
      st.req = st.req.filter(q => q !== v); if (st.rdeck.length) st.req.push(st.rdeck.shift()); C.note(t, 'bring', id, v, pts, tip + (has(f, 'carter') ? TIP : 0));
    } else if (d.a === 'pedlar') { f.g.o--; give(f, v, 1); C.note(t, 'trade', id, v); }
    else if (d.a === 'feast') { f.g[v]--; d.on.push(v); }
    else { const p = sells(f).find(e => e[0] === v)[1]; if (v === 'c' || v === 'r' || v === 'a') f.g[v]--; else f.an[v]--; give(f, 'o', p); C.note(t, 'sell', id, v, p); }
    d.n--; d.k++;
    if (d.n < 1 || !more(st)) close(t);
  });
}
/** The job is over; a feast is worth more with every different food. */
function close(t) {
  const st = t.st, d = st.doing, id = st.turn, f = st.f[id];
  if (d.a === 'feast' && d.k) { const n = FEAST[d.k] + (d.k > 1 ? (has(f, 'table') ? 2 : 0) + (has(f, 'cook') ? 2 : 0) : 0); f.fp += n; C.note(t, 'feast', id, d.on, n); }
  st.doing = null; pass(t);
}
/** Whether the open job can go on. */
function more(st) { const f = st.f[st.turn], a = st.doing.a; return a === 'land' ? f.p.some(wild) : a === 'build' ? canBuy(st, f).length > 0 : a === 'stock' ? canStock(f).length > 0 : a === 'deliver' ? canBring(st, f).length > 0 : a === 'pedlar' ? canCarry(f).length > 0 : a === 'feast' ? dishes(f, st.doing.on).length > 0 : sells(f).length > 0; }
/** The helper stops here, after at least one step; a feast needs two foods. */
export const canStop = st => !!st?.doing && st.doing.k > (st.doing.a === 'feast' ? 1 : 0);
export function stop(s) { const st = s.table?.st; return canStop(st) && may(s, st.turn) ? C.change(s, close) : null; }

/** On to the next player with a free helper; when there is none the season ends. */
function pass(t) {
  const st = t.st, free = id => st.left[id] > 0;
  if (st.big && st.order.some(id => !st.f[id].t)) { st.turn = after(st.order, st.turn, id => !st.f[id].t); st.doing = { a: 'talent', n: 1, k: 0 }; return; } // first everybody picks a talent
  if (st.deal) { delete st.deal; st.turn = st.order[0]; return; }
  st.turn = after(st.order, st.turn, free);
  if (!free(st.turn)) dusk(t);
}
function dusk(t) {
  const st = t.st, q = season(st); st.news = [];
  const tell = (...e) => { C.note(t, ...e); st.news.push(e); };
  for (const id of st.order) {
    const f = st.f[id];
    if (q === 0) { const n = f.an.s * (has(f, 'wheel') ? 2 : 1); if (n) { give(f, 'o', n); tell('wool', id, n, f.an.s); } if (has(f, 'pond')) { give(f, 'f', 2); tell('pond', id, 2); } }
    if (q === 1) { const n = milkAll(f), b = has(f, 'bees') ? plots(f, MEADOW) : 0; give(f, 'm', n); give(f, 'f', b); if (n || b) tell('milk', id, n, b); }
    if (q === 2 && has(f, 'press') && plots(f, ORCHARD)) { const n = plots(f, ORCHARD); give(f, 'o', n); tell('press', id, n); }
    if (q === 2) { const n = ryeAll(f), k = plots(f, SOWN); if (k) { give(f, 'r', n); f.p = f.p.map(p => (p === SOWN ? FIELD : p)); tell('reap', id, n, k); } }
  }
  if (q === 2) for (const id of st.order) {
    const f = st.f[id], { eat, miss } = meal(f), { used, lost } = fodder(f);
    for (const [k, n] of Object.entries(eat)) f.g[k] -= n; f.g.m = 0; f.g.h -= used; f.hun += miss; for (const k of kinds(f)) f.an[k] -= lost[k];
    const wood = needs(f).wood, burnt = Math.min(wood, f.g.w); f.g.w -= burnt; if (wood) f.cold += wood - burnt;
    tell('winter', id, eat, miss, used, kinds(f).map(k => lost[k]), ...(f.big ? [burnt, wood - burnt] : []));
  }
  if (q === 2 && year(st) >= st.years) return finish(t);
  dawn(t);
}
function finish(t) {
  const st = t.st; st.ph = 'over'; st.turn = null; st.left = {}; st.at = {}; st.gift = null; st.won = best(st); st.sum = totals(st);
  for (const id of st.order) { C.add(t, id, Math.max(0, st.sum[id].total)); C.note(t, 'end', id, st.sum[id]); }
}
/** Whose turn it is, and those who have left: the leader's phone plays on without them. */
export const turn = s => (s.table?.st?.ph === 'play' && !s.table.ended ? s.table.st.turn : null);
export const gone = s => { const id = turn(s); return !!id && !C.here(s, id); };
/** Without a player there is only the day's work, so their farm stays as it is. Also for somebody who takes too long. */
export function skip(s) {
  const st = s.table?.st; if (!turn(s) || !C.isLeader(s)) return null;
  return C.change(s, t => { const q = t.st; if (q.doing?.a === 'talent') q.f[q.turn].t = q.deal[q.turn][0]; else if (q.doing && !q.doing.k) give(q.f[q.turn], 'o', WORK);
    if (q.doing) return close(t); const f = q.f[q.turn]; q.at.work = [...taken(q, 'work'), q.turn]; q.left[q.turn]--; give(f, 'o', WORK); C.note(t, 'go', q.turn, 'work', { o: WORK }, 0, 0); pass(t); });
}

/* ---------- a player who thinks a little: for the tests ---------- */
export function auto(s, bias = {}) {
  const st = s.table?.st; if (!turn(s)) return null; const id = st.turn, f = st.f[id], n = needs(f), q = season(st), last = year(st) === st.years, d = st.doing;
  if (d) {
    if (d.a === 'talent') return step(s, C.oneOf(st.deal[id])); if (d.a === 'deliver') return step(s, canBring(st, f).sort((a, b) => REQUESTS[b][1] - REQUESTS[a][1])[0]);
    if (d.a === 'feast') return step(s, dishes(f, d.on)[0]); if (d.a === 'pedlar') return d.k && f.g.o < 3 ? stop(s) : step(s, n.hay > f.g.h ? 'h' : f.g.w < 4 ? 'w' : 's');
    if (d.a === 'build') return step(s, canBuy(st, f).sort((a, b) => SHOPS[b].pts - SHOPS[a].pts)[0]);
    if (d.a === 'stock') { const c = canStock(f), k = c.includes('k') && C.rand(2) ? 'k' : c.sort((a, b) => f.an[a] - f.an[b])[0]; return (d.k && n.hay + 1 > hayAll(f) + f.g.h + 1 && stop(s)) || step(s, k); }
    if (d.a === 'fair') { const l = sells(f); if (f.g.c && !last && n.have - n.food > 4) return step(s, 'c'); return canStop(st) ? stop(s) : step(s, l[0][0]); }
    const c = f.p.map((p, i) => i).filter(i => wild(f.p[i])).sort((a, b) => b - a), full = herd(f) >= room(f), i = C.rand(3) ? c[0] : C.oneOf(c), o = shapes(f, i);
    return step(s, i, full && o.includes(PASTURE) ? PASTURE : plots(f, MEADOW) < room(f) / 2 ? MEADOW : o.includes(ORCHARD) && C.rand(2) ? ORCHARD : o[0]);
  }
  const short = n.food - n.have - ryeAll(f) - (q < 2 ? milkAll(f) : 0), dry = n.hay - f.g.h, w = {
    sow: plots(f, FIELD) * 4, mow: 2 + hayAll(f) * (dry > 0 ? 3 : 0.5), alp: alpMilk(f) * 2, dairy: Math.min(6, f.g.m) * 2, fair: f.g.c > 3 && !last ? 4 : 0, woods: f.g.w < 4 ? 5 : 1, quarry: f.g.s < 3 ? 4 : 1, forage: short > 0 ? 9 : 2,
    land: 6 + (q === 0 ? 2 : 0), build: last ? 7 : 6, rooms: f.beds === f.ppl && !last ? 8 : 2, welcome: last && q === 2 ? 4 : 14, stock: dry > 2 || (last && q === 2 && dry >= 0) ? 1 : 6, inn: 2, work: f.g.o < 3 ? 3.5 : 1.5,
    deliver: 7, apples: applesAll(f) * 1.5, feast: dishes(f).length * 2.5 - (short > 0 ? 6 : 0), pedlar: f.g.o > 5 ? 4 : 0.5,
  };
  const c = Object.keys(PLACES).filter(a => !barred(st, id, a)).map(a => [a, w[a] * (bias[a] ?? 1) + C.rand(20) / 10 + (st.gift?.[0] === a ? 1.5 : 0)]).sort((a, b) => b[1] - a[1]);
  return place(s, c[0][0]);
}
