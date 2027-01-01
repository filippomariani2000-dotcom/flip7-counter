// Malga: a mountain farm through the seasons. Players send helpers, one at a time, to the places of the village; the first
// to reach a place gets the most. After every autumn comes winter, when people and animals must be fed. No DOM.
// Rules of our own: the texts in rules.js must say what this file does.
import * as C from '../party/core.js';
import { seating, after, may } from '../table/common.js';
export const MIN = 1, SUGGESTED = [2, 5];
export const OPTS = {
  years: { label: 'Length', def: 3, vals: [[2, 'Short: 2 years'], [3, 'Normal: 3 years'], [4, 'Long: 4 years']] },
  map: { label: 'Mountain', def: 0, vals: [[0, 'The same for all'], [1, 'Different for each farm']] },
  fair: { label: 'Village prizes', def: 1, vals: [[1, 'Three, drawn by chance'], [0, 'None']] },
};
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
/* ---------- pieces ---------- */
// Goods: wood, stone, wild food, rye, milk, cheese, hay, coins.
export const GOODS = ['w', 's', 'f', 'r', 'm', 'c', 'h', 'o'];
export const KINDS = ['g', 's', 'k']; // goats, sheep, cows
export const PRICE = { g: 2, s: 2, k: 4 }, EATS = { g: 1, s: 1, k: 2 }, MILK = { g: 1, s: 0, k: 2 }, WORTH = { g: 2, s: 2, k: 3 };
/** What lies on a plot. The plots are 0..11: 0-3 high, 4-7 slope, 8-11 valley. */
export const GRASS = 0, TREES = 1, ROCKS = 2, FIELD = 3, SOWN = 4, MEADOW = 5, PASTURE = 6;
export const WIDE = 4, HIGH = i => i < 4, VALLEY = i => i >= 8;
export const wild = p => p <= ROCKS;
export const beside = i => [i % WIDE ? i - 1 : -1, i % WIDE < WIDE - 1 ? i + 1 : -1, i - WIDE, i + WIDE].filter(j => j >= 0 && j < 12);
/** The workshops: what they cost, the points on them; what they do is in the code below, by name. */
export const SHOPS = {
  oven: { cost: { w: 1, s: 2 }, pts: 2 }, cellar: { cost: { s: 3 }, pts: 1 }, loft: { cost: { w: 3 }, pts: 1 }, stall: { cost: { w: 3, s: 1 }, pts: 1 },
  saw: { cost: { w: 1, s: 1 }, pts: 1 }, hoist: { cost: { w: 2 }, pts: 1 }, bees: { cost: { w: 2 }, pts: 1 }, mill: { cost: { w: 2, s: 2 }, pts: 2 },
  kettle: { cost: { s: 1, o: 2 }, pts: 1 }, wheel: { cost: { w: 2, s: 1 }, pts: 1 }, chapel: { cost: { w: 2, s: 4 }, pts: 6 }, guests: { cost: { w: 3, s: 2 }, pts: 1 },
  herbs: { cost: { w: 1, s: 1 }, pts: 1 }, fence: { cost: { w: 1, s: 1 }, pts: 1 }, school: { cost: { w: 3, s: 2 }, pts: 0 }, tower: { cost: { w: 1, s: 3 }, pts: 1 },
  stand: { cost: { w: 2 }, pts: 1 }, dog: { cost: { w: 1, o: 2 }, pts: 1 },
};
/** The places. `in`: the seasons when they are open (all year if left out). `gain`: what the 1st, 2nd… helper there gets. */
export const PLACES = {
  sow: { in: [0] }, mow: { in: [1] }, alp: { in: [1] }, dairy: { in: [1, 2] }, fair: { in: [2] },
  woods: { good: 'w', gain: [4, 3, 2] }, quarry: { good: 's', gain: [3, 2, 1] }, forage: { good: 'f', gain: [4, 3, 2] },
  land: { gain: [2, 1] }, build: {}, rooms: {}, welcome: {}, stock: {}, inn: {}, work: {},
};
export const ROOM = { w: 3, s: 1 }, WELCOME = 2, MAXPPL = 5, WORK = 2, INN = 1, FENCE = 2, CHURN = [6, 4], FEED = 2, HUNGER = 2;
/** The prizes of the village: most of something at the end. */
export const PRIZES = {
  cheese: f => f.g.c, animals: f => herd(f), cows: f => f.an.k, goats: f => f.an.g, sheep: f => f.an.s, fields: f => plots(f, FIELD, SOWN), meadows: f => plots(f, MEADOW),
  people: f => f.ppl, workshops: f => f.b.length, coins: f => f.g.o,
};
const GIFTS = [['w', 2], ['s', 1], ['f', 2], ['h', 2], ['o', 2], ['c', 1]];
export const nth = (a, i) => a[Math.min(i, a.length - 1)];

/* ---------- looking at a farm ---------- */
export const has = (f, b) => f.b.includes(b);
export const plots = (f, ...k) => f.p.filter(p => k.includes(p)).length;
export const herd = f => f.an.g + f.an.s + f.an.k;
const highPlaces = f => f.p.reduce((n, p, i) => n + (p === PASTURE && HIGH(i) ? 3 : 0), 0);
/** How many animals have a place: 2 on a pasture, 3 if it lies high, 3 more in the big stall. */
export const room = f => plots(f, PASTURE) * 2 + highPlaces(f) / 3 + (has(f, 'stall') ? 3 : 0);
const manure = (f, i) => (beside(i).some(j => f.p[j] === PASTURE) ? 1 : 0);
/** Rye a sown field gives; `i` is its plot. */
export const ryeOf = (f, i) => (VALLEY(i) ? 3 : 2) + manure(f, i) + (has(f, 'mill') ? 1 : 0);
export const hayOf = (f, i) => 2 + manure(f, i) + (has(f, 'loft') ? 1 : 0);
const sum = (f, kind, of) => f.p.reduce((n, p, i) => n + (p === kind ? of(f, i) : 0), 0);
export const hayAll = f => sum(f, MEADOW, hayOf), ryeAll = f => sum(f, SOWN, ryeOf);
export const milkAll = f => KINDS.reduce((n, k) => n + f.an[k] * MILK[k], 0);
/** The extra milk of a walk up to the high pastures: one for each goat or cow that fits there. */
export const alpMilk = f => Math.min(highPlaces(f), f.an.g + f.an.k);
export const pays = (f, cost) => Object.entries(cost).every(([k, n]) => f.g[k] >= n);
const spend = (f, cost) => { for (const [k, n] of Object.entries(cost)) f.g[k] -= n; };
/** What winter asks: food for the people, hay for the animals, and what there is for it now. */
export function needs(f) {
  return { food: Math.max(0, f.ppl * FEED - (has(f, 'herbs') ? 2 : 0)), hay: KINDS.reduce((n, k) => n + f.an[k] * EATS[k], 0), have: f.g.m + f.g.f + f.g.r * (has(f, 'oven') ? 2 : 1) + f.g.c * 2 + f.g.o, hayHave: f.g.h };
}
/** The meal of winter: milk first (it does not keep), then wild food, rye, cheese (feeds 2) and coins. Never more than needed,
    and a coin rather than a cheese for the last mouth. Returns { eat: { good: n }, miss }. */
export function meal(f) {
  let n = needs(f).food; const eat = {}, take = (k, v) => { const u = Math.min(f.g[k], Math.ceil(n / v)); if (u > 0) { eat[k] = (eat[k] || 0) + u; n = Math.max(0, n - u * v); } };
  take('m', 1); take('f', 1); take('r', has(f, 'oven') ? 2 : 1);
  if (n % 2 && f.g.o > 0 && f.g.c * 2 >= n - 1) { const c = (n - 1) / 2; if (c) eat.c = c; eat.o = 1; n = 0; } else { take('c', 2); take('o', 1); }
  return { eat, miss: n };
}
/** The hay of winter: cows, goats, sheep are fed in this order; who gets none leaves the farm. */
export function fodder(f) {
  let h = f.g.h; const lost = { g: 0, s: 0, k: 0 };
  for (const k of ['k', 'g', 's']) { const fed = Math.min(f.an[k], Math.floor(h / EATS[k])); h -= fed * EATS[k]; lost[k] = f.an[k] - fed; }
  return { used: f.g.h - h, lost };
}
/** Young born in spring: one for every two of a kind, while there is room; cows first. */
export function young(f) {
  let free = room(f) - herd(f); const born = { g: 0, s: 0, k: 0 };
  for (const k of ['k', 'g', 's']) { const n = Math.max(0, Math.min(free, Math.floor(f.an[k] / 2))); born[k] = n; free -= n; }
  if (has(f, 'dog') && free > 0) { const k = ['k', 'g', 's'].reduce((a, b) => (f.an[b] > f.an[a] ? b : a)); if (f.an[k]) born[k]++; }
  return born;
}

/* ---------- points ---------- */
/** The lines of the final score of a farm, without the prizes: { name: points }. */
export function points(f) {
  const rows = [0, 1, 2].filter(r => !f.p.slice(r * WIDE, r * WIDE + WIDE).some(wild)).length, sets = Math.min(f.an.g, f.an.s, f.an.k);
  return {
    people: f.ppl * 3, rooms: f.beds - 2, plots: 12 - f.p.filter(wild).length, rows: rows * (has(f, 'tower') ? 4 : 2), animals: KINDS.reduce((n, k) => n + f.an[k] * WORTH[k], 0), sets: sets * 3,
    cheese: f.g.c + (has(f, 'cellar') ? Math.min(6, f.g.c) : 0), coins: Math.floor(f.g.o / 3), workshops: f.b.reduce((n, b) => n + SHOPS[b].pts, 0) + (has(f, 'school') ? f.ppl : 0), hunger: 0 - f.hun * HUNGER,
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
export const open = (st, a) => !PLACES[a].in || PLACES[a].in.includes(season(st));
/** How many helpers fit in a place. Infinity for the day's work. */
export function slots(st, a) {
  const n = st.order.length;
  if (a === 'work') return Infinity; if (a === 'inn') return 1;
  if (a === 'welcome') return Math.ceil(n / 3); if (['build', 'rooms', 'stock', 'alp'].includes(a)) return Math.ceil(n / 2);
  return Math.max(2, Math.ceil(n * 0.6));
}
export const taken = (st, a) => st.at[a] || [];
/** What the next helper in woods, quarry or forage finds (without workshops). */
export const yields = (st, a, i = taken(st, a).length) => nth(PLACES[a].gain, i) + (a === 'forage' && season(st) === 2 ? 1 : 0);
const canShape = (f, i) => wild(f.p[i]);
/** What plot i may become: fields not up high; a pasture costs wood. Clearing trees gives 1 wood first. */
export function shapes(f, i) {
  if (!canShape(f, i)) return []; const w = f.g.w + (f.p[i] === TREES ? 1 : 0);
  return [...(HIGH(i) ? [] : [FIELD]), MEADOW, ...(w >= (has(f, 'fence') ? 0 : FENCE) ? [PASTURE] : [])];
}
export const canBuy = (st, f) => st.shop.filter(b => !has(f, b) && pays(f, SHOPS[b].cost));
export const canStock = f => (herd(f) < room(f) ? KINDS.filter(k => f.g.o >= PRICE[k]) : []);
/** What can be sold at the fair: [thing, price], only what the farm has. */
export const sells = f => [['c', has(f, 'stand') ? 4 : 3], ['r', 1], ['g', 2], ['s', 3], ['k', 5]].filter(([k], i) => (i < 2 ? f.g[k] : f.an[k]) > 0);
/** Why player `id` cannot go to place a now: a short code, or '' when they can. */
export function barred(st, id, a) {
  const f = st.f[id]; if (!PLACES[a]) return 'closed'; if (!open(st, a)) return 'closed'; if (taken(st, a).length >= slots(st, a)) return 'full';
  if (a === 'sow' && !plots(f, FIELD)) return 'nofield'; if (a === 'mow' && !plots(f, MEADOW)) return 'nomeadow';
  if (a === 'alp') return !highPlaces(f) ? 'nohigh' : !alpMilk(f) ? 'nomilkers' : '';
  if (a === 'dairy' && !f.g.m) return 'nomilk'; if (a === 'fair' && !sells(f).length) return 'nosale';
  if (a === 'land' && !f.p.some(wild)) return 'noplot'; if (a === 'build' && !canBuy(st, f).length) return 'nobuild';
  if (a === 'rooms') return f.beds >= MAXPPL ? 'maxrooms' : pays(f, ROOM) ? '' : 'norooms';
  if (a === 'welcome') return f.ppl >= MAXPPL ? 'maxppl' : f.ppl >= f.beds ? 'nobed' : f.g.o < WELCOME ? 'nocoins' : '';
  if (a === 'stock') return herd(f) >= room(f) ? 'noroom' : !canStock(f).length ? 'nocoins' : '';
  return '';
}

/* ---------- the game ---------- */
const mountain = () => [0, 1, 2].flatMap(() => C.shuffle([GRASS, GRASS, TREES, ROCKS]));
export function start(s) {
  if (!C.isLeader(s) || s.table.ended || (s.table.st && s.table.st.ph !== 'over') || C.seats(s).length < MIN) return null;
  const ids = seating(s), o = s.table.opts, same = mountain(), names = Object.keys(SHOPS);
  return C.change(s, t => {
    const deck = C.shuffle(ids.length > 5 ? [...names, ...names] : names);
    const farm = i => { const p = o.map ? mountain() : [...same]; p[11] = PASTURE; return { g: { w: 2, s: 1, f: 2, r: 0, m: 0, c: 0, h: 1, o: purse(i) }, p, an: { g: 1, s: 0, k: 0 }, ppl: 2, beds: 2, b: [], hun: 0 }; };
    t.st = { ph: 'play', r: -1, years: o.years, order: ids, first: ids[0], next: null, turn: null, left: {}, at: {}, gift: null, doing: null, shop: [], deck, prizes: o.fair && ids.length > 1 ? C.shuffle(Object.keys(PRIZES)).slice(0, 3) : [], news: [], f: Object.fromEntries(ids.map((id, i) => [id, farm(i)])) };
    fillShop(t.st); C.note(t, 'start', ids[0]); dawn(t);
  });
}
function fillShop(st) { while (st.shop.length < 5) { const i = st.deck.findIndex(b => !st.shop.includes(b)); if (i < 0) break; st.shop.push(st.deck.splice(i, 1)[0]); } }
/** Seat i starts with this many coins: those who come later find less. */
const purse = i => 3 + Math.min(2, i);
/** A new season: young in spring, a coin from guests, a basket somewhere, and everybody's helpers are free again. */
function dawn(t) {
  const st = t.st; st.r++; st.at = {}; if (st.r) st.first = st.next || st.order[1 % st.order.length]; st.next = null; // the inn, or the next one round the table
  const i = st.order.indexOf(st.first); st.order = [...st.order.slice(i), ...st.order.slice(0, i)];
  C.note(t, 'season', st.r, st.first);
  for (const id of st.order) {
    const f = st.f[id]; st.left[id] = f.ppl; if (has(f, 'guests')) f.g.o++;
    if (season(st) === 0 && st.r) { const b = young(f); if (b.g + b.s + b.k) { for (const k of KINDS) f.an[k] += b[k]; C.note(t, 'young', id, b.g, b.s, b.k); st.news.push(['young', id, b.g, b.s, b.k]); } }
  }
  const where = C.oneOf(Object.keys(PLACES).filter(a => open(st, a) && a !== 'work')), [g, n] = C.oneOf(GIFTS); st.gift = [where, g, n];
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
    if (PLACES[a].good) plus(PLACES[a].good, yields(st, a, i) + ((a === 'woods' && has(f, 'saw')) || (a === 'quarry' && has(f, 'hoist')) ? 1 : 0));
    else if (a === 'work') plus('o', WORK);
    else if (a === 'inn') { plus('o', INN); st.next = id; }
    else if (a === 'sow') { n = plots(f, FIELD); f.p = f.p.map(p => (p === FIELD ? SOWN : p)); if (!i) plus('r', 1); }
    else if (a === 'mow') { plus('h', hayAll(f) + (i ? 0 : 2)); }
    else if (a === 'alp') plus('m', alpMilk(f));
    else if (a === 'dairy') { n = Math.min(f.g.m, nth(CHURN, i)); f.g.m -= n; plus('c', n + (has(f, 'kettle') ? 1 : 0)); }
    else if (a === 'rooms') { spend(f, ROOM); f.beds++; }
    else if (a === 'welcome') { f.g.o -= WELCOME; f.ppl++; }
    else st.doing = { a, n: a === 'land' ? nth(PLACES.land.gain, i) : a === 'stock' ? 2 : a === 'build' ? 1 : 99, k: 0 };
    C.note(t, 'go', id, a, got, n, basket ? 1 : 0);
    if (!st.doing) pass(t);
  });
}
/** One step of what the helper does there: a plot and its use, a workshop, an animal, something sold. */
export function step(s, v, w) {
  const st0 = s.table?.st, d0 = st0?.doing, f0 = st0?.f[st0.turn]; if (!d0 || st0.ph !== 'play' || !may(s, st0.turn)) return null;
  const good = d0.a === 'land' ? Number.isInteger(v) && v >= 0 && v < 12 && shapes(f0, v).includes(w) : d0.a === 'build' ? canBuy(st0, f0).includes(v) : d0.a === 'stock' ? canStock(f0).includes(v) : sells(f0).some(e => e[0] === v);
  if (!good) return null;
  return C.change(s, t => {
    const st = t.st, d = st.doing, id = st.turn, f = st.f[id];
    if (d.a === 'land') {
      const was = f.p[v]; if (was === TREES) give(f, 'w', 1); if (was === ROCKS) give(f, 's', 1); if (w === PASTURE && !has(f, 'fence')) f.g.w -= FENCE;
      f.p[v] = w; C.note(t, 'plot', id, v, was, w);
    } else if (d.a === 'build') { spend(f, SHOPS[v].cost); f.b.push(v); st.shop = st.shop.filter(b => b !== v); fillShop(st); C.note(t, 'shop', id, v); }
    else if (d.a === 'stock') { f.g.o -= PRICE[v]; f.an[v]++; C.note(t, 'buy', id, v, PRICE[v]); }
    else { const p = sells(f).find(e => e[0] === v)[1]; if (v === 'c' || v === 'r') f.g[v]--; else f.an[v]--; give(f, 'o', p); C.note(t, 'sell', id, v, p); }
    d.n--; d.k++;
    if (d.n < 1 || !more(st)) { st.doing = null; pass(t); }
  });
}
/** Whether the open job can go on. */
function more(st) { const f = st.f[st.turn], a = st.doing.a; return a === 'land' ? f.p.some(wild) : a === 'build' ? canBuy(st, f).length > 0 : a === 'stock' ? canStock(f).length > 0 : sells(f).length > 0; }
/** The helper stops here, after at least one step. */
export const canStop = st => !!st?.doing && st.doing.k > 0;
export function stop(s) { const st = s.table?.st; return canStop(st) && may(s, st.turn) ? C.change(s, t => { t.st.doing = null; pass(t); }) : null; }

/** On to the next player with a free helper; when there is none the season ends. */
function pass(t) {
  const st = t.st, free = id => st.left[id] > 0; st.turn = after(st.order, st.turn, free);
  if (!free(st.turn)) dusk(t);
}
function dusk(t) {
  const st = t.st, q = season(st); st.news = [];
  const tell = (...e) => { C.note(t, ...e); st.news.push(e); };
  for (const id of st.order) {
    const f = st.f[id];
    if (q === 0) { const n = f.an.s * (has(f, 'wheel') ? 2 : 1); if (n) { give(f, 'o', n); tell('wool', id, n, f.an.s); } }
    if (q === 1) { const n = milkAll(f), b = has(f, 'bees') ? plots(f, MEADOW) : 0; give(f, 'm', n); give(f, 'f', b); if (n || b) tell('milk', id, n, b); }
    if (q === 2) { const n = ryeAll(f), k = plots(f, SOWN); if (k) { give(f, 'r', n); f.p = f.p.map(p => (p === SOWN ? FIELD : p)); tell('reap', id, n, k); } }
  }
  if (q === 2) for (const id of st.order) {
    const f = st.f[id], { eat, miss } = meal(f), { used, lost } = fodder(f);
    for (const [k, n] of Object.entries(eat)) f.g[k] -= n; f.g.m = 0; f.g.h -= used; f.hun += miss; for (const k of KINDS) f.an[k] -= lost[k];
    tell('winter', id, eat, miss, used, [lost.g, lost.s, lost.k]);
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
  return C.change(s, t => { const q = t.st; if (q.doing) { if (!q.doing.k) give(q.f[q.turn], 'o', WORK); q.doing = null; } else { const f = q.f[q.turn]; q.at.work = [...taken(q, 'work'), q.turn]; q.left[q.turn]--; give(f, 'o', WORK); C.note(t, 'go', q.turn, 'work', { o: WORK }, 0, 0); } pass(t); });
}

/* ---------- a player who thinks a little: for the tests ---------- */
export function auto(s, bias = {}) {
  const st = s.table?.st; if (!turn(s)) return null; const id = st.turn, f = st.f[id], n = needs(f), q = season(st), last = year(st) === st.years, d = st.doing;
  if (d) {
    if (d.a === 'build') return step(s, canBuy(st, f).sort((a, b) => SHOPS[b].pts - SHOPS[a].pts)[0]);
    if (d.a === 'stock') { const c = canStock(f), k = c.includes('k') && C.rand(2) ? 'k' : c.sort((a, b) => f.an[a] - f.an[b])[0]; return (d.k && n.hay + 1 > hayAll(f) + f.g.h + 1 && stop(s)) || step(s, k); }
    if (d.a === 'fair') { const l = sells(f); if (f.g.c && !last && n.have - n.food > 4) return step(s, 'c'); return canStop(st) ? stop(s) : step(s, l[0][0]); }
    const c = f.p.map((p, i) => i).filter(i => wild(f.p[i])).sort((a, b) => b - a), full = herd(f) >= room(f), i = C.rand(3) ? c[0] : C.oneOf(c), o = shapes(f, i);
    return step(s, i, full && o.includes(PASTURE) ? PASTURE : plots(f, MEADOW) < room(f) / 2 ? MEADOW : o[0]);
  }
  const short = n.food - n.have - ryeAll(f) - (q < 2 ? milkAll(f) : 0), dry = n.hay - f.g.h, w = {
    sow: plots(f, FIELD) * 4, mow: 2 + hayAll(f) * (dry > 0 ? 3 : 0.5), alp: alpMilk(f) * 2, dairy: Math.min(6, f.g.m) * 2, fair: f.g.c > 3 && !last ? 4 : 0, woods: f.g.w < 4 ? 5 : 1, quarry: f.g.s < 3 ? 4 : 1, forage: short > 0 ? 9 : 2,
    land: 6 + (q === 0 ? 2 : 0), build: last ? 7 : 6, rooms: f.beds === f.ppl && !last ? 8 : 2, welcome: last && q === 2 ? 4 : 14, stock: dry > 2 || (last && q === 2 && dry >= 0) ? 1 : 6, inn: 2, work: f.g.o < 3 ? 3.5 : 1.5,
  };
  const c = Object.keys(PLACES).filter(a => !barred(st, id, a)).map(a => [a, w[a] * (bias[a] ?? 1) + C.rand(20) / 10 + (st.gift?.[0] === a ? 1.5 : 0)]).sort((a, b) => b[1] - a[1]);
  return place(s, c[0][0]);
}
