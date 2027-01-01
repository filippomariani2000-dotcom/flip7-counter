import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/malga/game.js'), T = await import('../../docs/malga/text.js');
const RULES = (await import('../../docs/malga/rules.js')).default;
const { GRASS: g, TREES: tr, ROCKS: ro, FIELD: fi, SOWN: so, MEADOW: me, PASTURE: pa } = G;

const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31];
const person = i => ({ id: id(i), rev: 1, dev: 'd' + i, name: 'P' + i, at: 1000 + i, left: 0, look: null, put: null });
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) s.players[id(i)] = person(i);
  s.me = id(0); C.claim(s); return s;
}
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };

/* ---------- rigged states ---------- */
const PLOTS = [g, g, tr, ro, g, g, tr, ro, g, g, tr, pa];
const farm = (more = {}) => {
  const { g: goods, an, ...rest } = more;
  return { g: { w: 0, s: 0, f: 0, r: 0, m: 0, c: 0, h: 0, o: 0, ...goods }, p: [...PLOTS], an: { g: 1, s: 0, k: 0, ...an }, ppl: 2, beds: 2, b: [], hun: 0, ...rest };
};
/** A game with player 0 first, no basket, no prizes, and chosen farms. `r`: 0 spring, 1 summer, 2 autumn. */
function rig(n = 2, farms = [], more = {}, opts = {}) {
  const s = table(n, opts); assert.ok(G.start(s)); const st = s.table.st;
  st.order = Array.from({ length: n }, (_, i) => id(i)); st.first = st.turn = id(0); st.gift = null; st.prizes = []; st.r = 0;
  st.f = Object.fromEntries(st.order.map((x, i) => [x, farm(farms[i])]));
  Object.assign(st, more); st.left = more.left || Object.fromEntries(st.order.map(x => [x, st.f[x].ppl]));
  return s;
}
const F = (s, i = 0) => s.table.st.f[id(i)];
const go = (s, a) => assert.ok(G.place(s, a), a);
const do_ = (s, v, w) => assert.ok(G.step(s, v, w), `step ${v} ${w}`);
const no = (s, a, why) => { assert.equal(G.barred(s.table.st, s.table.st.turn, a), why, a); assert.equal(G.place(s, a), null); };
/** The last helper of the season is sent to day work, so the season ends. */
function endSeason(s) { const st = s.table.st; for (const x of st.order) st.left[x] = x === st.turn ? 1 : 0; go(s, 'work'); }
/** One winter, with no spring after it. */
const winter = s => { Object.assign(s.table.st, { r: 2, years: 1 }); endSeason(s); assert.equal(s.table.st.ph, 'over'); };
const news = (s, kind) => s.table.log.filter(e => e[1] === kind).map(e => e.slice(2));

/* ---------- setup ---------- */
test('setup: goods, coins by seat, goat, pasture, mountain, workshops, prizes, basket', () => {
  for (let n = 1; n <= 8; n++) for (const map of [0, 1]) {
    const s = table(n, { map }); assert.ok(G.start(s)); const st = s.table.st, gift = st.gift;
    assert.equal(st.r, 0); assert.equal(st.years, 3); assert.equal(st.turn, st.order[0]); assert.equal(st.first, st.order[0]);
    const seats = Array.from({ length: n }, (_, i) => id(i)), k = seats.indexOf(st.order[0]);
    assert.deepEqual(st.order, [...seats.slice(k), ...seats.slice(0, k)], 'seating order');
    st.order.forEach((x, i) => {
      const f = st.f[x], goods = { ...f.g }, where = gift[0];
      assert.deepEqual(goods, { w: 2, s: 1, f: 2, r: 0, m: 0, c: 0, h: 1, o: [3, 4, 5][Math.min(i, 2)] }, where);
      assert.deepEqual(f.an, { g: 1, s: 0, k: 0 }); assert.equal(f.ppl, 2); assert.equal(f.beds, 2); assert.equal(st.left[x], 2); assert.deepEqual(f.b, []); assert.equal(f.hun, 0);
      assert.equal(f.p[11], pa); assert.equal(G.room(f), 2);
      for (const row of [0, 4]) assert.deepEqual(f.p.slice(row, row + 4).sort(), [g, g, tr, ro]);
      const valley = f.p.slice(8, 11), all = [g, g, tr, ro]; for (const p of valley) { assert.ok(all.includes(p)); all.splice(all.indexOf(p), 1); }
      if (!map) assert.deepEqual(f.p, st.f[st.order[0]].p);
    });
    assert.equal(st.shop.length, 5); assert.equal(new Set(st.shop).size, 5);
    assert.equal(st.shop.length + st.deck.length, n > 5 ? 36 : 18);
    assert.equal(st.prizes.length, n > 1 ? 3 : 0); assert.equal(new Set(st.prizes).size, st.prizes.length);
    assert.ok(G.open(st, gift[0]) && gift[0] !== 'work');
    wire(s);
  }
  const s = table(3, { fair: 0, years: 2 }); G.start(s); assert.deepEqual(s.table.st.prizes, []); assert.equal(s.table.st.years, 2);
  assert.equal(G.start(s), null, 'not while a game runs');
  const t = table(3); t.me = id(1); assert.equal(G.start(t), null, 'only the leader');
});
test('the basket: a place open in the season, with one of six gifts', () => {
  const gifts = new Set(), seen = [new Set(), new Set(), new Set()];
  for (let k = 0; k < 900; k++) {
    const s = rig(2, [], { r: k % 3 - 1, years: 4 }); endSeason(s); const st = s.table.st, [where, good, n] = st.gift;
    assert.ok(G.open(st, where)); assert.notEqual(where, 'work'); seen[G.season(st)].add(where); gifts.add(good + n);
  }
  assert.deepEqual([...gifts].sort(), ['c1', 'f2', 'h2', 'o2', 's1', 'w2']);
  assert.deepEqual(seen.map(x => x.size), [10, 12, 11], 'every open place except day work');
});
test('seasons: which places are open', () => {
  const only = { sow: [0], mow: [1], alp: [1], dairy: [1, 2], fair: [2] };
  for (let r = 0; r < 12; r++) for (const a of Object.keys(G.PLACES)) assert.equal(G.open({ r }, a), !only[a] || only[a].includes(r % 3), a + r);
  assert.equal(Object.keys(G.PLACES).length, 15);
  const s = rig(2, [{ g: { m: 3 }, p: [me, me, fi, pa, ...PLOTS.slice(4)] }]);
  for (const [r, closed] of [[0, ['mow', 'alp', 'dairy', 'fair']], [1, ['sow', 'fair']], [2, ['sow', 'mow', 'alp']]]) { s.table.st.r = r; for (const a of closed) no(s, a, 'closed'); }
  no(s, 'nowhere', 'closed');
});
test('room in every place for 1 to 8 players, as the rulebook says', () => {
  const welcome = [1, 1, 1, 2, 2, 2, 3, 3], half = [1, 1, 2, 2, 3, 3, 4, 4], rest = [2, 2, 2, 3, 3, 4, 5, 5];
  for (let n = 1; n <= 8; n++) {
    const st = { order: Array(n).fill('x') };
    for (const a of Object.keys(G.PLACES)) assert.equal(G.slots(st, a), a === 'work' ? Infinity : a === 'inn' ? 1 : a === 'welcome' ? welcome[n - 1] : ['build', 'rooms', 'stock', 'alp'].includes(a) ? half[n - 1] : rest[n - 1], `${a} ${n}`);
  }
  assert.equal(G.slots({ order: Array(9).fill('x') }, 'welcome'), 3);
  const s = rig(2); go(s, 'inn'); no(s, 'inn', 'full');
  const w = rig(3); go(w, 'woods'); go(w, 'woods'); no(w, 'woods', 'full'); for (let i = 0; i < 4; i++) go(w, 'work');
});

/* ---------- places ---------- */
test('woods, quarry, foraging: first, second, others; autumn; sawmill and hoist', () => {
  for (const [a, k, gain] of [['woods', 'w', [4, 3, 2, 2]], ['quarry', 's', [3, 2, 1, 1]], ['forage', 'f', [4, 3, 2, 2]]]) {
    for (const r of [0, 1, 2]) {
      const s = rig(6, [], { r }); gain.forEach((n, i) => { go(s, a); assert.equal(F(s, i).g[k], n + (a === 'forage' && r === 2 ? 1 : 0), `${a} ${i} ${r}`); }); no(s, a, 'full');
    }
  }
  for (const b of ['saw', 'hoist']) {
    const s = rig(4, [{ b: [b] }, { b: [b] }, { b: [b] }]);
    go(s, 'woods'); go(s, 'quarry'); go(s, 'forage'); go(s, 'work');
    assert.equal(F(s, 0).g.w, b === 'saw' ? 5 : 4); assert.equal(F(s, 1).g.s, b === 'hoist' ? 4 : 3); assert.equal(F(s, 2).g.f, 4);
    go(s, 'woods'); assert.equal(F(s, 0).g.w, b === 'saw' ? 9 : 7, 'second there, still with the sawmill');
  }
});
test('day work and inn', () => {
  const s = rig(2); go(s, 'work'); assert.equal(F(s).g.o, 2); go(s, 'inn'); assert.equal(F(s, 1).g.o, 1); assert.equal(s.table.st.next, id(1)); no(s, 'inn', 'full');
  go(s, 'work'); go(s, 'work'); assert.equal(F(s).g.o, 4); assert.equal(s.table.st.first, id(1)); assert.equal(s.table.st.turn, id(1));
});
test('sowing: every empty field, 1 rye to the first', () => {
  const p = [g, g, tr, ro, fi, fi, so, ro, fi, g, tr, pa], s = rig(3, [{ p }, { p }]);
  no(rig(2), 'sow', 'nofield');
  go(s, 'sow'); assert.deepEqual(F(s).p, [g, g, tr, ro, so, so, so, ro, so, g, tr, pa]); assert.equal(F(s).g.r, 1);
  go(s, 'sow'); assert.equal(F(s, 1).g.r, 0); assert.ok(!F(s, 1).p.includes(fi)); no(s, 'sow', 'full');
});
test('mowing: 2 hay a meadow, pasture beside, hay loft, 2 more for the first', () => {
  // meadows: 0 (no pasture beside), 5 (pastures at 1 and 6: still +1), 10 (beside 11 and 6); 2 is only diagonal to 5 and 7
  const p = [me, pa, g, g, g, me, pa, g, g, g, me, pa], s = rig(3, [{ p }, { p, b: ['loft'] }]);
  assert.deepEqual([0, 5, 10].map(i => G.hayOf(F(s), i)), [3, 3, 3]);
  assert.equal(G.hayOf(farm({ p: [me, g, g, g, g, pa, g, g, g, g, g, g] }), 0), 2, 'diagonal is not beside');
  assert.equal(G.hayOf(farm({ p: [g, g, g, pa, me, g, g, g, g, g, g, g] }), 4), 2, 'the next row does not wrap round');
  no(rig(2, [], { r: 1 }), 'mow', 'nomeadow'); s.table.st.r = 1;
  go(s, 'mow'); assert.equal(F(s).g.h, 9 + 2); go(s, 'mow'); assert.equal(F(s, 1).g.h, 12); assert.ok(F(s).p[0] === me, 'stays a meadow');
});
test('high pastures: 1 milk for each goat or cow that fits', () => {
  const p = n => PLOTS.map((v, i) => (i < n ? pa : v));
  assert.equal(G.room(farm({ p: p(1) })), 5); assert.equal(G.room(farm({ b: ['stall'] })), 5); assert.equal(G.room(farm({ p: p(2), b: ['stall'] })), 11);
  assert.equal(G.room(farm({ p: PLOTS.map((v, i) => (i === 4 ? pa : v)) })), 4, 'the slope is not high');
  no(rig(2, [], { r: 1 }), 'alp', 'nohigh'); no(rig(2, [{ p: p(1), an: { g: 0, s: 2 } }], { r: 1 }), 'alp', 'nomilkers');
  const s = rig(4, [{ p: p(1), an: { g: 2, s: 5, k: 2 } }, { p: p(2), an: { g: 2, s: 1, k: 2 } }], { r: 1 });
  go(s, 'alp'); assert.equal(F(s).g.m, 3); go(s, 'alp'); assert.equal(F(s, 1).g.m, 4, 'one for each animal, no bonus'); no(s, 'alp', 'full');
});
test('dairy: 6 for the first, 4 for the others, copper kettle', () => {
  const s = rig(4, [{ g: { m: 9 } }, { g: { m: 9, c: 1 } }, { g: { m: 2 }, b: ['kettle'] }], { r: 1 });
  go(s, 'dairy'); assert.deepEqual([F(s).g.m, F(s).g.c], [3, 6]); go(s, 'dairy'); assert.deepEqual([F(s, 1).g.m, F(s, 1).g.c], [5, 5]); go(s, 'dairy'); assert.deepEqual([F(s, 2).g.m, F(s, 2).g.c], [0, 3]);
  no(rig(2, [], { r: 1 }), 'dairy', 'nomilk'); no(rig(2, [{ g: { m: 1 } }]), 'dairy', 'closed');
  const a = rig(2, [{ g: { m: 1 }, b: ['kettle'] }], { r: 2 }); go(a, 'dairy'); assert.equal(F(a).g.c, 2);
});
test('autumn fair: prices, market stand, at least one sale, then stop when you like', () => {
  const s = rig(2, [{ g: { c: 2, r: 2 }, an: { g: 1, s: 1, k: 1 } }, { g: { c: 1 }, b: ['stand'], an: { g: 0 } }], { r: 2 });
  assert.equal(G.step(s, 'c'), null, 'no job yet');
  go(s, 'fair'); assert.equal(G.canStop(s.table.st), false); assert.equal(G.stop(s), null); assert.equal(G.place(s, 'work'), null, 'finish the job first'); assert.equal(G.step(s, 'w'), null);
  let o = 0; for (const [v, price] of [['c', 3], ['r', 1], ['g', 2], ['s', 3], ['k', 5]]) { do_(s, v); o += price; assert.equal(F(s).g.o, o, v); }
  assert.equal(G.step(s, 'g'), null, 'no goat left'); assert.equal(s.table.st.turn, id(0));
  assert.ok(G.stop(s)); assert.equal(s.table.st.turn, id(1)); assert.deepEqual([F(s).g.c, F(s).g.r], [1, 1]);
  go(s, 'fair'); do_(s, 'c'); assert.equal(F(s, 1).g.o, 4); assert.equal(s.table.st.doing, null, 'nothing left: the job ends by itself');
  no(rig(2, [{ an: { g: 0 }, g: { w: 5, h: 5 } }], { r: 2 }), 'fair', 'nosale');
});
test('work the land: 2 plots for the first, 1 for the others; costs and gifts', () => {
  const s = rig(3, [{ g: { w: 2 } }, { g: { w: 1 } }]);
  go(s, 'land'); assert.equal(G.canStop(s.table.st), false);
  for (const [v, w] of [[2, fi], [0, fi], [11, me], [12, me], [-1, me], [4, so], [4, g], [4, 7]]) assert.equal(G.step(s, v, w), null, `${v} ${w}`);
  do_(s, 2, me); assert.equal(F(s).g.w, 3, 'trees give 1 wood'); assert.ok(G.canStop(s.table.st)); assert.equal(s.table.st.turn, id(0));
  do_(s, 3, pa); assert.deepEqual([F(s).g.w, F(s).g.s], [1, 1], 'rocks give 1 stone, pasture costs 2 wood'); assert.equal(s.table.st.turn, id(1), 'two plots and done');
  assert.ok(!G.shapes(F(s, 1), 0).includes(pa), 'not enough wood'); assert.ok(G.shapes(F(s, 1), 2).includes(pa), '1 wood and the 1 from the trees');
  go(s, 'land'); do_(s, 6, pa); assert.equal(F(s, 1).g.w, 0); assert.equal(s.table.st.doing, null, 'the second does one');
  for (let i = 0; i < 4; i++) assert.ok(!G.shapes(farm({ g: { w: 9 } }), i).includes(fi), 'no fields up high');
  assert.deepEqual(G.shapes(farm(), 4), [fi, me]); assert.deepEqual(G.shapes(farm({ b: ['fence'] }), 0), [me, pa]); assert.deepEqual(G.shapes(farm(), 11), []);
  const f = rig(2, [{ b: ['fence'] }]); go(f, 'land'); do_(f, 0, pa); assert.equal(F(f).g.w, 0); assert.ok(G.stop(f)); assert.equal(f.table.st.turn, id(1));
  const all = rig(2, [{ p: [g, ...Array(11).fill(me)] }, { p: Array(12).fill(me) }]); go(all, 'land'); do_(all, 0, me); assert.equal(all.table.st.doing, null, 'nothing wild left'); no(all, 'land', 'noplot');
});
test('workshops: each of the 18 costs what the rulebook says, and a new one is put on show', () => {
  const names = Object.keys(G.SHOPS); assert.equal(names.length, 18);
  for (const b of names) {
    const cost = G.SHOPS[b].cost, shop = [b, ...names.filter(x => x !== b).slice(0, 4)], deck = names.filter(x => !shop.includes(x));
    const s = rig(2, [{ g: { w: 5, s: 5, o: 5 } }], { shop, deck });
    go(s, 'build'); assert.equal(G.step(s, deck[0]), null, 'not on show'); do_(s, b);
    for (const k of ['w', 's', 'o']) assert.equal(F(s).g[k], 5 - (cost[k] || 0), b + k);
    assert.deepEqual(F(s).b, [b]); assert.equal(s.table.st.shop.length, 5); assert.ok(!s.table.st.shop.includes(b)); assert.equal(s.table.st.doing, null); assert.equal(s.table.st.turn, id(1));
    for (const k of Object.keys(cost)) { const short = farm({ g: { w: 5, s: 5, o: 5, [k]: cost[k] - 1 } }); assert.ok(!G.canBuy({ shop: [b] }, short).includes(b)); }
    assert.deepEqual(G.canBuy({ shop: [b] }, farm({ g: { w: 5, s: 5, o: 5 }, b: [b] })), [], 'never twice');
  }
  no(rig(2), 'build', 'nobuild');
  // two of each with a big table, but never two of the same on show
  const t = table(8); G.start(t); const seen = {};
  const st = t.table.st; for (const b of [...st.shop, ...st.deck]) seen[b] = (seen[b] || 0) + 1; assert.ok(Object.values(seen).every(n => n === 2));
  const u = rig(8, [{ g: { w: 9, s: 9, o: 9 } }], { shop: ['oven', 'saw'], deck: ['oven', 'saw', 'dog'] });
  go(u, 'build'); do_(u, 'oven'); assert.deepEqual(u.table.st.shop, ['saw', 'oven', 'dog']); assert.deepEqual(u.table.st.deck, ['saw']);
});
test('new bedroom and welcome', () => {
  const s = rig(4, [{ g: { w: 4, s: 2, o: 2 } }, { g: { w: 3, s: 1 }, beds: 4 }]);
  no(s, 'welcome', 'nobed'); go(s, 'rooms'); assert.deepEqual([F(s).beds, F(s).g.w, F(s).g.s], [3, 1, 1]); go(s, 'rooms'); assert.equal(F(s, 1).beds, 5);
  go(s, 'work'); go(s, 'work'); go(s, 'welcome');
  assert.deepEqual([F(s).ppl, F(s).g.o], [3, 0]); assert.equal(s.table.st.left[id(0)], 0, 'the newcomer does not work yet'); assert.equal(G.needs(F(s)).food, 6, 'but eats');
  for (let i = 0; i < 3; i++) go(s, 'work'); assert.equal(s.table.st.r, 1); assert.equal(s.table.st.left[id(0)], 3);
  no(rig(2, [{ g: { w: 9, s: 9 }, beds: 5 }]), 'rooms', 'maxrooms'); no(rig(2, [{ g: { w: 2, s: 1 } }]), 'rooms', 'norooms'); no(rig(2, [{ g: { w: 3 } }]), 'rooms', 'norooms');
  no(rig(2, [{ ppl: 5, beds: 5, g: { o: 9 } }]), 'welcome', 'maxppl'); no(rig(2, [{ beds: 3, g: { o: 1 } }]), 'welcome', 'nocoins');
});
test('livestock: prices, up to 2, only with room', () => {
  const p = [pa, ...PLOTS.slice(1)], s = rig(3, [{ p, g: { o: 10 } }, { g: { o: 4 }, an: { g: 0 } }]);
  go(s, 'stock'); assert.equal(G.step(s, 'x'), null); do_(s, 'k'); assert.equal(F(s).g.o, 6); do_(s, 's'); assert.equal(F(s).g.o, 4); assert.equal(s.table.st.doing, null, 'two is the most');
  go(s, 'stock'); do_(s, 'g'); assert.equal(F(s, 1).g.o, 2); assert.equal(G.step(s, 'k'), null, 'a cow costs 4'); assert.ok(G.stop(s)); assert.equal(F(s, 1).an.g, 1);
  const t = rig(2, [{ g: { o: 9 } }]); go(t, 'stock'); do_(t, 's'); assert.equal(G.herd(F(t)), 2); assert.equal(t.table.st.doing, null, 'no room for a second');
  no(rig(2, [{ an: { g: 2 }, g: { o: 9 } }]), 'stock', 'noroom'); no(rig(2, [{ g: { o: 1 } }]), 'stock', 'nocoins');
});
test('basket: the first to get there takes it before acting, and only the first', () => {
  const s = rig(3, [], { gift: ['woods', 'f', 2] }); go(s, 'woods'); assert.deepEqual([F(s).g.f, F(s).g.w], [2, 4], 'with the first helper bonus'); assert.equal(s.table.st.gift, null); go(s, 'woods'); assert.equal(F(s, 1).g.f, 0);
  const b = rig(2, [{ g: { w: 2, s: 1 } }], { gift: ['rooms', 'w', 2] }); no(b, 'rooms', 'norooms');
  const c = rig(2, [{ an: { g: 0 } }], { r: 2, gift: ['fair', 'c', 1] }); no(c, 'fair', 'nosale');
  const d = rig(2, [{ g: { r: 1 } }], { r: 2, gift: ['fair', 'c', 1] }); go(d, 'fair'); do_(d, 'c'); assert.equal(F(d).g.o, 3);
  const e = rig(2, [{ g: { o: 2 } }], { gift: ['stock', 'o', 2] }); go(e, 'stock'); do_(e, 'g'); assert.equal(F(e).g.o, 2);
});

/* ---------- turns ---------- */
test('one helper at a time round the table; who has more goes on alone', () => {
  const s = rig(3, [{ ppl: 4, beds: 4 }, {}, { ppl: 3, beds: 3 }]), seen = [];
  for (let i = 0; i < 9; i++) { seen.push(+(s.table.st.turn === id(1)) + 2 * +(s.table.st.turn === id(2))); assert.equal(s.table.st.r, 0); go(s, 'work'); }
  assert.deepEqual(seen, [0, 1, 2, 0, 1, 2, 0, 2, 0]); assert.equal(s.table.st.r, 1); assert.deepEqual(Object.values(s.table.st.left), [4, 2, 3]);
});
test('who starts: the inn, else the next one round the table', () => {
  const s = rig(3); const round = () => { for (let i = 0; i < 6; i++) go(s, 'work'); };
  round(); assert.equal(s.table.st.first, id(1)); assert.deepEqual(s.table.st.order, [id(1), id(2), id(0)]);
  round(); assert.equal(s.table.st.first, id(2));
  go(s, 'work'); go(s, 'work'); go(s, 'inn'); for (let i = 0; i < 3; i++) go(s, 'work'); assert.equal(s.table.st.first, id(1)); assert.deepEqual(s.table.st.order, [id(1), id(2), id(0)]); assert.equal(s.table.st.next, null);
});

/* ---------- ends of seasons ---------- */
test('end of spring: wool, spinning wheel', () => {
  const s = rig(2, [{ an: { g: 1, s: 3, k: 1 } }, { an: { g: 0, s: 2 }, b: ['wheel'] }]); endSeason(s);
  assert.equal(F(s).g.o, 3 + 2); assert.equal(F(s, 1).g.o, 4); assert.equal(F(s).g.m, 0);
});
test('end of summer: milk from goats and cows, beehives', () => {
  const s = rig(2, [{ an: { g: 2, s: 3, k: 2 }, g: { m: 1 } }, { an: { g: 0 }, b: ['bees'], p: [me, me, ...PLOTS.slice(2)] }], { r: 1 }); endSeason(s);
  assert.equal(F(s).g.m, 7); assert.equal(F(s, 1).g.f, 2); assert.equal(F(s, 1).g.m, 0); assert.equal(F(s).g.o, 2, 'no wool in summer');
});
test('end of autumn: rye by level, pasture beside and water channel; fields empty again', () => {
  const p = [g, g, g, g, so, g, so, fi, so, g, so, pa];
  const f = farm({ p }); assert.deepEqual([4, 6, 8, 10].map(i => G.ryeOf(f, i)), [2, 2, 3, 4]); assert.equal(G.ryeOf(farm({ p, b: ['mill'] }), 10), 5);
  const s = rig(2, [{ p, g: { f: 30 } }, { p, g: { f: 30 }, b: ['mill'] }], { r: 2 }); endSeason(s);
  assert.equal(F(s).g.r, 11); assert.equal(F(s, 1).g.r, 15); assert.ok(!F(s).p.includes(so)); assert.equal(F(s).p.filter(v => v === fi).length, 5);
});
test('the meal of winter', () => {
  const eat = (goods, more = {}) => G.meal(farm({ g: goods, ...more }));
  assert.deepEqual(eat({ m: 9, f: 9, r: 9, c: 9, o: 9 }), { eat: { m: 4 }, miss: 0 });
  assert.deepEqual(eat({ m: 1, f: 1, r: 1, c: 9, o: 9 }), { eat: { m: 1, f: 1, r: 1, o: 1 }, miss: 0 }, 'a coin for the last mouth');
  assert.deepEqual(eat({ m: 1, c: 9, o: 9 }), { eat: { m: 1, c: 1, o: 1 }, miss: 0 });
  assert.deepEqual(eat({ m: 1, c: 9 }), { eat: { m: 1, c: 2 }, miss: 0 }, 'no coin: a cheese is cut');
  assert.deepEqual(eat({ f: 1, o: 2 }), { eat: { f: 1, o: 2 }, miss: 1 });
  assert.deepEqual(eat({ c: 1, o: 9 }), { eat: { c: 1, o: 2 }, miss: 0 });
  assert.deepEqual(eat({ f: 1, c: 0, o: 9 }), { eat: { f: 1, o: 3 }, miss: 0 });
  assert.deepEqual(eat({}), { eat: {}, miss: 4 });
  assert.deepEqual(eat({ r: 9 }), { eat: { r: 4 }, miss: 0 });
  assert.deepEqual(eat({ r: 9 }, { b: ['oven'] }), { eat: { r: 2 }, miss: 0 });
  assert.deepEqual(eat({ m: 1, r: 9, o: 9 }, { b: ['oven'] }), { eat: { m: 1, r: 2 }, miss: 0 }, 'a whole rye for the last food');
  assert.deepEqual(eat({ m: 9 }, { b: ['herbs'] }), { eat: { m: 2 }, miss: 0 });
  assert.deepEqual(eat({ m: 9 }, { ppl: 5 }), { eat: { m: 9 }, miss: 1 });
});
test('the hay of winter: cows, goats, sheep', () => {
  const fed = (h, an) => G.fodder(farm({ g: { h }, an }));
  assert.deepEqual(fed(9, { g: 2, s: 2, k: 2 }), { used: 8, lost: { g: 0, s: 0, k: 0 } });
  assert.deepEqual(fed(5, { g: 2, s: 2, k: 2 }), { used: 5, lost: { g: 1, s: 2, k: 0 } });
  assert.deepEqual(fed(3, { g: 0, s: 2, k: 2 }), { used: 3, lost: { g: 0, s: 1, k: 1 } });
  assert.deepEqual(fed(1, { g: 1, s: 0, k: 1 }), { used: 1, lost: { g: 0, s: 0, k: 1 } });
});
test('winter: harvest first, milk spoils, hunger is counted, animals leave', () => {
  const p = [g, g, g, g, g, g, g, g, so, g, g, pa];
  const s = rig(3, [{ p, g: { h: 1, w: 2 } }, { g: { m: 10, f: 1, h: 5, o: 0 }, an: { g: 1, s: 1 } }, { g: { f: 1, o: 0 }, an: { g: 1, s: 1, k: 1 } }], { r: 2 });
  s.table.st.turn = id(2); winter(s);
  assert.deepEqual([F(s).g.r, F(s).g.w, F(s).g.h, F(s).hun], [0, 2, 0, 1], 'the autumn rye is eaten at once');
  assert.deepEqual([F(s, 1).g.m, F(s, 1).g.f, F(s, 1).g.h, F(s, 1).hun], [0, 1, 3, 0]);
  assert.deepEqual([F(s, 2).hun, F(s, 2).an, F(s, 2).ppl], [1, { g: 0, s: 0, k: 0 }, 2], 'the 2 coins of the day work are eaten');
  assert.equal(news(s, 'winter').length, 3); assert.deepEqual(news(s, 'reap'), [[id(0), 3, 1]]); wire(s);
});
test('young: one for every two, cows first, only with room; sheepdog', () => {
  const p = [pa, pa, ...PLOTS.slice(2)]; // room 8
  const born = (an, more = {}) => G.young(farm({ p, an, ...more }));
  assert.deepEqual(born({ g: 2, s: 3, k: 0 }), { g: 1, s: 1, k: 0 });
  assert.deepEqual(born({ g: 1, s: 1, k: 1 }), { g: 0, s: 0, k: 0 });
  assert.deepEqual(born({ g: 2, s: 2, k: 2 }), { g: 1, s: 0, k: 1 }, 'room for 2: cow then goat');
  assert.deepEqual(born({ g: 4, s: 4, k: 0 }), { g: 0, s: 0, k: 0 });
  assert.deepEqual(born({ g: 1, s: 3, k: 0 }, { b: ['dog'] }), { g: 0, s: 2, k: 0 });
  assert.deepEqual(born({ g: 1, s: 1, k: 1 }, { b: ['dog'] }), { g: 0, s: 0, k: 1 }, 'a tie: cows first');
  assert.deepEqual(born({ g: 1, s: 1, k: 0 }, { b: ['dog'] }), { g: 1, s: 0, k: 0 }, 'a tie: goats before sheep');
  assert.deepEqual(born({ g: 0, s: 0, k: 0 }, { b: ['dog'] }), { g: 0, s: 0, k: 0 });
  assert.deepEqual(born({ g: 0, s: 8, k: 0 }, { b: ['dog'] }), { g: 0, s: 0, k: 0 }, 'no room');
  const s = rig(2, [{ an: { g: 2 }, g: { f: 9, h: 9 }, p, b: ['guests'] }], { r: 2 }); endSeason(s);
  assert.equal(s.table.st.r, 3); assert.equal(F(s).an.g, 3); assert.deepEqual(news(s, 'young'), [[id(0), 1, 0, 0]]);
  const t = rig(2, [{ an: { g: 2 }, p }]); endSeason(t); assert.equal(F(t).an.g, 2, 'none in summer');
  const first = table(2); G.start(first); assert.equal(news(first, 'young').length, 0);
});
test('guest room: 1 coin at the start of every season after it is built', () => {
  const s = rig(2, [{ g: { w: 3, s: 2 } }], { shop: ['guests'], deck: [] }); go(s, 'build'); do_(s, 'guests'); assert.equal(F(s).g.o, 0);
  endSeason(s); assert.equal(F(s).g.o, 1, 'the guest'); assert.equal(F(s, 1).g.o, 2, 'only the day work');
  endSeason(s); assert.equal(s.table.st.r, 2); assert.equal(F(s).g.o, 2); assert.equal(F(s, 1).g.o, 4);
});

/* ---------- the end ---------- */
test('every line of the final score', () => {
  const f = farm({ p: [me, me, pa, me, fi, so, tr, ro, me, fi, pa, pa], an: { g: 2, s: 3, k: 4 }, ppl: 4, beds: 5, g: { c: 8, o: 11, w: 20, s: 20, f: 20, r: 20, m: 20, h: 20 }, hun: 3 });
  const base = { people: 12, rooms: 3, plots: 10, rows: 4, animals: 22, sets: 6, cheese: 8, coins: 3, workshops: 0, hunger: -6 };
  assert.deepEqual(G.points(f), base);
  assert.deepEqual(G.points({ ...f, b: ['cellar', 'tower', 'school', 'chapel'] }), { ...base, cheese: 14, rows: 8, workshops: 1 + 1 + 0 + 6 + 4 });
  assert.equal(G.points(farm({ g: { c: 2 }, b: ['cellar'] })).cheese, 4);
  assert.deepEqual(G.points(farm()), { people: 6, rooms: 0, plots: 1, rows: 0, animals: 2, sets: 0, cheese: 0, coins: 0, workshops: 0, hunger: 0 });
  assert.deepEqual(Object.fromEntries(Object.entries(G.SHOPS).map(([k, v]) => [k, v.pts])), { oven: 2, cellar: 1, loft: 1, stall: 1, saw: 1, hoist: 1, bees: 1, mill: 2, kettle: 1, wheel: 1, chapel: 6, guests: 1, herbs: 1, fence: 1, school: 0, tower: 1, stand: 1, dog: 1 });
});
test('the ten prizes: most, second, ties, two players', () => {
  const more = {
    cheese: n => ({ g: { c: n } }), animals: n => ({ an: { g: 0, s: n } }), cows: n => ({ an: { g: 0, k: n } }), goats: n => ({ an: { g: n } }), sheep: n => ({ an: { g: 0, s: n } }),
    fields: n => ({ p: PLOTS.map((v, i) => (i < n ? (i % 2 ? so : fi) : v)) }), meadows: n => ({ p: PLOTS.map((v, i) => (i < n ? me : v)) }), people: n => ({ ppl: n }), workshops: n => ({ b: Object.keys(G.SHOPS).slice(0, n) }), coins: n => ({ g: { o: n } }),
  };
  assert.deepEqual(Object.keys(G.PRIZES).sort(), Object.keys(more).sort()); assert.deepEqual(Object.keys(T.PRIZE).sort(), Object.keys(more).sort());
  for (const [p, make] of Object.entries(more)) {
    const who = vals => { const farms = vals.map(n => make(n)), st = { prizes: [p], order: farms.map((_, i) => id(i)), f: Object.fromEntries(farms.map((x, i) => [id(i), farm({ an: { g: 0 }, ...x, ...(x.an ? { an: { g: 0, s: 0, k: 0, ...x.an } } : {}) })])) }; return st.order.map(x => G.prizes(st)[p][x] || 0); };
    assert.deepEqual(who([4, 3, 2]), [4, 2, 0], p); assert.deepEqual(who([4, 4, 3]), [4, 4, 0], p + ' shared first: no second');
    assert.deepEqual(who([4, 3, 3]), [4, 2, 2], p + ' shared second'); assert.deepEqual(who([4, 3]), [4, 0], p + ' two players'); assert.deepEqual(who([3, 3]), [4, 4], p);
    if (p !== 'people') { assert.deepEqual(who([0, 0, 0]), [0, 0, 0], p + ' nobody'); assert.deepEqual(who([2, 0, 0]), [4, 0, 0], p + ' none is not second'); }
  }
});
test('winner: most points, then most coins, else shared; prizes counted in the total', () => {
  const s = rig(3, [{ g: { o: 2 } }, { g: { o: 1 } }, {}], { prizes: ['coins'] }); let t = G.totals(s.table.st);
  assert.deepEqual(s.table.st.order.map(x => t[x].prizes), [4, 2, 0]); assert.deepEqual(s.table.st.order.map(x => t[x].total), [13, 11, 9]);
  assert.deepEqual(G.best(s.table.st), [id(0)]);
  const u = rig(2, [{ g: { o: 4 } }, { g: { o: 5 } }]); assert.deepEqual(G.best(u.table.st), [id(1)], 'same points, more coins');
  const v = rig(2); assert.deepEqual(G.best(v.table.st), [id(0), id(1)]);
  winter(v); assert.equal(v.table.st.ph, 'over'); assert.deepEqual(v.table.st.won, [id(0)], 'only one had coins to eat');
  assert.deepEqual(v.table.st.order.map(x => v.table.st.sum[x].total), [3, -1]); assert.deepEqual(v.table.score, { [id(0)]: 3 }, 'a total below zero adds nothing');
});
test('2, 3 and 4 years: the game ends after the last winter', () => {
  for (const years of [2, 3, 4]) {
    const s = table(3, { years }); G.start(s); let k = 0; while (s.table.st.ph === 'play') { assert.ok(G.auto(s)); assert.ok(++k < 1500); }
    const st = s.table.st; assert.equal(st.r, years * 3 - 1); assert.equal(news(s, 'end').length, 3); assert.ok(st.won.length); assert.equal(st.turn, null); assert.deepEqual(st.news.map(e => e[0]).filter(e => e === 'young'), []);
    for (const x of st.order) assert.equal(s.table.score[x] || 0, Math.max(0, st.sum[x].total));
    assert.equal(G.turn(s), null); assert.equal(G.auto(s), null); assert.equal(G.place(s, 'work'), null); assert.equal(G.skip(s), null); wire(s); assert.ok(G.start(s), 'a new game');
  }
});

/* ---------- people at the table ---------- */
test('only whoever has the turn moves, or the leader', () => {
  const s = rig(3); s.me = id(1); assert.equal(G.place(s, 'work'), null); assert.equal(G.skip(s), null);
  s.me = id(0); go(s, 'work'); s.me = id(2); assert.equal(G.place(s, 'work'), null); s.me = id(1); go(s, 'land'); s.me = id(2); assert.equal(G.step(s, 0, me), null); assert.equal(G.stop(s), null);
  s.me = id(0); do_(s, 0, me); assert.ok(G.stop(s), 'the leader may'); s.table.ended = 1; assert.equal(G.place(s, 'work'), null);
});
test('somebody left or is away: the leader sends their helper to day work', () => {
  const s = rig(2); assert.equal(G.gone(s), false); go(s, 'work'); s.players[id(1)].left = 1; assert.equal(G.gone(s), true);
  assert.ok(G.skip(s)); assert.equal(F(s, 1).g.o, 2); assert.equal(s.table.st.left[id(1)], 1); assert.equal(s.table.st.turn, id(0)); assert.deepEqual(s.table.st.at.work, [id(0), id(1)]);
  const t = rig(2, [{ g: { o: 4 } }]); go(t, 'stock'); assert.ok(G.skip(t)); assert.equal(t.table.st.doing, null); assert.equal(F(t).g.o, 6, 'nothing done yet: the 2 coins of day work'); assert.equal(t.table.st.turn, id(1));
  const solo = rig(1, [], { years: 1 }); solo.players[id(0)].left = 1; solo.me = id(0); for (let i = 0; i < 6; i++) G.skip(solo);
});
test('undo restores the table, across the end of a season and of the game', () => {
  const s = rig(2); const a = structuredClone(s.table.st); go(s, 'land'); const b = structuredClone(s.table.st); do_(s, 2, me);
  assert.ok(C.undo(s)); assert.deepEqual(s.table.st, b); assert.ok(C.undo(s)); assert.deepEqual(s.table.st, a);
  const w = rig(2, [{ g: { w: 3 } }], { r: 2, years: 1 }); for (const x of w.table.st.order) w.table.st.left[x] = x === id(0) ? 1 : 0; const was = structuredClone(w.table.st); go(w, 'work'); assert.equal(w.table.st.ph, 'over');
  assert.ok(C.undo(w)); assert.deepEqual(w.table.st, was); assert.deepEqual(w.table.score, {}); wire(w);
});

/* ---------- whole games ---------- */
function sound(s) {
  const st = s.table.st;
  for (const f of Object.values(st.f)) {
    for (const k of G.GOODS) assert.ok(Number.isInteger(f.g[k]) && f.g[k] >= 0, `${k} ${f.g[k]}`);
    for (const k of G.KINDS) assert.ok(Number.isInteger(f.an[k]) && f.an[k] >= 0);
    assert.ok(G.herd(f) <= G.room(f), 'no more animals than room'); assert.ok(f.ppl >= 2 && f.ppl <= f.beds && f.beds <= 5); assert.ok(f.hun >= 0);
    assert.equal(new Set(f.b).size, f.b.length, 'no workshop twice'); assert.equal(f.p.length, 12);
    for (let i = 0; i < 4; i++) assert.ok(f.p[i] !== fi && f.p[i] !== so, 'no field up high');
  }
  assert.equal(new Set(st.shop).size, st.shop.length); assert.ok(st.shop.length <= 5);
  for (const [a, l] of Object.entries(st.at)) assert.ok(l.length <= G.slots(st, a), a);
}
test('20 whole games with auto: sound, small, undoable', () => {
  let biggest = 0; const built = new Set(), went = new Set();
  for (let k = 0; k < 20; k++) {
    const n = k < 16 ? 1 + k % 8 : 8, s = table(n, { years: 2 + k % 3, map: k % 2, fair: k % 5 ? 1 : 0 }); assert.ok(G.start(s)); let m = 0;
    while (s.table.st.ph === 'play') {
      const before = structuredClone(s.table.st), bias = { build: 1 + k % 3, fair: 2, dairy: 2, alp: 3, mow: 2, sow: 2 };
      assert.ok(G.auto(s, bias), 'auto moves'); assert.ok(++m < 2500); sound(s); biggest = Math.max(biggest, JSON.stringify(s.table).length);
      if (m % 23 === 0) { assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); wire(s); }
    }
    wire(s); for (const f of Object.values(s.table.st.f)) for (const b of f.b) built.add(b); for (const e of news(s, 'go')) went.add(e[1]);
  }
  assert.ok(biggest < 60000, `table of ${biggest} bytes`); console.log(`biggest table ${biggest} bytes, ${built.size} workshops built, ${went.size} places used`);
});

/* ---------- the rulebook and the texts ---------- */
test('the rulebook has both languages and agrees with the code', () => {
  const { en, it } = RULES; assert.deepEqual(en.parts.map(p => p[1].length), it.parts.map(p => p[1].length)); assert.equal(en.doubts.length, it.doubts.length); assert.ok(en.doubts.length >= 12);
  assert.deepEqual(Object.keys(T.PLACE).sort(), Object.keys(G.PLACES).sort()); assert.deepEqual(Object.keys(T.SHOP).sort(), Object.keys(G.SHOPS).sort());
  const text = JSON.stringify(en); for (const [, name] of Object.values(T.PLACE)) assert.ok(text.includes(name), name);
  const itNames = { oven: 'Forno del pane', cellar: 'Cantina dei formaggi', loft: 'Fienile', stall: 'Stalla grande', saw: 'Segheria', hoist: 'Argano', bees: 'Alveari', mill: 'Canale d\'acqua', kettle: 'Paiolo di rame', wheel: 'Filatoio', chapel: 'Cappella', guests: 'Camera per ospiti', herbs: 'Orto delle erbe', fence: 'Staccionataio', school: 'Scuola', tower: 'Campanile', stand: 'Banco del mercato', dog: 'Cane pastore' };
  const words = [{ w: 'wood', s: 'stone', o: 'coins', point: 'point' }, { w: 'legna', s: 'pietra', o: 'monete', point: 'punt' }];
  for (const [l, book] of [en, it].entries()) {
    const lines = book.parts.flatMap(p => p[1]);
    for (const [k, { cost, pts }] of Object.entries(G.SHOPS)) {
      const name = l ? itNames[k] : T.SHOP[k][1], line = lines.find(x => x.startsWith(name + ' (')); assert.ok(line, name);
      assert.equal(line.match(/\(([^;]*);/)[1], Object.entries(cost).map(([g2, n]) => `${n} ${words[l][g2]}`).join(', '), name);
      assert.match(line, new RegExp(`; ${pts} ${words[l].point}`), name);
    }
    assert.ok(!/<[a-z]/i.test(JSON.stringify(book)), 'plain text');
  }
});
