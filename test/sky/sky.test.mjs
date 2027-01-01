// Every mechanic of Sky Marvels against its rule book (docs/sky/rules.js), with hand-built tables.
// The expected values are worked out here, not taken from the game.
import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/sky/game.js'), K = await import('../../docs/table/common.js');
const R = await import('../../docs/sky/rules.js');
const { CARDS, MARVELS, STARS, KINDS } = G;

/* ---------- helpers ---------- */
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + (i < 32 ? 'a' : 'b');
const card = (name, e = null) => { const i = CARDS.findIndex(c => c.name === name && (e === null || c.e === e)); assert.ok(i >= 0, name); return i; };
const GOODS = ['t', 'c', 'x', 's'];
const M = Object.fromEntries(MARVELS.map((m, i) => [m.name.split(' ').at(-1), i])); // M.Whale, M.Orchard, M.Bells, M.Staircase, M.Kite, M.Moon, M.Waterfall, M.Carousel
const rnd = n => C.rand(n);
const city = (o = {}) => ({ m: M.Whale, c: [], b: [], n: 5, r: [], ...o });
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i);
  s.me = id(0); C.claim(s); return s;
}
const as = (s, p, f) => { const me = s.me; s.me = p; const r = f(); s.me = me; return r; };
/** A started game with the players in the order 0, 1, 2 …, with these cities and hands. */
function rig(n, { cities = [], hands, e = 0, i = 0 } = {}) {
  const s = table(n); assert.ok(G.start(s));
  const st = s.table.st; st.order = Array.from({ length: n }, (_, k) => id(k)); st.e = e; st.i = i;
  st.city = Object.fromEntries(st.order.map((p, k) => [p, city(cities[k])]));
  if (hands) st.hands = Object.fromEntries(st.order.map((p, k) => [p, K.seal(s, hands[k])]));
  return s;
}
const say = (s, p, v) => as(s, p, () => C.put(s, K.seal(s, v), 'dev'));
const total = s => s.table.st.order.reduce((a, p) => a + s.table.st.city[p].n, 0);
const sum = a => a.reduce((x, y) => x + y, 0);
const pairs = list => list.map(o => `${o.l},${o.r}`).sort();

/* ---------- independent calculations ---------- */
const parts = c => [...c.c.map(i => CARDS[i]), ...c.b.map(p => MARVELS[c.m].parts[p])];
/** Every multiset of goods a list of producers ('t', 'tt', 't/c') can give in one turn, as [t, c, x, s] vectors. */
function outputs(list) {
  let all = [[0, 0, 0, 0]];
  for (const g of list) {
    const options = g.includes('/') ? g.split('/') : [g];
    all = all.flatMap(v => options.map(o => v.map((n, k) => n + [...o].filter(x => x === GOODS[k]).length)));
    all = [...new Map(all.map(v => [v.join(), v])).values()];
  }
  return all;
}
const own = c => [MARVELS[c.m].g, ...parts(c).filter(f => f.g).map(f => f.g)];
const forSale = c => [MARVELS[c.m].g, ...c.c.map(i => CARDS[i]).filter(f => f.k === 'work').map(f => f.g)];
const neighbours = (order, p) => { const n = order.length, i = order.indexOf(p); return n === 2 ? [order[1 - i], null] : [order[(i + n - 1) % n], order[(i + 1) % n]]; };
/** All the ways to pay, by brute force: every split of what is missing between the two neighbours. */
function brute(st, p, what) {
  const me = st.city[p], [a, b] = neighbours(st.order, p), deal = parts(me).some(f => f.deal);
  const cost = k => (deal ? k : sum(Array.from({ length: k }, (_, i) => i + 1)));
  const sale = [a, b].map(q => (q ? outputs(forSale(st.city[q])) : [[0, 0, 0, 0]]));
  const need = GOODS.map(g => [...what.cost].filter(x => x === g).length), found = new Map();
  for (const mine of outputs(own(me))) {
    const miss = need.map((n, k) => Math.max(0, n - mine[k]));
    const split = (k, left) => {
      if (k < 4) { for (let q = 0; q <= miss[k]; q++) split(k + 1, [...left, q]); return; }
      const right = miss.map((n, j) => n - left[j]), can = (v, outs) => outs.some(o => v.every((n, j) => o[j] >= n));
      if (!can(left, sale[0]) || !can(right, sale[1])) return;
      const l = cost(sum(left)), r = cost(sum(right));
      if (l + r + what.n <= me.n) found.set(`${l},${r}`, [l, r]);
    };
    split(0, []);
  }
  const all = [...found.values()];
  return all.filter(o => !all.some(q => q !== o && q[0] <= o[0] && q[1] <= o[1])).map(o => o.join()).sort();
}
const LINES = []; // the 8 lines of a 3 by 3 chart
for (let i = 0; i < 3; i++) LINES.push([3 * i, 3 * i + 1, 3 * i + 2], [i, i + 3, i + 6]);
LINES.push([0, 4, 8], [2, 4, 6]);
const lineCount = on => LINES.filter(l => l.every(k => on.has(k))).length;
/** Points of the chart: 1 for each star card or part, 5 for each full line, the free star wherever it is worth most. */
function chartPoints(c) {
  const list = parts(c).filter(f => f.s !== undefined), on = new Set(list.filter(f => f.s !== 9).map(f => f.s));
  const free = list.some(f => f.s === 9), best = free ? Math.max(...Array.from({ length: 9 }, (_, k) => lineCount(new Set([...on, k])))) : lineCount(on);
  return list.length + 5 * best;
}
function count(st, p, per) {
  const [a, b] = neighbours(st.order, p), whose = per.all ? [p, a, b].filter(Boolean) : [p];
  return sum(whose.map(q => {
    const c = st.city[q];
    if (per.k === 'part') return c.b.length;
    if (per.k === 'kinds') return KINDS.filter(k => c.c.some(i => CARDS[i].k === k)).length;
    return c.c.filter(i => CARDS[i].k === per.k).length;
  }));
}
const worthOf = (st, p, f) => (f.p || 0) + (f.per?.p ? f.per.p * count(st, p, f.per) : 0);
function expected(st, p) {
  const c = st.city[p], of = k => sum(c.c.map(i => CARDS[i]).filter(f => f.k === k).map(f => worthOf(st, p, f)));
  const r = {
    garden: of('garden'), marvel: sum(c.b.map(q => worthOf(st, p, MARVELS[c.m].parts[q]))), race: sum(c.r),
    star: sum(c.c.map(i => CARDS[i]).filter(f => f.k === 'star').map(f => f.p || 0)) + chartPoints(c), feast: of('feast'), trade: of('trade'), coin: Math.floor(c.n / 4),
  };
  return { ...r, all: sum(Object.values(r)) };
}

/* ---------- the deck ---------- */
const SHARES = [{ work: 8, trade: 2, garden: 3, wind: 2, star: 3 }, { work: 3, trade: 3, garden: 4, wind: 3, star: 5 }, { trade: 2, garden: 5, wind: 3, star: 4, feast: 4 }];
test('deck: 6 cards for each player, the mix of the era, no second copy before every card once', () => {
  for (let n = 2; n <= 20; n++) for (let e = 0; e < 3; e++) for (let t = 0; t < 10; t++) {
    const d = G.deck(e, n); assert.equal(d.length, 6 * n);
    assert.ok(d.every(i => CARDS[i].e === e));
    for (const k of KINDS) {
      const of = d.filter(i => CARDS[i].k === k), exact = (SHARES[e][k] || 0) * n / 3;
      assert.ok(of.length === Math.floor(exact) || of.length === Math.ceil(exact), `${e} ${n} ${k} ${of.length}`);
      const all = CARDS.map((c, i) => i).filter(i => CARDS[i].e === e && CARDS[i].k === k);
      if (!of.length) continue;
      const copies = all.map(i => of.filter(x => x === i).length);
      assert.ok(Math.max(...copies) - Math.min(...copies) <= 1, `${e} ${n} ${k} ${copies}`);
      if (e === 0 && k === 'work' && of.length >= 4) for (const name of ['Driftwood Raft', 'Kettle Smithy', 'Crystal Hollow', 'Weavers\' Loft']) assert.ok(of.includes(card(name)), name);
    }
  }
});
test('every card and marvel part has a valid cost and effect', () => {
  const FX = ['g', 'p', 'now', 'w', 's', 'deal', 'sell', 'per'], kinds = ['work', 'trade', 'garden', 'wind', 'star', 'feast'];
  assert.deepEqual(KINDS, kinds); assert.equal(MARVELS.length, 8); assert.equal(STARS.length, 9);
  for (const f of [...CARDS, ...MARVELS.flatMap(m => m.parts)]) {
    assert.match(f.cost, /^[tcxs]*$/, f.name); assert.ok(Number.isInteger(f.n) && f.n >= 0, f.name);
    assert.ok(FX.some(k => f[k] !== undefined), f.name + ' does nothing');
    for (const k of Object.keys(f)) assert.ok([...FX, 'e', 'k', 'name', 'n', 'cost'].includes(k), `${f.name}: ${k}`);
    if (f.g) assert.match(f.g, /^([tcxs]+|[tcxs](\/[tcxs])+)$/);
    if (f.s !== undefined) assert.ok(Number.isInteger(f.s) && f.s >= 0 && f.s <= 9);
    for (const k of ['p', 'now', 'w', 'sell']) if (f[k] !== undefined) assert.ok(Number.isInteger(f[k]) && f[k] > 0, f.name);
    if (f.per) { assert.ok([...kinds, 'part', 'kinds'].includes(f.per.k)); assert.ok(!!f.per.p !== !!f.per.now, f.name); }
  }
  for (const f of CARDS) { assert.ok(kinds.includes(f.k)); assert.ok([0, 1, 2].includes(f.e)); if (f.p) assert.ok(['garden', 'trade', 'star', 'feast'].includes(f.k), f.name + ': its points would be lost'); }
  for (const m of MARVELS) { assert.match(m.g, /^[tcxs]$/); assert.equal(m.parts.length, 3); }
  for (let e = 0; e < 3; e++) { const stars = CARDS.filter(c => c.e === e && c.k === 'star'); assert.deepEqual(stars.map(c => c.s), [0, 1, 2, 3, 4, 5, 6, 7, 8]); assert.deepEqual(stars.map(c => c.name), STARS); }
});

/* ---------- set-up ---------- */
test('set-up: 5 coins, a marvel, 6 secret cards, marvels at random or all the same', () => {
  const s = table(1); assert.equal(G.start(s), null, 'two at least');
  for (const n of [2, 5, 8, 11]) for (const marvel of [0, 1]) {
    const t = table(n, { marvel });
    assert.equal(as(t, id(1), () => G.start(t)), null, 'only the leader');
    assert.ok(G.start(t)); const st = t.table.st;
    assert.equal(st.ph, 'pick'); assert.equal(st.e, 0); assert.equal(st.i, 0); assert.equal(st.order.length, n);
    for (const p of st.order) { assert.deepEqual({ ...st.city[p], m: 0 }, { m: 0, c: [], b: [], n: 5, r: [] }); assert.equal(G.hand(t, p).length, 6); }
    const m = st.order.map(p => st.city[p].m);
    assert.equal(new Set(m).size, marvel ? 1 : Math.min(n, 8));
    assert.deepEqual(st.order.flatMap(p => G.hand(t, p)).map(i => CARDS[i].e), Array(6 * n).fill(0));
    assert.equal(G.start(t), null, 'not in the middle of a game');
  }
});
test('neighbours: left is the one before, right the one after; two players have one', () => {
  const s = rig(4); const st = s.table.st;
  assert.deepEqual(G.sides(st, id(0)), [id(3), id(1)]); assert.deepEqual(G.sides(st, id(3)), [id(2), id(0)]);
  assert.deepEqual(G.sides(rig(2).table.st, id(0)), [id(1), null]); assert.deepEqual(G.sides(rig(2).table.st, id(1)), [id(0), null]);
});

/* ---------- goods and buying ---------- */
const need = (cost, n = 0) => ({ cost, n });
/** My city is the first, the right neighbour the second, the left one the last. */
const three = (me, right = {}, left = {}) => rig(3, { cities: [me, right, left] }).table.st;
const ways = (st, cost, n = 0) => G.ways(st, id(0), need(cost, n));
test('own goods: the marvel, fixed, double and either/or workshops', () => {
  const st = three({ m: M.Orchard, c: [card('Twin Furnaces'), card('Lace Lantern Shop')], n: 0 }, { m: M.Orchard }, { m: M.Orchard });
  assert.deepEqual(pairs(ways(st, 'tccx')), ['0,0']); assert.deepEqual(pairs(ways(st, 'tccs')), ['0,0']);
  assert.deepEqual(ways(st, 'xs'), [], 'one of the two only'); assert.deepEqual(ways(st, 'ccc'), [], 'a double gives two, not three');
  assert.deepEqual(pairs(ways(st, '')), ['0,0']);
  assert.deepEqual(ways(st, 'tccx')[0], { l: 0, r: 0, gl: '', gr: '', n: 0, all: 0 });
});
test('either/or goods are shared out in the best way', () => {
  const st = three({ m: M.Orchard, c: [card('Tinkers\' Yard'), card('Mast Yard')], n: 0 }, { m: M.Orchard }, { m: M.Orchard });
  assert.deepEqual(pairs(ways(st, 'tcs')), ['0,0']); assert.deepEqual(pairs(ways(st, 'ttt')), ['0,0']); assert.deepEqual(ways(st, 'ccs'), []);
});
test('buying: left, right, both, the price rises for each neighbour, the choice when equal', () => {
  const rich = { m: M.Orchard, n: 20 }, smith = { m: M.Bells, c: [card('Twin Furnaces')] }, none = { m: M.Orchard };
  assert.deepEqual(ways(three(rich, none, smith), 'c'), [{ l: 1, r: 0, gl: 'c', gr: '', n: 0, all: 1 }], 'from the left');
  assert.deepEqual(ways(three(rich, smith, none), 'c'), [{ l: 0, r: 1, gl: '', gr: 'c', n: 0, all: 1 }], 'from the right');
  assert.deepEqual(pairs(ways(three(rich, smith, none), 'cc')), ['0,3']); assert.deepEqual(pairs(ways(three(rich, smith, none), 'ccc')), ['0,6']);
  assert.deepEqual(ways(three(rich, smith, none), 'cccc'), [], 'three coppers in all');
  assert.deepEqual(pairs(ways(three(rich, smith, smith), 'c')), ['0,1', '1,0'], 'you choose');
  assert.deepEqual(pairs(ways(three(rich, smith, smith), 'cc')), ['0,3', '1,1', '3,0']);
  assert.equal(ways(three(rich, smith, smith), 'cc')[0].all, 2, 'cheapest first');
});
test('buying with Rope Bridge or Swap Market: every good is 1 coin, two of them change nothing', () => {
  const smith = { m: M.Bells, c: [card('Twin Furnaces')] };
  for (const c of [['Rope Bridge'], ['Swap Market'], ['Rope Bridge', 'Swap Market']]) {
    const st = three({ m: M.Orchard, c: c.map(n => card(n)), n: 20 }, smith, { m: M.Orchard });
    assert.deepEqual(pairs(ways(st, 'ccc')), ['0,3']); assert.equal(G.price(st.city[id(0)], 3), 3);
  }
  assert.deepEqual([0, 1, 2, 3, 4].map(k => G.price(city(), k)), [0, 1, 3, 6, 10]);
});
test('coins in the cost go on top, and you must have them all', () => {
  const smith = { m: M.Bells }, none = { m: M.Orchard };
  assert.deepEqual(ways(three({ m: M.Orchard, n: 3 }, smith, none), 'c', 2), [{ l: 0, r: 1, gl: '', gr: 'c', n: 2, all: 3 }]);
  assert.deepEqual(ways(three({ m: M.Orchard, n: 2 }, smith, none), 'c', 2), []);
  assert.deepEqual(ways(three({ m: M.Orchard, n: 1 }), '', 2), []); assert.equal(ways(three({ m: M.Orchard, n: 2 }), '', 2)[0].all, 2);
});
test('for sale are only the marvel good and the workshops, not markets or marvel parts', () => {
  const rich = { m: M.Orchard, n: 20 };
  const arcade = { m: M.Orchard, c: [card('Peddlers\' Arcade')] }, platform = { m: M.Carousel, b: [0] };
  assert.deepEqual(ways(three(rich, arcade, platform), 'c'), []);
  assert.deepEqual(pairs(ways(three({ m: M.Bells, n: 0, c: [card('Peddlers\' Arcade')] }), 's')), ['0,0'], 'but it is good for its owner');
  assert.deepEqual(pairs(ways(three({ m: M.Carousel, b: [0], n: 0 }), 'x')), ['0,0']);
  assert.deepEqual(pairs(ways(three(rich, { m: M.Bells }, arcade), 'c')), ['0,1'], 'the marvel good is for sale');
});
test('two players: one neighbour, one rising price', () => {
  const st = rig(2, { cities: [{ m: M.Orchard, n: 20 }, { m: M.Bells, c: [card('Twin Furnaces')] }] }).table.st;
  assert.deepEqual(ways(st, 'ccc'), [{ l: 6, r: 0, gl: 'ccc', gr: '', n: 0, all: 6 }]);
});
test('ways() agrees with brute force on random cities and every cost in the game', () => {
  const pool = CARDS.map((c, i) => i).filter(i => CARDS[i].g || CARDS[i].deal), costs = [...CARDS, ...MARVELS.flatMap(m => m.parts)];
  const random = () => { const m = rnd(8); return { m, c: Array.from({ length: rnd(5) }, () => pool[rnd(pool.length)]), b: m === M.Carousel && rnd(2) ? [0] : [], n: rnd(14) }; };
  for (let k = 0; k < 250; k++) {
    const st = rig(2 + rnd(3), { cities: [random(), random(), random(), random()] }).table.st;
    for (let j = 0; j < 12; j++) {
      const f = costs[rnd(costs.length)], got = G.ways(st, id(0), f);
      assert.deepEqual(pairs(got), brute(st, id(0), f), `${f.name} ${JSON.stringify(st.city)}`);
      for (const o of got) { assert.equal(o.all, o.l + o.r + f.n); assert.ok(o.all <= st.city[id(0)].n); }
    }
  }
});

/* ---------- a turn ---------- */
const sellAll = s => { for (const p of s.table.st.order) say(s, p, { a: 's', c: G.hand(s, p)[0] }); };
test('paying: the coins reach the right neighbour, and only count from the next turn', () => {
  const b = card('Barrel Boat'), m = card('Moss Terrace'), h = card('Picnic Meadow'), copper = card('Copper Propeller');
  // player 1 needs timber and has no coins; player 0 pays them 1 coin for copper in this same turn
  const s = rig(3, { cities: [{ m: M.Staircase, n: 5 }, { m: M.Bells, n: 0 }, { m: M.Orchard, n: 5 }], hands: [[copper, h], [m, h], [h, b]] });
  assert.equal(G.check(s, id(1), { a: 'b', c: m }), null, 'no coins to buy timber');
  assert.equal(G.check(s, id(1), { a: 'b', c: m, l: 1, r: 0 }), null);
  say(s, id(0), { a: 'b', c: copper }); say(s, id(1), { a: 'b', c: m }); say(s, id(2), { a: 'b', c: h });
  assert.deepEqual(G.late(s), [id(1)]); assert.equal(G.resolve(s), null);
  say(s, id(1), { a: 'b', c: h }); assert.ok(G.resolve(s));
  const st = s.table.st; assert.deepEqual(st.order.map(p => st.city[p].n), [4, 1, 5]);
  assert.deepEqual(st.last[id(0)], ['b', copper, 0, 1, 0]);
});
test('paying to the left, and coins of the cost go to the bank', () => {
  const s = rig(3, { e: 1, cities: [{ m: M.Orchard, n: 5 }, { m: M.Orchard, n: 5 }, { m: M.Bells, n: 0 }], hands: [[card('The Heron', 1), 0], [card('Dye House'), 0], [0, 1]] });
  sellAll(s); say(s, id(0), { a: 'b', c: card('The Heron', 1) }); say(s, id(1), { a: 'b', c: card('Dye House') });
  const before = total(s); assert.ok(G.resolve(s));
  const st = s.table.st; assert.deepEqual(st.order.map(p => st.city[p].n), [2, 3, 4], 'Heron: 2 to the bank, 1 to the left; Dye House: 2 to the bank; sale: 3');
  assert.equal(total(s) - before, 3 - 4);
});
test('goods of a building made this turn are not for sale and do not pay', () => {
  const raft = card('Driftwood Raft'), moss = card('Moss Terrace');
  const s = rig(3, { cities: [{ m: M.Bells }, { m: M.Bells }, { m: M.Bells }], hands: [[raft, moss], [raft, moss], [raft, moss]] });
  assert.equal(G.check(s, id(0), { a: 'b', c: moss }), null, 'no timber anywhere');
  for (const p of s.table.st.order) say(s, p, { a: 'b', c: raft });
  assert.ok(G.resolve(s)); assert.ok(G.check(s, id(0), { a: 'b', c: moss }), 'from the next turn');
});
test('building, marvel parts in any order but never twice, selling', () => {
  const all6 = Array(6).fill(card('Inventors\' Hall'));
  for (const order of [[0, 1, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) for (let m = 0; m < 8; m++) {
    const s = rig(3, { cities: [{ m, c: all6, n: 50 }], hands: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] });
    const built = [];
    for (const p of order) {
      for (const q of built) assert.equal(G.check(s, id(0), { a: 'm', c: 0, p: q }), null, 'never twice');
      sellAll(s); say(s, id(0), { a: 'm', c: G.hand(s, id(0))[0], p }); const had = G.hand(s, id(0)).length;
      assert.ok(G.resolve(s)); built.push(p);
      assert.deepEqual(s.table.st.city[id(0)].b, built); assert.equal(s.table.st.city[id(0)].c.length, 6, 'the card is not a building');
      assert.equal(s.table.st.last[id(0)][0], 'm'); assert.equal(s.table.st.last[id(0)][1], p);
      assert.equal(G.hand(s, id(2)).length, had - 1);
    }
  }
});
test('any card makes a marvel part, even one you cannot pay', () => {
  const dear = card('Aurora Gardens'), s = rig(3, { cities: [{ m: M.Orchard, c: [card('Twin Furnaces')], n: 0 }], hands: [[dear], [dear], [dear]] });
  assert.equal(G.check(s, id(0), { a: 'b', c: dear }), null); assert.ok(G.check(s, id(0), { a: 'm', c: dear, p: 0 }));
});
test('two copies of a card can be built', () => {
  const h = card('Picnic Meadow'), s = rig(3, { cities: [{ c: [h] }], hands: [[h, h], [0, 0], [0, 0]] });
  sellAll(s); say(s, id(0), { a: 'b', c: h }); assert.ok(G.resolve(s)); assert.deepEqual(s.table.st.city[id(0)].c, [h, h]);
  assert.equal(G.points(s.table.st, id(0)).garden, 4);
});
test('selling: 2, 3, 4 coins by era, plus 2 for the gondola and 2 for the pool; the card stays secret', () => {
  const g = card('Auction Gondola');
  for (const e of [0, 1, 2]) for (const [c, extra] of [[{}, 0], [{ c: [g] }, 2], [{ m: M.Waterfall, b: [0] }, 2], [{ m: M.Waterfall, b: [0], c: [g, g] }, 6]]) {
    const s = rig(3, { e, cities: [c], hands: [[7, 8], [1, 2], [3, 4]] });
    assert.equal(G.sellFor(s.table.st, id(0)), 2 + e + extra);
    sellAll(s); assert.ok(G.resolve(s));
    assert.equal(s.table.st.city[id(0)].n, 5 + 2 + e + extra); assert.deepEqual(s.table.st.last[id(0)], ['s', 2 + e + extra]);
    assert.deepEqual(s.table.log.at(-3).slice(1), ['s', id(0), 2 + e + extra]);
  }
});
test('a gondola built this turn does not raise a sale of the same turn', () => {
  const g = card('Auction Gondola'), s = rig(3, { e: 1, cities: [{ m: M.Staircase }], hands: [[g, 1], [1, 2], [3, 4]] });
  sellAll(s); say(s, id(0), { a: 'b', c: g }); assert.ok(G.resolve(s)); assert.equal(s.table.st.city[id(0)].n, 5); assert.equal(G.sellFor(s.table.st, id(0)), 5);
});

/* ---------- every effect, one card and one marvel part at a time ---------- */
/** Builds f (a card, or part p of a marvel) through a real turn, among mixed neighbours, and checks all it does. */
function effectOf(cardIndex, m, p) {
  const f = p === undefined ? CARDS[cardIndex] : MARVELS[m].parts[p];
  const hall = card('Inventors\' Hall');
  const mix = [card('Driftwood Raft'), card('Tea Balloon'), card('Picnic Meadow'), card('Kite Square'), card('Paper Glider'), card('The Fox', 0)];
  const me = { m, c: [...Array(6).fill(hall), ...mix], b: p === undefined ? [] : [(p + 1) % 3], n: 40 };
  const right = { m: M.Bells, c: [card('Kettle Smithy'), card('Moss Terrace'), card('Rain Fountain'), card('Ferry Landing')], b: [0, 1] };
  const left = { m: M.Orchard, c: [card('Bell Tent'), card('Chime Court')], b: [2] };
  const far = { m: M.Kite, c: Array(5).fill(card('Crystal Hollow')), b: [0] }; // not a neighbour: never counted
  const s = rig(4, { e: p === undefined ? f.e : 0, cities: [me, right, far, left], hands: [[cardIndex, 1], [2, 3], [4, 5], [6, 7]] });
  const old = structuredClone(s.table.st), name = f.name;
  sellAll(s); say(s, id(0), p === undefined ? { a: 'b', c: cardIndex } : { a: 'm', c: cardIndex, p });
  assert.ok(G.resolve(s), name); const st = s.table.st, mine = st.city[id(0)];
  assert.deepEqual(p === undefined ? mine.c.at(-1) : mine.b.at(-1), p === undefined ? cardIndex : p, name);
  // coins: the cost of coins is paid, then "now" and "per now" come in (counted after everyone has built)
  const now = (f.now || 0) + (f.per?.now ? f.per.now * count(st, id(0), f.per) : 0);
  assert.equal(mine.n, 40 - f.n + now, `${name}: coins`);
  assert.equal(st.last[id(0)].at(-1), now, name);
  // goods
  if (f.g) {
    assert.deepEqual(new Set(outputs(own(mine)).map(String)), new Set(outputs([...own({ ...old.city[id(0)] }), f.g]).map(String)));
    const alone = { ...mine, m: M.Whale, c: p === undefined ? [cardIndex] : [], b: p === undefined ? [] : [p], n: 0 };
    if (p !== undefined) alone.m = m;
    const t = { ...st, city: { ...st.city, [id(0)]: alone, [id(1)]: city({ m: M.Whale }), [id(3)]: city({ m: M.Whale }) } };
    for (const cost of ['t', 'c', 'x', 's', 'tt', 'cc', 'xx', 'ss', 'tc', 'xs', 'tcx']) {
      const base = MARVELS[alone.m].g, want = outputs([base, f.g]).some(v => [...new Set(cost)].every(g => v[GOODS.indexOf(g)] >= cost.split(g).length - 1));
      assert.equal(G.ways(t, id(0), { cost, n: 0 }).length > 0, want, `${name}: ${cost}`);
    }
  }
  // sails
  assert.equal(G.sails(mine), G.sails(old.city[id(0)]) + (f.w || 0), `${name}: sails`);
  assert.equal(G.sails(mine), sum(parts(mine).map(x => x.w || 0)));
  // star chart
  const chart = G.chart(mine);
  assert.equal(chart.pts, chartPoints(mine), `${name}: chart`);
  if (f.s !== undefined) { assert.equal(chart.stars, G.chart(old.city[id(0)]).stars + 1); if (f.s !== 9) assert.equal(chart.on[f.s], 1); else assert.equal(chart.on.filter(v => v === 2).length, 1); }
  // deal and sell
  assert.equal(G.price(mine, 3), parts(mine).some(x => x.deal) ? 3 : 6); if (f.deal) assert.equal(G.price(mine, 3), 3);
  assert.equal(G.sellFor(st, id(0)), 2 + st.e + sum(parts(mine).map(x => x.sell || 0)), `${name}: sell`);
  if (f.sell) assert.equal(G.sellFor(st, id(0)), 2 + st.e + 2);
  // points, now and with more neighbours' buildings
  const { all, ...r } = expected(st, id(0));
  assert.deepEqual(G.points(st, id(0)), { ...r, all }, `${name}: points`);
  const bare = structuredClone(st); (p === undefined ? bare.city[id(0)].c : bare.city[id(0)].b).pop();
  const delta = G.points(st, id(0)).all - G.points(bare, id(0)).all;
  assert.ok(delta >= (f.p || 0), name);
}
test('every card in a city does what it says', () => {
  for (let i = 0; i < CARDS.length; i++) effectOf(i, M.Whale);
});
test('every marvel part does what it says', () => {
  for (let m = 0; m < 8; m++) for (let p = 0; p < 3; p++) effectOf(card('Picnic Meadow'), m, p);
});
test('points for each: every kind of thing, own and neighbours, and with two players the neighbour once', () => {
  const want = {
    'Cloud Bank': 2, 'Lantern Bazaar': 2, 'Merchants\' Mast': 3, 'Makers\' Supper': 6, 'Bazaar Night': 3, 'Blossom Week': 2, 'Captains\' Ball': 9,
    'Night of Telescopes': 4, 'Procession of Giants': 2 + 1 + 2, 'Carnival of Colours': 12, 'Good Neighbours\' Day': 1 + 2 + 3,
  };
  const c = n => card(n);
  const me = { c: [c('Driftwood Raft'), c('Kettle Smithy'), c('Crystal Hollow'), c('Tea Balloon'), c('Picnic Meadow'), c('Paper Glider'), c('Barrel Boat'), c('Copper Propeller'), c('The Fox'), c('The Key')], b: [0, 1] };
  const right = { c: [c('Moss Terrace'), c('Chime Court')], b: [0] }, left = { c: [c('Rain Fountain'), c('Kite Square'), c('Mirror Pond')], b: [] };
  // Cloud Bank pays at once: its points are only its own 2. Lantern Bazaar counts markets: the balloon and itself.
  for (const [name, n] of Object.entries(want)) {
    const st = rig(3, { cities: [{ ...me, c: [...me.c, c(name)] }, right, left] }).table.st, f = CARDS[c(name)];
    const got = G.points(st, id(0));
    const value = f.k === 'feast' ? got.feast : got.trade - 1; // 1 is the Tea Balloon's own
    assert.equal(value, n, name);
  }
  const two = rig(2, { cities: [{ c: [c('Picnic Meadow'), c('Good Neighbours\' Day')] }, { c: [c('Moss Terrace'), c('Toll Gate')] }] }).table.st;
  assert.equal(G.points(two, id(0)).feast, 2);
  assert.equal(G.tally(two, id(0), { k: 'garden', all: 1 }), 2);
});
test('coins for each are counted after everyone has built, this card included', () => {
  const toll = card('Toll Gate'), raft = card('Driftwood Raft'), bank = card('Cloud Bank'), balloon = card('Tea Balloon');
  const s = rig(3, { hands: [[toll, 1], [raft, 1], [raft, 1]] });
  say(s, id(0), { a: 'b', c: toll }); say(s, id(1), { a: 'b', c: raft }); say(s, id(2), { a: 'b', c: raft });
  assert.ok(G.resolve(s)); assert.equal(s.table.st.city[id(0)].n, 7);
  const t = rig(3, { e: 2, cities: [{ m: M.Bells, c: [balloon] }], hands: [[bank, 1], [1, 2], [1, 2]] });
  sellAll(t); say(t, id(0), { a: 'b', c: bank }); assert.ok(G.resolve(t)); assert.equal(t.table.st.city[id(0)].n, 11);
});
test('the star chart: 1 for a star, 5 for a line, a repeat gives only its point, the free star goes where it is worth most', () => {
  const S = (k, e = 0) => card(STARS[k], e);
  const pts = (c, b = [], m = M.Whale) => G.chart({ m, c, b }).pts;
  assert.equal(pts([]), 0); assert.equal(pts([S(0), S(1)]), 2); assert.equal(pts([S(0), S(1), S(2)]), 8);
  assert.equal(pts([S(0), S(0, 1), S(0, 2)]), 3, 'same square'); assert.equal(G.chart({ m: 0, c: [S(0), S(0, 1)], b: [] }).on.filter(Boolean).length, 1);
  assert.equal(pts(STARS.map((_, k) => S(k))), 9 + 40);
  assert.equal(pts([S(0), S(4)], [1], M.Staircase), 3 + 5, 'the free star closes the diagonal');
  assert.equal(pts([S(1), S(2), S(3), S(6)], [1], M.Moon), 5 + 10, 'two lines at once');
  assert.equal(pts(STARS.map((_, k) => S(k)), [1], M.Moon), 10 + 40);
  for (let k = 0; k < 3000; k++) {
    const m = [M.Staircase, M.Moon, M.Whale][rnd(3)], c = Array.from({ length: rnd(10) }, () => S(rnd(9), rnd(3))), b = m !== M.Whale && rnd(2) ? [1] : [];
    assert.equal(G.chart({ m, c, b }).pts, chartPoints({ m, c, b }), JSON.stringify({ m, c, b }));
  }
  const st = rig(3, { cities: [{ c: [S(0, 1), S(1, 2), S(2)] }] }).table.st;
  assert.equal(G.points(st, id(0)).star, 8 + 1 + 2);
});

/* ---------- passing, eras, races, the end ---------- */
test('passing: to the right in the first and third era, to the left in the second; the last card is thrown away', () => {
  for (const n of [2, 3, 5]) for (const e of [0, 1, 2]) {
    const s = table(n); G.start(s); let st = s.table.st; st.e = e;
    for (let turn = 0; turn < 5; turn++) {
      st = s.table.st; assert.equal(st.i, turn);
      const order = st.order, before = order.map(p => G.hand(s, p)); assert.ok(before.every(h => h.length === 6 - turn));
      sellAll(s); const k = st.k; assert.ok(G.resolve(s)); st = s.table.st;
      if (turn === 4) break;
      assert.notEqual(st.k, k); assert.deepEqual(G.late(s), st.order, 'everyone is asked again');
      order.forEach((p, i) => assert.deepEqual(G.hand(s, order[(i + (e === 1 ? n - 1 : 1)) % n]), before[i].slice(1), `n${n} e${e}`));
    }
    assert.equal(s.table.st.ph, 'race'); assert.equal(s.table.st.hands, undefined); assert.equal(s.table.st.k, undefined);
    assert.equal(G.resolve(s, true), null); assert.ok(st.order.every(p => s.table.st.city[p].r.length === 1));
  }
});
test('the race: the better half wins, ties share, later places are skipped, no sails no prize', () => {
  const ship = ['Paper Glider', 'Barrel Boat', 'Racing Gondola', 'Bellows Barge', 'Thunder Schooner', 'Flying Lighthouse'].map(n => card(n));
  const PRIZE = [[3, 2, 1], [5, 3, 2], [8, 5, 3]];
  for (let n = 2; n <= 8; n++) for (let k = 0; k < 150; k++) {
    const e = rnd(3), cities = Array.from({ length: n }, () => ({ c: rnd(3) ? [ship[rnd(6)], ...(rnd(2) ? [ship[rnd(6)]] : [])] : [], m: M.Bells, b: rnd(4) ? [] : [0] }));
    const st = rig(n, { e, cities }).table.st, got = G.race(st);
    assert.equal(got.length, n);
    for (const q of got) {
      const w = sum(parts(st.city[q.id]).map(f => f.w || 0)), better = st.order.filter(o => sum(parts(st.city[o]).map(f => f.w || 0)) > w).length;
      assert.equal(q.w, w); assert.equal(q.at, better + 1);
      assert.equal(q.p, w > 0 && better < Math.ceil(n / 2) ? PRIZE[e][Math.min(better, 2)] : 0, `${n} players, ${w} sails, ${better} ahead`);
    }
  }
  const run = (e, sails) => G.race(rig(sails.length, { e, cities: sails.map(c => ({ m: M.Whale, c: c.map(x => ship[x]) })) }).table.st).map(q => q.p);
  assert.deepEqual(run(0, [[1], [1], [0], []]), [3, 3, 0, 0], 'two firsts, no second');
  assert.deepEqual(run(1, [[2], [1], [1], [0], [], [], []]), [5, 3, 3, 2, 0, 0, 0]);
  assert.deepEqual(run(2, [[5], [4], [3], [2], [1], [0], [], []]), [8, 5, 3, 3, 0, 0, 0, 0], 'fourth gets the third prize');
  assert.deepEqual(run(0, [[], [], []]), [0, 0, 0]); assert.deepEqual(run(0, [[0], [0]]), [3, 3]);
});
test('five turns, a race, the next era, and the final count', () => {
  const s = table(3); G.start(s);
  for (let e = 0; e < 3; e++) {
    assert.equal(s.table.st.e, e); assert.equal(G.next(s), null);
    for (let i = 0; i < 5; i++) { assert.equal(s.table.st.ph, 'pick'); assert.ok(G.resolve(s, true)); }
    assert.equal(s.table.st.ph, 'race'); assert.equal(s.table.st.race.length, 3);
    assert.equal(as(s, id(1), () => G.next(s)), null);
    for (const [p, , , prize] of s.table.st.race) assert.equal(s.table.st.city[p].r[e], prize);
    assert.ok(G.next(s));
    if (e < 2) { assert.equal(s.table.st.last, null); assert.equal(s.table.st.i, 0); assert.ok(s.table.st.order.every(p => G.hand(s, p).length === 6 && G.hand(s, p).every(c => CARDS[c].e === e + 1))); }
  }
  const st = s.table.st; assert.equal(st.ph, 'over');
  const all = st.order.map(p => ({ p, ...expected(st, p), n: st.city[p].n })), top = Math.max(...all.map(q => q.all)), most = Math.max(...all.filter(q => q.all === top).map(q => q.n));
  assert.deepEqual([...st.won].sort(), all.filter(q => q.all === top && q.n === most).map(q => q.p).sort());
  for (const q of all) assert.equal(s.table.score[q.p] || 0, q.all);
  assert.equal(G.next(s), null); assert.equal(G.resolve(s, true), null);
  assert.ok(G.start(s)); assert.equal(s.table.st.r, 2); assert.equal(s.table.st.e, 0);
});
test('final points by source, ranking, and the tie-break by coins', () => {
  const s = rig(3, { e: 2, cities: [
    { m: M.Orchard, c: [card('Picnic Meadow'), card('Tea Balloon'), card('The Fox', 1)], b: [0], r: [3, 0, 8], n: 11 },
    { c: [card('Aurora Gardens')], n: 3 }, {}] });
  const st = s.table.st;
  assert.deepEqual(G.points(st, id(0)), { garden: 2, marvel: 4, race: 11, star: 2, feast: 0, trade: 1, coin: 2, all: 22 });
  assert.equal(G.points(st, id(1)).all, 11); assert.equal(G.points(st, id(2)).all, 1);
  assert.deepEqual([0, 3, 4, 7, 8].map(n => G.points({ ...st, city: { ...st.city, [id(2)]: city({ n }) } }, id(2)).coin), [0, 0, 1, 1, 2]);
  const end = cities => { const t = rig(3, { e: 2, cities }); t.table.st.ph = 'race'; assert.ok(G.next(t)); return t.table.st; };
  const g = card('Picnic Meadow'); // 2 points
  assert.deepEqual(end([{ c: [g], n: 0 }, { n: 8 }, { n: 0 }]).won, [id(1)], 'equal points, more coins');
  assert.deepEqual(end([{ c: [g], n: 0 }, { c: [g], n: 0 }, { n: 0 }]).won.sort(), [id(0), id(1)], 'shared');
  assert.deepEqual(end([{ c: [g, g], n: 0 }, { n: 11 }, {}]).won, [id(0)], 'points first');
  assert.deepEqual(G.ranking(end([{ n: 0 }, { n: 3 }, { c: [g] , n: 0 }])).map(q => q.id), [id(2), id(1), id(0)]);
});

/* ---------- secrets, bad choices, late, away, undo ---------- */
test('choices are sealed and hands are not in the clear', () => {
  const s = table(3); G.start(s); const p = s.table.st.order[1], h = G.hand(s, p);
  say(s, p, { a: 's', c: h[0] });
  assert.equal(typeof s.players[p].put.v, 'string'); assert.ok(!s.players[p].put.v.includes('"c"'));
  for (const v of Object.values(s.table.st.hands)) { assert.equal(typeof v, 'string'); assert.ok(!v.startsWith('[')); }
  assert.deepEqual(G.choice(s, p), { a: 's', c: h[0] });
  as(s, p, () => C.put(s, { a: 's', c: h[0] }, 'dev')); assert.equal(G.choice(s, p), null, 'an open one does not count');
  for (const bad of ['', 'not base64 !', 7, null]) { as(s, p, () => C.put(s, bad, 'dev')); assert.equal(G.choice(s, p), null); }
});
test('invalid choices are refused', () => {
  const dear = card('Aurora Gardens'), free = card('Picnic Meadow');
  const s = rig(3, { cities: [{ m: M.Orchard, b: [0], c: [card('Twin Furnaces'), card('Twin Furnaces')] }], hands: [[dear, free], [0, 1], [2, 3]] });
  const bad = [null, {}, 5, { a: 'b', c: 99 }, { a: 's', c: 99 }, { a: 'x', c: free }, { c: free }, { a: 'b', c: dear }, { a: 'b', c: String(free) }, { a: 'm', c: free },
    { a: 'm', c: free, p: 3 }, { a: 'm', c: free, p: -1 }, { a: 'm', c: free, p: 0 }, { a: 'b', c: free, l: 1, r: 0 }, { a: 'm', c: free, p: 1 }];
  for (const v of bad) assert.equal(G.check(s, id(0), v), null, JSON.stringify(v));
  assert.equal(G.check(s, 'nobodyxx', { a: 's', c: free }), null);
  assert.deepEqual(G.check(s, id(0), { a: 'b', c: free }), { a: 'b', c: free, l: 0, r: 0, n: 0 });
  assert.deepEqual(G.check(s, id(0), { a: 's', c: free, l: 9 }), { a: 's', c: free });
});
test('the chosen split between the neighbours is kept, a wrong one is refused', () => {
  const chime = card('Chime Court'), s = rig(3, { cities: [{ m: M.Orchard }, { m: M.Bells }, { m: M.Bells }], hands: [[chime, 1], [2, 3], [4, 5]] });
  assert.equal(G.check(s, id(0), { a: 'b', c: chime, l: 1, r: 1 }), null);
  say(s, id(1), { a: 's', c: 2 }); say(s, id(2), { a: 's', c: 4 }); say(s, id(0), { a: 'b', c: chime, l: 1, r: 0 });
  assert.ok(G.resolve(s)); assert.equal(s.table.st.city[id(2)].n, 5 + 2 + 1); assert.equal(s.table.st.city[id(1)].n, 7);
});
test('a marvel part that is not a number 0, 1 or 2 is refused (a made-up message from another phone)', () => {
  const s = rig(3, { cities: [{ m: M.Orchard, b: [0], c: Array(6).fill(card('Inventors\' Hall')), n: 30 }], hands: [[1, 2], [3, 4], [5, 6]] });
  assert.equal(G.check(s, id(0), { a: 'm', c: 1, p: '0' }), null, 'the same part a second time, written as text');
  assert.equal(G.check(s, id(0), { a: 'm', c: 1, p: 'length' }), null);
});
test('late ones, playing for them, a player who left', () => {
  const s = table(3); G.start(s); const [a, b, c] = s.table.st.order;
  assert.deepEqual(G.late(s), [a, b, c]); assert.equal(G.resolve(s), null);
  say(s, a, { a: 's', c: G.hand(s, a)[0] }); assert.deepEqual(G.late(s), [b, c]);
  assert.equal(as(s, id(1), () => G.resolve(s, true)), null, 'only the leader');
  assert.ok(G.resolve(s, true)); assert.equal(s.table.st.i, 1); assert.ok(s.table.st.order.every(p => G.hand(s, p).length === 5));
  const me = s.table.st.order[0], out = s.table.st.order[1], third = s.table.st.order[2];
  s.me = me; C.claim(s); s.players[out].left = 1;
  assert.deepEqual(G.late(s), [me, third]);
  for (const p of [me, third]) say(s, p, { a: 's', c: G.hand(s, p)[0] });
  assert.ok(G.resolve(s), 'nobody waits for the one who left'); assert.ok(s.table.st.last[out]);
  while (s.table.st.ph !== 'over') assert.ok(G.auto(s)); assert.ok(s.table.st.order.includes(out));
});
test('someone who joins during a game waits for the next one', () => {
  const s = table(3); G.start(s);
  C.join(s, id(5), 'Late', 'dev', 5000); s.me = s.table.host;
  assert.ok(!s.table.st.order.includes(id(5))); assert.ok(!G.late(s).includes(id(5)));
  assert.equal(G.check(s, id(5), { a: 's', c: 0 }), null); assert.deepEqual(G.hand(s, id(5)), []);
  while (s.table.st.ph !== 'over') assert.ok(G.auto(s));
  assert.equal(s.table.st.city[id(5)], undefined); assert.ok(G.start(s)); assert.equal(s.table.st.order.length, 4); assert.ok(s.table.st.city[id(5)]);
});
test('undo, then everyone is asked again and old choices do not count', () => {
  const s = table(3); G.start(s); const before = structuredClone(s.table.st);
  sellAll(s); assert.ok(G.resolve(s));
  assert.equal(G.undone(s), null, 'nothing was undone');
  assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); assert.equal(s.table.by, null);
  assert.equal(as(s, id(1), () => G.undone(s)), null, 'only the leader');
  assert.ok(G.undone(s)); assert.notEqual(s.table.st.k, before.k); assert.equal(s.table.by, s.me);
  assert.deepEqual(G.late(s), s.table.st.order); assert.equal(G.resolve(s), null); assert.equal(G.undone(s), null);
  assert.deepEqual({ ...s.table.st, k: 0 }, { ...before, k: 0 });
});

/* ---------- whole games ---------- */
const wire = s => {
  const d = JSON.parse(JSON.stringify(s.table)), bytes = Buffer.byteLength(JSON.stringify(d));
  assert.ok(bytes < 60000, `${bytes} bytes`);
  const back = C.clean(d, G.OPTS); assert.deepEqual(back.st, d.st, 'st survives the network'); assert.deepEqual(back.score, d.score);
  return bytes;
};
test('the table document stays small and survives the network, with 7 and with 20 players', () => {
  for (const n of [7, 20]) {
    const s = table(n); G.start(s); let most = wire(s);
    while (s.table.st.ph !== 'over') {
      if (s.table.st.ph === 'pick') sellAll(s);
      assert.ok(s.table.st.ph === 'pick' && rnd(2) ? G.resolve(s) : G.auto(s)); most = Math.max(most, wire(s));
    }
    G.start(s); while (s.table.st.ph !== 'over') { assert.ok(G.auto(s)); most = Math.max(most, wire(s)); }
    console.log(`${n} players: biggest table ${most} bytes`);
  }
});
/** A random choice among all that are allowed. */
function anyChoice(s, p) {
  const st = s.table.st, c = st.city[p], list = [];
  for (const i of G.hand(s, p)) {
    list.push({ a: 's', c: i });
    for (const o of G.ways(st, p, CARDS[i])) list.push({ a: 'b', c: i, l: o.l, r: o.r });
    MARVELS[c.m].parts.forEach((f, q) => { if (!c.b.includes(q)) for (const o of G.ways(st, p, f)) list.push({ a: 'm', c: i, p: q, l: o.l, r: o.r }); });
  }
  return list[rnd(list.length)];
}
test('200 whole games of 2 to 7 players never get stuck and coins never go below zero', () => {
  for (let g = 0; g < 200; g++) {
    const n = 2 + g % 6, s = table(n, { marvel: g % 5 === 0 ? 1 : 0 }); assert.ok(G.start(s));
    let steps = 0;
    while (s.table.st.ph !== 'over') {
      assert.ok(++steps <= 18, 'stuck');
      if (s.table.st.ph === 'race') { assert.ok(G.next(s)); continue; }
      const how = rnd(3);
      if (how) for (const p of s.table.st.order) { const v = anyChoice(s, p); say(s, p, v); assert.ok(G.choice(s, p), JSON.stringify(v)); }
      assert.ok(how ? G.resolve(s) : G.resolve(s, true), 'stuck');
      for (const p of s.table.st.order) { const c = s.table.st.city[p]; assert.ok(Number.isInteger(c.n) && c.n >= 0, `coins ${c.n}`); assert.equal(new Set(c.b).size, c.b.length); }
    }
    assert.equal(steps, 18); assert.ok(s.table.st.won.length >= 1);
    for (const p of s.table.st.order) assert.deepEqual(G.points(s.table.st, p), expected(s.table.st, p));
  }
});

/* ---------- the rule book ---------- */
test('the rule book: both languages, every card and name, and the numbers of the game', () => {
  const { en, it } = R.default, shape = r => [r.parts.map(p => p[1].length), r.doubts.map(d => d.length)];
  assert.deepEqual(shape(en), shape(it)); assert.ok(en.doubts.length >= 14);
  for (const r of [en, it]) for (const t of [r.goal, ...r.parts.flat(2), ...r.doubts.flat()]) assert.ok(typeof t === 'string' && t.trim() && !/[<>—]|undefined|NaN|\[object/.test(t), t);
  const names = [...CARDS.map(c => c.name), ...STARS, ...MARVELS.flatMap(m => [m.name, ...m.parts.map(p => p.name)])];
  for (const n of names) assert.ok(R.NAMES_IT[n], 'no Italian name: ' + n);
  for (const n of Object.keys(R.NAMES_IT)) assert.ok(names.includes(n), 'unused: ' + n);
  const lines = r => r.parts.flatMap(p => p[1]);
  for (const f of [...CARDS, ...MARVELS.flatMap(m => m.parts)]) { assert.ok(lines(en).some(l => l.startsWith(f.name + '. Cost: ')), f.name); assert.ok(lines(it).some(l => l.startsWith(R.NAMES_IT[f.name] + '. Costo: ')), f.name); }
  for (let e = 0; e < 3; e++) for (const k of KINDS) {
    const d = G.deck(e, 3).filter(i => CARDS[i].k === k); assert.equal(d.length, SHARES[e][k] || 0, 'the mix the rule book quotes');
  }
});
