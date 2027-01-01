import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/ripalta/game.js'), D = await import('../../docs/ripalta/cards.js'), { seal, open: unseal } = await import('../../docs/table/common.js');
const { VINES, OLD, WINES, BUILDINGS, WEATHER, ROUTES, ORDERS, GUESTS, PLACES } = D;

const AB = 'abcdefghijklmnopqrstuvwxyz234567';
const id = i => 'player' + AB[i >> 5] + AB[i & 31];
const person = i => ({ id: id(i), rev: 1, dev: 'd' + i, name: 'P' + i, at: 1000 + i, left: 0, look: null, put: null });
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) s.players[id(i)] = person(i);
  s.me = id(0); C.claim(s); return s;
}
const ST = s => s.table.st;
const P = (s, i = 0) => ST(s).p[id(i)];
const guest = name => { const k = GUESTS.findIndex(g => g.name === name); assert.ok(k >= 0, name); return k; };
const vine = name => VINES.findIndex(v => v.name === name);
const order = name => { const k = ORDERS.findIndex(o => o.name === name); assert.ok(k >= 0, name); return k; };
const V = (...v) => ({ v: v.map(([row, plot]) => ({ row, plot })) });
const next = s => { ST(s).turn = id(0); ST(s).at = {}; };
const W = (t, q, more = {}) => ({ t, q, age: 0, seen: 0, ...more });
const WHITE = vine('Salmastra'), RED = vine('Scoglina');
const crate = (v, q) => ({ v, q });
const setG = (s, i, list) => { P(s, i).g = seal(s, list); P(s, i).gn = list.length; };
const hand = (s, i = 0) => G.guests(s, id(i));
/** A started game with everything set by hand: seats in order, player 0 to move, rich, no cousins. */
function rig(season = 0, n = 3, opts = {}) {
  const s = table(n, opts); assert.ok(G.start(s)); const st = ST(s);
  st.order = [...st.ids].sort(); st.turn = id(0); st.season = season; st.passed = []; st.at = {}; st.cousins = ''; st.sky = season ? 0 : -1;
  for (let i = 0; i < n; i++) Object.assign(P(s, i), { c: 20, r: 0, h: G.HANDS, H: G.HANDS });
  return s;
}
const snapJSON = s => JSON.stringify(s.table);
function ok(s, k, a) { assert.equal(G.why(s, k, a), '', `${k} ${JSON.stringify(a)}`); assert.ok(G.play(s, k, a), `${k} ${JSON.stringify(a)}`); return s; }
function no(s, k, a, re) {
  const before = snapJSON(s), msg = G.why(s, k, a);
  assert.match(msg, re || /./, `${k} ${JSON.stringify(a)} should be refused`);
  assert.equal(G.play(s, k, a), null); assert.equal(snapJSON(s), before, 'unchanged after a refusal');
}
/** What a move changed for player 0. */
function delta(s, k, a) { const { c, r, h } = P(s); ok(s, k, a); return { c: P(s).c - c, r: P(s).r - r, h: h - P(s).h }; }
function endSeason(s) { const { y, season } = ST(s); while (G.playing(ST(s)) && ST(s).y === y && ST(s).season === season) assert.ok(G.pass(s)); }
const inn = (s, name, a = {}) => { setG(s, 0, [guest(name)]); return [s, 'inn', { g: guest(name), a }]; };

/* ---------- data ---------- */
test('data: orders can be filled, counts, names and texts, acts', () => {
  assert.equal(VINES.length, 14); assert.deepEqual(OLD.map(i => VINES[i].n), [0, 0]);
  assert.equal(VINES.reduce((a, v) => a + v.n, 0), 48); assert.equal(ORDERS.length, 36); assert.equal(GUESTS.length, 24);
  assert.equal(Object.keys(PLACES).length, 16); assert.equal(Object.keys(BUILDINGS).length, 10); assert.equal(WEATHER.length, 10);
  const press = { b: ['press'] };
  for (const [k, o] of ORDERS.entries()) {
    const wines = o.want.map(([t, q]) => { const type = t === '*' ? 'r' : t, from = WINES[type].from, v = VINES.findIndex(x => from === '*' || x.c === from);
      const best = G.blend(press, Array.from({ length: WINES[type].max }, () => ({ v, q: G.GRAPE })), 1); assert.ok(best >= q, o.name); return W(type, best); });
    assert.ok(G.fit(k, wines), o.name); assert.ok(D.MARKETS[o.m], o.name); assert.ok(o.want.length <= G.CELLAR);
  }
  for (const m of Object.keys(D.MARKETS)) assert.ok(ORDERS.some(o => o.m === m));
  for (const x of [...Object.values(PLACES), ...GUESTS, ...Object.values(BUILDINGS)]) { assert.ok(x.name && x.text && x.icon, JSON.stringify(x)); }
  assert.equal(new Set(GUESTS.map(g => g.name)).size, GUESTS.length);
  for (const g of GUESTS) { assert.ok(g.s.length); if (g.act) assert.ok(PLACES[g.act], g.act); if (g.ask) assert.ok(['sky', 'wine'].includes(g.ask)); }
});

/* ---------- invariants ---------- */
const sorted = a => [...a].sort((x, y) => x - y);
function check(s) {
  const st = ST(s), n = st.ids.length, k = G.packs(n), each = st.ids.map(i => st.p[i]);
  const all = (d, mine) => sorted([...(unseal(s, st.deck[d]) || []), ...st.out[d], ...(st.row[d] || []), ...mine]);
  const want = cards => sorted(Array.from({ length: k }, () => cards).flat());
  assert.deepEqual(all('v', each.flatMap(p => p.vines.filter(v => v >= 0 && !OLD.includes(v)))), want(VINES.flatMap((v, i) => Array(v.n).fill(i))), 'vines');
  assert.deepEqual(all('o', each.flatMap(p => p.orders)), want([...ORDERS.keys()]), 'orders');
  assert.deepEqual(all('g', st.ids.flatMap(i => G.guests(s, i))), want([...GUESTS.keys()]), 'guests');
  for (const i of st.ids) {
    const p = st.p[i];
    for (const x of [p.c, p.r, p.h, p.H, p.H2]) assert.ok(Number.isInteger(x) && x >= 0, 'numbers');
    assert.ok(p.H + p.H2 <= G.MAXHANDS); assert.equal(p.gn, G.guests(s, i).length); assert.ok(p.gn <= G.MAXGUESTS); assert.ok(p.orders.length <= G.MAXORDERS);
    assert.ok(p.wines.length <= G.room(p)); assert.equal(p.vines.length, 9); assert.ok(p.vines.every(v => v === -1 || VINES[v]));
    for (const w of p.wines) { assert.ok(typeof w.t === 'string' && Object.hasOwn(WINES, w.t), 'wine type'); assert.ok(Number.isInteger(w.q) && w.q >= 1 && w.q <= G.MAXQ); }
    for (const c of p.crates) assert.ok(VINES[c.v] && c.q >= 1 && c.q <= G.GRAPE);
    assert.ok(p.b.every(b => typeof b === 'string' && Object.hasOwn(BUILDINGS, b)), 'buildings'); assert.equal(new Set(p.b).size, p.b.length);
    assert.ok(p.care.every(v => v >= 0 && v <= G.MAXCARE));
  }
}
const wire = s => { const d = C.clean(JSON.parse(JSON.stringify(s.table)), G.OPTS); assert.deepEqual(d.st, JSON.parse(JSON.stringify(ST(s)))); assert.deepEqual(d, JSON.parse(JSON.stringify(s.table))); };

/* ---------- start ---------- */
for (const n of [1, 2, 6, 7, 20]) test(`start for ${n}`, () => {
  const s = table(n); assert.ok(G.start(s)); const st = ST(s);
  assert.equal(G.start(s), null);
  assert.equal(G.packs(n), Math.ceil(n / 6)); assert.equal(st.row.v.length, G.rowSize(n)); assert.equal(st.row.o.length, G.rowSize(n));
  assert.equal(G.rowSize(n), Math.min(8, 3 + Math.ceil(n / 2)));
  st.ids.forEach((i, at) => { const p = st.p[i]; assert.equal(p.orders.length, 1); assert.equal(ORDERS[p.orders[0]].l, 1); assert.equal(G.guests(s, i).length, 2);
    assert.deepEqual(p.vines, [...OLD, -1, -1, -1, -1, -1, -1, -1]); assert.equal(p.h, G.HANDS); assert.equal(p.c, 6 + Math.min(at, 2)); });
  for (const k of Object.keys(PLACES)) { const one = n <= 2 ? 1 : Math.ceil(n / 2); assert.equal(G.places(k, n), PLACES[k].free ? Infinity : one + (PLACES[k].wide ? 1 : 0), k); }
  assert.equal(new Set(st.fc).size, 2); assert.equal(st.sky, -1); assert.equal(st.season, 0); assert.equal(st.years, 6);
  assert.equal(!!st.cousins, n === 1); check(s); wire(s);
});
test('start: only the leader, somebody there', () => {
  const s = table(2); s.me = id(1) === C.leader(s) ? id(0) : id(1); assert.equal(G.start(s), null);
});

/* ---------- turn order ---------- */
test('passing: the first gets a coin and starts the next season', () => {
  const s = rig(0); ok(s, 'jobs'); assert.equal(ST(s).turn, id(1));
  assert.ok(G.pass(s)); assert.equal(P(s, 1).c, 21);
  assert.ok(G.pass(s)); assert.equal(P(s, 2).c, 20); assert.equal(ST(s).turn, id(0)); ok(s, 'jobs'); assert.equal(ST(s).turn, id(0), 'passed players are skipped');
  assert.ok(G.pass(s)); assert.equal(P(s, 0).c, 24);
  assert.equal(ST(s).season, 1); assert.equal(ST(s).turn, id(1)); assert.deepEqual(ST(s).order, [id(1), id(2), id(0)]); assert.deepEqual(ST(s).at, {}); assert.deepEqual(ST(s).passed, []);
});
test('alone, passing gives no coin', () => { const s = rig(0, 1); assert.ok(G.pass(s)); assert.equal(P(s).c, 20); assert.equal(ST(s).season, 1); });
test('a player without hands is skipped', () => {
  const s = rig(0); P(s, 1).h = 0; ok(s, 'jobs'); assert.equal(ST(s).turn, id(2));
});
test('a player without hands does not count as the first to pass', () => {
  const s = rig(0); P(s, 1).h = 0; ok(s, 'jobs'); assert.equal(ST(s).turn, id(2));
  assert.ok(G.pass(s)); assert.equal(P(s, 2).c, 21, 'first to pass gets 1 coin');
  endSeason(s); assert.equal(ST(s).turn, id(2), 'first to pass starts the next season');
});
test('full places cost 2 hands, wide places have one more, odd jobs never full', () => {
  const s = rig(0); assert.equal(G.places('plant', 3), 2);
  assert.equal(delta(s, 'hire').h, 1); assert.equal(delta(s, 'hire').h, 0); // player 1 moved
  ST(s).turn = id(0); assert.equal(G.cost(ST(s), 'hire'), 2); assert.equal(delta(s, 'hire').h, 2); assert.equal(ST(s).at.hire.length, 4);
  ST(s).turn = id(0); P(s).h = 1; no(s, 'hire', {}, /full/); assert.match(G.shut(s, 'hire'), /full/);
  ST(s).at.jobs = Array(40).fill(id(1)); assert.equal(G.cost(ST(s), 'jobs'), 1);
  const w = rig(3); ST(w).at.deliver = [id(1), id(2)]; assert.equal(G.cost(ST(w), 'deliver'), 1); ST(w).at.deliver.push(id(1)); assert.equal(G.cost(ST(w), 'deliver'), 2);
});
test('alone: the cousins fill one place', () => {
  const s = rig(0, 1); ST(s).cousins = 'hire'; assert.equal(delta(s, 'hire').h, 2); assert.equal(delta(s, 'jobs').h, 1);
  const w = rig(2, 1); ST(w).cousins = 'feast'; assert.equal(G.cost(ST(w), 'feast'), 2); assert.equal(G.cost(ST(w), 'market'), 1);
  for (let k = 0; k < 20; k++) { const t = table(1); G.start(t); const c = ST(t).cousins; assert.ok(PLACES[c].s.includes(0) && c !== 'jobs' && c !== 'inn', c); }
});
test('closed places and moving out of turn', () => {
  const s = rig(0); for (const k of Object.keys(PLACES).filter(k => !PLACES[k].s.includes(0))) no(s, k, {}, /closed/);
  s.me = id(1); const before = snapJSON(s);
  if (!C.isLeader(s)) { assert.equal(G.play(s, 'jobs'), null); assert.equal(G.pass(s), null); assert.equal(G.auto(s), null); assert.equal(G.why(s, 'jobs'), 'It is not your turn'); assert.equal(snapJSON(s), before); }
  ST(s).turn = id(1); s.table.host = id(0); assert.ok(G.play(s, 'jobs'), 'own turn');
  s.me = id(0); assert.equal(ST(s).turn, id(2)); assert.ok(G.play(s, 'jobs'), 'leader for somebody');
});

/* ---------- the places ---------- */
test('nursery: up to 2 vines, one price', () => {
  const s = rig(0), a = vine('Albadoro'), b = vine('Ventola'), price = VINES[a].price + VINES[b].price; ST(s).row.v.splice(0, 3, a, b, WHITE);
  no(s, 'plant', {}, /Choose/); no(s, 'plant', { v: [] }, /Choose/); no(s, 'plant', V([0, 0], [1, 1], [2, 2]), /Too many/); no(s, 'plant', V([0, 0], [0, 1]), /Too many/);
  no(s, 'plant', V([99, 2]), /Choose/); no(s, 'plant', { v: [null] }, /Choose/); no(s, 'plant', V([0, 9]), /plot/); no(s, 'plant', V([0, 2], [1, 2]), /each plot/); no(s, 'plant', V([0, 2], [1, 3]), /not open/);
  P(s).c = price - 1; no(s, 'plant', V([0, 2], [1, 0]), /coins/); P(s).c = 20;
  const rest = ST(s).row.v.slice(2);
  assert.equal(delta(s, 'plant', V([0, 2], [1, 0])).c, -price); assert.deepEqual([P(s).vines[2], P(s).vines[0]], [a, b]);
  assert.deepEqual(ST(s).row.v.slice(0, rest.length), rest); assert.equal(ST(s).row.v.length, G.rowSize(3));
  assert.deepEqual(ST(s).out.v, [], 'old vines are not discarded');
  next(s); ok(s, 'plant', V([0, 2])); assert.deepEqual(ST(s).out.v, [a]);
});
test('dry walls', () => {
  const s = rig(0); let d = delta(s, 'clear'); assert.deepEqual([d.c, d.r, P(s).open], [-G.CLEAR[1], 1, 1]);
  ST(s).turn = id(0); ST(s).at = {}; P(s).c = G.CLEAR[2] - 1; no(s, 'clear', {}, /coins/); P(s).c = 20;
  d = delta(s, 'clear'); assert.deepEqual([d.c, P(s).open], [-G.CLEAR[2], 2]);
  ST(s).turn = id(0); ST(s).at = {}; no(s, 'clear', {}, /All your terraces/);
});
test('hiring fair: a hand from next year', () => {
  const s = rig(0); const d = delta(s, 'hire'); assert.deepEqual([d.c, P(s).H2, P(s).H], [-G.HIRE, 1, G.HANDS]);
  ST(s).turn = id(0); ST(s).at = {}; P(s).c = G.HIRE - 1; no(s, 'hire', {}, /coins/);
  P(s).c = 20; P(s).H = G.MAXHANDS - 1; no(s, 'hire', {}, /8 hands|hands/);
  P(s).H = G.HANDS; ST(s).season = 3; ST(s).sky = 0; endSeason(s);
  assert.equal(ST(s).y, 2); assert.equal(P(s).H, G.HANDS + 1); assert.equal(P(s).h, G.HANDS + 1); assert.equal(P(s).H2, 0);
});
test('odd jobs and feast', () => {
  const s = rig(2); assert.equal(delta(s, 'jobs').c, 2);
  ST(s).turn = id(0); const d = delta(s, 'feast'); assert.deepEqual([d.c, d.r], [-3, 2]);
  ST(s).turn = id(0); ST(s).at = {}; P(s).c = 2; no(s, 'feast', {}, /coins/);
});
const planted = (s, i = 0) => { P(s, i).open = 2; P(s, i).vines = [WHITE, -1, -1, RED, -1, -1, WHITE, -1, -1]; };
test('vineyard: tend', () => {
  const s = rig(1); planted(s); no(s, 'tend', {}, /Choose/); no(s, 'tend', { tier: 3 }, /Choose/); no(s, 'tend', { tier: '0' }, /Choose/);
  ok(s, 'tend', { tier: 1 }); assert.deepEqual(P(s).care, [0, 1, 0]);
  ST(s).turn = id(0); ST(s).at = {}; P(s).care = [0, G.MAXCARE, 0]; no(s, 'tend', { tier: 1 }, /nothing/);
  P(s).vines = Array(9).fill(-1); no(s, 'tend', { tier: 0 }, /nothing/);
});
test('tasting', () => {
  const s = rig(1); P(s).wines = [W('r', 5)]; no(s, 'taste', { w: 1 }, /Choose/);
  const d = delta(s, 'taste', { w: 0 }); assert.deepEqual([d.c, d.r], [Math.ceil(5 / 2) + 1, 0]); assert.equal(P(s).wines.length, 1);
  ST(s).turn = id(0); ST(s).at = {}; no(s, 'taste', { w: 0 }, /already tasted/);
  ST(s).season = 3; endSeason(s); assert.equal(P(s).wines[0].seen, 0);
});
test('village square', () => {
  const s = rig(1); setG(s, 0, [1]); ok(s, 'square'); assert.equal(hand(s).length, 3);
  ST(s).turn = id(0); ST(s).at = {}; setG(s, 0, [0, 1, 2, 3, 4]); ok(s, 'square'); assert.equal(hand(s).length, G.MAXGUESTS);
  ST(s).turn = id(0); ST(s).at = {}; no(s, 'square', {}, /6 guests/);
});
test('harvest: 1 or 2 terraces', () => {
  const s = rig(2); planted(s); const q = i => G.ripe(ST(s), P(s), i).q, want = [{ v: WHITE, q: q(0) }, { v: RED, q: q(3) }];
  no(s, 'harvest', {}, /Choose/); no(s, 'harvest', { tiers: [] }, /Choose/); no(s, 'harvest', { tiers: [0, 1, 2] }, /Too many/); no(s, 'harvest', { tiers: [3] }, /nothing/);
  ok(s, 'harvest', { tiers: [0, 1] }); assert.deepEqual(P(s).crates, want); assert.deepEqual(P(s).cut, [1, 1, 0]);
  next(s); no(s, 'harvest', { tiers: [0] }, /nothing/); no(s, 'harvest', { tiers: [2, 1] }, /nothing/);
  ok(s, 'harvest', { tiers: [2] }); assert.equal(P(s).crates.length, 3); assert.deepEqual(P(s).cut, [1, 1, 1]);
  const t = rig(2); planted(t); P(t).vines[3] = -1; no(t, 'harvest', { tiers: [1] }, /nothing/);
});
test('winery', () => {
  const s = rig(2), f = wines => ({ wines });
  P(s).crates = [crate(RED, 4), crate(RED, 2), crate(WHITE, 3), crate(WHITE, 5), crate(RED, 1), crate(RED, 1)];
  no(s, 'ferment', {}, /Choose/); no(s, 'ferment', f([]), /Choose/); no(s, 'ferment', f([{ t: 'r', c: [0] }, { t: 'r', c: [1] }, { t: 'r', c: [4] }]), /Choose/);
  no(s, 'ferment', f([{ t: 'x', c: [0] }]), /Choose/); no(s, 'ferment', f([null]), /Choose/); no(s, 'ferment', f([{ t: 'r', c: [] }]), /Choose/);
  no(s, 'ferment', f([{ t: 'r', c: [0, 1, 4, 5] }]), /Too many/); no(s, 'ferment', f([{ t: 'r', c: [0, 0] }]), /Too many/); no(s, 'ferment', f([{ t: 'r', c: [9] }]), /Choose/);
  no(s, 'ferment', f([{ t: 'r', c: [2] }]), /color/); no(s, 'ferment', f([{ t: 'w', c: [0] }]), /color/);
  no(s, 'ferment', f([{ t: 'a', c: [2, 3] }]), /Clay jars/); no(s, 'ferment', f([{ t: 'p', c: [0, 2] }]), /Drying loft/);
  no(s, 'ferment', f([{ t: 'r', c: [0] }, { t: 'r', c: [0] }]), /one wine/);
  P(s).b = ['jars', 'loft']; no(s, 'ferment', f([{ t: 'a', c: [2] }]), /2 crates/); no(s, 'ferment', f([{ t: 'p', c: [0] }]), /2 crates/); no(s, 'ferment', f([{ t: 'a', c: [0, 1] }]), /color/);
  P(s).wines = [W('r', 1), W('r', 1)]; no(s, 'ferment', f([{ t: 'r', c: [0] }, { t: 'w', c: [2] }]), /cellar is full/);
  P(s).wines = [];
  ok(s, 'ferment', f([{ t: 'r', c: [0, 1] }, { t: 'w', c: [2] }]));
  assert.deepEqual(P(s).wines, [W('r', 5), W('w', 3)]); assert.deepEqual(P(s).crates, [crate(WHITE, 5), crate(RED, 1), crate(RED, 1)]);
  ST(s).turn = id(0); ST(s).at = {}; ok(s, 'ferment', f([{ t: 'p', c: [0, 1] }])); assert.deepEqual(P(s).wines[2], W('p', 6));
});
test('amber needs jars, white grapes', () => {
  const s = rig(2); P(s).b = ['jars']; P(s).crates = [crate(WHITE, 4), crate(WHITE, 4), crate(WHITE, 4)];
  ok(s, 'ferment', { wines: [{ t: 'a', c: [0, 1, 2] }] }); assert.deepEqual(P(s).wines, [W('a', 6)]); assert.deepEqual(P(s).crates, []);
});
test('grape market', () => {
  const s = rig(2); P(s).crates = [crate(RED, 5), crate(RED, 2), crate(WHITE, 3), crate(WHITE, 1)];
  no(s, 'market', {}, /Choose/); no(s, 'market', { c: [0, 1, 2, 3] }, /Too many/); no(s, 'market', { c: [0, 0] }, /Too many/); no(s, 'market', { c: [4] }, /Choose/);
  assert.equal(delta(s, 'market', { c: [0, 2, 1] }).c, 3 + 2 + 1); assert.deepEqual(P(s).crates, [crate(WHITE, 1)]);
});
test('pier', () => {
  const s = rig(3), a = order('Boat launch'), b = order('Fishermen’s tavern'), d = (o, w) => ({ o, w });
  P(s).orders = [a, b]; P(s).wines = [W('w', 5), W('r', 3), W('w', 2), W('r', 2)];
  no(s, 'deliver', {}, /Choose/); no(s, 'deliver', { d: [d(0, [0, 1]), d(1, [2]), d(1, [2])] }, /Too many/); no(s, 'deliver', { d: [d(5, [0])] }, /Choose/);
  no(s, 'deliver', { d: [d(0, [1, 0])] }, /do not fill/); no(s, 'deliver', { d: [d(0, [0, 3])] }, /do not fill/); no(s, 'deliver', { d: [d(0, [0])] }, /do not fill/);
  no(s, 'deliver', { d: [d(0, [0, 0])] }, /Too many/); no(s, 'deliver', { d: [d(1, [0, 2])] }, /Too many/); no(s, 'deliver', { d: [d(1, [9])] }, /Choose/);
  const out = ST(s).out.o.length, o = ORDERS[a], x = delta(s, 'deliver', { d: [d(0, [0, 1])] });
  assert.deepEqual([x.c, x.r], [o.c + 2, o.r]); assert.deepEqual(P(s).wines, [W('w', 2), W('r', 2)]); assert.deepEqual(P(s).orders, [b]);
  assert.deepEqual(P(s).done, [a]); assert.equal(ST(s).out.o[out], a);
});
test('pier: two orders for everybody', () => {
  const s = rig(3), a = order('Fishermen’s tavern'), b = order('Net menders'), two = { d: [{ o: 0, w: [0] }, { o: 1, w: [1] }] };
  P(s).orders = [a, b]; P(s).wines = [W('w', 2), W('r', 2)];
  no(s, 'deliver', { d: [{ o: 0, w: [0] }, { o: 0, w: [0] }] }, /Too many/); P(s).orders = [a, a]; no(s, 'deliver', { d: [{ o: 0, w: [0] }, { o: 1, w: [0] }] }, /one order/);
  P(s).orders = [a, b]; assert.ok(G.moves(s, 'deliver').some(m => m.d.length === 2));
  const d = delta(s, 'deliver', two); assert.deepEqual([d.c, d.r, P(s).orders, P(s).wines], [ORDERS[a].c + ORDERS[b].c, ORDERS[a].r + ORDERS[b].r, [], []]);
});
test('pier: extra coins at most 3', () => {
  const k = order('Fishermen’s tavern');
  assert.equal(G.extra(k, [W('w', 2)]), 0); assert.equal(G.extra(k, [W('w', 4)]), 2); assert.equal(G.extra(k, [W('w', 10)]), 3);
  const s = rig(3); P(s).orders = [k]; P(s).wines = [W('w', 10)]; assert.equal(delta(s, 'deliver', { d: [{ o: 0, w: [0] }] }).c, ORDERS[k].c + 3);
});
test('cellar work: a year of aging at once', () => {
  const s = rig(3); P(s).wines = [W('w', 2), W('r', 9), W('r', 10), W('w', 4, { age: 1 })];
  no(s, 'rack', {}, /Choose/); no(s, 'rack', { w: [0, 1, 2] }, /Too many/); no(s, 'rack', { w: [0, 0] }, /Too many/); no(s, 'rack', { w: [2] }, /cannot age/); no(s, 'rack', { w: [3] }, /cannot age/); no(s, 'rack', { w: [4] }, /Choose/);
  ok(s, 'rack', { w: [0, 1] }); assert.deepEqual(P(s).wines.slice(0, 2), [W('w', 3, { age: 1 }), W('r', 10, { age: 1 })]);
  next(s); no(s, 'rack', { w: [0] }, /cannot age/); P(s).b = ['cellar']; ok(s, 'rack', { w: [0] }); assert.deepEqual(P(s).wines[0], W('w', 4, { age: 2 }));
  endSeason(s); assert.equal(P(s).wines[0].q, 4, 'no more years left');
});
test('order board', () => {
  for (const season of [1, 3]) {
    const s = rig(season), k = ST(s).row.o[1]; P(s).orders = [0];
    no(s, 'broker', { o: 99 }, /Choose/); const d = delta(s, 'broker', { o: 1 }); assert.deepEqual([d.c, P(s).orders], [0, [0, k]]); assert.equal(ST(s).row.o.length, G.rowSize(3));
    ST(s).turn = id(0); ST(s).at = {}; P(s).orders = [0, 1, 2, 3]; no(s, 'broker', { o: 0 }, /4 orders/);
  }
});
test('builders', () => {
  for (const season of [0, 3]) for (const [b, x] of Object.entries(BUILDINGS)) {
    const s = rig(season), d = delta(s, 'build', { b }); assert.deepEqual([d.c, d.r], [-x.price, b === 'chapel' ? 5 : 0], b); assert.deepEqual(P(s).b, [b]);
    ST(s).turn = id(0); ST(s).at = {}; no(s, 'build', { b }, /already/); P(s).b = []; P(s).c = x.price - 1; no(s, 'build', { b }, /coins/);
  }
  const s = rig(0); no(s, 'build', {}, /Choose/); no(s, 'build', { b: 'castle' }, /Choose/); no(s, 'build', { b: '__proto__' }, /Choose/);
});
test('inn: refusals', () => {
  const s = rig(0); setG(s, 0, [guest('Baker'), guest('Ship captain')]);
  no(s, 'inn', {}, /guest/); no(s, 'inn', { g: guest('Botanist') }, /guest/); no(s, 'inn', { g: guest('Ship captain') }, /season/);
  ok(s, 'inn', { g: guest('Baker') });
});

/* ---------- buildings ---------- */
test('cistern', () => {
  const s = rig(2); P(s).open = 2; P(s).vines = Array(9).fill(vine('Ruggine'));
  for (let w = 0; w < WEATHER.length; w++) for (let t = 0; t < 3; t++) {
    ST(s).sky = w; P(s).b = []; assert.equal(G.ripe(ST(s), P(s), t * 3).sky, WEATHER[w].d[t]);
    P(s).b = ['cistern']; assert.equal(G.ripe(ST(s), P(s), t * 3).sky, Math.max(0, WEATHER[w].d[t]));
  }
});
test('beehives', () => {
  const s = rig(1); planted(s); P(s).b = ['hives']; ok(s, 'tend', { tier: 2 }); assert.deepEqual(P(s).care, [1, 1, 1]);
});
test('tasting porch', () => {
  const s = rig(1); P(s).b = ['porch']; P(s).wines = [W('r', 5)]; const d = delta(s, 'taste', { w: 0 }); assert.deepEqual([d.c, d.r], [Math.ceil(5 / 2) + 2, 1]);
});
test('guest rooms: 2 guests at New Year, others 1', () => {
  const s = rig(3); P(s).b = ['rooms']; for (let i = 0; i < 3; i++) setG(s, i, []); endSeason(s);
  assert.deepEqual([0, 1, 2].map(i => hand(s, i).length), [2, 1, 1]);
});
test('drying loft, clay jars, great press', () => {
  const s = rig(2); P(s).b = ['loft', 'press']; P(s).crates = [crate(RED, 4), crate(WHITE, 2), crate(WHITE, 3)];
  ok(s, 'ferment', { wines: [{ t: 'p', c: [0, 1] }, { t: 'w', c: [2] }] }); assert.deepEqual(P(s).wines.map(w => w.q), [6, 4]);
  assert.equal(G.blend({ b: ['press'] }, [crate(RED, 7), crate(RED, 7), crate(RED, 7)], 1), G.MAXQ);
});
test('mule and cart: every order gives 1 coin and 1 renown more', () => {
  const a = order('Fishermen’s tavern'), b = order('Net menders');
  for (const n of [1, 2]) {
    const s = rig(3); P(s).b = ['cart']; P(s).orders = [a, b]; P(s).wines = [W('w', 2), W('r', 2)];
    const ks = [a, b].slice(0, n), d = delta(s, 'deliver', { d: ks.map((_, i) => ({ o: i, w: [i] })) });
    assert.deepEqual([d.c, d.r], [ks.reduce((x, k) => x + ORDERS[k].c + 1, 0), ks.reduce((x, k) => x + ORDERS[k].r + 1, 0)]);
  }
});
test('deep cellar: 3 places more and a year more', () => {
  assert.equal(G.room({ b: [] }), G.CELLAR); assert.equal(G.room({ b: ['cellar'] }), G.CELLAR + 3);
  const s = rig(2); P(s).b = ['cellar']; P(s).wines = Array.from({ length: 5 }, () => W('r', 1)); P(s).crates = [crate(RED, 1)];
  ok(s, 'ferment', { wines: [{ t: 'r', c: [0] }] }); assert.equal(P(s).wines.length, 6);
});
test('chapel counts 5 at once and 1 at the end', () => {
  const s = rig(0); ok(s, 'build', { b: 'chapel' }); assert.equal(P(s).r, 5); assert.equal(G.tally(P(s)).buildings, 1);
});

/* ---------- guests ---------- */
/** Plays the guest and checks that the card left the hand for the discards; returns the change. */
function visit(s, name, a) {
  const [, k, args] = inn(s, name, a), d = delta(s, k, args);
  assert.deepEqual(hand(s).filter(g => g === args.g), name === 'Mail carrier' ? hand(s).filter(g => g === args.g) : []);
  assert.ok(ST(s).out.g.includes(args.g), 'discarded'); return d;
}
test('guest season limits, all 24', () => {
  for (const [k, g] of GUESTS.entries()) for (const season of [0, 1, 2, 3]) if (!g.s.includes(season)) {
    const s = rig(season); setG(s, 0, [k]); no(s, 'inn', { g: k, a: {} }, /season/); assert.deepEqual(G.moves(s, 'inn'), [], g.name);
  }
});
test('Retired sailor, Bell founder, Baker, Wine judge, Landscape painter', () => {
  for (const season of [0, 1, 2, 3]) assert.equal(visit(rig(season), 'Retired sailor').c, 4);
  let s = rig(0); let d = visit(s, 'Bell founder'); assert.deepEqual([d.c, d.r], [-3, 3]);
  s = rig(0); P(s).c = 2; no(...inn(s, 'Bell founder'), /coins/);
  d = visit(rig(1), 'Baker'); assert.deepEqual([d.c, d.r], [2, 1]);
  assert.equal(visit(rig(3), 'Wine judge').r, 1);
  s = rig(3); P(s).wines = [W('r', 6)]; assert.equal(visit(s, 'Wine judge').r, 3); assert.equal(P(s).wines.length, 1);
  for (const open of [0, 1, 2]) { s = rig(0); P(s).open = open; assert.equal(visit(s, 'Landscape painter').r, open + 1); }
});
test('Seedling seller', () => {
  const a = vine('Albadoro'), b = vine('Ventola');
  const s = rig(0); ST(s).row.v.splice(0, 2, a, b); assert.equal(visit(s, 'Seedling seller', V([0, 2], [1, 1])).c, -(VINES[a].price + VINES[b].price - 3), '3 less in all');
  assert.deepEqual([P(s).vines[2], P(s).vines[1]], [a, b]); assert.equal(ST(s).at.plant, undefined);
  const t = rig(0); ST(t).row.v[0] = b; P(t).c = 0; assert.equal(visit(t, 'Seedling seller', V([0, 2])).c, 0);
  const u = rig(0); no(...inn(u, 'Seedling seller', V([0, 8])), /not open/);
});
test('Master mason, Dry-wall crew', () => {
  for (const season of [0, 3]) assert.equal(visit(rig(season), 'Master mason', { b: 'press' }).c, -(BUILDINGS.press.price - 3));
  let s = rig(0); P(s).b = ['press']; no(...inn(s, 'Master mason', { b: 'press' }), /already/);
  for (const open of [0, 1]) { s = rig(0); P(s).open = open; P(s).c = 0; const d = visit(s, 'Dry-wall crew'); assert.deepEqual([d.c, d.r, P(s).open], [2, 1, open + 1], 'free, and 2 coins'); }
  s = rig(0); P(s).open = 2; no(...inn(s, 'Dry-wall crew'), /All your/);
});
test('Botanist', () => {
  const s = rig(1); planted(s); const before = [0, 3, 6].map(i => G.ripe(ST(s), P(s), i).q); visit(s, 'Botanist');
  assert.deepEqual([0, 3, 6].map(i => G.ripe(ST(s), P(s), i).q), before.map(q => Math.min(G.GRAPE, q + 1)));
  const t = rig(1); P(t).care = Array(3).fill(G.MAXCARE); no(...inn(t, 'Botanist'), /nothing/);
});
test('Botanist: ALL grapes get 1 more, also on a terrace tended twice', () => {
  const s = rig(1); planted(s); P(s).care = [2, 0, 0]; ST(s).sky = 0; P(s).vines[0] = OLD[0];
  const q = G.ripe(ST(s), P(s), 0).q; assert.ok(q < G.GRAPE); visit(s, 'Botanist'); assert.equal(G.ripe(ST(s), P(s), 0).q, q + 1);
});
test('Village children', () => {
  const s = rig(1); planted(s); visit(s, 'Village children', { tier: 1 }); assert.deepEqual(P(s).care, [0, 2, 0]);
  const t = rig(1); P(t).vines = Array(9).fill(-1); no(...inn(t, 'Village children', { tier: 0 }), /nothing/);
});
test('Travel writer', () => {
  const s = rig(1); P(s).wines = [W('r', 5)]; const d = visit(s, 'Travel writer', { w: 0 }); assert.deepEqual([d.c, d.r], [G.tasting(P(s), 5), 2]);
  const t = rig(1); P(t).wines = [W('r', 5, { seen: 1 })]; no(...inn(t, 'Travel writer', { w: 0 }), /tasted/);
});
test('Wine broker', () => {
  for (const season of [1, 3]) { const s = rig(season), k = ST(s).row.o[0]; P(s).orders = []; assert.equal(visit(s, 'Wine broker', { o: 0 }).c, 3); assert.deepEqual(P(s).orders, [k]); }
  const t = rig(1); P(t).orders = [0, 1, 2, 3]; no(...inn(t, 'Wine broker', { o: 0 }), /4 orders/);
});
test('Grape pickers', () => {
  const s = rig(2); planted(s); visit(s, 'Grape pickers'); assert.equal(P(s).crates.length, 3); assert.deepEqual(P(s).cut, [1, 1, 1]);
  const t = rig(2); planted(t); P(t).cut = [1, 1, 1]; no(...inn(t, 'Grape pickers'), /nothing/);
});
test('Enologist', () => {
  const s = rig(2); P(s).crates = [crate(RED, 3), crate(WHITE, 3)]; visit(s, 'Enologist', { wines: [{ t: 'r', c: [0] }, { t: 'w', c: [1] }] }); assert.deepEqual(P(s).wines.map(w => w.q), [4, 4]);
});
test('Jam maker', () => {
  const s = rig(2); P(s).crates = [crate(RED, 5), crate(RED, 2), crate(WHITE, 3)]; assert.equal(visit(s, 'Jam maker', { c: [0, 1, 2] }).c, 3 + 1 + 2 + 3); assert.deepEqual(P(s).crates, []);
});
test('Ship captain', () => {
  const a = order('Fishermen’s tavern'), b = order('Net menders');
  const s = rig(3); P(s).orders = [a]; P(s).wines = [W('w', 2)]; assert.equal(visit(s, 'Ship captain', { d: [{ o: 0, w: [0] }] }).r, ORDERS[a].r + 2);
  const t = rig(3); P(t).orders = [a, b]; P(t).wines = [W('w', 2), W('r', 2)];
  assert.equal(visit(t, 'Ship captain', { d: [{ o: 0, w: [0] }, { o: 1, w: [1] }] }).r, ORDERS[a].r + ORDERS[b].r + 2, '2 more once');
});
test('Old cellarman, Cooper, Night smuggler', () => {
  let s = rig(3); P(s).wines = [W('w', 2), W('r', 10)]; visit(s, 'Old cellarman'); assert.deepEqual(P(s).wines.map(w => w.q), [3, 10]);
  s = rig(3); no(...inn(s, 'Old cellarman'), /no wine/);
  for (const season of [2, 3]) { s = rig(season); P(s).wines = [W('w', 2), W('r', 9)]; visit(s, 'Cooper', { w: 0 }); assert.deepEqual(P(s).wines.map(w => w.q), [4, 9]); }
  s = rig(3); P(s).wines = [W('r', 9), W('r', 10)]; no(...inn(s, 'Cooper', { w: 1 }), /better/); no(...inn(s, 'Cooper', { w: 2 }), /Choose/); visit(s, 'Cooper', { w: 0 }); assert.equal(P(s).wines[0].q, 10);
  s = rig(0); P(s).wines = [W('w', 2), W('r', 7)]; assert.equal(visit(s, 'Night smuggler', { w: 1 }).c, 10); assert.deepEqual(P(s).wines, [W('w', 2)]);
  s = rig(0); no(...inn(s, 'Night smuggler', { w: 0 }), /Choose/);
});
test('Cousin from the hills: 2 hands until the end of the year', () => {
  for (const season of [0, 1, 2]) { const s = rig(season); const d = visit(s, 'Cousin from the hills'); assert.equal(d.h, -1); assert.equal(P(s).H, G.HANDS); }
  const s = rig(2); visit(s, 'Cousin from the hills'); ST(s).season = 3; ST(s).turn = id(0); endSeason(s); assert.equal(P(s).h, G.HANDS);
});
test('Old fisherwoman decides the weather', () => {
  for (const pick of [0, 1]) for (const old of [0, 1]) {
    const s = rig(0); ST(s).fc = [3, 7]; ST(s).pick = seal(s, old);
    assert.equal(visit(s, 'Old fisherwoman', { sky: ST(s).fc[pick] }).c, 2); assert.equal(ST(s).sky, -1); endSeason(s); assert.equal(ST(s).sky, [3, 7][pick]);
  }
  const s = rig(0); ST(s).fc = [3, 7]; no(...inn(s, 'Old fisherwoman', { sky: 1 }), /Choose/);
});
test('weather revealed in summer is one of the two forecasts', () => {
  const seen = new Set();
  for (let k = 0; k < 40; k++) { const s = table(2); G.start(s); const fc = [...ST(s).fc]; endSeason(s); assert.equal(ST(s).sky, fc[unseal(s, ST(s).pick)]); seen.add(fc.indexOf(ST(s).sky)); }
  assert.equal(seen.size, 2);
});
test('Mail carrier, Schoolteacher, Village mayor', () => {
  let s = rig(0); const before = (unseal(s, ST(s).deck.g)).length; assert.equal(visit(s, 'Mail carrier').c, 1); assert.equal(hand(s).length, 2); assert.equal(unseal(s, ST(s).deck.g).length, before - 2);
  s = rig(0); P(s).vines = [...OLD, -1, -1, -1, -1, -1, -1, -1]; assert.equal(visit(s, 'Schoolteacher').r, 1);
  s = rig(0); P(s).vines = Array(9).fill(WHITE); assert.equal(visit(s, 'Schoolteacher').r, 4);
  s = rig(0); P(s).vines = [WHITE, -1, -1, -1, -1, -1, -1, -1, -1]; no(...inn(s, 'Schoolteacher'), /2 vines/);
  for (const [b, c] of [[['hives'], 2], [['hives', 'press'], 4], [['hives', 'press', 'cart', 'loft'], 6]]) { s = rig(1); P(s).b = b; assert.equal(visit(s, 'Village mayor').c, c); }
  s = rig(1); no(...inn(s, 'Village mayor'), /no buildings/);
});

/* ---------- grapes, wines, winter ---------- */
test('ripe: body, love, care, weather, minimum and maximum', () => {
  const s = rig(0), st = ST(s), p = P(s); p.open = 2;
  assert.equal(G.ripe(st, p, 5), p.vines[5] < 0 ? null : G.ripe(st, p, 5));
  for (const [v, x] of VINES.entries()) for (let t = 0; t < 3; t++) for (let care = 0; care <= G.MAXCARE; care++) for (let sky = -1; sky < WEATHER.length; sky++) {
    p.vines[t * 3] = v; p.care = [care, care, care]; st.sky = sky;
    const love = x.loves === t ? 1 : 0, w = sky < 0 ? 0 : WEATHER[sky].d[t];
    assert.deepEqual(G.ripe(st, p, t * 3), { q: Math.min(G.GRAPE, Math.max(1, x.body + love + care + w)), body: x.body, loves: love, care, sky: w });
  }
});
test('aging by type, deep cellar, max 10, crates spoil, unused hands give coins', () => {
  for (const deep of [false, true]) {
    const s = rig(3, 3, { years: 8 }); if (deep) P(s).b = ['cellar']; P(s).wines = Object.keys(WINES).map(t => W(t, 2)); P(s).wines.push(W('p', 10));
    P(s).crates = [crate(RED, 3)]; P(s).care = [1, 2, 1]; P(s).cut = [1, 1, 1]; P(s).h = 3; const c = P(s).c;
    P(s, 1).h = 0; P(s, 2).h = 0; endSeason(s);
    assert.equal(P(s).c - c, 3 + 1, '3 unused hands, plus the coin for passing'); assert.deepEqual([P(s).crates, P(s).care, P(s).cut], [[], [0, 0, 0], [0, 0, 0]]);
    for (let y = 0; y < 5; y++) { ST(s).season = 3; endSeason(s); }
    assert.deepEqual(P(s).wines.map(w => w.q), [...Object.values(WINES).map(w => 2 + w.years + (deep ? 1 : 0)), 10]);
  }
});
test('unused hands give a coin each, plus one for the first to pass', () => {
  const s = rig(3); P(s).h = 2; P(s, 1).h = 4; P(s, 2).h = 1; endSeason(s); assert.deepEqual([0, 1, 2].map(i => P(s, i).c), [23, 24, 21]);
});
test('new year: rows lose the oldest card, new forecast, guests and hands', () => {
  const s = rig(3); const v = [...ST(s).row.v], o = [...ST(s).row.o]; endSeason(s);
  assert.equal(ST(s).y, 2); assert.equal(ST(s).season, 0); assert.equal(ST(s).sky, -1); assert.deepEqual(ST(s).row.v.slice(0, -1), v.slice(1)); assert.deepEqual(ST(s).row.o.slice(0, -1), o.slice(1));
  assert.equal(ST(s).row.v.length, G.rowSize(3)); assert.ok(ST(s).out.v.includes(v[0])); assert.ok(ST(s).out.o.includes(o[0])); check(s);
});
test('decks reshuffle from the discards', () => {
  const s = rig(0);
  for (const k of ['v', 'o', 'g']) { ST(s).out[k] = unseal(s, ST(s).deck[k]); ST(s).deck[k] = seal(s, []); }
  ok(s, 'plant', V([0, 2], [1, 1])); assert.equal(ST(s).row.v.length, G.rowSize(3)); assert.deepEqual(ST(s).out.v, []);
  ST(s).turn = id(0); ST(s).season = 1; ST(s).sky = 0; ok(s, 'square'); assert.deepEqual(ST(s).out.g, []);
  ok(s, 'broker', { o: 0 }); assert.equal(ST(s).row.o.length, G.rowSize(3)); assert.deepEqual(ST(s).out.o, []);
});

/* ---------- fit ---------- */
test('fit against brute force', () => {
  const types = Object.keys(WINES);
  for (let n = 0; n < 4000; n++) {
    const k = C.rand(ORDERS.length), want = ORDERS[k].want, wines = Array.from({ length: C.rand(6) }, () => W(C.oneOf(types), 1 + C.rand(10)));
    let best = Infinity;
    const go = (i, used, sum) => { if (i === want.length) { best = Math.min(best, sum); return; } wines.forEach((w, j) => { const [t, q] = want[i]; if (!used.includes(j) && (t === '*' || w.t === t) && w.q >= q) go(i + 1, [...used, j], sum + w.q); }); };
    go(0, [], 0); const f = G.fit(k, wines);
    if (best === Infinity) { assert.equal(f, null); continue; }
    assert.ok(f, ORDERS[k].name); assert.equal(new Set(f).size, want.length);
    f.forEach((j, i) => assert.ok((want[i][0] === '*' || wines[j].t === want[i][0]) && wines[j].q >= want[i][1]));
    assert.equal(f.reduce((a, j) => a + wines[j].q, 0), best, 'wastes the least');
    const e = G.extra(k, f.map(j => wines[j])); assert.ok(e >= 0 && e <= 3); assert.equal(e, Math.min(3, best - want.reduce((a, [, q]) => a + q, 0)));
  }
});

/* ---------- the end ---------- */
test('tally', () => {
  const p = { r: 7, done: [order('Fishermen’s tavern'), order('Corner grocer'), order('Monks’ table')], b: ['hives', 'press'], vines: Array(9).fill(0), wines: [W('r', 6), W('r', 5), W('p', 10)], c: 11 };
  assert.deepEqual(G.tally(p), { renown: 7, routes: ROUTES[3], buildings: 2, slopes: 4, reserve: 4, coins: 2, total: 7 + ROUTES[3] + 2 + 4 + 4 + 2 });
  assert.equal(G.tally({ ...p, vines: [...Array(8).fill(0), -1] }).slopes, 0);
});
for (const years of [4, 6, 8]) test(`ends after ${years} years`, () => {
  const s = table(2, { years }); G.start(s); let n = 0; while (G.playing(ST(s))) { assert.ok(ST(s).y <= years); G.pass(s); assert.ok(++n < 200); }
  assert.equal(ST(s).ph, 'over'); assert.equal(ST(s).y, years); assert.equal(G.turn(s), null); assert.equal(G.play(s, 'jobs'), null); assert.equal(G.pass(s), null); assert.equal(G.auto(s), null);
  for (const i of ST(s).ids) assert.equal(s.table.score[i], ST(s).sum[i].total); wire(s);
});
test('ties go to the coins; full tie shares', () => {
  const a = rig(3); ST(a).y = ST(a).years; [[5, 1], [5, 3], [4, 3]].forEach(([r, c], i) => Object.assign(P(a, i), { r, c, h: 0, done: [], b: [], wines: [] })); P(a, 0).h = 0; P(a, 1).h = 0; P(a, 2).h = 0; G.pass(a);
  assert.equal(ST(a).ph, 'over'); assert.deepEqual(ST(a).win, [id(1)]);
  const b = rig(3); ST(b).y = ST(b).years; [[5, 2], [5, 2], [2, 0]].forEach(([r, c], i) => Object.assign(P(b, i), { r, c, h: 0, done: [], b: [], wines: [] })); ST(b).turn = id(2); G.pass(b);
  assert.deepEqual([...ST(b).win].sort(), [id(0), id(1)]);
});
test('medals when alone', () => {
  for (const y of [4, 6, 8]) for (const [i, need] of G.MEDALS[y].entries()) {
    assert.equal(G.medal({ ids: [id(0)], years: y, sum: { [id(0)]: { total: need } } }), i + 1);
    assert.equal(G.medal({ ids: [id(0)], years: y, sum: { [id(0)]: { total: need - 1 } } }), i);
  }
  assert.equal(G.medal({ ids: [id(0), id(1)], years: 4, sum: { [id(0)]: { total: 999 } } }), 0);
});

/* ---------- undo, network ---------- */
test('undo gives back the same table and hidden cards', () => {
  const s = rig(1); const was = JSON.stringify(ST(s)), score = JSON.stringify(s.table.score), cards = hand(s);
  ok(s, 'square'); assert.ok(C.undo(s)); assert.equal(JSON.stringify(ST(s)), was); assert.equal(JSON.stringify(s.table.score), score); assert.deepEqual(hand(s), cards); wire(s);
  assert.ok(G.pass(s)); assert.ok(C.undo(s)); assert.equal(JSON.stringify(ST(s)), was);
  const t = rig(3); const w = JSON.stringify(ST(t)); ST(t).turn = id(0); endSeason(t); for (let i = 0; i < 3; i++) assert.ok(C.undo(t)); assert.equal(JSON.stringify(ST(t)), w);
});
test('undo: the one who moved or the leader', () => {
  const s = rig(0); ST(s).turn = id(1); s.me = id(1); ok(s, 'jobs'); assert.ok(C.canUndo(s)); s.me = id(2); if (!C.isLeader(s)) assert.equal(C.undo(s), null);
});

/* ---------- moves, shut, auto, whole games ---------- */
function agree(s) {
  const st = ST(s), p = st.p[st.turn];
  for (const k of G.open(st)) {
    const list = G.moves(s, k), can = p.h >= G.cost(st, k) && list.length > 0;
    assert.equal(G.shut(s, k) === '', can, `${k}: shut "${G.shut(s, k)}", ${list.length} moves, ${p.h} hands`);
    if (p.h >= G.cost(st, k)) for (const a of list.length > 12 ? [list[0], list.at(-1), C.oneOf(list), C.oneOf(list)] : list) assert.equal(G.why(s, k, a), '', `${k} ${JSON.stringify(a)}`);
  }
}
/** A random legal move, to reach places that a sensible player avoids. `seen` gathers what moves() offered. */
function wander(s, seen, hoard = false) {
  const st = ST(s), p = st.p[st.turn];
  const all = G.open(st).filter(k => G.cost(st, k) <= p.h).map(k => [k, G.moves(s, k)]).filter(e => e[1].length);
  if (seen) for (const [k, list] of all) for (const a of list) { if (k === 'inn') seen.guests.add(a.g); if (k === 'build') seen.built.add(a.b); }
  if (!all.length || C.rand(hoard ? 3 : 12) === 0) return G.pass(s); // passing early leaves hands for winter
  const keep = hoard ? all.filter(e => e[0] !== 'deliver') : all; // hoarders keep wines until summer, and hands for the winter
  const [k, list] = C.oneOf(keep.length ? keep : all); return G.play(s, k, C.oneOf(list));
}
test('shut agrees with moves, moves are accepted, nothing lost (random games)', () => {
  for (const n of [1, 3, 4]) {
    const s = table(n, { years: 8 }); G.start(s); let turns = 0;
    while (G.playing(ST(s))) {
      if (turns % 5 === 0) agree(s);
      if (turns % 7 === 0) { const t = ST(s).turn, p = ST(s).p[t]; p.c += 5; }
      assert.ok(wander(s)); check(s); if (turns % 10 === 0) wire(s); assert.ok(++turns < 2000);
    }
    wire(s);
  }
});
test('random games for 1-7: nothing below 0, every guest and building reachable through moves()', () => {
  const seen = { guests: new Set(), built: new Set() }, done = () => seen.guests.size === GUESTS.length && seen.built.size === Object.keys(BUILDINGS).length;
  for (let game = 0; game < 7 || (!done() && game < 35); game++) {
    const s = table(1 + game % 7, { years: 8 }); G.start(s); let turns = 0;
    while (G.playing(ST(s))) { assert.ok(wander(s, seen, game % 2)); check(s); assert.ok(++turns < 3000); }
  }
  assert.deepEqual(GUESTS.filter((_, k) => !seen.guests.has(k)).map(g => g.name), []);
  assert.deepEqual(Object.keys(BUILDINGS).filter(b => !seen.built.has(b)), []);
});
for (const n of [1, 2, 3, 6]) test(`auto finishes a game for ${n}`, () => {
  const s = table(n); G.start(s); let turns = 0;
  while (G.playing(ST(s))) { assert.ok(G.auto(s), 'not stuck'); check(s); if (turns % 10 === 0) wire(s); assert.ok(++turns < 1000); }
  assert.equal(ST(s).y, 6); wire(s);
});
test('20 players, 8 years: finishes, nothing lost, table stays small', () => {
  const s = table(20, { years: 8 }); G.start(s); let turns = 0, most = 0;
  while (G.playing(ST(s))) {
    assert.ok(turns % 10 ? wander(s) : G.auto(s)); most = Math.max(most, JSON.stringify(s.table).length);
    if (turns % 25 === 0) { check(s); wire(s); } assert.ok(++turns < 6000);
  }
  check(s); wire(s); assert.ok(most < 60000, `table of ${most} bytes`);
});

/* ---------- junk ---------- */
const junk = [undefined, null, 0, -1, 1.5, NaN, Infinity, 1e12, '', 'x', '__proto__', 'constructor', 'toString', true, [], [0, 0], [null], [-1], ['__proto__'], {}, JSON.parse('{"__proto__":1}')];
const keys = ['v', 'tiers', 'row', 'plot', 'b', 'tier', 'w', 'o', 'c', 'd', 'wines', 'g', 'a', 'sky'];
function junkArgs() {
  const v = () => C.oneOf([...junk, 1, 2, [0], [1, 0], [0, 1, 2], 'r', 'w', 'press']);
  const obj = () => Object.fromEntries(Array.from({ length: 1 + C.rand(3) }, () => [C.oneOf(keys), v()]));
  return C.oneOf([() => v(), () => obj(), () => ({ wines: [{ t: C.oneOf([...junk.filter(x => !Array.isArray(x)), 'r']), c: v() }] }), () => ({ v: [C.oneOf([v(), { row: v(), plot: v() }, { row: 0, plot: v() }]), { row: 1, plot: v() }] }), () => ({ tiers: v() }), () => ({ d: [C.oneOf([v(), { o: v(), w: v() }, { o: 0, w: v() }])] }),
    () => ({ g: C.rand(24), a: obj() })])();
}
function loaded(season) {
  const s = rig(season); planted(s); P(s).crates = [crate(RED, 3), crate(WHITE, 3)]; P(s).wines = [W('w', 3), W('r', 3)]; P(s).orders = [0, 1]; P(s).b = ['cart'];
  setG(s, 0, [0, 1, 2, 3, 4, 5]); return s;
}
/** Hand-set states have made-up cards, so only the shapes are checked. */
function sane(s) {
  for (const i of ST(s).ids) {
    const p = ST(s).p[i];
    for (const x of [p.c, p.r, p.h]) assert.ok(Number.isInteger(x) && x >= 0);
    assert.ok(p.vines.length === 9 && p.vines.every(v => v === -1 || VINES[v])); assert.ok(p.orders.every(o => ORDERS[o]));
    assert.ok(p.wines.every(w => typeof w.t === 'string' && Object.hasOwn(WINES, w.t) && Number.isInteger(w.q)), 'wines');
    assert.ok(p.b.every(b => typeof b === 'string' && Object.hasOwn(BUILDINGS, b)), 'buildings');
  }
}
test('junk arguments never throw nor break the table', () => {
  for (const season of [0, 1, 2, 3]) {
    const base = loaded(season), table0 = structuredClone(base.table), places = G.open(ST(base));
    for (let n = 0; n < 1200; n++) {
      base.table = structuredClone(table0);
      const k = n % 3 ? C.oneOf(places) : n % 2 ? C.oneOf(junk) : C.oneOf(Object.keys(PLACES)), a = junkArgs(), before = snapJSON(base);
      let r; try { G.why(base, k, a); r = G.play(base, k, a); if (r) sane(base); else assert.equal(snapJSON(base), before); }
      catch (e) { assert.fail(`${season} ${String(k)} ${JSON.stringify(a)}: ${e.message}`); }
    }
  }
});
test('junk: a building or wine type given as a list is refused', () => {
  const s = rig(0); no(s, 'build', { b: ['hives'] });
  const t = rig(2); P(t).crates = [crate(RED, 3)]; no(t, 'ferment', { wines: [{ t: ['r'], c: [0] }] });
});
test('junk: an object as building name is refused, not thrown', () => {
  const s = rig(0); no(s, 'build', { b: { toString: 1, valueOf: 1 } });
});
