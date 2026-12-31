import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js'), G = await import('../../docs/briscola/game.js'), { seal, open } = await import('../../docs/table/common.js');
const id = i => 'pl' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31] + 'aaaa';
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) if (i < 20) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i));
    else s.players[id(i)] = { id: id(i), rev: 1, name: 'P' + i, at: 1000 + i, left: 0 };
  s.me = id(0); C.claim(s); return s;
}
const card = (r, k) => k * 10 + r; // r: 0 ace, 1 two, 2 three … 9 king
/** Puts chosen cards into a started round; `by` lists the hands in playing order. */
function rig(s, by, { br, deck = [] } = {}) {
  const st = s.table.st; st.order.forEach((p, i) => { st.hands[p] = seal(s, by[i]); }); st.deck = seal(s, deck); st.n = deck.length; if (br != null) st.br = br;
  return st.order;
}
const playAll = (s, idx) => { for (const i of idx) assert.ok(G.play(s, i, G.turn(s))); };

test('who takes a trick', () => {
  const t = (...c) => c.map((x, i) => ['p' + i, x]);
  assert.equal(G.winner(t(card(9, 0), card(2, 0)), 1), 'p1', 'the three beats the king');
  assert.equal(G.winner(t(card(2, 0), card(0, 0)), 1), 'p1', 'the ace beats the three');
  assert.equal(G.winner(t(card(7, 0), card(6, 0)), 1), 'p0', 'the jack beats the 7');
  assert.equal(G.winner(t(card(1, 0), card(0, 2)), 1), 'p0', 'another suit is nothing');
  assert.equal(G.winner(t(card(0, 0), card(1, 1), card(2, 0)), 1), 'p1', 'the lowest briscola beats an ace');
  assert.equal(G.winner(t(card(3, 1), card(4, 1), card(5, 1)), 1), 'p2');
  assert.equal(G.winner(t(card(0, 0), card(0, 0)), 1), 'p0', 'of two equal cards the first');
  assert.equal([...Array(40).keys()].reduce((n, c) => n + G.points(c), 0), 120);
});
test('the deck for every number of players', () => {
  for (let n = 2; n <= 60; n++) {
    const d = G.deckFor(n), packs = Math.ceil(n / 6); assert.equal(d.length % n, 0, `${n}`); assert.ok(d.length >= 3 * n && d.length <= 40 * packs);
    assert.equal(d.reduce((a, c) => a + G.points(c), 0), 120 * packs, 'no points left out');
    assert.ok(d.every(c => d.filter(x => x === c).length <= packs));
  }
  assert.equal(G.deckFor(3).length, 39); assert.equal(G.deckFor(6).length, 36); assert.equal(G.deckFor(4).length, 40);
});
test('the deal: three cards, the briscola under the deck', () => {
  const s = table(2); assert.ok(G.start(s)); const st = s.table.st, d = open(s, st.deck);
  assert.equal(st.ph, 'play'); assert.equal(st.n, 34); assert.equal(d.at(-1), st.top); assert.equal(st.br, Math.floor(st.top / 10)); assert.equal(st.turn, st.order[0]); assert.equal(st.dealer, st.order[1]);
  assert.equal(G.start(s), null, 'not in the middle of a round'); assert.equal(C.canUndo(s), false, 'no new deal by undo');
});
test('a trick: points, the winner draws first, undo also after new cards', () => {
  const s = table(3); G.start(s); const A = card(0, 0), K = card(9, 0), low = card(1, 2), o = rig(s, [[A, card(3, 2), card(4, 2)], [K, card(5, 2), card(6, 2)], [low, card(7, 3), card(8, 3)]], { br: 2, deck: [card(0, 3), card(2, 3), card(9, 3)] });
  playAll(s, [0]); const before = structuredClone(s.table.st); playAll(s, [0]); assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); playAll(s, [0, 0]);
  const st = s.table.st; assert.equal(st.last.w, o[2], 'the 2 of briscola'); assert.equal(open(s, st.pts)[o[2]], 15); assert.equal(st.turn, o[2]); assert.equal(st.n, 0);
  assert.deepEqual([o[2], o[0], o[1]].map(p => G.handOf(s, p).at(-1)), [card(0, 3), card(2, 3), card(9, 3)]);
  assert.ok(C.undo(s)); assert.equal(s.table.st.trick.length, 2); playAll(s, [0]); assert.deepEqual([o[2], o[0], o[1]].map(p => G.handOf(s, p).at(-1)), [card(0, 3), card(2, 3), card(9, 3)], 'the same cards again');
});
test('a round in two teams: the pair with more points gets it, a tie gives nothing', () => {
  for (const [a, b, won] of [[card(0, 0), card(2, 0), 0], [card(1, 0), card(1, 1), -1]]) {
    const s = table(4, { goal: 1 }); G.start(s); assert.equal(s.table.st.tm, 1); const o = rig(s, [[a], [b], [card(1, 2)], [card(3, 3)]], { br: 3 });
    if (won === 0) rig(s, [[a], [card(1, 2)], [b], [card(3, 1)]], { br: 3 });
    playAll(s, [0, 0, 0, 0]); const st = s.table.st; assert.equal(st.ph, 'over');
    if (won === 0) { assert.deepEqual(st.res.won, [o[0], o[2]]); assert.deepEqual(st.win, [o[0], o[2]]); assert.equal(s.table.score[o[0]], 1); assert.equal(s.table.score[o[1]], undefined); } else { assert.equal(st.win, undefined); assert.deepEqual(s.table.score, {}); }
    assert.ok(C.undo(s)); assert.equal(s.table.st.ph, 'play'); assert.deepEqual(s.table.score, {});
  }
  const s = table(4, { teams: 0 }); G.start(s); assert.equal(s.table.st.tm, 0); assert.equal(G.sides(s.table.st).length, 4);
});
test('the next round: the deal moves on and the points stay', () => {
  const s = table(3); G.start(s); while (G.turn(s)) assert.ok(G.auto(s)); const was = s.table.st, score = { ...s.table.score };
  assert.ok(G.start(s)); assert.equal(s.table.st.r, 2); assert.equal(s.table.st.dealer, was.order[0]); assert.equal(s.table.st.order[0], was.order[1]); assert.deepEqual(s.table.score, score);
});

const auction = (s, ...says) => { for (const v of says) assert.ok(G.bid(s, v, G.turn(s)), v); };
test('the auction: lower cards, then more points, the last one names the suit', () => {
  const s = table(5); G.start(s); const o = s.table.st.order; assert.equal(s.table.st.ph, 'bid'); assert.equal(s.table.st.turn, o[0]); assert.ok(o.every(p => G.handOf(s, p).length === 8));
  auction(s, 'r2', 'pass'); assert.equal(G.bid(s, 'r2', G.turn(s)), null, 'must be lower'); assert.equal(G.bid(s, 'r1', G.turn(s)), null); assert.equal(G.bid(s, 'n70', G.turn(s)), null);
  auction(s, 'r9'); assert.equal(G.bid(s, 'n61', G.turn(s)), null); assert.equal(G.bid(s, 'n121', G.turn(s)), null);
  auction(s, 'n62', 'n67', 'pass', 'pass', 'pass'); let st = s.table.st; assert.equal(st.ph, 'suit'); assert.equal(st.turn, o[4]); assert.equal(st.bid.need, 67);
  assert.equal(G.call(s, 4, o[4]), null); assert.ok(G.call(s, 2, o[4])); st = s.table.st; assert.equal(st.called, card(1, 2)); assert.equal(st.br, 2); assert.equal(st.turn, o[0]);
  assert.ok(G.handOf(s, open(s, st.mate)).includes(st.called)); assert.equal(st.shown, null);
});
test('everybody passes: deal again, the dealer moves on', () => {
  const s = table(5); G.start(s); const o = s.table.st.order; auction(s, 'pass', 'pass', 'pass', 'pass'); assert.equal(s.table.st.ph, 'bid'); auction(s, 'pass');
  assert.equal(s.table.st.res.passed, 1); assert.deepEqual(s.table.score, {}); assert.ok(G.start(s)); assert.equal(s.table.st.order[4], o[0]);
});
test('call game scores: with a partner and alone, won and lost', () => {
  for (const alone of [0, 1]) for (const win of [1, 0]) {
    const s = table(5); G.start(s); const o = s.table.st.order; auction(s, 'r0', 'pass', 'pass', 'pass', 'pass');
    const lows = [card(1, 1), card(3, 1), card(4, 1), card(5, 1), card(6, 1)], hands = lows.map(c => [c]), called = card(0, 0), holder = alone ? 0 : 2;
    hands[holder] = [called]; rig(s, hands); assert.ok(G.call(s, 0, o[0])); assert.equal(open(s, s.table.st.mate), o[holder]);
    const t = s.table.st; t.pts = seal(s, win ? { [o[0]]: 61 - 11, [o[1]]: 70 } : { [o[1]]: 70 }); // the last trick is worth 11 to the caller's side
    playAll(s, [0, 0, 0, 0, 0]); const st = s.table.st; assert.equal(st.ph, 'over'); assert.equal(st.shown, o[holder]); assert.equal(st.res.made, win);
    const want = alone ? [4, -1, -1, -1, -1] : [2, -1, 1, -1, -1]; assert.deepEqual(o.map(p => s.table.score[p]), want.map(v => v * (win ? 1 : -1))); assert.equal(st.win, undefined);
  }
});
test('only whoever has the turn, or the leader, may play', () => {
  const s = table(3); G.start(s); const st = s.table.st, other = st.order.find(p => p !== st.turn && p !== id(0));
  s.me = other; assert.equal(G.play(s, 0, st.turn), null); assert.equal(G.play(s, 0), null); s.me = id(0); assert.equal(G.play(s, 7, st.turn), null); assert.equal(G.play(s, 0, other), null);
});

function check(s, deal) {
  const st = s.table.st, all = [...st.order.flatMap(p => G.handOf(s, p)), ...open(s, st.deck), ...open(s, st.pile), ...st.trick.map(p => p[1])].sort((a, b) => a - b);
  assert.deepEqual(all, deal, 'every card exactly once'); assert.equal(open(s, st.deck).length, st.n);
  const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network'); return JSON.stringify(d).length;
}
function game(n, opts, { leave = false } = {}) {
  const s = table(n, opts); let rounds = 0, big = 0, gone = false; n = C.seats(s).length; // the shell seats at most C.MAX_PLAYERS
  for (;;) {
    assert.ok(G.start(s)); rounds++; const deal = G.deckFor(s.table.st.order.length).sort((a, b) => a - b);
    // deckFor picks which suits lose a 2 by chance, so the cards of this deal are read from the table
    const real = [...s.table.st.order.flatMap(p => G.handOf(s, p)), ...open(s, s.table.st.deck)].sort((a, b) => a - b); assert.equal(real.length, deal.length);
    let guard = 2000, moves = 0;
    while (G.turn(s)) {
      assert.ok(guard--, 'the round ends');
      if (leave && !gone && moves === 3) { const p = G.turn(s) === id(0) ? id(1) : G.turn(s); s.players[p].left = 1; gone = true; }
      const before = structuredClone({ st: s.table.st, score: s.table.score }); assert.ok(G.auto(s), `a move in ${s.table.st.ph}`); moves++;
      if (moves % 7 === 1 && C.canUndo(s)) { assert.ok(C.undo(s)); assert.deepEqual({ st: s.table.st, score: s.table.score }, before); assert.ok(G.auto(s)); }
      big = Math.max(big, check(s, real));
    }
    const st = s.table.st; assert.equal(st.ph, 'over');
    if (!st.res.passed) { assert.equal(st.res.c.flat().length, st.order.length * Object.values(st.took).reduce((a, b) => a + b)); assert.equal(st.res.s.reduce((a, x) => a + x[1], 0), 120 * Math.ceil(st.order.length / 6)); assert.ok(n === 5 && st.call ? true : n < 2 || st.res.won.length <= n); }
    if (st.call) { assert.equal(Object.values(s.table.score).reduce((a, b) => a + b, 0), 0); if (rounds >= 8) break; } else if (st.win) break;
    assert.ok(rounds < 300, 'the game ends');
  }
  return big;
}
test('whole games with 2 to 12 players', () => {
  let games = 0;
  for (let k = 0; k < 120; k++) { const n = 2 + (k % 11), big = game(n, { goal: [1, 2, 3][k % 3], teams: k % 2, call: k % 4 < 3 ? 1 : 0 }, { leave: k % 3 === 0 && n > 2 }); if (n <= 6) assert.ok(big < 45000); games++; }
  assert.equal(games, 120);
});
test('a game with 40 players, and 60 (as many as the shell seats)', () => {
  assert.ok(game(40, { goal: 1 }, { leave: true }) < 45000);
  const s = table(60); assert.ok(G.start(s)); for (let i = 0; i < 200; i++) G.auto(s); const len = JSON.stringify(s.table).length; assert.ok(len < 45000, `${len}`);
});
test('ten steps of undo stay small with a usual table', () => {
  for (const n of [2, 4, 5, 6]) { const s = table(n); G.start(s); for (let i = 0; i < 14; i++) if (!G.auto(s)) { assert.ok(G.start(s)); i = -1; } assert.ok(JSON.stringify(s.table.past).length <= 24000); assert.equal(s.table.past.length, 10, `${n}`); } // five players may all pass: deal again
});
