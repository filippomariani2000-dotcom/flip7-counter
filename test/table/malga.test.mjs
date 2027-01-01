import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/malga/game.js'), T = await import('../../docs/malga/text.js');
const RULES = (await import('../../docs/malga/rules.js')).default;
const { GRASS: g, TREES: tr, ROCKS: ro, FIELD: fi, SOWN: so, MEADOW: me, PASTURE: pa, ORCHARD: or } = G;
/* what the classic game holds, and nothing else */
const OLD_PLACES = 'sow mow alp dairy fair woods quarry forage land build rooms welcome stock inn work'.split(' ');
const OLD_SHOPS = 'oven cellar loft stall saw hoist bees mill kettle wheel chapel guests herbs fence school tower stand dog'.split(' ');
const OLD_PRIZES = 'cheese animals cows goats sheep fields meadows people workshops coins'.split(' ');
const NEW_PLACES = ['pedlar', 'apples', 'feast', 'deliver'], NEW_SHOPS = 'press sty cart loom pond shed table graft well dial bridge sign'.split(' ');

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
  for (let r = 0; r < 12; r++) for (const a of OLD_PLACES) assert.equal(G.open({ r }, a), !only[a] || only[a].includes(r % 3), a + r);
  assert.deepEqual(G.places({}), OLD_PLACES);
  for (let r = 0; r < 12; r++) for (const a of NEW_PLACES) assert.equal(G.open({ r }, a), false, 'never in the classic game');
  const s = rig(2, [{ g: { m: 3 }, p: [me, me, fi, pa, ...PLOTS.slice(4)] }]);
  for (const [r, closed] of [[0, ['mow', 'alp', 'dairy', 'fair']], [1, ['sow', 'fair']], [2, ['sow', 'mow', 'alp']]]) { s.table.st.r = r; for (const a of closed) no(s, a, 'closed'); }
  no(s, 'nowhere', 'closed');
});
test('room in every place for 1 to 8 players, as the rulebook says', () => {
  const welcome = [1, 1, 1, 2, 2, 2, 3, 3], half = [1, 1, 2, 2, 3, 3, 4, 4], rest = [2, 2, 2, 3, 3, 4, 5, 5];
  for (let n = 1; n <= 8; n++) {
    const st = { order: Array(n).fill('x') };
    for (const a of OLD_PLACES) assert.equal(G.slots(st, a), a === 'work' ? Infinity : a === 'inn' ? 1 : a === 'welcome' ? welcome[n - 1] : ['build', 'rooms', 'stock', 'alp'].includes(a) ? half[n - 1] : rest[n - 1], `${a} ${n}`);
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
  const names = Object.keys(G.SHOPS).filter(b => !G.SHOPS[b].big); assert.deepEqual(names.sort(), [...OLD_SHOPS].sort());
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
  assert.deepEqual(Object.fromEntries(Object.entries(G.SHOPS).filter(([k]) => OLD_SHOPS.includes(k)).map(([k, v]) => [k, v.pts])), { oven: 2, cellar: 1, loft: 1, stall: 1, saw: 1, hoist: 1, bees: 1, mill: 2, kettle: 1, wheel: 1, chapel: 6, guests: 1, herbs: 1, fence: 1, school: 0, tower: 1, stand: 1, dog: 1 });
});
test('the fourteen prizes: most, second, ties, two players', () => {
  const more = {
    cheese: n => ({ g: { c: n } }), animals: n => ({ an: { g: 0, s: n } }), cows: n => ({ an: { g: 0, k: n } }), goats: n => ({ an: { g: n } }), sheep: n => ({ an: { g: 0, s: n } }),
    fields: n => ({ p: PLOTS.map((v, i) => (i < n ? (i % 2 ? so : fi) : v)) }), meadows: n => ({ p: PLOTS.map((v, i) => (i < n ? me : v)) }), people: n => ({ ppl: n }), workshops: n => ({ b: Object.keys(G.SHOPS).slice(0, n) }), coins: n => ({ g: { o: n } }),
    orchards: n => ({ p: PLOTS.map((v, i) => (i < n ? or : v)) }), pigs: n => ({ an: { g: 0, p: n } }), requests: n => ({ rq: n }), feasts: n => ({ fp: n }),
  };
  assert.deepEqual(Object.keys(G.PRIZES).filter(p => !G.GRAND_PRIZES.includes(p)), OLD_PRIZES); assert.deepEqual(G.GRAND_PRIZES, ['orchards', 'pigs', 'requests', 'feasts']);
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
  assert.equal(st.big, undefined); assert.equal(st.req, undefined); assert.equal(st.deal, undefined);
  for (const b of [...st.shop, ...st.deck, ...Object.values(st.f).flatMap(f => f.b)]) assert.ok(OLD_SHOPS.includes(b), b);
  for (const a of Object.keys(st.at)) assert.ok(OLD_PLACES.includes(a), a); if (st.gift) assert.ok(OLD_PLACES.includes(st.gift[0]));
  for (const p of st.prizes) assert.ok(OLD_PRIZES.includes(p), p);
  for (const f of Object.values(st.f)) { for (const k of ['big', 't', 'rq', 'rp', 'fp', 'cold']) assert.equal(f[k], undefined, k); assert.ok(!('a' in f.g) && !('p' in f.an) && !f.p.includes(or)); }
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
  const itNames = { oven: 'Forno del pane', cellar: 'Cantina dei formaggi', loft: 'Fienile', stall: 'Stalla grande', saw: 'Segheria', hoist: 'Argano', bees: 'Alveari', mill: 'Canale d\'acqua', kettle: 'Paiolo di rame', wheel: 'Filatoio', chapel: 'Cappella', guests: 'Camera per ospiti', herbs: 'Orto delle erbe', fence: 'Staccionataio', school: 'Scuola', tower: 'Campanile', stand: 'Banco del mercato', dog: 'Cane pastore', press: 'Torchio', sty: 'Porcile', cart: 'Carretto', loom: 'Telaio', pond: 'Laghetto delle trote', shed: 'Capanno degli attrezzi', table: 'Tavolata', graft: 'Vivaio', well: 'Pozzo di pietra', dial: 'Meridiana', bridge: 'Passerella', sign: 'Insegna dell\'osteria' };
  const words = [{ w: 'wood', s: 'stone', o: 'coins', o1: 'coin', point: 'point' }, { w: 'legna', s: 'pietra', o: 'monete', o1: 'moneta', point: 'punt' }];
  for (const [l, book] of [en, it].entries()) {
    const lines = book.parts.flatMap(p => p[1]);
    for (const [k, { cost, pts }] of Object.entries(G.SHOPS)) {
      const name = l ? itNames[k] : T.SHOP[k][1], line = lines.find(x => x.startsWith(name + ' (')); assert.ok(line, name);
      assert.equal(line.match(/\(([^;]*);/)[1], Object.entries(cost).map(([g2, n]) => `${n} ${words[l][n === 1 && g2 === 'o' ? 'o1' : g2]}`).join(', '), name);
      assert.match(line, new RegExp(`; ${pts} ${words[l].point}`), name);
    }
    assert.ok(!/<[a-z]/i.test(JSON.stringify(book)), 'plain text');
    const asked = book.parts.find(p => /request|richieste/i.test(p[0]))[1].slice(1);
    assert.equal(asked.length, G.REQUESTS.length);
    G.REQUESTS.forEach(([need, pts, tip], q) => {
      assert.deepEqual(asked[q].split(':')[0].match(/\d+/g).map(Number), Object.values(need), asked[q]);
      assert.deepEqual([+asked[q].split(':')[1].match(/\d+/)[0], +(asked[q].split(',').at(-1).match(/\d+/) || [0])[0]], [pts, tip], asked[q]);
    });
    for (const n of G.FEAST.slice(2)) assert.ok(lines.some(x => new RegExp(`: ${n} (points|punti)`).test(x)), `feast ${n}`);
    for (const t of G.TALENTS) assert.ok(lines.some(x => x.startsWith((l ? { woodman: 'Boscaiolo', mason: 'Muratore', picker: 'Raccoglitore', herder: 'Mandriano', cheeser: 'Casaro', trader: 'Tuttofare', host: 'Buon ospite', sower: 'Seminatore', carter: 'Messaggero', mower: 'Falciatore', saver: 'Risparmiatore', cook: 'Cuoco' }[t] : T.TALENT[t][1]) + ':')), t);
  }
  const words2 = JSON.stringify(it); for (const w of ['Venditore ambulante', 'Raccolta delle mele', 'Festa del paese', 'Richieste', 'mele', 'maiali', 'frutteto', 'Lungofiume', 'Fattoria: Classica (predefinita) o Grande', 'Livelli misti', 'Feste', 'Senza legna']) assert.ok(words2.includes(w), w);
});

/* ---------- the grand farm ---------- */
const GPLOTS = [...PLOTS.slice(0, 11), pa, g, g, tr, ro];
const plots = (set = {}, base = GPLOTS) => base.map((v, i) => set[i] ?? v);
/** A grand farm; `t` is 'none' unless a talent is asked for, so nobody has to pick. */
const gfarm = (more = {}) => { const f = farm(more); return { ...f, g: { a: 0, ...f.g }, an: { p: 0, ...f.an }, p: more.p || [...GPLOTS], big: 1, t: more.t ?? 'none', rq: more.rq || 0, rp: more.rp || 0, fp: more.fp || 0, cold: more.cold || 0 }; };
function grig(n = 2, farms = [], more = {}) {
  const s = rig(n, [], {}, { big: 1 }), st = s.table.st; delete st.deal;
  st.f = Object.fromEntries(st.order.map((x, i) => [x, gfarm(farms[i])]));
  Object.assign(st, { doing: null, years: 4 }, more); st.left = more.left || Object.fromEntries(st.order.map(x => [x, st.f[x].ppl]));
  return s;
}
const rich = { f: 30, h: 30, w: 30 };

test('grand start: 16 plots, new goods, 4 requests, 6 workshops, 4 prizes, 3 talents each', () => {
  for (let n = 1; n <= 8; n++) for (const map of [0, 1]) {
    const s = table(n, { big: 1, map }); assert.ok(G.start(s)); const st = s.table.st;
    assert.equal(st.big, 1); assert.equal(st.years, 4); assert.deepEqual(st.doing, { a: 'talent', n: 1, k: 0 }); assert.equal(st.turn, st.order[0]);
    assert.equal(st.shop.length, 6); assert.equal(new Set(st.shop).size, 6); assert.equal(st.shop.length + st.deck.length, n > 5 ? 60 : 30);
    assert.equal(st.prizes.length, n > 1 ? 4 : 0); assert.equal(st.req.length, 4); assert.equal(st.rdeck.length, 16);
    assert.deepEqual([...st.req, ...st.rdeck].sort((a, b) => a - b), G.REQUESTS.map((_, q) => q));
    const dealt = st.order.flatMap(x => st.deal[x]); assert.equal(dealt.length, n * 3);
    for (const x of st.order) {
      const f = st.f[x]; assert.equal(new Set(st.deal[x]).size, 3); for (const t of st.deal[x]) assert.ok(G.TALENTS.includes(t));
      assert.deepEqual([f.big, f.t, f.g.a, f.an.p, f.rq, f.rp, f.fp, f.cold, f.p.length], [1, 0, 0, 0, 0, 0, 0, 0, 16]);
      assert.equal(f.p[11], pa); assert.deepEqual(f.p.slice(12).sort(), [g, g, tr, ro]); if (!map) assert.deepEqual(f.p, st.f[st.order[0]].p);
    }
    for (const t of G.TALENTS) assert.ok(dealt.filter(x => x === t).length <= Math.ceil(n * 3 / 12), 'dealt as evenly as it can be');
    wire(s);
  }
  const off = table(3, { big: 1, fair: 0 }); G.start(off); assert.deepEqual(off.table.st.prizes, []);
});
test('grand talents: picked in turn order before anything else; undo; skip takes the first', () => {
  const s = table(3, { big: 1 }); G.start(s); const order = [...s.table.st.order];
  for (const [i, x] of order.entries()) {
    const st = s.table.st; assert.equal(st.turn, x); assert.equal(st.doing.a, 'talent'); assert.equal(G.place(s, 'work'), null); assert.equal(G.canStop(st), false); assert.equal(G.stop(s), null);
    assert.equal(G.step(s, G.TALENTS.find(t => !st.deal[x].includes(t))), null, 'not dealt');
    const before = structuredClone(st), pick = st.deal[x][i]; do_(s, pick); assert.equal(s.table.st.f[x].t, pick);
    assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); do_(s, pick); wire(s);
  }
  const st = s.table.st; assert.equal(st.doing, null); assert.equal(st.deal, undefined); assert.equal(st.turn, order[0]); assert.equal(st.r, 0); assert.deepEqual(news(s, 'talent').length, 3); go(s, 'work');
  const t = table(3, { big: 1 }); G.start(t); for (let i = 0; i < 3; i++) { const x = t.table.st.turn, first = t.table.st.deal[x][0]; assert.ok(G.skip(t)); assert.equal(t.table.st.f[x].t, first); }
  assert.equal(t.table.st.doing, null); assert.equal(t.table.st.turn, t.table.st.order[0]);
});
test('grand places: open seasons and room for 1 to 8 players', () => {
  const seasons = { pedlar: [0, 1], apples: [2], feast: [2], deliver: [0, 1, 2] }, rest = [2, 2, 2, 3, 3, 4, 5, 5], half = [1, 1, 2, 2, 3, 3, 4, 4];
  assert.deepEqual(G.places({ big: 1 }).sort(), [...OLD_PLACES, ...NEW_PLACES].sort());
  for (let r = 0; r < 15; r++) for (const a of NEW_PLACES) assert.equal(G.open({ r, big: 1 }, a), seasons[a].includes(r % 3), a + r);
  for (let n = 1; n <= 8; n++) for (const a of NEW_PLACES) assert.equal(G.slots({ order: Array(n).fill('x') }, a), a === 'feast' ? half[n - 1] : rest[n - 1], a + n);
});
test('the pedlar: up to 4 goods, 1 coin each, only those', () => {
  const s = grig(2, [{ g: { o: 9 } }, { g: { o: 2 } }]);
  go(s, 'pedlar'); assert.equal(G.canStop(s.table.st), false); for (const v of ['r', 'm', 'c', 'o']) assert.equal(G.step(s, v), null, v);
  for (const v of ['w', 's', 'f', 'h']) do_(s, v); assert.equal(s.table.st.doing, null, '4 is the most'); assert.deepEqual([F(s).g.o, F(s).g.w, F(s).g.s, F(s).g.f, F(s).g.h], [5, 1, 1, 1, 1]);
  go(s, 'pedlar'); do_(s, 'a'); assert.ok(G.canStop(s.table.st)); do_(s, 'a'); assert.equal(s.table.st.doing, null, 'no coins left'); assert.equal(F(s, 1).g.a, 2);
  no(grig(2), 'pedlar', 'nocoins'); no(grig(2, [{ g: { o: 1 } }], { r: 2 }), 'pedlar', 'closed');
  const t = grig(2, [{ g: { o: 3 } }]); go(t, 'pedlar'); do_(t, 'w'); assert.ok(G.stop(t)); assert.equal(F(t).g.o, 2); assert.equal(t.table.st.turn, id(1));
});
test('apple picking: every orchard, beside a meadow, 2 more for the first; orchards shape the land', () => {
  const p = plots({ 4: or, 5: me, 8: or, 12: me, 14: or });
  const f = gfarm({ p }); assert.deepEqual([4, 8, 14].map(i => G.applesOf(f, i)), [3, 3, 2]); assert.equal(G.applesAll(f), 8);
  assert.equal(G.applesOf(gfarm({ p: plots({ 4: or, 9: me }) }), 4), 2, 'diagonal is not beside'); assert.equal(G.applesOf(gfarm({ p: plots({ 7: or, 8: me }) }), 7), 2, 'no wrapping');
  const s = grig(3, [{ p }, { p }], { r: 2 }); go(s, 'apples'); assert.equal(F(s).g.a, 10); go(s, 'apples'); assert.equal(F(s, 1).g.a, 8); assert.equal(F(s).p[4], or, 'the orchard stays');
  no(grig(2, [], { r: 2 }), 'apples', 'noorchard'); no(grig(2, [{ p }]), 'apples', 'closed');
  const rich_ = gfarm({ g: { w: 9, o: 9 } });
  assert.deepEqual(G.shapes(rich_, 0), [me, pa], 'nothing new up high'); assert.deepEqual(G.shapes(rich_, 4), [fi, me, pa, or]); assert.deepEqual(G.shapes(rich_, 12), [fi, me, or], 'no pasture by the river');
  assert.ok(!G.shapes(gfarm(), 12).includes(or), 'an orchard costs a coin'); assert.ok(!G.shapes(farm({ g: { w: 9, o: 9 } }), 4).includes(or), 'none in the classic game');
  const l = grig(2, [{ g: { o: 1 } }]); go(l, 'land'); do_(l, 14, or); assert.deepEqual([F(l).g.o, F(l).g.w, F(l).p[14]], [0, 1, or]); assert.equal(G.step(l, 12, or), null, 'no coin left'); do_(l, 15, me); assert.equal(F(l).g.s, 1);
});
test('riverside rye is 4, plus the pasture above and the water channel', () => {
  const p = plots({ 12: so, 14: so, 15: so });
  assert.deepEqual([12, 14, 15].map(i => G.ryeOf(gfarm({ p }), i)), [4, 4, 5]); assert.equal(G.ryeOf(gfarm({ p, b: ['mill'] }), 12), 5);
  const s = grig(2, [{ p, g: rich }], { r: 2 }); endSeason(s); assert.equal(F(s).g.r, 13); assert.equal(F(s).p.filter(v => v === fi).length, 3);
});
test('each of the 20 requests: exactly its goods, its points and coins', () => {
  assert.equal(G.REQUESTS.length, 20);
  G.REQUESTS.forEach(([need, pts, tip], q) => {
    const s = grig(2, [{ g: { ...need } }], { req: [q], rdeck: [] }); go(s, 'deliver'); do_(s, q);
    const f = F(s); assert.deepEqual([f.rq, f.rp, f.g.o], [1, pts, tip], `request ${q}`); for (const k of Object.keys(need)) assert.equal(f.g[k], k === 'o' ? tip : 0, k);
    assert.deepEqual(s.table.st.req, []); assert.equal(s.table.st.doing, null); assert.deepEqual(news(s, 'bring'), [[id(0), q, pts, tip]]);
    for (const k of Object.keys(need)) assert.deepEqual(G.canBring({ req: [q] }, gfarm({ g: { ...need, [k]: need[k] - 1 } })), [], `${q} short of ${k}`);
  });
});
test('requests: 2 for the first, 1 for the others, a new one shows until the pile is empty', () => {
  const s = grig(3, [{ g: { w: 12, s: 9 } }, { g: { w: 12 } }], { req: [8, 10, 9, 0], rdeck: [11] });
  go(s, 'deliver'); assert.equal(G.canStop(s.table.st), false); assert.equal(G.step(s, 0), null, 'no cheese'); assert.equal(G.step(s, 11), null, 'not on show');
  do_(s, 8); assert.deepEqual(s.table.st.req, [10, 9, 0, 11]); assert.ok(G.canStop(s.table.st)); do_(s, 10); assert.equal(s.table.st.doing, null, 'two'); assert.deepEqual(s.table.st.req, [9, 0, 11]); assert.equal(s.table.st.turn, id(1));
  go(s, 'deliver'); do_(s, 9); assert.equal(s.table.st.doing, null, 'the second brings one'); assert.deepEqual(s.table.st.req, [0, 11]);
  no(grig(2, [{ g: { w: 9 } }], { req: [], rdeck: [] }), 'deliver', 'norequest'); no(grig(2), 'deliver', 'norequest');
  const t = grig(2, [{ g: { w: 4 } }], { req: [8, 9], rdeck: [] }); go(t, 'deliver'); do_(t, 8); assert.equal(t.table.st.doing, null, 'nothing else can be filled');
});
test('feast: different foods only, never only one, 2 to 5 for points, long table and cook', () => {
  const all = { f: 2, a: 2, r: 2, m: 2, c: 2 };
  for (const [b, t, extra_] of [[[], 'none', 0], [['table'], 'none', 2], [[], 'cook', 2], [['table'], 'cook', 4]]) for (let n = 2; n <= 5; n++) {
    const s = grig(2, [{ g: { ...all }, b, t }], { r: 2 }); go(s, 'feast');
    G.FOODS.slice(0, n).forEach((k, i) => {
      assert.equal(G.canStop(s.table.st), i > 1, 'no stop at one food'); do_(s, k); if (i < 4) assert.equal(G.step(s, k), null, 'one of each');
      assert.equal(G.step(s, 'w'), null);
    });
    if (n < 5) assert.ok(G.stop(s)); assert.equal(s.table.st.doing, null);
    assert.equal(F(s).fp, [0, 0, 2, 4, 7, 10][n] + extra_, `${n} foods ${t} ${b}`);
    for (const [i, k] of G.FOODS.entries()) assert.equal(F(s).g[k], i < n ? 1 : 2);
  }
  assert.deepEqual(G.FOODS, ['f', 'a', 'r', 'm', 'c']);
  no(grig(2, [{ g: { f: 9 } }], { r: 2 }), 'feast', 'nofeast'); no(grig(2, [{ g: all }]), 'feast', 'closed');
  const k = grig(2, [{ g: all }], { r: 2 }); go(k, 'feast'); do_(k, 'f'); assert.equal(G.stop(k), null); assert.ok(G.skip(k)); assert.equal(F(k).fp, 0);
});
test('each of the 12 talents', () => {
  const t = (name, more = {}, rest = {}) => grig(2, [{ ...more, t: name }], rest);
  assert.deepEqual([...G.TALENTS].sort(), 'woodman mason picker herder cheeser trader host sower carter mower saver cook'.split(' ').sort()); assert.deepEqual(Object.keys(T.TALENT).sort(), [...G.TALENTS].sort());
  let s = t('woodman'); go(s, 'woods'); assert.equal(F(s).g.w, 5);
  s = t('mason', { g: { w: 1, s: 1 } }); go(s, 'rooms'); assert.deepEqual([F(s).beds, F(s).g.w, F(s).g.s], [3, 0, 0]);
  s = t('picker'); go(s, 'forage'); assert.equal(F(s).g.f, 5); s = t('picker', { p: plots({ 4: or }) }, { r: 2 }); go(s, 'apples'); assert.equal(F(s).g.a, 5);
  assert.equal(G.room(gfarm({ t: 'herder' })), 4);
  s = t('cheeser', { g: { m: 2 } }, { r: 1 }); go(s, 'dairy'); assert.equal(F(s).g.c, 3);
  s = t('trader'); go(s, 'work'); assert.equal(F(s).g.o, 3);
  s = t('host', { beds: 3 }); go(s, 'welcome'); assert.deepEqual([F(s).ppl, F(s).g.o], [3, 0]);
  s = t('sower', { p: plots({ 4: fi, 5: fi, 12: fi }) }); go(s, 'sow'); assert.equal(F(s).g.r, 4, '1 for the first and 1 for each field');
  s = t('carter', { g: { c: 2 } }, { req: [0], rdeck: [] }); go(s, 'deliver'); do_(s, 0); assert.equal(F(s).g.o, 4);
  s = t('mower', { p: plots({ 4: me }) }, { r: 1 }); go(s, 'mow'); assert.equal(F(s).g.h, 2 + 2 + 2);
  s = t('saver', { g: rich }, { r: 2 }); endSeason(s); assert.equal(s.table.st.r, 3); assert.equal(F(s).g.o, 3 + 2, 'three and the day work'); const had = F(s).g.o, mine = s.table.st.turn === id(0) ? 2 : 0; endSeason(s); assert.equal(s.table.st.r, 4); assert.equal(F(s).g.o, had + mine, 'only in spring');
  s = t('cook', { g: { f: 1, a: 1 } }, { r: 2 }); go(s, 'feast'); do_(s, 'f'); do_(s, 'a'); assert.equal(F(s).fp, 4);
});
test('each of the 12 new workshops: its cost and what it does', () => {
  const costs = { press: [{ w: 2, s: 1 }, 1], sty: [{ w: 2 }, 1], cart: [{ w: 2, o: 1 }, 1], loom: [{ w: 2, s: 1 }, 1], pond: [{ s: 2 }, 1], shed: [{ w: 2, s: 1 }, 1], table: [{ w: 3 }, 1], graft: [{ w: 1, o: 1 }, 1], well: [{ s: 2 }, 1], dial: [{ w: 1, s: 2 }, 0], bridge: [{ w: 1, s: 3 }, 1], sign: [{ w: 1 }, 1] };
  assert.deepEqual(Object.keys(G.SHOPS).filter(b => G.SHOPS[b].big), NEW_SHOPS); assert.deepEqual(Object.keys(G.SHOPS).sort(), [...OLD_SHOPS, ...NEW_SHOPS].sort());
  for (const [b, [cost, pts]] of Object.entries(costs)) {
    assert.deepEqual([G.SHOPS[b].cost, G.SHOPS[b].pts], [cost, pts], b);
    const s = grig(2, [{ g: { ...cost } }], { shop: [b], deck: ['oven'] }); go(s, 'build'); do_(s, b);
    for (const k of Object.keys(cost)) { assert.equal(F(s).g[k], 0, b + k); assert.deepEqual(G.canBuy({ shop: [b] }, gfarm({ g: { ...cost, [k]: cost[k] - 1 } })), [], b); }
    assert.deepEqual(F(s).b, [b]); assert.deepEqual(s.table.st.shop, ['oven']);
  }
  const w = (b, more = {}, rest = {}) => grig(3, [{ ...more, b: [b] }, { ...more, b: [b] }], rest);
  let s = w('press', { p: plots({ 4: or, 5: or }), g: rich }, { r: 2 }); endSeason(s); assert.equal(F(s).g.o, 2 + 2, 'orchards and day work'); assert.deepEqual(news(s, 'press')[0], [id(0), 2]);
  assert.deepEqual(G.fodder(gfarm({ b: ['sty'], an: { g: 0, p: 3 } })), { used: 0, lost: { k: 0, g: 0, s: 0, p: 0 } }); assert.equal(G.needs(gfarm({ b: ['sty'], an: { p: 3 } })).hay, 1);
  const req = { req: [8, 9, 10, 11, 12], rdeck: [] };
  s = w('cart', { g: { w: 30, s: 30, m: 9 } }, req); go(s, 'deliver'); assert.equal(s.table.st.doing.n, 3); do_(s, 8); do_(s, 9); do_(s, 10); assert.equal(s.table.st.doing, null); go(s, 'deliver'); assert.equal(s.table.st.doing.n, 2);
  assert.equal(G.points(gfarm({ an: { g: 0, s: 3 }, b: ['loom'] })).animals, 9);
  s = w('pond'); endSeason(s); assert.equal(F(s).g.f, 2); assert.deepEqual(news(s, 'pond')[0], [id(0), 2]); endSeason(s); assert.equal(F(s).g.f, 2, 'spring only');
  s = w('shed'); go(s, 'land'); do_(s, 4, me); do_(s, 5, me); go(s, 'land'); assert.equal(s.table.st.doing.n, 2, 'the second one too');
  s = w('table', { g: { f: 1, a: 1 } }, { r: 2 }); go(s, 'feast'); do_(s, 'f'); do_(s, 'a'); assert.equal(F(s).fp, 4);
  assert.equal(G.applesOf(gfarm({ p: plots({ 4: or }), b: ['graft'] }), 4), 3);
  const two = { an: { g: 2, k: 1 } }; assert.equal(G.needs(gfarm(two)).hay, 4); assert.equal(G.needs(gfarm({ ...two, b: ['well'] })).hay, 2);
  assert.deepEqual(G.fodder(gfarm({ ...two, b: ['well'], g: { h: 2 } })), { used: 2, lost: { k: 0, g: 0, s: 0, p: 0 } }); assert.deepEqual(G.fodder(gfarm({ b: ['well'], g: { h: 5 } })), { used: 0, lost: { k: 0, g: 0, s: 0, p: 0 } });
  assert.equal(G.points(gfarm({ b: ['dial', 'oven'] })).workshops, 0 + 2 + 2); assert.equal(G.points(gfarm({ b: ['dial'] })).workshops, 1, 'counts itself');
  const river = plots({ 12: me, 13: fi, 14: or, 15: so });
  assert.equal(G.points(gfarm({ p: river, b: ['bridge'] })).workshops, 1 + 4); assert.equal(G.points(gfarm({ p: plots({ 12: me, 13: me, 14: me }), b: ['bridge'] })).workshops, 1);
  s = w('sign'); go(s, 'inn'); assert.equal(F(s).g.o, 3);
});
test('pigs: buying, selling, young, hay last', () => {
  const p = plots({ 4: pa, 5: pa, 6: pa }); // room 8
  const born = (an, more = {}) => G.young(gfarm({ p, an, ...more }));
  assert.deepEqual(born({ g: 0, p: 1 }), { k: 0, g: 0, s: 0, p: 0 }); assert.deepEqual(born({ g: 0, p: 2 }), { k: 0, g: 0, s: 0, p: 2 }); assert.deepEqual(born({ g: 0, p: 3 }), { k: 0, g: 0, s: 0, p: 3 });
  assert.deepEqual(born({ g: 0, p: 5 }), { k: 0, g: 0, s: 0, p: 3 }, 'only with room'); assert.deepEqual(born({ g: 2, p: 4 }), { k: 0, g: 1, s: 0, p: 1 }, 'goats before pigs');
  assert.deepEqual(born({ g: 0, p: 2 }, { b: ['dog'] }), { k: 0, g: 0, s: 0, p: 3 });
  assert.deepEqual(G.fodder(gfarm({ g: { h: 4 }, an: { g: 1, s: 1, k: 1, p: 2 } })), { used: 4, lost: { k: 0, g: 0, s: 0, p: 2 } });
  assert.equal(G.needs(gfarm({ an: { g: 0, p: 3 } })).hay, 3); assert.equal(G.milkAll(gfarm({ an: { g: 0, p: 3 } })), 0);
  const s = grig(2, [{ g: { o: 6 }, p }]); go(s, 'stock'); do_(s, 'p'); do_(s, 'p'); assert.deepEqual([F(s).an.p, F(s).g.o], [2, 0]);
  const t = grig(2, [{ an: { p: 1 }, g: { a: 2 } }], { r: 2 }); go(t, 'fair'); do_(t, 'p'); do_(t, 'a'); assert.deepEqual([F(t).g.o, F(t).g.a, F(t).an.p], [4, 1, 0]);
  const y = grig(2, [{ an: { g: 0, p: 2 }, p, g: rich }], { r: 2 }); endSeason(y); assert.equal(F(y).an.p, 4); assert.deepEqual(news(y, 'young'), [[id(0), 0, 0, 0, 2]]);
  assert.equal(G.canStock(farm({ g: { o: 9 } })).includes('p'), false);
});
test('winter on the grand farm: apples in the meal, firewood', () => {
  assert.deepEqual(G.meal(gfarm({ g: { m: 1, f: 1, a: 1, r: 9, c: 9, o: 9 } })), { eat: { m: 1, f: 1, a: 1, r: 1 }, miss: 0 });
  assert.deepEqual(G.meal(gfarm({ g: { a: 9, r: 9 } })), { eat: { a: 4 }, miss: 0 });
  for (const [ppl, wood] of [[2, 1], [3, 2], [4, 2], [5, 3], [6, 3], [7, 4]]) assert.equal(G.needs(gfarm({ ppl })).wood, wood);
  assert.equal(G.needs(farm({ ppl: 5 })).wood, 0);
  const s = grig(3, [{ g: { f: 9, h: 9, w: 3 }, ppl: 5, beds: 5 }, { g: { f: 9, h: 9, w: 1 }, ppl: 5, beds: 5 }, { g: { f: 9, h: 9 } }], { r: 2, years: 1 }); s.table.st.turn = id(2); winter(s);
  assert.deepEqual([0, 1, 2].map(i => [F(s, i).g.w, F(s, i).cold]), [[0, 0], [0, 2], [0, 1]]);
  assert.equal(s.table.st.sum[id(1)].cold, -2); assert.deepEqual(news(s, 'winter')[1].slice(-2), [1, 2]); wire(s);
});
test('seven people, seven beds', () => {
  const s = grig(2, [{ g: { w: 9, s: 9, o: 9 }, ppl: 6, beds: 6 }]); go(s, 'rooms'); assert.equal(F(s).beds, 7); go(s, 'work'); go(s, 'welcome'); assert.equal(F(s).ppl, 7);
  no(grig(2, [{ g: { w: 9, s: 9 }, beds: 7 }]), 'rooms', 'maxrooms'); no(grig(2, [{ g: { o: 9 }, ppl: 7, beds: 7 }]), 'welcome', 'maxppl');
  assert.equal(G.maxPeople(gfarm()), 7); assert.equal(G.maxPeople(farm()), 5);
});
test('the new lines of the score', () => {
  const p = plots({ 0: me, 1: me, 2: me, 3: me, 4: fi, 5: so, 6: me, 7: pa, 8: fi, 9: so, 10: fi, 11: pa, 12: fi, 13: me, 14: or, 15: or });
  const pt = G.points(gfarm({ p, an: { g: 0, p: 3 }, rp: 8, fp: 11, cold: 2 }));
  assert.deepEqual([pt.mixed, pt.rows, pt.requests, pt.feasts, pt.cold, pt.animals, pt.plots], [6, 8, 8, 11, -2, 6, 16]);
  assert.equal(G.points(gfarm({ p: plots({ 4: fi, 5: so, 6: me, 7: me }) })).mixed, 0, 'sown and empty field are one use');
  assert.equal(G.points(gfarm({ p: plots({ 4: fi, 5: me, 6: or, 7: tr }) })).mixed, 0, 'not with a wild plot');
  assert.deepEqual(Object.keys(T.LINES).filter(k => !['prizes', 'total'].includes(k)).sort(), Object.keys(pt).sort());
  const old = G.points(farm()); for (const k of ['mixed', 'requests', 'feasts', 'cold']) assert.ok(!(k in old), k);
});
test('grand lengths: one year more than chosen', () => {
  for (const years of [2, 3, 4]) {
    const s = table(2, { years, big: 1 }); G.start(s); let k = 0; while (s.table.st.ph === 'play') { assert.ok(G.auto(s)); assert.ok(++k < 2500); }
    assert.equal(s.table.st.years, years + 1); assert.equal(s.table.st.r, (years + 1) * 3 - 1); wire(s);
  }
});
test('a classic table saved before the grand farm still plays to the end', () => {
  const s = table(4); G.start(s); const st = s.table.st; delete st.big; for (const f of Object.values(st.f)) { delete f.big; delete f.t; delete f.g.a; delete f.an.p; }
  s.table.opts = { years: 3, map: 0, fair: 1 }; let k = 0; while (s.table.st.ph === 'play') { assert.ok(G.auto(s)); sound(s); assert.ok(++k < 1500); }
  for (const t of Object.values(s.table.st.sum)) assert.ok(Number.isFinite(t.total));
});
function grandSound(s) {
  const st = s.table.st;
  for (const f of Object.values(st.f)) {
    for (const k of G.goods(f)) assert.ok(Number.isInteger(f.g[k]) && f.g[k] >= 0, `${k} ${f.g[k]}`);
    for (const k of G.kinds(f)) assert.ok(Number.isInteger(f.an[k]) && f.an[k] >= 0, k);
    assert.ok(G.herd(f) <= G.room(f), 'no more animals than room'); assert.ok(f.ppl >= 2 && f.ppl <= f.beds && f.beds <= 7); assert.ok(f.hun >= 0 && f.cold >= 0 && f.rp >= 0 && f.fp >= 0);
    assert.equal(new Set(f.b).size, f.b.length, 'no workshop twice'); assert.equal(f.p.length, 16);
    for (let i = 0; i < 4; i++) assert.ok(![fi, so, or].includes(f.p[i]), 'no field or orchard up high'); for (let i = 12; i < 16; i++) assert.notEqual(f.p[i], pa);
  }
  assert.equal(new Set(st.shop).size, st.shop.length); assert.ok(st.shop.length <= 6); assert.ok(st.req.length <= 4); assert.equal(new Set([...st.req, ...st.rdeck]).size, st.req.length + st.rdeck.length);
  for (const [a, l] of Object.entries(st.at)) assert.ok(l.length <= G.slots(st, a), a);
}
test('15 whole grand games with auto: sound, small, undoable; 8 players long fit', () => {
  let biggest = 0; const built = new Set(), went = new Set();
  for (let k = 0; k < 15; k++) {
    const n = k < 13 ? 1 + k % 8 : 8, years = k < 13 ? 2 + k % 3 : 4, s = table(n, { big: 1, years, map: k % 2, fair: k % 5 ? 1 : 0 }); assert.ok(G.start(s)); let m = 0;
    while (s.table.st.ph === 'play') {
      const before = structuredClone(s.table.st), bias = { build: 1 + k % 3, fair: 2, dairy: 2, alp: 3, mow: 2, sow: 2, apples: 3, feast: 2, deliver: 2 };
      assert.ok(G.auto(s, bias), 'auto moves'); assert.ok(++m < 4000); grandSound(s); if (m % 5 === 0 || s.table.st.ph === 'over') biggest = Math.max(biggest, JSON.stringify(s.table).length);
      if (m % 61 === 0) { assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); wire(s); }
    }
    wire(s); for (const f of Object.values(s.table.st.f)) for (const b of f.b) built.add(b); for (const e of news(s, 'go')) went.add(e[1]);
  }
  assert.ok(biggest < 60000, `table of ${biggest} bytes`); console.log(`biggest grand table ${biggest} bytes, ${built.size} workshops built, ${went.size} places used`);
});
