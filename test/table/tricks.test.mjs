import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js'), T = await import('../../docs/tressette/game.js'), M = await import('../../docs/maraffone/game.js'), { seal, open } = await import('../../docs/table/common.js');
const id = i => 'pl' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31] + 'aaaa';
function table(n, opts = {}, G = T) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) if (i < 20) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i));
    else s.players[id(i)] = { id: id(i), rev: 1, name: 'P' + i, at: 1000 + i, left: 0 };
  s.me = id(0); C.claim(s); return s;
}
const card = (r, k) => k * 10 + r; // r: 0 ace, 1 two, 2 three, 3 four … 7 jack, 8 knight, 9 king
const CUPS = 0, COINS = 1, SWORDS = 2, CLUBS = 3;
/** Puts chosen cards into a started hand; `by` lists the hands in playing order. Forgets what the real deal declared. */
function rig(s, by, { br, deck = [] } = {}) {
  const st = s.table.st; st.order.forEach((p, i) => { st.hands[p] = seal(s, by[i]); }); st.deck = seal(s, deck); st.n = deck.length; if (br != null) st.br = br;
  st.decl = []; st.due = null; return st.order;
}
const start = (n, opts, G = T) => { const s = table(n, opts, G); assert.ok(G.start(s)); return s; };
/** A maraffone hand ready to play: suit named, hands chosen. */
function mara(n, by, br, opts) { const s = start(n, opts, M); assert.ok(M.call(s, br, M.turn(s))); rig(s, by); return s; }
const playAll = (s, idx, G = T) => { for (const i of idx) assert.ok(G.play(s, i, null, G.turn(s)), `play ${i}`); };
const pts = (s, p) => open(s, s.table.st.pts)[p] || 0;
const snap = s => structuredClone({ st: s.table.st, score: s.table.score });
const sorted = a => [...a].sort((x, y) => x - y);
const packsFor = n => (n === 2 ? 1 : Math.ceil(n / 5));

test('who takes a trick: 3 2 A R C F 7 6 5 4, then the briscola', () => {
  const t = (...c) => c.map((x, i) => ['p' + i, x]);
  const order = [2, 1, 0, 9, 8, 7, 6, 5, 4, 3];
  for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (a !== b) assert.equal(T.winner(t(card(order[a], 0), card(order[b], 0)), -1), a < b ? 'p0' : 'p1', `${order[a]} ${order[b]}`);
  assert.equal(T.winner(t(card(3, CUPS), card(2, SWORDS)), -1), 'p0', 'another suit is nothing without briscola');
  assert.equal(M.winner(t(card(2, CUPS), card(3, COINS)), COINS), 'p1', 'the lowest briscola beats a three');
  assert.equal(M.winner(t(card(3, CUPS), card(3, COINS), card(4, COINS), card(2, CUPS)), COINS), 'p2', 'the higher briscola');
  assert.equal(M.winner(t(card(3, CUPS), card(2, SWORDS), card(4, CUPS)), COINS), 'p2');
  assert.equal(M.winner(t(card(2, 0), card(2, 0)), COINS), 'p0', 'of two equal cards the first');
  assert.equal(T.winner(t(card(9, 0), card(2, 0), card(2, 0)), -1), 'p1');
  assert.equal(M.winner(t(card(0, CUPS), card(1, COINS), card(1, COINS)), COINS), 'p1');
});
test('card values in thirds: a pack is 32', () => {
  assert.deepEqual([...Array(10).keys()].map(r => T.thirds(card(r, 2))), [3, 1, 1, 0, 0, 0, 0, 1, 1, 1]);
  assert.equal(T.total([...Array(40).keys()]), 32);
});
test('the deck for every number of players', () => {
  for (let n = 2; n <= 60; n++) {
    const d = T.deckFor(n), packs = packsFor(n), count = c => d.filter(x => x === c).length;
    if (n === 2) assert.equal(d.length, 40); else { assert.equal(d.length % n, 0, `${n} divides`); assert.equal(d.length, 40 * packs - (40 * packs) % n, `${n}: no more left out than needed`); }
    assert.equal(count(card(3, COINS)), packs, `${n}: every 4 of coins`);
    for (let c = 0; c < 40; c++) if (![3, 4].includes(c % 10)) assert.equal(count(c), packs, `${n}: card ${c}`); else assert.ok(count(c) <= packs);
    if (d.filter(c => c % 10 === 4).length < 4 * packs) assert.equal(d.filter(c => c % 10 === 3).length, packs, `${n}: 5s only after the 4s`);
    assert.equal(T.total(d), 32 * packs);
  }
});
test('the deal: ten each for two, all cards otherwise, two alternating teams when even', () => {
  for (let n = 2; n <= 12; n++) {
    const s = start(n), st = s.table.st, hands = st.order.map(p => T.handOf(s, p)), each = n === 2 ? 10 : T.deckFor(n).length / n;
    assert.ok(hands.every(h => h.length === each), `${n}`); assert.equal(st.n, n === 2 ? 20 : 0); assert.equal(st.ph, 'play'); assert.equal(st.turn, st.order[0]);
    const sides = T.sides(st);
    if (n >= 4 && n % 2 === 0) assert.deepEqual(sides, [0, 1].map(k => st.order.filter((p, i) => i % 2 === k))); else assert.deepEqual(sides, st.order.map(p => [p]));
    assert.equal(T.start(s), null, 'not in the middle of a hand'); assert.equal(C.canUndo(s), false);
  }
  assert.equal(T.handOf(start(3), id(0)).length, 13); assert.equal(T.handOf(start(5), id(0)).length, 8);
  assert.equal(T.sides(start(4, { teams: 0 }).table.st).length, 4);
});
test('the suit led must be followed, anything when void', () => {
  const s = start(3), o = rig(s, [[card(4, CUPS), card(0, SWORDS)], [card(2, SWORDS), card(3, CUPS)], [card(2, CLUBS), card(9, SWORDS)]]);
  playAll(s, [0]); const hand = T.handOf(s, o[1]);
  assert.equal(T.fits(s.table.st, hand, 0), false); assert.equal(T.fits(s.table.st, hand, 1), true); assert.equal(T.play(s, 0, null, o[1]), null);
  playAll(s, [1]); assert.ok(T.fits(s.table.st, T.handOf(s, o[2]), 0)); assert.ok(T.fits(s.table.st, T.handOf(s, o[2]), 1)); playAll(s, [0]);
  assert.equal(s.table.st.last.w, o[0]); assert.ok(T.fits(s.table.st, T.handOf(s, o[0]), 0), 'whoever leads plays anything');
  const m = mara(2, [[card(4, CUPS), card(9, CLUBS)], [card(3, CUPS), card(2, COINS)]], COINS); playAll(m, [0], M);
  assert.equal(M.play(m, 1, null, M.turn(m)), null, 'a briscola does not replace following');
});
test('what a hand declares', () => {
  const strip = l => l.map(d => d.slice(0, 3)).sort();
  const aces = [0, 1, 2, 3].map(k => card(0, k)), nap = k => [card(2, k), card(1, k), card(0, k)];
  assert.deepEqual(T.declares([card(9, 0), card(0, 1), card(0, 2), card(1, 3), card(2, 0)]), []);
  assert.deepEqual(strip(T.declares(aces)), [['set', 0, 4]]);
  assert.deepEqual(strip(T.declares(aces.slice(1))), [['set', 0, 3]]);
  assert.deepEqual(strip(T.declares([card(2, 0), card(2, 1), card(2, 3)])), [['set', 2, 3]]);
  assert.deepEqual(strip(T.declares([card(1, 0), card(1, 1), card(1, 3)])), [['set', 1, 3]]);
  assert.deepEqual(strip(T.declares(nap(SWORDS))), [['nap', SWORDS, 3]]);
  assert.deepEqual(strip(T.declares([...nap(0), ...nap(2)])), [['nap', 0, 3], ['nap', 2, 3]]);
  assert.deepEqual(strip(T.declares([...nap(CUPS), card(0, 1), card(0, 2)])), [['nap', CUPS, 3], ['set', 0, 3]], 'the ace of cups counts twice');
  assert.deepEqual(strip(T.declares([0, 0, 0, 0, 0].map((r, i) => card(0, i % 4)))), [['set', 0, 5]], 'more packs');
  const set = T.declares(aces.slice(1))[0]; assert.deepEqual(sorted(set[3]), aces.slice(1));
});
test('what only the new card makes', () => {
  const strip = (h, c) => T.declares(h, c).map(d => d.slice(0, 3)).sort();
  const aces = [0, 1, 2, 3].map(k => card(0, k));
  assert.deepEqual(strip(aces.slice(0, 3), aces[2]), [['set', 0, 3]]);
  assert.deepEqual(strip(aces, aces[3]), [['set', 0, 4]], 'a fourth ace after three');
  assert.deepEqual(strip([card(2, 0), card(1, 0), card(0, 0)], card(0, 0)), [['nap', 0, 3]]);
  assert.deepEqual(strip([card(2, 0), card(1, 0), card(0, 0)], card(2, 0)), [['nap', 0, 3]]);
  assert.deepEqual(strip([...aces.slice(0, 3), card(9, 1)], card(9, 1)), [], 'nothing new from a king');
  assert.deepEqual(strip([card(2, 0), card(1, 0), card(0, 0), card(4, 0)], card(4, 0)), []);
  assert.deepEqual(strip([card(2, 0), card(1, 0), card(0, 0), card(2, 1)], card(2, 1)), [], 'the old napoletana is not said again');
  assert.deepEqual(strip([...aces.slice(0, 3), card(1, 2)], card(1, 2)), []);
});
test('declarations: two say them after the deal, more players at the end of the first trick', () => {
  for (const n of [2, 4, 5]) {
    let seen = 0;
    for (let k = 0; k < 1500 && seen < 3; k++) {
      const s = start(n), st = s.table.st, want = st.order.flatMap(p => T.declares(T.handOf(s, p)).map(d => [p, ...d])); if (!want.length) continue;
      seen++;
      if (n === 2) { assert.deepEqual(st.decl, want); continue; }
      for (let i = 0; i < n; i++) { assert.deepEqual(s.table.st.decl, [], 'not yet'); assert.ok(T.auto(s)); }
      assert.deepEqual(s.table.st.decl, want); assert.ok(T.auto(s)); assert.deepEqual(s.table.st.decl, want, 'only once');
    }
    assert.equal(seen, 3, `${n}`);
  }
  for (let k = 0; k < 50; k++) { const s = start(2, {}, M); M.call(s, 0, M.turn(s)); assert.ok(s.table.st.decl.every(d => d[1] === 'mar'), 'no napoletana in maraffone'); }
});
test('two players: both draw after each trick, the winner first, and undo gives the same cards', () => {
  const s = start(2), o = rig(s, [[card(3, CUPS), card(2, SWORDS), card(1, SWORDS)], [card(0, CUPS), card(9, CLUBS), card(8, CLUBS)]], { deck: [card(0, SWORDS), card(5, CLUBS), card(6, 1), card(7, 1)] });
  playAll(s, [0]); const before = snap(s); playAll(s, [0]); let st = s.table.st;
  assert.equal(st.last.w, o[1]); assert.equal(st.turn, o[1]); assert.deepEqual(st.drew, [[o[1], card(0, SWORDS)], [o[0], card(5, CLUBS)]]); assert.equal(st.n, 2);
  assert.ok(T.handOf(s, o[1]).includes(card(0, SWORDS))); assert.ok(T.handOf(s, o[0]).includes(card(5, CLUBS))); assert.equal(T.handOf(s, o[0]).length, 3);
  assert.deepEqual(st.decl, []); const after = snap(s);
  assert.ok(C.undo(s)); assert.deepEqual(snap(s), before); playAll(s, [0]); assert.deepEqual(s.table.st.drew, after.st.drew);
  assert.equal(s.table.st.n, 2);
});
test('two players: a drawn card completes a declaration, said at once', () => {
  const s = start(2), o = rig(s, [[card(3, CLUBS), card(2, SWORDS), card(1, SWORDS)], [card(4, CLUBS), card(0, CUPS), card(0, COINS), card(0, CLUBS)]], { deck: [card(0, SWORDS), card(5, CUPS)] });
  playAll(s, [0, 0]); const st = s.table.st; assert.equal(st.last.w, o[1], '5 beats 4');
  assert.deepEqual(st.drew[0], [o[1], card(0, SWORDS)]);
  assert.deepEqual(st.decl.map(d => d.slice(0, 4)), [[o[1], 'set', 0, 4]], 'the fourth ace');
  const t = start(2), p = rig(t, [[card(3, CLUBS), card(2, SWORDS), card(1, SWORDS)], [card(4, CLUBS), card(9, CUPS)]], { deck: [card(6, CUPS), card(0, SWORDS)] });
  playAll(t, [0, 0]); assert.deepEqual(t.table.st.decl.map(d => d.slice(0, 4)), [[p[0], 'nap', SWORDS, 3]], 'the loser draws second and has the napoletana');
});
test('maraffone: the 4 of coins begins the first hand, then one further each hand', () => {
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 8; k++) {
    const s = start(n, {}, M), st = s.table.st, four = card(3, COINS), holders = st.order.filter(p => M.handOf(s, p).includes(four));
    if (n > 2) assert.ok(holders.length >= 1);
    if (holders.length) assert.ok(M.handOf(s, st.order[0]).includes(four), `${n}: ${holders.length}`);
    assert.equal(st.ph, 'suit'); assert.equal(st.turn, st.order[0]);
    if (k) continue;
    let was = st.order;
    for (let r = 2; r <= 4; r++) {
      while (M.turn(s)) assert.ok(M.auto(s)); if (s.table.st.win) break;
      assert.ok(M.start(s)); assert.equal(s.table.st.r, r); assert.deepEqual(s.table.st.order, [...was.slice(1), was[0]]); assert.equal(s.table.st.turn, was[1]); was = s.table.st.order;
    }
  }
});
test('maraffone: whoever begins names the briscola, then leads', () => {
  const s = start(4, {}, M), o = s.table.st.order; assert.equal(s.table.st.br, -1);
  assert.equal(M.play(s, 0, null, o[0]), null, 'first the suit'); assert.equal(M.call(s, 1, o[1]), null); assert.equal(M.call(s, 4, o[0]), null); assert.equal(M.call(s, -1, o[0]), null);
  const before = snap(s); assert.ok(M.call(s, 2, o[0])); assert.equal(s.table.st.ph, 'play'); assert.equal(s.table.st.br, 2); assert.equal(s.table.st.turn, o[0]);
  assert.equal(M.call(s, 1, o[0]), null, 'only once'); assert.ok(C.undo(s)); assert.deepEqual(snap(s), before);
  assert.equal(start(4).table.st.br, -1); assert.equal(T.call(start(4), 1), null, 'no suit to name in tressette');
});
const MAR = [card(0, SWORDS), card(1, SWORDS), card(2, SWORDS)], filler = k => [card(4, k), card(5, k), card(6, k)];
const marOf = s => s.table.st.decl.filter(d => d[1] === 'mar').map(d => d.slice(0, 4));
test('maraffa: announced with the first card of its holder, 3 points', () => {
  const s = mara(4, [filler(0), [...MAR], filler(1), filler(3)], SWORDS), o = s.table.st.order;
  playAll(s, [0], M); assert.deepEqual(marOf(s), [], 'not before they play'); playAll(s, [0], M); assert.deepEqual(marOf(s), [[o[1], 'mar', SWORDS, 3]]);
  playAll(s, [0, 0], M); for (let i = 0; i < 20 && M.turn(s); i++) M.auto(s); assert.equal(marOf(s).length, 1);
  const res = s.table.st.res; assert.equal(res.s.find(x => x[0].includes(o[1]))[2], 3);
  const other = mara(4, [filler(0), [...MAR], filler(1), filler(3)], CLUBS); playAll(other, [0, 0], M); assert.deepEqual(marOf(other), [], 'not the briscola');
  const t = start(4); rig(t, [[...MAR], filler(0), filler(1), filler(3)]); playAll(t, [0, 0, 0, 0]); assert.deepEqual(marOf(t), [], 'none in tressette');
});
test('maraffa only by leading the ace, when chosen', () => {
  const opt = { maraffa: 1 };
  const no = mara(4, [filler(0), [...MAR], filler(1), filler(3)], SWORDS, opt); playAll(no, [0, 0, 0, 0], M); assert.deepEqual(marOf(no), [], 'not the beginner');
  for (const [i, n] of [[0, 1], [1, 0], [2, 0]]) {
    const s = mara(4, [[...MAR], filler(0), filler(1), filler(3)], SWORDS, opt), o = s.table.st.order;
    playAll(s, [i], M); assert.deepEqual(marOf(s), n ? [[o[0], 'mar', SWORDS, 3]] : [], `leading card ${i}`);
    playAll(s, [0, 0, 0], M); for (let k = 0; k < 20 && M.turn(s); k++) M.auto(s); assert.equal(marOf(s).length, n, 'never later');
  }
  const a = mara(4, [[card(0, SWORDS), card(4, CUPS)], filler(0), filler(1), filler(3)], SWORDS, opt); playAll(a, [0], M); assert.deepEqual(marOf(a), [], 'an ace alone');
  const free = mara(4, [[...MAR], filler(0), filler(1), filler(3)], SWORDS); playAll(free, [2], M); assert.equal(marOf(free).length, 1, 'any first card by default');
  const au = mara(4, [[...MAR], filler(0), filler(1), filler(3)], SWORDS, opt); assert.ok(M.auto(au)); assert.equal(marOf(au).length, 1, 'the simple player leads the ace');
});
test('signals: only the leader, only in teams, only when on, and true', () => {
  for (const G of [T, M]) {
    const deal = (n, opts) => { const s = start(n, opts, G); if (G === M) assert.ok(G.call(s, CLUBS, G.turn(s))); const hand = [card(2, CUPS), card(9, CUPS), card(0, SWORDS), card(1, COINS), card(2, COINS)]; rig(s, Array.from({ length: n }, () => [...hand])); return s; };
    const say = (s, i, sig) => G.play(s, i, sig, G.turn(s));
    let s = deal(4); assert.equal(say(s, 0, 'volo'), null, 'another cup is left'); assert.equal(say(s, 3, 'striscio'), null, 'only a three is left'); assert.equal(say(s, 2, 'striscio'), null, 'no sword left'); assert.equal(say(s, 0, 'hello'), null);
    assert.ok(say(s, 0, 'striscio'), 'a king is low'); assert.equal(s.table.st.sig, 'striscio'); assert.equal(say(s, 0, 'busso'), null, 'only whoever leads');
    assert.ok(say(s, 0, null)); assert.equal(s.table.st.sig, 'striscio'); playAll(s, [0, 0], G); assert.equal(s.table.st.sig, null); assert.equal(s.table.st.last.sig, 'striscio');
    s = deal(4); assert.ok(say(s, 2, 'volo')); assert.equal(s.table.st.sig, 'volo');
    for (const i of [0, 1, 2, 3, 4]) assert.ok(say(deal(4), i, 'busso'), 'busso is always fine');
    assert.equal(say(deal(2), 2, 'busso'), null); assert.equal(say(deal(3), 2, 'busso'), null); assert.equal(say(deal(5), 2, 'busso'), null);
    assert.equal(say(deal(4, { teams: 0 }), 2, 'busso'), null); assert.equal(say(deal(4, { signals: 0 }), 2, 'busso'), null);
  }
});
test('scoring: thirds floored for each side, the last trick, declarations', () => {
  for (const [a, b] of [[0, 0], [1, 2], [2, 4], [3, 5], [5, 0]]) {
    const s = start(4, { capot: 0 }), o = rig(s, [[card(2, CUPS)], [card(0, CUPS)], [card(9, CUPS)], [card(3, CUPS)]]); // 1 + 3 + 1 thirds, the last trick 3 more
    s.table.st.pts = seal(s, { [o[0]]: a, [o[1]]: b }); playAll(s, [0, 0, 0, 0]); const st = s.table.st; assert.equal(st.ph, 'over');
    const first = st.res.s.find(x => x[0].includes(o[0])), second = st.res.s.find(x => x[0].includes(o[1]));
    assert.equal(first[1], a + 8); assert.equal(first[3], Math.floor((a + 8) / 3)); assert.equal(second[3], Math.floor(b / 3));
    for (const p of [o[0], o[2]]) assert.equal(s.table.score[p] || 0, first[3]); for (const p of [o[1], o[3]]) assert.equal(s.table.score[p] || 0, second[3]);
    assert.equal(st.res.last, o[0]);
  }
  const s = start(2, { capot: 0 }), o = rig(s, [[card(2, CUPS)], [card(0, CUPS)]]); s.table.st.decl = [[o[1], 'set', 0, 4, []], [o[1], 'nap', 0, 3, []]]; playAll(s, [0, 0]);
  const loser = s.table.st.res.s.find(x => x[0][0] === o[1]); assert.deepEqual([loser[1], loser[2], loser[3]], [0, 7, 7]); assert.equal(s.table.score[o[1]], 7); assert.equal(s.table.score[o[0]], 2);
});
test('one pack, two sides: exactly 11 points plus what was declared', () => {
  for (const G of [T, M]) for (let k = 0; k < 60; k++) {
    const s = start(k % 2 ? 4 : 2, {}, G); while (G.turn(s)) assert.ok(G.auto(s)); const { res, decl } = s.table.st;
    assert.equal(res.s.length, 2); assert.equal(res.s[0][1] + res.s[1][1], 35);
    assert.equal(res.s[0][3] + res.s[1][3], 11 + decl.reduce((n, d) => n + d[3], 0));
  }
});
test('the game: reach the goal at the end of a hand, the higher wins, a tie plays on', () => {
  // 4 players, one trick: side 0 takes 8 thirds = 2 points, side 1 none
  const run = (a, b) => { const s = start(4, { goal: 11, capot: 0 }), o = rig(s, [[card(2, CUPS)], [card(0, CUPS)], [card(9, CUPS)], [card(3, CUPS)]]); s.table.score = Object.fromEntries(o.map((p, i) => [p, i % 2 ? b : a])); playAll(s, [0, 0, 0, 0]); return [s, o]; };
  let [s, o] = run(8, 3); assert.equal(s.table.st.win, undefined, '10 is short');
  [s, o] = run(9, 3); assert.deepEqual(s.table.st.win, [o[0], o[2]]);
  [s, o] = run(12, 13); assert.deepEqual(s.table.st.win, [o[0], o[2]], '14 beats 13');
  [s, o] = run(12, 20); assert.deepEqual(s.table.st.win, [o[1], o[3]]);
  [s, o] = run(10, 12); assert.equal(s.table.st.win, undefined, '12 all'); assert.ok(T.start(s)); assert.equal(s.table.score[o[0]], 12); assert.equal(s.table.score[o[1]], 12);
});
test('cappotto: one side took every trick, no extra points', () => {
  const s = start(4), o = rig(s, [[card(2, CUPS), card(2, SWORDS)], [card(3, CUPS), card(3, SWORDS)], [card(4, CUPS), card(4, SWORDS)], [card(5, CUPS), card(5, SWORDS)]]);
  playAll(s, [0, 0, 0, 0, 0, 0, 0, 0]); const res = s.table.st.res; assert.deepEqual(res.all, [o[0], o[2]]); assert.equal(res.s.find(x => x[0].includes(o[0]))[3], 1, '2 threes and the last trick: 5 thirds');
  const t = start(4); rig(t, [[card(2, CUPS), card(3, SWORDS)], [card(3, CUPS), card(2, SWORDS)], [card(4, CUPS), card(4, SWORDS)], [card(5, CUPS), card(5, SWORDS)]]);
  playAll(t, [0, 0, 0, 0, 0, 0, 0, 0]); assert.equal(t.table.st.res.all, null);
});
test('only whoever has the turn, or the leader', () => {
  const s = start(3), st = s.table.st, other = st.order.find(p => p !== st.turn && p !== id(0));
  s.me = other; assert.equal(T.play(s, 0, null, st.turn), null); assert.equal(T.play(s, 0), null);
  s.me = id(0); assert.equal(T.play(s, 99, null, st.turn), null); assert.equal(T.play(s, 0, null, other), null); assert.equal(T.play(s, 0.5, null, st.turn), null);
  assert.ok(T.play(s, 0, null, st.turn), 'the leader plays for them');
  const t = start(3), who = t.table.st.turn; t.me = who; assert.ok(T.play(t, 0), 'their own turn');
  const m = start(3, {}, M), b = m.table.st.turn; m.me = m.table.st.order.find(p => p !== b && p !== id(0)); assert.equal(M.call(m, 0, b), null); assert.equal(M.call(m, 0), null);
  m.me = id(0); assert.ok(M.call(m, 0, b));
});
test('undo through the end of the hand gives back the state and the score', () => {
  for (const G of [T, M]) for (const n of [2, 4, 5]) {
    const s = start(n, {}, G); let before;
    while (G.turn(s)) { before = snap(s); assert.ok(G.auto(s)); }
    const done = snap(s); assert.equal(done.st.ph, 'over'); assert.ok(C.undo(s)); assert.deepEqual(snap(s), before); assert.ok(G.auto(s)); assert.deepEqual(s.table.score, done.score); assert.deepEqual(s.table.st.res, done.st.res);
  }
});

function check(s, G, deal) {
  const st = s.table.st, all = sorted([...st.order.flatMap(p => G.handOf(s, p)), ...open(s, st.deck), ...Object.values(open(s, st.got)).flat(), ...st.trick.map(p => p[1])]);
  assert.deepEqual(all, deal, 'every card exactly once'); assert.equal(open(s, st.deck).length, st.n);
  const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network');
  const len = JSON.stringify(s.table).length; assert.ok(len < 55000, `${len} bytes`); return len;
}
function game(n, G, opts, { leave = false } = {}) {
  const s = table(n, opts, G); let rounds = 0, gone = false;
  for (;;) {
    assert.ok(G.start(s), 'a new hand'); rounds++; const players = s.table.st.order.length, packs = packsFor(players);
    const deal = sorted([...s.table.st.order.flatMap(p => G.handOf(s, p)), ...open(s, s.table.st.deck)]);
    assert.equal(deal.length, G.deckFor(players).length); assert.equal(G.total(deal), 32 * packs);
    let guard = 2000, moves = 0; check(s, G, deal);
    while (G.turn(s)) {
      assert.ok(guard--, 'the hand ends');
      if (leave && !gone && moves === 3) { const p = G.turn(s) === id(0) ? id(1) : G.turn(s); s.players[p].left = 1; gone = true; }
      const before = snap(s); assert.ok(G.auto(s), `a move in ${s.table.st.ph}`); moves++;
      if (moves % 7 === 1 && C.canUndo(s)) { assert.ok(C.undo(s)); assert.deepEqual(snap(s), before); assert.ok(G.auto(s)); }
      check(s, G, deal);
    }
    const st = s.table.st; assert.equal(st.ph, 'over');
    assert.equal(st.res.c.flat().length, deal.length); assert.equal(st.res.s.reduce((a, x) => a + x[1], 0), 32 * packs + 3);
    for (const x of st.res.s) assert.equal(x[3], Math.floor(x[1] / 3) + x[2]);
    if (st.win) { const score = ids => Math.max(...ids.map(p => s.table.score[p] || 0)); assert.ok(score(st.win) >= s.table.opts.goal); assert.equal(st.res.s.filter(x => score(x[0]) >= score(st.win)).length, 1); return rounds; }
    assert.ok(rounds < 300, 'the game ends');
  }
}
test('whole games with 2 to 12 players, also with one leaving', () => {
  for (const G of [T, M]) for (let n = 2; n <= 12; n++) for (const leave of [false, true]) game(n, G, { goal: G === T ? 11 : 21, teams: n % 4 === 2 && leave ? 0 : 1, maraffa: n % 2 }, { leave: leave && n > 2 });
  for (let n = 4; n <= 12; n += 2) game(n, T, { goal: 11, teams: 0 });
});
test('40 and 60 players', () => {
  for (const G of [T, M]) for (const n of [40, 60]) { game(n, G, { goal: G === T ? 11 : 21 }, { leave: true }); game(n, G, { goal: G === T ? 11 : 21, teams: 0 }); }
});

test('cappotto, stramazzo and the same by one player win the game at once', () => {
  const L = (...r) => r.map((x, k) => card(x, k)), run = (hands, opts = {}, n = 4, G = T) => { const s = start(n, opts, G), o = rig(s, hands); while (G.turn(s)) playAll(s, [G.fits(s.table.st, G.handOf(s, G.turn(s)), 0) ? 0 : 1], G); return [s, o]; };
  // one player takes both tricks
  let [s, o] = run([L(2, 2), L(0, 3), L(3, 4), L(4, 5)]); assert.deepEqual(s.table.st.res.big, ['cappottone', 6, [o[0]]]); assert.deepEqual(s.table.st.win, [o[0], o[2]]); assert.equal(s.table.score[o[0]], 21); assert.equal(s.table.score[o[2]], 21); assert.equal(s.table.score[o[1]], undefined);
  // the two partners take a trick each: the second cards are led by o[0] and taken by o[2]
  [s, o] = run([L(2, 3), L(0, 4), L(3, 2), L(4, 0)]); assert.deepEqual(s.table.st.res.big, ['cappotto', 2, [o[0], o[2]]]);
  // one player has every point, an opponent takes an empty last trick
  [s, o] = run([L(2, 3), L(0, 6), L(4, 4), L(3, 5)]); assert.deepEqual(s.table.st.res.big, ['stramazzone', 8, [o[0]]], 'the last trick does not count for the others'); assert.deepEqual(s.table.st.win, [o[0], o[2]]);
  // an opponent has a full point
  [s, o] = run([L(2, 3), L(1, 0), L(0, 4), L(3, 5)]); assert.equal(s.table.st.res.big, null); assert.equal(s.table.st.win, undefined);
  // both partners have a point, the others none: stramazzo
  [s, o] = run([[card(2, 0), card(3, 1), card(3, 2)], [card(0, 0), card(4, 1), card(6, 2)], [card(3, 0), card(0, 1), card(4, 2)], [card(4, 0), card(5, 1), card(5, 2)]]);
  assert.equal(s.table.st.res.big?.[0], 'stramazzo'); assert.deepEqual(s.table.st.res.won, [o[0], o[2]]);
  [s, o] = run([L(2, 2), L(0, 3), L(3, 4), L(4, 5)], { capot: 0 }); assert.equal(s.table.st.win, undefined); assert.equal(s.table.score[o[0]], 2, 'only the usual points'); assert.ok(C.undo(s)); assert.equal(s.table.st.ph, 'play');
  [s] = run([L(2), L(3), L(4)], {}, 3); assert.equal(s.table.st.res.big, null, 'not between three');
  const m = mara(4, [L(2), L(3), L(4), L(5)], CUPS); playAll(m, [0, 0, 0, 0], M); assert.equal(m.table.st.res.big, null, 'not in maraffone');
});
test('calling out: right wins, wrong gives the game to the others', () => {
  for (const [score, own, ok] of [[18, 9, 1], [18, 8, 0], [18, 6, 0]]) for (const G of [T, M]) {
    const s = start(4, { goal: 21 }, G); if (G === M) assert.ok(M.call(s, 0, M.turn(s))); const st = s.table.st, o = st.order; st.decl = []; assert.equal(G.canClaim(s), false, 'not before anything is taken');
    st.took = { [o[0]]: 2 }; st.pts = seal(s, { [o[0]]: own - 3, [o[2]]: 3, [o[1]]: 12 }); s.table.score = Object.fromEntries(o.map((p, i) => [p, i % 2 ? 19 : score])); const before = snap(s);
    assert.ok(G.canClaim(s)); s.me = o[1]; if (o[1] !== id(0)) assert.equal(G.claim(s), null, 'only with the turn'); s.me = o[0]; assert.ok(G.claim(s));
    const now = s.table.st, won = ok ? [o[0], o[2]] : [o[1], o[3]]; assert.equal(now.ph, 'over'); assert.deepEqual(now.win, won); assert.deepEqual(now.res.won, won); assert.deepEqual(now.res.claim, [o[0], ok, 18 + Math.floor(own / 3)]);
    for (const p of o) assert.equal(s.table.score[p], won.includes(p) ? (ok ? 21 : 23) : ok ? 19 : score, 'only the winners score, so they are first');
    const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d); assert.ok(C.undo(s)); assert.deepEqual(snap(s), before);
  }
  const s = start(4, { goal: 21, claim: 0 }); s.table.st.took = { [s.table.st.order[0]]: 1 }; s.table.score = { [s.table.st.order[0]]: 20 }; assert.equal(T.canClaim(s), false, 'turned off'); s.table.opts.claim = 1; assert.ok(T.canClaim(s)); s.table.score[s.table.st.order[0]] = 9; assert.equal(T.canClaim(s), false, 'it can not be true');
  const t = start(3); t.table.st.took = { [t.table.st.order[0]]: 1 }; t.table.score = { [t.table.st.order[0]]: 20 }; assert.equal(T.canClaim(t), false, 'two sides only');
  const two = start(2, { goal: 11 }); playAll(two, [0]); while (two.table.st.trick.length) assert.ok(T.auto(two)); assert.ok(T.canClaim(two)); assert.ok(T.claim(two, T.turn(two))); assert.equal(two.table.st.win.length, 1);
});
