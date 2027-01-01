import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/fever/game.js');
const { VILLAGES, ROADS, BOATS, NEAR, DIST, HOME, MISSING, HERBS } = G;

const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31];
const person = i => ({ id: id(i), rev: 1, dev: 'd' + i, name: 'P' + i, at: 1000 + i, left: 0, look: null, put: null });
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) s.players[id(i)] = person(i);
  s.me = id(0); C.claim(s); return s;
}
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };

const [GRAN, HERBALIST, SKIPPER, PORTER, KEEPER, BAND, CARPENTER, TWINS] = [0, 1, 2, 3, 4, 5, 6, 7];
const HELPS = Object.fromEntries(G.HELP.map((h, i) => [h, i]));
/** A quiet board: nobody sick, no forecast, no help cards, player 0 has the turn with five actions. */
function rig(n = 2, role = KEEPER, more = {}, opts = {}) {
  const s = table(n, opts); assert.ok(G.start(s, 12345)); const st = s.table.st;
  Object.assign(st, { order: st.order.slice().sort(), turn: id(0), act: 5, free: 0, got: [], once: 0, sick: VILLAGES.map(() => [0, 0, 0]), fc: [], help: [], shelf: [0, 0, 0, 0] });
  for (let i = 0; i < n; i++) st.role[id(i)] = i ? KEEPER : role;
  Object.assign(st, more); return s;
}
const T = s => s.table.st;
const go = (s, ...a) => G.move(s, ...a);
const me = s => T(s).turn;
const put = (s, v, sick) => { T(s).sick[v] = [...sick]; };
const no = (s, ...a) => { const before = JSON.stringify(s.table); assert.equal(go(s, ...a), null, 'refused: ' + a); assert.equal(JSON.stringify(s.table), before); assert.equal(G.can(s, ...a), false); };
const ok = (s, ...a) => { if (a[0] !== 'end') assert.equal(G.can(s, ...a), true, 'can ' + a); assert.ok(go(s, ...a), 'done: ' + a); };

test('map: connected, symmetric, no double edges, villages apart and on the sheet', () => {
  assert.equal(VILLAGES.length, 18);
  const edges = [...ROADS, ...BOATS];
  assert.ok(edges.every(([a, b]) => a !== b && VILLAGES[a] && VILLAGES[b]));
  assert.equal(new Set(edges.map(e => [...e].sort((a, b) => a - b).join('-'))).size, edges.length);
  NEAR.forEach((n, v) => { assert.equal(new Set(n).size, n.length); for (const w of n) assert.ok(NEAR[w].includes(v)); });
  DIST.forEach((d, a) => d.forEach((k, b) => { assert.ok(k >= 0, 'connected'); assert.equal(k, DIST[b][a]); assert.equal(k === 0, a === b); assert.equal(k === 1, NEAR[a].includes(b)); }));
  VILLAGES.forEach((v, i) => {
    assert.ok(v.x >= 0 && v.x <= 390 && v.y >= 0 && v.y <= 332, v.name);
    assert.equal(v.isle, Math.floor(i / 6)); assert.notEqual(v.herb, MISSING[v.isle], v.name);
    for (const w of VILLAGES.slice(i + 1)) assert.ok(Math.hypot(v.x - w.x, v.y - w.y) >= 50, v.name + ' / ' + w.name);
  });
  for (const isle of [0, 1, 2]) for (let h = 0; h < 4; h++) assert.equal(VILLAGES.some(v => v.isle === isle && v.herb === h), h !== MISSING[isle]);
});

test('start: sick, recipes, gifts, help cards and roles', () => {
  for (const level of [0, 1, 2]) for (const n of [1, 2, 5, 8, 10, 12]) for (let seed = 1; seed < 15; seed++) {
    const s = table(n, { level }); G.start(s, seed); const st = T(s), L = G.LEVELS[level];
    for (const isle of [0, 1, 2]) {
      const mine = VILLAGES.map((_, v) => v).filter(v => VILLAGES[v].isle === isle);
      assert.deepEqual(mine.map(v => st.sick[v][isle]).filter(Boolean).sort(), [...L.first].sort());
      assert.equal(mine.reduce((k, v) => k + G.ill(st, v), 0), G.sum(L.first));
      assert.equal(G.sum(st.rec[isle]), G.NEED); assert.ok(st.rec[isle][MISSING[isle]] >= 2); assert.ok(st.rec[isle].every(k => k >= 0 && k <= 2));
    }
    assert.equal(G.ill(st, HOME), 0);
    assert.equal(G.sum(st.shelf), Math.min(G.GIFTS, n));
    assert.equal(st.help.length, L.help); assert.equal(new Set(st.help).size, L.help); assert.ok(st.help.every(h => G.HELP[h]));
    const roles = st.order.map(x => st.role[x]); assert.equal(new Set(roles).size, Math.min(n, 8)); assert.ok(roles.every(r => G.ROLES[r]));
    assert.ok(st.order.every(x => st.at[x] === HOME && G.sum(st.bag[x]) === 0));
    assert.deepEqual(st.kit, [HOME]); assert.equal(st.alarm, 0); assert.equal(st.max, Math.max(24, 3 * n));
    assert.equal(st.act, st.role[st.turn] === TWINS ? 6 : 5); assert.equal(st.free, st.role[st.turn] === SKIPPER ? 2 : 0);
    wire(s);
  }
  const s = table(2); s.me = id(1); assert.equal(G.start(s), null, 'only the leader starts');
});

test('go: pays the distance, several steps at once, refused when too far or nowhere', () => {
  const s = rig(); const far = VILLAGES.findIndex((_, v) => DIST[HOME][v] === 3);
  assert.equal(G.cost(T(s), far), 3); ok(s, 'go', far);
  assert.equal(T(s).at[id(0)], far); assert.equal(T(s).act, 2);
  no(s, 'go', far); no(s, 'go', 99); no(s, 'go', -1);
  no(s, 'go', VILLAGES.findIndex((_, v) => DIST[far][v] > 2));
  ok(s, 'go', NEAR[far][0]); assert.equal(T(s).act, 1);
  assert.equal(go(s, 'fly'), null); assert.equal(go(s, 'toString'), null);
});

test('heal takes one, gran two, everybody all after the remedy', () => {
  for (const [role, done, left] of [[KEEPER, 0, 2], [GRAN, 0, 1], [KEEPER, 1, 0], [GRAN, 1, 0]]) {
    const s = rig(2, role); put(s, HOME, [3, 1, 0]); put(s, 0, [1, 0, 0]); T(s).done = [done, 0, 0];
    ok(s, 'heal', 0); assert.deepEqual(T(s).sick[HOME], [left, 1, 0]); assert.equal(T(s).act, 4);
    no(s, 'heal', 2);
  }
  const s = rig(); put(s, HOME, [1, 0, 0]); T(s).act = 0; no(s, 'heal', 0);
});

test('gather: once per village per turn, not with more than two ill or a full bag; herbalist takes two', () => {
  const h = VILLAGES[HOME].herb;
  let s = rig(); ok(s, 'gather'); assert.equal(T(s).bag[id(0)][h], 1); assert.equal(T(s).act, 4); no(s, 'gather');
  const next = NEAR[HOME][0]; ok(s, 'go', next); ok(s, 'gather'); assert.equal(G.sum(T(s).bag[id(0)]), 2);
  ok(s, 'go', HOME); no(s, 'gather');
  ok(s, 'end'); T(s).turn = id(0); T(s).act = 5; T(s).fc = []; ok(s, 'gather');
  s = rig(); put(s, HOME, [2, 1, 0]); no(s, 'gather'); put(s, HOME, [2, 0, 0]); ok(s, 'gather');
  s = rig(); T(s).bag[id(0)] = [4, 0, 0, 0]; no(s, 'gather');
  s = rig(2, HERBALIST); ok(s, 'gather'); assert.equal(T(s).bag[id(0)][h], 2); assert.equal(T(s).act, 4);
  s = rig(2, HERBALIST); T(s).bag[id(0)] = [0, 0, 0, 0]; T(s).bag[id(0)][h] = 3; ok(s, 'gather'); assert.equal(T(s).bag[id(0)][h], 4, 'only what fits');
});

test('deliver in a kitchen; the porter also next to one and carries seven', () => {
  let s = rig(); no(s, 'deliver'); T(s).bag[id(0)] = [1, 2, 0, 1]; ok(s, 'deliver');
  assert.deepEqual(T(s).shelf, [1, 2, 0, 1]); assert.deepEqual(T(s).bag[id(0)], [0, 0, 0, 0]); assert.equal(T(s).act, 4);
  const next = NEAR[HOME][0], far = VILLAGES.findIndex((_, v) => DIST[HOME][v] === 2);
  s = rig(); T(s).at[id(0)] = next; T(s).bag[id(0)] = [1, 0, 0, 0]; no(s, 'deliver');
  s = rig(2, PORTER); T(s).at[id(0)] = next; T(s).bag[id(0)] = [1, 0, 0, 0]; ok(s, 'deliver');
  s = rig(2, PORTER); T(s).at[id(0)] = far; T(s).bag[id(0)] = [1, 0, 0, 0]; no(s, 'deliver');
  s = rig(2, PORTER); assert.equal(G.carry(T(s), id(0)), 7); assert.equal(G.carry(T(s), id(1)), 4);
  T(s).bag[id(0)] = [6, 0, 0, 0]; ok(s, 'gather'); assert.equal(G.sum(T(s).bag[id(0)]), 7); T(s).got = []; no(s, 'gather');
});

test('brew: in a kitchen with the whole recipe, a help card, and the third wins', () => {
  const s = rig(3, KEEPER); const rec = T(s).rec.map(r => [...r]);
  for (const a of [0, 1, 2]) put(s, a * 6 + 2, [a === 0 ? 1 : 0, a === 1 ? 1 : 0, a === 2 ? 1 : 0]);
  T(s).shelf = rec[0].map((n, h) => n + rec[1][h] + rec[2][h]);
  T(s).shelf[MISSING[0]]--; const short = [...T(s).shelf];
  T(s).shelf = rec[0].map((n, h) => (h === MISSING[0] ? n - 1 : n)); assert.equal(G.brewable(T(s), 0), false); no(s, 'brew', 0);
  T(s).shelf = short; T(s).shelf[MISSING[0]]++;
  T(s).at[id(0)] = NEAR[HOME][0]; no(s, 'brew', 0);
  T(s).role[id(0)] = PORTER; no(s, 'brew', 0); T(s).role[id(0)] = KEEPER; T(s).at[id(0)] = HOME;
  no(s, 'brew', 3);
  ok(s, 'brew', 0); assert.equal(T(s).done[0], 1); assert.equal(T(s).help.length, 1); assert.equal(T(s).act, 4);
  assert.deepEqual(T(s).shelf, rec[1].map((n, h) => n + rec[2][h])); no(s, 'brew', 0);
  ok(s, 'brew', 1); assert.equal(T(s).help.length, 2); assert.equal(new Set(T(s).help).size, 2); assert.equal(T(s).ph, 'play');
  ok(s, 'brew', 2); assert.equal(T(s).ph, 'over'); assert.equal(T(s).won, 1); assert.equal(T(s).why, 'cured'); assert.equal(T(s).wins, 1); assert.deepEqual(T(s).fc, []);
  for (let i = 0; i < 3; i++) assert.equal(s.table.score[id(i)], 1);
  assert.equal(G.turn(s), null); assert.equal(go(s, 'end'), null); wire(s);
  assert.ok(C.undo(s)); assert.equal(T(s).ph, 'play'); assert.equal(s.table.score[id(0)] || 0, 0); ok(s, 'brew', 2); assert.equal(s.table.score[id(0)], 1);
  G.start(s); assert.equal(T(s).wins, 1); assert.equal(T(s).n, 2);
});

test('kitchen costs two, three at most; the carpenter adds a bed', () => {
  const s = rig(); no(s, 'kitchen'); ok(s, 'go', NEAR[HOME][0]); ok(s, 'kitchen'); assert.equal(T(s).act, 2); no(s, 'kitchen');
  T(s).act = 5; ok(s, 'go', 0); T(s).act = 1; no(s, 'kitchen'); T(s).act = 5; ok(s, 'kitchen'); assert.equal(T(s).kit.length, 3);
  ok(s, 'go', 1); no(s, 'kitchen'); no(s, 'bed');
  const c = rig(2, CARPENTER); put(c, HOME, [4, 0, 0]); assert.equal(G.beds(T(c), HOME), 4); ok(c, 'bed'); assert.equal(G.beds(T(c), HOME), 5); assert.equal(T(c).act, 4); no(c, 'bed');
  T(c).fc = [[HOME, 1]]; ok(c, 'end'); assert.equal(G.ill(T(c), HOME), 5); assert.equal(T(c).alarm, 0);
});

test('keeper turns one arrival away per turn, and somebody else is drawn', () => {
  const s = rig(2, KEEPER, { fc: [[0, 1], [6, 3]] });
  no(s, 'turnaway', 1); ok(s, 'turnaway', 6); assert.equal(T(s).act, 4);
  assert.equal(T(s).fc.length, 2); assert.deepEqual(T(s).fc[0], [0, 1]); assert.equal(T(s).fc[1][1], 3); assert.ok(![0, 6].includes(T(s).fc[1][0]));
  no(s, 'turnaway', 0);
  const g = rig(2, GRAN, { fc: [[0, 1]] }); no(g, 'turnaway', 0);
});

test('band heals one where they stop, before the newcomers', () => {
  const s = rig(2, BAND, { fc: [[HOME, 1]] }); put(s, HOME, [4, 0, 0]); ok(s, 'end');
  assert.equal(T(s).ev.band, HOME); assert.equal(T(s).alarm, 0); assert.equal(G.ill(T(s), HOME), 4);
  const b = rig(2, BAND); put(b, HOME, [1, 2, 0]); ok(b, 'end'); assert.deepEqual(T(b).sick[HOME], [1, 1, 0]);
});

test('skipper: two free steps; twins: six actions', () => {
  const two = VILLAGES.findIndex((_, v) => DIST[HOME][v] === 2);
  const s = rig(2, SKIPPER, { free: 2 }); ok(s, 'go', NEAR[HOME][0]); assert.equal(T(s).act, 5); assert.equal(T(s).free, 1);
  ok(s, 'go', HOME); assert.equal(T(s).act, 5); assert.equal(T(s).free, 0); ok(s, 'go', two); assert.equal(T(s).act, 3);
  const z = rig(2, SKIPPER, { free: 2, act: 0 }); ok(z, 'go', two); no(z, 'go', HOME);
  const t = rig(2); T(t).role[id(1)] = TWINS; ok(t, 'end'); assert.equal(me(t), id(1)); assert.equal(T(t).act, 6); assert.equal(T(t).free, 0);
  const k = rig(2); T(k).role[id(1)] = SKIPPER; ok(k, 'end'); assert.equal(T(k).act, 5); assert.equal(T(k).free, 2);
});

test('help cards: each works once and refuses when it makes no sense', () => {
  const all = () => G.HELP.map((_, i) => i);
  let s = rig(2, KEEPER, { act: 0 }); no(s, 'help', HELPS.feast);
  T(s).help = all();
  no(s, 'help', HELPS.feast); no(s, 'help', 9);
  put(s, 1, [1, 0, 0]); put(s, 2, [1, 3, 0]); put(s, 3, [0, 2, 0]); put(s, 4, [0, 0, 4]); put(s, 5, [3, 0, 0]);
  ok(s, 'help', HELPS.feast); assert.deepEqual([1, 2, 3, 4, 5].map(v => G.ill(T(s), v)), [1, 3, 1, 3, 2]); assert.equal(T(s).help.length, 5);
  no(s, 'help', HELPS.feast);
  no(s, 'help', HELPS.wind, HOME); no(s, 'help', HELPS.wind, 40); ok(s, 'help', HELPS.wind, 7); assert.equal(T(s).at[id(0)], 7); assert.equal(T(s).act, 0);
  no(s, 'help', HELPS.sky); T(s).fc = [[0, 1]]; ok(s, 'help', HELPS.sky); assert.deepEqual(T(s).fc, []);
  no(s, 'help', HELPS.market, 4); no(s, 'help', HELPS.market); ok(s, 'help', HELPS.market, 2); assert.deepEqual(T(s).shelf, [0, 0, 2, 0]);
  ok(s, 'help', HELPS.day); assert.equal(T(s).act, 3);
  no(s, 'help', HELPS.sheets, 0); no(s, 'help', HELPS.sheets, 99); ok(s, 'help', HELPS.sheets, 2); assert.deepEqual(T(s).sick[2], [0, 0, 0]); assert.deepEqual(T(s).help, []);
  s = rig(2, KEEPER, { help: [HELPS.feast] }); T(s).done = [1, 0, 0]; put(s, 1, [3, 0, 0]); ok(s, 'help', HELPS.feast); assert.equal(G.ill(T(s), 1), 0); assert.equal(T(s).done[0], 2);
});

test('the end of a turn: exactly the forecast happens', () => {
  const s = rig(2, KEEPER, { fc: [[0, 1], [7, 3], [14, 2]] }); put(s, 0, [1, 0, 0]);
  assert.equal(G.coming(T(s), 7), 3); const want = VILLAGES.map(() => [0, 0, 0]); want[0][0] = 2; want[7][1] = 3; want[14][2] = 2;
  ok(s, 'end'); assert.deepEqual(T(s).sick, want); assert.equal(T(s).alarm, 0);
  assert.deepEqual(T(s).ev, { t: 1, by: id(0), ill: [[0, 1], [7, 3], [14, 2]], spill: [], band: -1 });
  assert.equal(T(s).t, 2); assert.equal(me(s), id(1)); assert.equal(T(s).fc.length, 2); assert.equal(new Set(T(s).fc.map(f => f[0])).size, 2); wire(s);
});

test('a full village spills to every neighbour, chains, and never twice in one chain', () => {
  let s = rig(2, KEEPER, { fc: [[0, 1]] }); put(s, 0, [4, 0, 0]); ok(s, 'end');
  assert.equal(T(s).alarm, 1); assert.deepEqual(T(s).ev.spill, [0]);
  assert.deepEqual(VILLAGES.map((_, v) => G.ill(T(s), v)), VILLAGES.map((_, v) => (v === 0 ? 4 : NEAR[0].includes(v) ? 1 : 0)));
  for (const n of NEAR[0]) assert.deepEqual(T(s).sick[n], [1, 0, 0]);
  s = rig(2, KEEPER, { fc: [[0, 1]] }); put(s, 0, [4, 0, 0]); put(s, 1, [0, 4, 0]); put(s, 3, [0, 0, 4]); ok(s, 'end');
  assert.deepEqual([...T(s).ev.spill].sort((a, b) => a - b), [0, 1, 3]); assert.equal(T(s).alarm, 3);
  for (const v of [0, 1, 3]) assert.equal(G.ill(T(s), v), 4);
  assert.equal(T(s).sick[4][0], 2, 'next to 1 and 3'); assert.equal(T(s).sick[2][0], 1); assert.equal(T(s).sick[5][0], 1);
  // three sick at a full house are three chains
  s = rig(2, KEEPER, { fc: [[0, 3]] }); put(s, 0, [4, 0, 0]); ok(s, 'end'); assert.equal(T(s).alarm, 3); assert.equal(T(s).sick[1][0], 3);
});

test('a beaten ailment no longer comes or spreads', () => {
  let s = rig(2, KEEPER, { done: [1, 0, 0], fc: [[0, 1], [7, 1]] }); put(s, HOME, [1, 0, 0]); put(s, 0, [0, 1, 0]);
  ok(s, 'heal', 0); assert.equal(T(s).done[0], 2); assert.deepEqual(T(s).fc, [[7, 1]]);
  s = rig(2, KEEPER, { done: [2, 0, 0], fc: [[0, 3]] }); put(s, 0, [0, 4, 0]); ok(s, 'end'); assert.equal(T(s).alarm, 0); assert.equal(T(s).sick[0][0], 0);
  for (let i = 0; i < 12; i++) { assert.ok(T(s).fc.every(f => VILLAGES[f[0]].isle !== 0)); T(s).sick = VILLAGES.map(() => [0, 0, 0]); ok(s, 'end'); }
});

test('surges on turns 5, 10, 15 and 20; the calendar of a big table', () => {
  for (const n of [2, 12]) {
    const s = rig(n); const surges = [], quiet = [];
    for (;;) {
      const st = T(s), big = st.fc.filter(f => f[1] === G.SURGE);
      if (G.surge(st, st.t)) { assert.equal(big.length, 1); surges.push(st.t); } else if (st.t > 1) assert.equal(big.length, 0);
      if (st.t > 1 && !st.fc.length) quiet.push(st.t);
      st.sick = VILLAGES.map(() => [0, 0, 0]); st.alarm = 0;
      ok(s, 'end'); if (T(s).ph === 'over') break;
    }
    assert.equal(T(s).t, T(s).max); assert.equal(T(s).why, 'time'); assert.equal(T(s).won, 0);
    if (n === 2) { assert.deepEqual(surges, [5, 10, 15, 20]); assert.deepEqual(quiet, []); }
    else { assert.equal(T(s).max, 36); assert.equal(surges.length, 4); assert.ok(quiet.length >= 11); }
  }
  const s = table(12); G.start(s, 5); let quiet = 0;
  for (let t = 1; t <= 36; t++) {
    const st = T(s); if (!st.fc.length) quiet++;
    st.sick = VILLAGES.map(() => [0, 0, 0]); G.move(s, 'end');
  }
  assert.equal(quiet, 12); assert.equal(T(s).why, 'time'); wire(s);
});

test('lost at the sixth alarm and after the last turn', () => {
  let s = rig(2, KEEPER, { alarm: 5, fc: [[0, 1]] }); put(s, 0, [4, 0, 0]); put(s, 1, [4, 0, 0]); ok(s, 'end');
  assert.equal(T(s).ph, 'over'); assert.equal(T(s).alarm, G.ALARMS); assert.equal(T(s).won, 0); assert.equal(T(s).why, 'alarm'); assert.equal(T(s).wins, 0); assert.deepEqual(T(s).fc, []); assert.equal(go(s, 'end'), null); wire(s);
  s = rig(2, KEEPER, { alarm: 4, fc: [[0, 1]] }); put(s, 0, [4, 0, 0]); ok(s, 'end'); assert.equal(T(s).ph, 'play');
  s = rig(2, KEEPER, { t: 24 }); ok(s, 'end'); assert.equal(T(s).why, 'time');
});

test('only whoever has the turn may move, and the leader for them; undo keeps the luck', () => {
  const s = rig(3); T(s).turn = id(1);
  s.me = id(2); assert.equal(go(s, 'gather'), null); assert.equal(go(s, 'end'), null);
  s.me = id(1); assert.ok(go(s, 'gather')); assert.equal(G.sum(T(s).bag[id(1)]), 1); assert.ok(C.canUndo(s));
  s.me = id(2); assert.equal(C.canUndo(s), false);
  s.me = id(0); const before = structuredClone(T(s)); assert.ok(go(s, 'end')); const after = structuredClone(T(s));
  assert.ok(C.undo(s)); assert.deepEqual(T(s), before); assert.ok(go(s, 'end')); assert.deepEqual(T(s), after);
  T(s).fc = [[0, 1]]; T(s).role[me(s)] = KEEPER; assert.ok(go(s, 'turnaway', 0)); const drawn = structuredClone(T(s).fc);
  C.undo(s); assert.ok(go(s, 'turnaway', 0)); assert.deepEqual(T(s).fc, drawn);
});

test('newcomers join at the next end of turn; skip() for one who left', () => {
  const s = rig(2); s.players[id(2)] = person(2); assert.equal(T(s).order.length, 2);
  ok(s, 'gather'); assert.equal(T(s).order.length, 2);
  ok(s, 'end'); assert.deepEqual(T(s).order, [id(0), id(1), id(2)]); assert.equal(T(s).at[id(2)], HOME); assert.deepEqual(T(s).bag[id(2)], [0, 0, 0, 0]);
  assert.ok(G.ROLES[T(s).role[id(2)]]); assert.notEqual(T(s).role[id(2)], KEEPER);
  assert.equal(G.skip(s), null, 'still here');
  T(s).bag[id(1)] = [2, 0, 1, 0]; T(s).shelf = [0, 0, 0, 0]; s.players[id(1)].left = 1; const t = T(s).t, fc = structuredClone(T(s).fc);
  s.me = id(2); assert.equal(G.skip(s), null, 'leader only'); s.me = id(0);
  assert.ok(G.skip(s)); assert.equal(me(s), id(2)); assert.deepEqual(T(s).shelf, [2, 0, 1, 0]); assert.deepEqual(T(s).bag[id(1)], [0, 0, 0, 0]); assert.equal(T(s).t, t); assert.deepEqual(T(s).fc, fc);
  T(s).sick = VILLAGES.map(() => [0, 0, 0]); ok(s, 'end'); assert.equal(me(s), id(0)); ok(s, 'end'); assert.equal(me(s), id(2), 'the one away is passed over'); wire(s);
});

test('whole games, played by chance and by the machine, always end well formed', () => {
  let seed = 7; const rnd = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const sound = s => {
    const st = T(s);
    VILLAGES.forEach((_, v) => { assert.ok(G.ill(st, v) <= G.beds(st, v)); assert.ok(st.sick[v].every(n => n >= 0)); });
    assert.ok(st.shelf.length === HERBS.length && st.shelf.every(n => n >= 0)); assert.ok(st.act >= 0 && st.free >= 0);
    for (const x of st.order) assert.ok(G.sum(st.bag[x]) <= G.carry(st, x));
    assert.ok(st.alarm <= G.ALARMS); assert.ok(st.t <= st.max); assert.ok(st.kit.length <= G.KITCHENS);
    assert.ok(JSON.stringify(s.table).length < 60000, 'small enough');
  };
  for (const n of [1, 2, 4, 9]) for (const auto of [true, false]) for (let g = 0; g < 3; g++) {
    const s = table(n, { level: g }); G.start(s, 100 * n + g + (auto ? 50 : 0)); let turns = 0, moves = 0;
    while (T(s).ph === 'play') {
      assert.ok(turns <= T(s).max, 'ends');
      const t = T(s).t;
      if (auto) assert.ok(G.auto(s));
      else {
        const st = T(s), v = rnd(18), a = rnd(3);
        const list = [['go', NEAR[st.at[st.turn]][rnd(NEAR[st.at[st.turn]].length)]], ['go', v], ['heal', a], ['gather'], ['gather'], ['deliver'], ['brew', a], ['kitchen'], ['bed'], ['turnaway', st.fc[0]?.[0] ?? v],
          ['help', st.help[0], ['wind', 'sheets'].includes(G.HELP[st.help[0]]) ? v : rnd(4)]];
        const m = rnd(30) && (st.act || st.free) ? list[rnd(list.length)] : ['end'];
        if (m[0] !== 'end') { const could = G.can(s, ...m); assert.equal(!!G.move(s, ...m), could, m.join()); }
        else assert.ok(G.move(s, 'end'));
        assert.ok(++moves < 20000);
      }
      if (T(s).t !== t || T(s).ph === 'over') turns++;
      sound(s); if (turns % 5 === 0 || T(s).ph === 'over') wire(s);
    }
    assert.ok(['cured', 'alarm', 'time'].includes(T(s).why)); assert.equal(T(s).won, T(s).why === 'cured' ? 1 : 0); wire(s);
  }
});
