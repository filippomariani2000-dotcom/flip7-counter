// Sky Marvels: a card-drafting game of our own. Every player has a city on a floating island. Everybody picks a card at the same
// time and passes the others on; a card becomes a building, a part of the city's marvel, or coins. Three eras of five choices.
import * as C from '../party/core.js';
import { seal, open, seating } from '../table/common.js';
import { CARDS, MARVELS, KINDS } from './cards.js';
export { CARDS, MARVELS, KINDS, STARS, GOODS } from './cards.js';

export const MIN = 1, SUGGESTED = [3, 7];
export const OPTS = {
  len: { label: 'Length', def: 5, vals: [[5, 'Full game'], [4, 'Quick game']] }, // choices in an era
  clock: { label: 'Time to choose', def: 0, vals: [[0, 'No limit'], [90, '90 seconds'], [45, '45 seconds'], [25, '25 seconds']] },
  bots: { label: 'Computer cities', def: 0, vals: [[0, 'None'], [1, '1'], [2, '2'], [3, '3']] },
  marvel: { label: 'Marvels', def: 0, vals: [[0, 'Dealt at random'], [1, 'Same strength']] },
};
export const HAND = 6, TURNS = 5, START = 5, LINE = 5, RATE = 4; // cards dealt, choices in an era, first coins, points of a line of stars, coins for a point
export const ERAS = ['Era of Wind', 'Era of Sun', 'Era of Stars'], PRIZES = [[3, 2, 1], [5, 3, 2], [8, 5, 3]];
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** How many of every 18 cards are of each kind. */
const SHARE = [{ work: 8, trade: 2, garden: 3, wind: 2, star: 3 }, { work: 3, trade: 3, garden: 4, wind: 3, star: 5 }, { trade: 2, garden: 5, wind: 3, star: 4, feast: 4 }];

/** Choices in an era of this game; a table opened before there was a quick game has no T. */
export const turns = st => st.T || TURNS;
/** Cities the leader's phone plays. They are in the order like anybody else, but have no player document. */
export const isBot = id => /^bot\d$/.test(id);
export const BOTS = ['Nimbus', 'Zephyra', 'Cirro'];
export const botName = id => BOTS[+id.slice(3)] || 'Nimbus';

/* ---------- the deck ---------- */
/** The cards of an era for n players. Every card of a kind comes once before any comes twice, so a table of any size works. */
export function deck(e, n, each = HAND) {
  const total = n * each, want = Object.entries(SHARE[e]).map(([k, v]) => ({ k, x: v * total / 18 })), out = [];
  for (const w of want) w.n = Math.floor(w.x);
  for (let left = total - want.reduce((a, w) => a + w.n, 0); left > 0; left--) want.sort((a, b) => b.x - b.n - a.x + a.n)[0].n++;
  for (const { k, n: m } of want) {
    const all = CARDS.map((c, i) => i).filter(i => CARDS[i].e === e && CARDS[i].k === k), one = all.filter(i => k === 'work' && CARDS[i].g.length === 1);
    let bag = []; // in the first era the four plain workshops come first
    for (let j = 0; j < m; j++) { if (!bag.length) bag = [...C.shuffle(one), ...C.shuffle(all.filter(i => !one.includes(i)))]; out.push(bag.shift()); }
  }
  return C.shuffle(out);
}

/* ---------- cities ---------- */
/** Everything that works in a city: its buildings and the parts of the marvel, as effects. */
export const works = c => [...c.c.map(i => CARDS[i]), ...c.b.map(p => MARVELS[c.m].parts[p])];
/** The neighbours: [left, right]. With two players there is only one. */
export function sides(st, id) { const o = st.order, i = o.indexOf(id), n = o.length; return n < 2 || i < 0 ? [null, null] : n === 2 ? [o[1 - i], null] : [o[(i + n - 1) % n], o[(i + 1) % n]]; }
const L4 = ['t', 'c', 'x', 's'], vec = t => L4.map(l => [...t].filter(x => x === l).length);
/** What a city makes every turn: { fixed: [t, c, x, s], flex: [[good, …] one of these] }. Only the marvel's first good and the workshops are for sale. */
export function makes(c, sale = false) {
  const fixed = vec(MARVELS[c.m].g), flex = [];
  for (const f of sale ? c.c.map(i => CARDS[i]).filter(f => f.k === 'work') : works(c)) if (f.g) { if (f.g.includes('/')) flex.push(f.g.split('/').map(g => L4.indexOf(g))); else vec(f.g).forEach((n, i) => { fixed[i] += n; }); }
  return { fixed, flex };
}
/** What is still missing from `need` after using these goods, in every sensible way. */
function missing(need, { fixed, flex }) {
  let all = new Map([[0, need.map((n, i) => Math.max(0, n - fixed[i]))]]); all = new Map([...all.values()].map(v => [v.join(), v]));
  for (const f of flex) { const next = new Map(); for (const v of all.values()) { const use = f.filter(i => v[i] > 0); if (!use.length) next.set(v.join(), v); for (const i of use) { const w = [...v]; w[i]--; next.set(w.join(), w); } } all = next; }
  return [...all.values()];
}
const size = v => v.reduce((a, b) => a + b, 0);
export const price = (c, n) => (works(c).some(f => f.deal) ? n : n * (n + 1) / 2);
/** The ways to pay for something: [{ l, r: coins to the left and right, gl, gr: goods bought there, n: coins to the bank, all }], cheapest first. Empty: not possible. */
export function ways(st, id, what) {
  const c = st.city[id], [a, b] = sides(st, id), sl = a && makes(st.city[a], true), sr = b && makes(st.city[b], true), got = new Map();
  for (const d of missing(vec(what.cost), makes(c))) {
    const pick = (i, v) => {
      if (i < 4) { for (let k = 0; k <= d[i]; k++) pick(i + 1, [...v, k]); return; }
      const w = d.map((n, j) => n - v[j]), can = (x, s) => !size(x) || (s && missing(x, s).some(m => !size(m)));
      if (!can(v, sl) || !can(w, sr)) return;
      const l = price(c, size(v)), r = price(c, size(w)), all = l + r + what.n, k = `${l}.${r}`;
      if (all <= c.n && !got.has(k)) got.set(k, { l, r, gl: L4.map((g, j) => g.repeat(v[j])).join(''), gr: L4.map((g, j) => g.repeat(w[j])).join(''), n: what.n, all });
    };
    pick(0, []);
  }
  const list = [...got.values()]; // nobody pays one neighbour more without paying the other less
  return list.filter(o => !list.some(q => q !== o && q.l <= o.l && q.r <= o.r)).sort((p, q) => p.all - q.all);
}
export const sellFor = (st, id) => 2 + st.e + works(st.city[id]).reduce((n, f) => n + (f.sell || 0), 0);
/** How many of something a city has (with the neighbours when the effect says so). */
export function tally(st, id, { k, all }) {
  const one = o => { const c = st.city[o]; return k === 'part' ? c.b.length : k === 'kinds' ? new Set(c.c.map(i => CARDS[i].k)).size : c.c.filter(i => CARDS[i].k === k).length; };
  return [id, ...(all ? sides(st, id) : [])].filter(Boolean).reduce((n, o) => n + one(o), 0);
}
export const sails = c => works(c).reduce((n, f) => n + (f.w || 0), 0);
/** The star chart: { on: [9 × 0 | 1 | 2 (2 = placed by a marvel)], stars, lines, pts }. A free star goes where it is worth most. */
export function chart(c) {
  const on = Array(9).fill(0); let free = 0, stars = 0;
  for (const f of works(c)) if (f.s != null) { stars++; if (f.s === 9) free++; else on[f.s] = 1; }
  const full = v => LINES.filter(l => l.every(i => v[i])), near = v => LINES.reduce((n, l) => n + l.filter(i => v[i]).length ** 2, 0);
  for (; free > 0; free--) { // one at a time is enough: a city has at most one
    let best = null, top = -1; on.forEach((v, i) => { if (v) return; const w = [...on]; w[i] = 2; const k = full(w).length * 1000 + near(w); if (k > top) { top = k; best = i; } });
    if (best != null) on[best] = 2;
  }
  const lines = full(on); return { on, stars, lines, pts: stars + LINE * lines.length };
}
export const PARTS = ['garden', 'marvel', 'race', 'star', 'feast', 'trade', 'coin'];
/** The points of a city, by where they come from, as if the game ended now. */
export function points(st, id) {
  const c = st.city[id], r = Object.fromEntries(PARTS.map(k => [k, 0])), worth = f => (f.p || 0) + (f.per?.p ? f.per.p * tally(st, id, f.per) : 0);
  for (const i of c.c) { const f = CARDS[i], v = worth(f); if (v) r[f.k] += v; }
  for (const p of c.b) r.marvel += worth(MARVELS[c.m].parts[p]);
  r.race = c.r.reduce((a, b) => a + b, 0); r.star += chart(c).pts; r.coin = Math.floor(c.n / RATE);
  r.all = PARTS.reduce((n, k) => n + r[k], 0); return r;
}

/* ---------- the game ---------- */
export const hand = (s, id) => open(s, s.table.st.hands?.[id]) || [];
/** Who gets your cards after this choice. */
export const passTo = (st, id) => { const o = st.order, n = o.length, d = st.e === 1 ? -1 : 1; return o[(o.indexOf(id) + d + n) % n]; };
function deal(s, st) { const h = turns(st) + 1, d = deck(st.e, st.order.length, h); st.hands = Object.fromEntries(st.order.map((id, i) => [id, seal(s, d.slice(i * h, (i + 1) * h))])); st.i = 0; st.ph = 'pick'; C.ask(st); }
export function start(s) {
  if (!C.isLeader(s) || C.seats(s).length < MIN || (s.table.st && s.table.st.ph !== 'over')) return null;
  return C.change(s, t => {
    const order = seating(s), bots = t.opts.bots || (order.length < 2 ? 2 : 0); // nobody builds alone: two computer cities join
    for (let i = 0; i < bots; i++) order.splice(1 + C.rand(order.length), 0, `bot${i}`);
    const same = t.opts.marvel, pool = []; while (pool.length < order.length) pool.push(...C.shuffle(MARVELS.map((_, i) => i)));
    const one = same ? C.rand(MARVELS.length) : 0;
    t.st = { ph: 'pick', e: 0, i: 0, T: t.opts.len, clock: t.opts.clock, r: (t.st?.r || 0) + 1, order, last: null, city: Object.fromEntries(order.map((id, i) => [id, { m: same ? one : pool[i], c: [], b: [], n: START, r: [] }])) };
    C.note(t, 'start'); deal(s, t.st);
  });
}
/** A choice as it travels: { a: 'b' build | 'm' marvel | 's' sell, c: card, p: part, l, r: coins to the neighbours }. Returns it if allowed. */
export function check(s, id, v) {
  const st = s.table?.st; if (st?.ph !== 'pick' || !st.city[id] || !v || !hand(s, id).includes(v.c)) return null;
  if (v.a === 's') return { a: 's', c: v.c };
  const city = st.city[id]; if (v.a === 'm' ? ![0, 1, 2].includes(v.p) || city.b.includes(v.p) : v.a !== 'b') return null;
  const w = ways(st, id, v.a === 'm' ? MARVELS[city.m].parts[v.p] : CARDS[v.c]), o = w.find(q => q.l === v.l && q.r === v.r) || (v.l == null ? w[0] : null);
  return o ? { a: v.a, c: v.c, ...(v.a === 'm' && { p: v.p }), l: o.l, r: o.r, n: o.n } : null;
}
export const choice = (s, id) => check(s, id, open(s, typeof C.answer(s, id) === 'string' ? C.answer(s, id) : null));
/** Those the table still waits for. */
export const late = s => (s.table?.st?.ph === 'pick' ? s.table.st.order.filter(id => C.here(s, id) && !choice(s, id)) : []);

/** The race at the end of an era: everybody against everybody, and the better half of the table gets a prize. */
export function race(st) {
  const all = st.order.map(id => ({ id, w: sails(st.city[id]) })).sort((a, b) => b.w - a.w), places = Math.ceil(all.length / 2);
  return all.map(q => { const at = all.findIndex(o => o.w === q.w); return { ...q, at: at + 1, p: q.w && at < places ? PRIZES[st.e][Math.min(at, 2)] : 0 }; });
}
/** Everybody's cards are turned over together. `force`: do not wait; the phone chooses for the late ones. */
export function resolve(s, force = false) {
  const st0 = s.table?.st; if (!C.isLeader(s) || s.table.ended || st0?.ph !== 'pick' || (!force && late(s).length)) return null;
  const picks = Object.fromEntries(st0.order.map(id => [id, choice(s, id) || think(s, id)])), hands = Object.fromEntries(st0.order.map(id => [id, hand(s, id)]));
  return C.change(s, t => {
    const st = t.st, gain = {}; st.last = {};
    for (const id of st.order) { // first everything is built and paid …
      const v = picks[id], c = st.city[id], [l, r] = sides(st0, id);
      if (v.a === 's') gain[id] = sellFor(st0, id);
      else { if (v.a === 'b') c.c.push(v.c); else c.b.push(v.p); c.n -= v.l + v.r + v.n; if (v.l) st.city[l].n += v.l; if (v.r) st.city[r].n += v.r; }
      hands[id].splice(hands[id].indexOf(v.c), 1);
    }
    for (const id of st.order) { // … then it pays out
      const v = picks[id], f = v.a === 'b' ? CARDS[v.c] : v.a === 'm' ? MARVELS[st.city[id].m].parts[v.p] : null;
      if (f) gain[id] = (f.now || 0) + (f.per?.now ? f.per.now * tally(st, id, f.per) : 0);
      st.city[id].n += gain[id]; st.last[id] = v.a === 's' ? ['s', gain[id]] : [v.a, v.a === 'b' ? v.c : v.p, v.l, v.r, gain[id]]; // what was sold stays secret
      C.note(t, v.a, id, ...st.last[id].slice(1), ...(v.a === 'm' ? [st.city[id].m] : []));
    }
    st.i++;
    if (st.i < turns(st)) { const next = {}; for (const id of st.order) next[passTo(st, id)] = seal(s, hands[id]); st.hands = next; C.ask(st); return; }
    delete st.hands; delete st.k; st.ph = 'race'; st.race = race(st).map(q => [q.id, q.w, q.at, q.p]);
    for (const [id, , , p] of st.race) st.city[id].r.push(p);
    C.note(t, 'race', st.e, st.race);
  });
}
/** From the race to the next era, or to the final count. */
export function next(s) {
  if (!C.isLeader(s) || s.table.ended || s.table.st?.ph !== 'race') return null;
  return C.change(s, t => {
    const st = t.st;
    if (st.e < 2) { st.e++; st.last = null; return void deal(s, st); }
    st.ph = 'over'; const all = ranking(st), top = all[0]; st.won = all.filter(q => q.all === top.all && q.n === top.n).map(q => q.id);
    for (const q of all) C.add(t, q.id, q.all);
    C.note(t, 'over', st.won, top.all);
  });
}
/** Best first. With equal points the one with more coins. */
export const ranking = st => st.order.map(id => ({ id, n: st.city[id].n, ...points(st, id) })).sort((a, b) => b.all - a.all || b.n - a.n);
/** After an undo the earlier choices would still count: the question is asked again. */
export const undone = s => (C.isLeader(s) && !s.table.ended && s.table.by === null && s.table.st?.ph === 'pick' ? C.change(s, t => { C.ask(t.st); t.by = s.me; }, false) : null);

/* ---------- a sensible choice, for those who are away ---------- */
/** What an effect is worth to a city, roughly in points. `like` raises some kinds, for trying out strategies. */
export function worth(st, id, f, like = {}) {
  const c = st.city[id], left = (2 - st.e) * turns(st) + turns(st) - 1 - st.i; let v = f.p || 0;
  if (f.now) v += f.now / 3;
  if (f.per) { const n = tally(st, id, f.per) + (f.per.all || f.per.k === 'kinds' ? 1 : left / 6); v += n * (f.per.p || f.per.now / 3); }
  if (f.g) { const m = makes(c), kinds = f.g.split('/').length, have = Math.min(...[...new Set(f.g.replace(/\//g, ''))].map(g => m.fixed[L4.indexOf(g)] + m.flex.filter(x => x.includes(L4.indexOf(g))).length * .6)); v += left * (.42 + .07 * kinds + (f.g.length === 2 ? .12 : 0)) / (1 + have * .8); }
  if (f.w) { const mine = sails(c), others = st.order.filter(o => o !== id).map(o => sails(st.city[o])), pass = w => others.filter(o => o < w).length + others.filter(o => o === w).length / 2; v += (pass(mine + f.w) - pass(mine)) / others.length * (st.e === 2 ? 7 : 8) + f.w * .5; }
  if (f.s != null) { const was = chart(c), now = chart({ ...c, c: [...c.c], b: c.b, m: c.m, extra: 0, ...(f.s === 9 ? { b: [...c.b, MARVELS[c.m].parts.indexOf(f)] } : { c: [...c.c, CARDS.indexOf(f)] }) }), near = k => LINES.filter(l => l.filter(i => k.on[i]).length === 2).length; v += now.pts - was.pts + (near(now) - near(was)) * Math.min(1.6, left * .25) + left * .08; }
  if (f.deal) v += works(c).some(q => q.deal) ? 0 : left * .28;
  if (f.sell) v += left * .12;
  return v * (like[f.k || 'marvel'] || 1);
}
export function think(s, id, like) {
  const st = s.table.st, c = st.city[id], cards = hand(s, id), rate = st.e === 2 ? .3 : .4; let best = null, top = -1e9;
  const to = passTo(st, id), take = i => worth(st, to, CARDS[i]) * .08, tryIt = (v, k) => { if (k > top) { top = k; best = v; } };
  const spare = [...cards].sort((a, b) => take(b) - take(a))[0];
  for (const i of new Set(cards)) { const w = ways(st, id, CARDS[i])[0]; if (w) tryIt({ a: 'b', c: i, l: w.l, r: w.r, n: w.n }, worth(st, id, CARDS[i], like) - w.all * rate); }
  MARVELS[c.m].parts.forEach((f, p) => { const w = !c.b.includes(p) && ways(st, id, f)[0]; if (w) tryIt({ a: 'm', c: spare, p, l: w.l, r: w.r, n: w.n }, worth(st, id, f, like) - w.all * rate); });
  tryIt({ a: 's', c: spare }, sellFor(st, id) * rate * .8);
  return best;
}
/** One step of the game without the players, for tests. */
export const auto = s => { const ph = s.table?.st?.ph; return ph === 'pick' ? resolve(s, true) : ph === 'race' ? next(s) : null; };
