// Ripalta: a year has four seasons; on your turn you send a hand to one of the places of that season, or pass.
// st: { ph: 'play'|'over', y, years, season, order, turn, passed: [ids], gave: [those who passed with hands left], tn, at: { place: [ids, one per hand] }, cousins: place or '',
//       fc: [weather, weather], pick (sealed: 0|1), sky: weather or -1, deck/out: { v, o, g }, row: { v: [vine], o: [order] }, p: { id: player }, win }
// player: { c coins, r renown, h hands left this year, H hands in all, H2 hands hired, open: highest open terrace 0..2, vines: [9 × vine or -1], care: [3], cut: [3],
//           crates: [{ v, q }], wines: [{ t, q, age, seen }], orders: [id], done: [id], b: [building], g (sealed guests), gn, rate: [renown from orders, …] }
import * as C from '../party/core.js';
import { seal, open as unseal, seating, may } from '../table/common.js';
import { VINES, OLD, WINES, BUILDINGS, WEATHER, ROUTES, ORDERS, GUESTS, PLACES, placesIn } from './cards.js';
export const MIN = 1;
export const OPTS = { years: { label: 'Length of the game', def: 6, vals: [[4, '4 years, short'], [6, '6 years'], [8, '8 years, long']] },
  rivals: { label: 'Computer rivals', def: 0, vals: [[0, 'None'], [1, '1'], [2, '2'], [3, '3']] },
  ready: { label: 'First year', def: 0, vals: [[0, 'Old vines only'], [1, 'Vineyard ready']] },
  quick: { label: 'On your turn', def: 0, vals: [[0, '1 move'], [1, 'Up to 2 moves']] },
};
/** The seats the phones play: they are in no list of players, so the leader's phone moves for them. */
export const RIVALS = { rivalaaa: 'Aunt Pina', rivalbbb: 'Captain Ugo', rivalccc: 'Sister Rosa' };
export const CELLAR = 3, MAXQ = 10, HANDS = 5, MAXHANDS = 8, MAXORDERS = 4, MAXGUESTS = 6, HIRE = 4, CLEAR = [0, 2, 3], GRAPE = 7, MAXCARE = 4;
/** Alone: renown for bronze, silver and gold, by length of the game. */
export const MEDALS = { 4: [20, 30, 40], 6: [35, 50, 65], 8: [50, 70, 90] };

/* ---------- numbers everybody can check ---------- */
export const tierOf = plot => Math.floor(plot / 3);
export const has = (p, b) => p.b.includes(b);
export const places = (k, n) => (PLACES[k].free ? Infinity : (n <= 2 ? 1 : Math.ceil(n / 2)) + (PLACES[k].wide ? 1 : 0));
export const room = p => CELLAR + (has(p, 'cellar') ? 3 : 0);
export const years = (p, t) => WINES[t].years + (has(p, 'cellar') ? 1 : 0);
/** Can this wine still get better with time? */
export const grows = (p, w) => w.age < years(p, w.t) && w.q < MAXQ;
/** What the grapes of a plot are worth now: { q, body, loves, care, sky }. Before summer the sky is not known and counts 0. */
export function ripe(st, p, plot) {
  const v = VINES[p.vines[plot]]; if (!v) return null;
  const tier = tierOf(plot), sky = st.sky < 0 ? 0 : WEATHER[st.sky].d[tier], e = { body: v.body, loves: v.loves === tier ? 1 : 0, care: p.care[tier], sky: has(p, 'cistern') ? Math.max(0, sky) : sky };
  return { q: Math.min(GRAPE, Math.max(1, e.body + e.loves + e.care + e.sky)), ...e };
}
/** The quality of a wine: the best crate, plus 1 for each other one, plus the press and the guest. */
export const blend = (p, crates, plus = 0) => Math.min(MAXQ, Math.max(...crates.map(c => c.q)) + crates.length - 1 + (has(p, 'press') ? 1 : 0) + plus);
export const grapePrice = q => Math.ceil(q / 2);
export const tasting = (p, q) => Math.ceil(q / 2) + 1 + (has(p, 'porch') ? 1 : 0);
export const price = (k, off = 0) => Math.max(0, BUILDINGS[k].price - off);
/** Which wines fill an order while wasting the least: their positions in the order asked, or null. */
export function fit(order, wines) {
  const want = ORDERS[order].want, used = [], out = Array(want.length);
  for (const i of [...want.keys()].sort((a, b) => (want[a][0] === '*') - (want[b][0] === '*') || want[b][1] - want[a][1])) {
    const [t, q] = want[i]; let best = -1;
    wines.forEach((w, j) => { if (!used.includes(j) && (t === '*' || w.t === t) && w.q >= q && (best < 0 || w.q < wines[best].q)) best = j; });
    if (best < 0) return null; used.push(best); out[i] = best;
  }
  return out;
}
/** Coins for quality above what was asked: 1 each, at most 3 for an order. */
export const extra = (order, wines) => Math.min(3, ORDERS[order].want.reduce((n, [, q], i) => n + wines[i].q - q, 0));
export const markets = p => new Set(p.done.map(k => ORDERS[k].m)).size;
/** The points at the end, line by line. */
export function tally(p) {
  const l = { renown: p.r, routes: ROUTES[markets(p)], buildings: p.b.length, slopes: p.vines.every(v => v >= 0) ? 4 : 0, reserve: p.wines.filter(w => w.q >= 6).length * 2, coins: Math.floor(p.c / 4) };
  return { ...l, total: Object.values(l).reduce((a, b) => a + b, 0) };
}

/* ---------- decks ---------- */
const SETS = { v: () => VINES.flatMap((v, i) => Array(v.n).fill(i)), o: () => ORDERS.map((_, i) => i), g: () => GUESTS.map((_, i) => i) };
export const packs = n => Math.ceil(n / 6);
export const rowSize = n => Math.min(8, 3 + Math.ceil(n / 2));
function take(s, st, k) {
  let d = unseal(s, st.deck[k]) || [];
  if (!d.length) { if (!st.out[k].length) return null; d = C.shuffle(st.out[k]); st.out[k] = []; }
  const c = d.pop(); st.deck[k] = seal(s, d); return c;
}
const fill = (s, st) => { for (const k of ['v', 'o']) while (st.row[k].length < rowSize(st.ids.length)) { const c = take(s, st, k); if (c == null) break; st.row[k].push(c); } };
export const guests = (s, id) => unseal(s, s.table.st.p[id]?.g) || [];
function draw(s, st, p, n) {
  const h = unseal(s, p.g) || []; let got = 0;
  while (got < n && h.length < MAXGUESTS) { const c = take(s, st, 'g'); if (c == null) break; h.push(c); got++; }
  p.g = seal(s, h); p.gn = h.length; return got;
}

/* ---------- start, seasons, years ---------- */
export const playing = st => st?.ph === 'play';
export const turn = s => (playing(s.table?.st) ? s.table.st.turn : null);
export const open = st => placesIn(st.season);
export function start(s) {
  if (!C.isLeader(s) || s.table.st || C.seats(s).length < MIN) return null;
  return C.change(s, t => {
    const ids = C.shuffle([...seating(s), ...Object.keys(RIVALS).slice(0, t.opts.rivals)]), n = ids.length, deck = {};
    const easy = C.shuffle(ORDERS.flatMap((o, i) => (o.l === 1 ? Array(packs(n)).fill(i) : [])));
    const first = ids.map(() => easy.pop());
    for (const k of ['v', 'o', 'g']) { const d = Array.from({ length: packs(n) }, SETS[k]).flat(); if (k === 'o') for (const c of first) d.splice(d.indexOf(c), 1); deck[k] = seal(s, C.shuffle(d)); }
    const st = t.st = { ph: 'play', y: 1, years: t.opts.years, season: 0, ids, order: ids, turn: ids[0], passed: [], gave: [], quick: t.opts.quick, did: 0, tn: 0, at: {}, cousins: '', fc: [], pick: '', sky: -1, deck, out: { v: [], o: [], g: [] }, row: { v: [], o: [] }, p: {}, ev: null };
    ids.forEach((id, i) => {
      st.p[id] = { c: 6 + Math.min(i, 2), r: 0, h: HANDS, H: HANDS, H2: 0, open: 0, vines: [...OLD, ...Array(7).fill(-1)], care: [0, 0, 0], cut: [0, 0, 0], crates: [], wines: [], orders: [first[i]], done: [], b: [], g: seal(s, []), gn: 0, got: 0 };
      draw(s, st, st.p[id], 2);
    });
    if (t.opts.ready) ids.forEach((id, i) => { // the Slope is open and two vines of body 2, one of each color, grow where they like it
      const p = st.p[id], d = unseal(s, st.deck.v); p.open = 1;
      for (const [c, plot] of [['w', 3], ['r', 4]]) { const k = d.findLastIndex(v => VINES[v].c === c && VINES[v].body === 2); if (k >= 0) p.vines[plot] = d.splice(k, 1)[0]; }
      st.deck.v = seal(s, d);
    });
    fill(s, st); forecast(s, st); C.note(t, 'start', ids, st.fc); cousins(st); sync(t);
  });
}
function forecast(s, st) { st.fc = C.shuffle(WEATHER.map((_, i) => i)).slice(0, 2); st.pick = seal(s, C.rand(2)); st.sky = -1; }
/** Alone at the table: the cousins fill one place in each season, so that it costs two hands. */
function cousins(st) { st.cousins = st.ids.length === 1 ? C.oneOf(open(st).filter(k => k !== 'jobs' && k !== 'inn')) : ''; }
const sync = t => { for (const id of t.st.ids) t.score[id] = t.st.p[id].r; };
/** Gives the turn to the next one who can play; ends the season when there is nobody. */
function next(s, t) {
  const st = t.st, i = st.order.indexOf(st.turn);
  for (let k = 1; k <= st.order.length; k++) {
    const id = st.order[(i + k) % st.order.length]; if (st.passed.includes(id)) continue;
    if (st.p[id].h > 0) { st.turn = id; return; }
    st.passed.push(id);
  }
  season(s, t);
}
function season(s, t) {
  const st = t.st;
  for (;;) {
    st.order = [...st.gave, ...st.passed.filter(id => !st.gave.includes(id))]; st.passed = []; st.gave = []; st.at = {};
    if (st.season === 3) { if (!newYear(s, t)) return; } else st.season++;
    if (st.season === 1 && st.sky < 0) { st.sky = st.fc[unseal(s, st.pick)] ?? st.fc[0]; C.note(t, 'sky', st.sky); }
    cousins(st); C.note(t, 'season', st.y, st.season);
    const first = st.order.find(id => st.p[id].h > 0);
    if (first) { st.passed = []; st.turn = first; st.did = 0; return; }
    st.passed = [...st.order];
  }
}
function newYear(s, t) {
  const st = t.st, last = st.y >= st.years;
  for (const id of st.ids) {
    const p = st.p[id], lost = p.crates.length, aged = [];
    if (p.h) { p.c += p.h; C.note(t, 'rest', id, p.h); }
    p.crates = []; if (lost) C.note(t, 'spoil', id, lost);
    for (const w of p.wines) { w.seen = 0; if (w.age < years(p, w.t)) { w.age++; if (w.q < MAXQ) { w.q++; aged.push([w.t, w.q]); } } }
    if (aged.length) C.note(t, 'age', id, aged);
    p.care = [0, 0, 0]; p.cut = [0, 0, 0];
  }
  if (last) { finish(t); return false; }
  st.y++; st.season = 0;
  for (const k of ['v', 'o']) if (st.row[k].length) st.out[k].push(st.row[k].shift()); // the oldest card goes, so the rows stay fresh
  fill(s, st); forecast(s, st); C.note(t, 'year', st.y, st.fc);
  for (const id of st.ids) { const p = st.p[id]; p.H += p.H2; p.H2 = 0; p.h = p.H; p.got = draw(s, st, p, has(p, 'rooms') ? 2 : 1); }
  return true;
}
function finish(t) {
  const st = t.st; st.ph = 'over'; st.sum = {};
  for (const id of st.ids) { st.sum[id] = tally(st.p[id]); t.score[id] = st.sum[id].total; }
  const key = id => st.sum[id].total * 1000 + st.p[id].c, top = Math.max(...st.ids.map(key)); // a tie goes to whoever has more coins
  st.win = st.ids.filter(id => key(id) === top); C.note(t, 'win', st.win);
}
export const medal = st => (st.ids.length === 1 && st.sum ? MEDALS[st.years].filter(v => st.sum[st.ids[0]].total >= v).length : 0);

/* ---------- what each place does ---------- */
class No extends Error {}
const no = text => { throw new No(text); };
const pay = (p, n) => { if (p.c < n) no('You do not have enough coins'); p.c -= n; };
const at = (list, i) => (Number.isInteger(i) && i >= 0 && i < list.length ? list[i] : no('Choose first'));
/** Different positions of a list, at least one and at most `most`. */
const some = (list, a, most) => { const l = Array.isArray(a) ? a : []; if (!l.length) no('Choose first'); if (l.length > most || new Set(l).size !== l.length) no('Too many chosen'); return l.map(i => at(list, i)); };
// Each one changes the draft or says no, and returns what the record tells. m: what a guest adds.
const DO = {
  plant({ st, p }, a, m) { // a.v: one or two { row, plot }
    const list = Array.isArray(a.v) ? a.v : []; if (!list.length) no('Choose first'); if (list.length > 2) no('Too many chosen');
    const vs = some(st.row.v, list.map(e => e?.row), 2), plots = list.map(e => e.plot); if (!plots.every(i => Number.isInteger(i) && i >= 0 && i < 9)) no('Choose a plot');
    if (new Set(plots).size !== plots.length) no('One vine for each plot'); if (plots.some(i => tierOf(i) > p.open)) no('This terrace is not open yet');
    const cost = Math.max(0, vs.reduce((n, v) => n + VINES[v].price, 0) - (m.off || 0)); pay(p, cost);
    const out = vs.map((v, i) => { const old = p.vines[plots[i]]; if (old >= 0 && !OLD.includes(old)) st.out.v.push(old); p.vines[plots[i]] = v; return [v, plots[i], old]; });
    st.row.v = st.row.v.filter((_, i) => !list.some(e => e.row === i)); return [out, cost];
  },
  clear({ p }, a, m) { if (p.open >= 2) no('All your terraces are open'); const cost = Math.max(0, CLEAR[p.open + 1] - (m.off || 0)); pay(p, cost); p.open++; p.r++; p.c += m.c || 0; return [p.open, cost]; },
  build({ p }, a, m) {
    if (typeof a.b !== 'string' || !Object.hasOwn(BUILDINGS, a.b)) no('Choose first'); if (has(p, a.b)) no('You already have it');
    const cost = price(a.b, m.off); pay(p, cost); p.b.push(a.b); if (a.b === 'chapel') p.r += 5; return [a.b, cost];
  },
  hire({ p }) { if (p.H + p.H2 >= MAXHANDS) no('You already have 8 hands'); pay(p, HIRE); p.H2++; return [HIRE]; },
  jobs({ p }) { p.c += 2; return [2]; },
  tend({ p }, a, m) {
    if (![0, 1, 2].includes(a.tier)) no('Choose first');
    const all = has(p, 'hives') ? [0, 1, 2] : [a.tier], good = all.filter(t => p.care[t] < MAXCARE && [0, 1, 2].some(i => p.vines[t * 3 + i] >= 0));
    if (!good.length) no('There is nothing to tend there'); for (const t of good) p.care[t] = Math.min(MAXCARE, p.care[t] + 1 + (m.plus || 0)); return [good, 1 + (m.plus || 0)];
  },
  taste({ p }, a, m) { const w = at(p.wines, a.w); if (w.seen) no('This wine was already tasted this summer'); const c = tasting(p, w.q), r = (has(p, 'porch') ? 1 : 0) + (m.r || 0); w.seen = 1; p.c += c; p.r += r; return [w.t, w.q, c, r]; },
  broker({ st, p }, a, m) { // with 4 orders in hand, a.drop is the one given back
    const k = at(st.row.o, a.o); let gone = -1; if (p.orders.length >= MAXORDERS) { gone = Number.isInteger(a.drop) && p.orders[a.drop] != null ? p.orders[a.drop] : no('Choose the order to give back'); p.orders.splice(a.drop, 1); st.out.o.push(gone); }
    st.row.o.splice(a.o, 1); p.orders.push(k); p.c += m.c || 0; return [k, m.c || 0, gone];
  },
  square({ s, st, p }) { const n = draw(s, st, p, 2); if (!n) no('You already have 6 guests'); return [n]; },
  harvest({ st, p }, a, m) {
    const ready = [0, 1, 2].filter(t => !p.cut[t] && [0, 1, 2].some(i => p.vines[t * 3 + i] >= 0)), ask = Array.isArray(a.tiers) ? [...new Set(a.tiers)] : [], list = m.all ? ready : ask, got = [];
    if (!list.length) no(m.all ? 'There is nothing left to harvest' : 'Choose first'); if (!m.all && list.length > 2) no('Too many chosen'); if (!list.every(t => ready.includes(t))) no('There is nothing to harvest there');
    for (const t of list) { p.cut[t] = 1; for (let i = t * 3; i < t * 3 + 3; i++) { const e = ripe(st, p, i); if (e) { p.crates.push({ v: p.vines[i], q: e.q }); got.push([p.vines[i], e.q, e.body, e.loves, e.care, e.sky]); } } }
    return [list, got];
  },
  ferment({ p }, a, m) {
    const list = Array.isArray(a.wines) ? a.wines : []; if (!list.length || list.length > 2) no('Choose first');
    if (p.wines.length + list.length > room(p)) no('Your cellar is full');
    const used = [], made = list.map(w => {
      const k = (typeof w?.t === 'string' && Object.hasOwn(WINES, w.t) && WINES[w.t]) || no('Choose first'), cs = some(p.crates, w.c, k.max);
      if (k.needs && !has(p, k.needs)) no(`You need this building: ${BUILDINGS[k.needs].name}`);
      if (cs.length < k.min) no('This wine needs at least 2 crates'); if (k.from !== '*' && cs.some(c => VINES[c.v].c !== k.from)) no('These grapes have the wrong color');
      used.push(...w.c); return [w.t, blend(p, cs, m.plus), cs.map(c => [c.v, c.q])];
    });
    if (new Set(used).size !== used.length) no('A crate goes into one wine only');
    p.crates = p.crates.filter((_, i) => !used.includes(i)); for (const [t, q] of made) p.wines.push({ t, q, age: 0, seen: 0 });
    return [made, has(p, 'press') ? 1 : 0, m.plus || 0];
  },
  market({ p }, a, m) { const cs = some(p.crates, a.c, 3), c = cs.reduce((n, e) => n + grapePrice(e.q) + (m.plus || 0), 0); p.crates = p.crates.filter((_, i) => !a.c.includes(i)); p.c += c; return [cs.map(e => [e.v, e.q]), c]; },
  feast({ p }) { pay(p, 3); p.r += 2; return [3, 2]; },
  deliver({ st, p }, a, m) {
    const list = Array.isArray(a.d) ? a.d : []; if (!list.length) no('Choose first'); if (list.length > 2) no('Too many chosen');
    const ks = some(p.orders, list.map(d => d?.o), 2), cart = has(p, 'cart') ? 1 : 0, used = [], out = list.map((d, j) => {
      const k = ks[j], o = ORDERS[k], ws = some(p.wines, d.w, o.want.length);
      if (ws.length !== o.want.length || o.want.some(([t, q], i) => (t !== '*' && ws[i].t !== t) || ws[i].q < q)) no('These wines do not fill the order');
      const c = extra(k, ws) + cart, r = o.r + cart + (j ? 0 : m.r || 0); used.push(...d.w); p.r += r; p.c += o.c + c; p.done.push(k); st.out.o.push(k); return [k, ws.map(w => [w.t, w.q]), r, o.c + c, c - cart, cart];
    });
    if (new Set(used).size !== used.length) no('A wine goes into one order only');
    p.wines = p.wines.filter((_, i) => !used.includes(i)); p.orders = p.orders.filter((_, i) => !list.some(d => d.o === i)); return [out];
  },
  rack({ p }, a) { const ws = some(p.wines, a.w, 2); if (ws.some(w => !grows(p, w))) no('This wine cannot age any more'); for (const w of ws) { w.q++; w.age++; } return [ws.map(w => [w.t, w.q])]; },
  inn(x, a) {
    const { s, st, p } = x, h = unseal(s, p.g) || [], i = h.indexOf(a.g); if (i < 0) no('Choose a guest');
    const k = h[i], e = GUESTS[k]; if (!e.s.includes(st.season)) no('This guest does not come in this season');
    h.splice(i, 1); p.g = seal(s, h); p.gn = h.length; st.out.g.push(k);
    const b = a.a && typeof a.a === 'object' ? a.a : {}, c = p.c, r = p.r, d = e.act ? DO[e.act](x, b, e.m) : (GUEST[k] || no('Choose a guest'))(x, b) || []; return [k, d, p.c - c, p.r - r];
  },
};
const named = Object.fromEntries(GUESTS.map((e, i) => [e.name, i]));
const GUEST = Object.fromEntries(Object.entries({
  'Retired sailor': ({ p }) => { p.c += 4; },
  Botanist: ({ p }) => { if (p.care.every(v => v >= MAXCARE)) no('There is nothing to tend there'); p.care = p.care.map(v => Math.min(MAXCARE, v + 1)); },
  'Old cellarman': ({ p }) => { const ws = p.wines.filter(w => w.q < MAXQ); if (!ws.length) no('You have no wine for this'); for (const w of ws) w.q++; return ws.map(w => [w.t, w.q]); },
  'Cousin from the hills': ({ p }) => { p.h += 2; },
  'Bell founder': ({ p }) => { pay(p, 3); p.r += 3; },
  'Wine judge': ({ p }) => { p.r += p.wines.some(w => w.q >= 6) ? 3 : 1; },
  'Landscape painter': ({ p }) => { p.r += p.open + 1; },
  'Old fisherwoman': ({ st, p, s }, a) => { const i = st.fc.indexOf(a.sky); if (i < 0) no('Choose first'); st.pick = seal(s, i); p.c += 2; return [a.sky]; },
  'Night smuggler': ({ p }, a) => { const w = at(p.wines, a.w); p.wines.splice(a.w, 1); p.c += w.q + 3; return [[w.t, w.q]]; },
  'Mail carrier': ({ s, st, p }) => { p.c++; draw(s, st, p, 2); },
  Cooper: ({ p }, a) => { const w = at(p.wines, a.w); if (w.q >= MAXQ) no('This wine cannot get any better'); w.q = Math.min(MAXQ, w.q + 2); return [[w.t, w.q]]; },
  Baker: ({ p }) => { p.c += 2; p.r++; },
  Schoolteacher: ({ p }) => { const n = Math.min(4, Math.floor(p.vines.filter(v => v >= 0).length / 2)); if (!n) no('You need at least 2 vines'); p.r += n; },
  'Village mayor': ({ p }) => { if (!p.b.length) no('You have no buildings yet'); p.c += Math.min(6, p.b.length * 2); },
}).map(([n, f]) => [named[n], f]));

/* ---------- a move ---------- */
/** Hands it takes: 1, or 2 when the place is full. */
export const cost = (st, k) => ((st.at[k]?.length || 0) + (st.cousins === k ? places(k, 1) : 0) >= places(k, st.ids.length) ? 2 : 1);
function apply(s, t, k, a) {
  const st = t.st, id = st.turn, p = st.p[id];
  if (!open(st).includes(k)) no('This place is closed in this season');
  const n = cost(st, k); if (p.h < n) no('This place is full: it takes 2 hands');
  p.h -= n; const d = DO[k]({ s, t, st, p, id }, a || {}, {});
  (st.at[k] ||= []).push(...Array(n).fill(id)); C.note(t, 'act', id, k, n, d); st.ev = [id, k, t.L]; st.tn++;
  fill(s, st); sync(t); if (st.quick && !st.did && p.h > 0) st.did = 1; else { st.did = 0; next(s, t); }
}
const light = t => structuredClone({ ...t, past: [], log: [], used: [] });
const attempt = (s, k, a) => { const t = light(s.table); try { apply(s, t, k, a); return ''; } catch (e) { if (e instanceof No) return e.message; throw e; } };
/** Why this move is not possible, or '' when it is. */
export const why = (s, k, a) => (!playing(s.table?.st) || !may(s, turn(s)) ? 'It is not your turn' : attempt(s, k, a));
// The moves of a rival cannot be undone by themselves: undo goes back to the last move of a person.
const kept = s => !RIVALS[turn(s)];
export function play(s, k, a) {
  if (!playing(s.table?.st) || !may(s, turn(s))) return null;
  return C.change(s, t => { try { apply(s, t, k, a); } catch (e) { if (e instanceof No) return false; throw e; } }, kept(s));
}
export function pass(s) {
  if (!playing(s.table?.st) || !may(s, turn(s))) return null;
  return C.change(s, t => {
    const st = t.st, id = st.turn, coin = st.gave.length || st.ids.length === 1 ? 0 : 1; // the first to pass gets a coin and will start the next season
    st.p[id].c += coin; st.passed.push(id); st.gave.push(id); C.note(t, 'pass', id, coin); st.ev = [id, 'pass', t.L]; st.tn++; st.did = 0; next(s, t);
  }, kept(s));
}
/** With two moves in a turn: leave it at one. */
export function stop(s) {
  const st = s.table?.st; if (!playing(st) || !st.did || !may(s, turn(s))) return null;
  return C.change(s, t => { t.st.did = 0; t.st.tn++; next(s, t); }, kept(s));
}

/* ---------- every sensible way to use a place ---------- */
const pairs = (n, max) => { const out = []; for (let i = 0; i < n; i++) { out.push([i]); if (max > 1) for (let j = i + 1; j < n; j++) out.push([i, j]); } return out; };
function ways(st, p, k, m = {}) {
  const tiers = [0, 1, 2].map(tier => ({ tier })), cheap = n => p.c >= Math.max(0, n - (m.off || 0));
  if (k === 'plant') {
    const free = [...Array((p.open + 1) * 3).keys()], empty = free.filter(i => p.vines[i] < 0), spots = empty.length ? empty : free;
    const best = (v, not) => { const l = [0, 1, 2].map(t => spots.find(i => tierOf(i) === t && i !== not)).filter(i => i != null); return l.find(i => tierOf(i) === VINES[v].loves) ?? l[0]; };
    const one = st.row.v.flatMap((v, row) => (cheap(VINES[v].price) ? [0, 1, 2].map(t => spots.find(i => tierOf(i) === t)).filter(i => i != null).map(plot => ({ row, plot })) : []));
    const two = st.row.v.flatMap((v, a) => st.row.v.map((w, b) => { if (b <= a || !cheap(VINES[v].price + VINES[w].price)) return null; const i = best(v), j = best(w, i); return j == null || i == null ? null : [{ row: a, plot: i }, { row: b, plot: j }]; })).filter(Boolean);
    return [...one.map(e => ({ v: [e] })), ...two.map(v => ({ v }))];
  }
  if (k === 'build') return Object.keys(BUILDINGS).filter(b => !has(p, b) && cheap(BUILDINGS[b].price)).map(b => ({ b }));
  if (k === 'tend') return tiers; if (k === 'harvest') return m.all ? [{}] : pairs(3, 2).map(tiers => ({ tiers }));
  if (k === 'taste') return p.wines.map((_, w) => ({ w }));
  if (k === 'broker') return st.row.o.flatMap((_, o) => (p.orders.length < MAXORDERS ? [{ o }] : p.orders.map((_, drop) => ({ o, drop }))));
  if (k === 'market') { const by = [...p.crates.keys()].sort((a, b) => p.crates[a].q - p.crates[b].q); return [1, 2, 3].filter(n => n <= by.length).map(n => ({ c: by.slice(0, n) })); }
  if (k === 'rack') return pairs(p.wines.length, 2).filter(l => l.every(i => grows(p, p.wines[i]))).map(w => ({ w }));
  if (k === 'deliver') {
    const one = p.orders.map((o, i) => ({ o: i, w: fit(o, p.wines) })).filter(d => d.w), out = one.map(d => ({ d: [d] }));
    for (const d of one) p.orders.forEach((o, i) => { if (i === d.o) return; const left = p.wines.map((w, j) => (d.w.includes(j) ? { t: '', q: -1 } : w)), w = fit(o, left); if (w) out.push({ d: [d, { o: i, w }] }); });
    return out;
  }
  if (k === 'ferment') {
    const one = [], places_ = room(p) - p.wines.length; if (places_ < 1) return [];
    const by = c => [...p.crates.keys()].filter(i => c === '*' || VINES[p.crates[i].v].c === c).sort((a, b) => p.crates[b].q - p.crates[a].q);
    for (const [t, w] of Object.entries(WINES)) if (!w.needs || has(p, w.needs)) { const l = by(w.from); for (let from = 0; from < Math.min(3, l.length); from++) for (let n = w.min; n <= w.max && from + n <= l.length; n++) one.push({ t, c: l.slice(from, from + n) }); }
    const out = one.map(w => ({ wines: [w] }));
    if (places_ > 1) one.forEach((a, i) => one.slice(i + 1).forEach(b => { if (!a.c.some(c => b.c.includes(c))) out.push({ wines: [a, b] }); }));
    return out;
  }
  return [{}];
}
/** The sensible moves at a place for whoever has the turn. */
export function moves(s, k) {
  const st = s.table.st, id = st.turn, p = st.p[id];
  const list = k !== 'inn' ? ways(st, p, k) : guests(s, id).flatMap(g => {
    const e = GUESTS[g]; if (!e.s.includes(st.season)) return [];
    const l = e.act ? ways(st, p, e.act, e.m) : e.ask === 'sky' ? st.fc.map(sky => ({ sky })) : e.ask === 'wine' ? p.wines.map((_, w) => ({ w })) : [{}]; return l.map(a => ({ g, a }));
  });
  return list.filter(a => !attempt(s, k, a));
}
/** Why a place is of no use to me now, or '' when something can be done there. */
export function shut(s, k) {
  const st = s.table.st, p = st.p[st.turn]; if (p.h < cost(st, k)) return p.h ? 'This place is full: it takes 2 hands' : 'You have no hands left';
  if (moves(s, k).length) return '';
  return { plant: 'You do not have enough coins', build: 'You do not have enough coins', hire: p.H + p.H2 >= MAXHANDS ? 'You already have 8 hands' : 'You do not have enough coins', clear: p.open >= 2 ? 'All your terraces are open' : 'You do not have enough coins',
    tend: 'There is nothing to tend there', taste: p.wines.length ? 'This wine was already tasted this summer' : 'You have no wine yet', square: 'You already have 6 guests', harvest: 'There is nothing left to harvest', ferment: p.crates.length ? 'Your cellar is full' : 'You have no grapes: harvest first',
    market: 'You have no grapes: harvest first', feast: 'You do not have enough coins', deliver: p.orders.length ? 'Your wines do not fill any of your orders' : 'You have no orders', rack: p.wines.length ? 'Your wines cannot age any more' : 'You have no wine yet',
    broker: 'There are no orders left', inn: p.gn ? 'None of your guests can come now' : 'You have no guests' }[k] || '';
}
/** Places where a guest may plant, build… are asked for with the guest's own discount. */
export const waysFor = (st, p, k, m) => ways(st, p, k, m);

/* ---------- playing for somebody ---------- */
/** What the phone thinks things are worth, in renown; found by letting it play against itself. */
export const W = { coin: 0.17, rich: 0.02, lastCoin: 0.73, v1: 0.68, v2: 0.45, v3: 0.85, soon: 4.4, now: 0.19, open: 2.43, hand: 4.2, guest: 0.37, crate: 0.11, crateQ: 0.25, wine: 0.29, wineQ: 0.48, fill: 0.87, hope: 0.12, far: 0.08, busy: 1.57, t0: 0.26, t1: 0.15, t2: 0.22, t3: 0.04, build: 1.29, reserve: 3.02 };
/** How good the position of a player looks, in renown. */
export function worth(st, p) {
  if (st.ph === 'over') return tally(p).total;
  const left = st.years - st.y, crops = left + (st.season < 2 ? 1 : 0), soon = Math.min(crops, W.soon);
  let v = p.r + ROUTES[markets(p)] + Math.min(p.c, 12) * (left ? W.coin : W.lastCoin) + Math.max(0, p.c - 12) * W.rich;
  const grow = p.vines.map((k, i) => (k < 0 ? 0 : VINES[k].body + (VINES[k].loves === tierOf(i) ? 1 : 0))).sort((a, b) => b - a);
  grow.forEach((g, i) => { v += g * soon * (i < 3 ? W.v1 : i < 6 ? W.v2 : W.v3); });
  if (crops) p.vines.forEach((k, i) => { if (k >= 0 && !p.cut[tierOf(i)]) v += (ripe(st, p, i).q - VINES[k].body) * W.now; });
  v += p.open * Math.min(left, 3) / 3 * W.open;
  const B = { cistern: 0.4, hives: 0.5, porch: 1, rooms: 0.8, loft: 0.9, jars: 0.9, cart: 0.7, press: 1.4, cellar: 1, chapel: 0 }; for (const b of p.b) v += 1 + B[b] * left * W.build;
  v += (p.H + p.H2 - HANDS) * left * W.hand + p.gn * (left ? W.guest : 0.4) + (st.season > 2 ? 0 : p.crates.reduce((n, c) => n + W.crate + c.q * W.crateQ, 0));
  // Wines count for the orders they fill, else for what they may become.
  const best = Math.max(0, ...p.vines.map((k, i) => (k < 0 ? 0 : ripe(st, p, i).q))), free = [...p.wines];
  for (const k of [...p.orders].sort((a, b) => ORDERS[b].r - ORDERS[a].r)) {
    const o = ORDERS[k], w = fit(k, free);
    if (w) { v += (o.r + o.c * W.coin) * W.fill; for (const i of [...w].sort((a, b) => b - a)) free.splice(i, 1); }
    else if (left) v += (o.want.some(([t, q]) => q > best + 3 || (WINES[t]?.needs && !has(p, WINES[t].needs))) ? W.far : W.hope) * o.r;
  }
  for (const w of free) v += left ? W.wine + w.q * W.wineQ : st.season === 3 ? (w.q >= 6 ? 2 : 0.1) : 0.5 + w.q * 0.3;
  return v;
}
/** The best move seen from one step away: { k, a, v } or null when it is better to keep the hands. */
export function think(s) {
  const st = s.table.st, id = st.turn, p = st.p[id], now = worth(st, p); let best = null;
  // Hands to keep for the harvest, the wine and the deliveries.
  const fields = [0, 1, 2].filter(t => !p.cut[t] && [0, 1, 2].some(i => p.vines[t * 3 + i] >= 0)).length, sell = p.orders.length || p.wines.length ? 1 : 0;
  const keep = (st.season < 2 ? (fields ? 1 : 0) + 1 + sell : st.season === 2 ? sell : 0) * W.reserve;
  for (const k of open(st)) {
    const n = cost(st, k); if (n > p.h) continue;
    for (const a of moves(s, k)) {
      const t = light(s.table), q = t.st.p[id], h = q.h; q.h -= n;
      DO[k]({ s, t, st: t.st, p: q, id }, a, {}); const gained = q.h - (h - n);
      const v = (worth(t.st, q) - now + gained * W.hand) / n - (p.h - n < keep && !['harvest', 'ferment', 'deliver'].includes(k) ? W.busy : 0);
      if (!best || v > best.v) best = { k, a, v };
    }
  }
  return best && best.v > W[`t${st.season}`] ? best : null;
}
export function auto(s) {
  if (!may(s, turn(s))) return null;
  const m = think(s); return (m && play(s, m.k, m.a)) || stop(s) || pass(s);
}
