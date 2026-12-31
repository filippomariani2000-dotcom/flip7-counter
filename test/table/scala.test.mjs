import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/scala/game.js'), { seal } = await import('../../docs/table/common.js');

const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31];
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) s.players[id(i)] = { id: id(i), rev: 1, dev: 'd' + i, name: 'P' + i, at: 1000 + i, left: 0, look: null, put: null };
  s.me = id(0); C.claim(s); return s;
}
const K = (r, s = 0) => ({ J: 9, Q: 10, K: 11, A: 12 }[r] ?? r - 2) * 4 + s, J = 52;
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };
/** A round with chosen hands; player 0 has the turn. */
function rigged(hands, more = {}) {
  const s = table(Math.max(hands.length, 2)); G.start(s); const st = s.table.st;
  st.order = st.order.slice().sort(); st.turn = st.order[0]; st.tn = st.order.length;
  hands.forEach((h, i) => { st.hands[id(i)] = seal(s, h); st.cnt[id(i)] = h.length; });
  Object.assign(st, more); return s;
}
function check(s, n) {
  const st = s.table.st, hands = st.order.map(x => G.handOf(s, x)), all = [...G.deckOf(s), ...st.pile, ...st.table.flat(), ...hands.flat()];
  assert.equal(all.length, st.packs * 54, 'every card is somewhere once');
  const seen = Array(53).fill(0); for (const c of all) seen[c]++;
  assert.deepEqual(seen, [...Array(52).fill(st.packs), st.packs * 2]);
  st.order.forEach((x, i) => assert.equal(st.cnt[x], hands[i].length));
  for (const m of st.table) { assert.ok(G.meld(m), 'meld on the table is valid ' + m); assert.ok(G.read(m)); }
  for (const x of [...Object.values(st.hands), ...st.deck]) assert.ok(x.length < 3000);
  assert.ok(st.pile.length <= 500 && st.table.length <= 500);
}

test('sets and runs', () => {
  const m = G.meld;
  assert.equal(m([K(5, 0), K(5, 1), K(5, 2)]).points, 15);
  assert.equal(m([K('A', 0), K('A', 1), K('A', 2)]).points, 33);
  assert.equal(m([K('K', 0), K('K', 1), K('K', 2), K('K', 3)]).points, 40);
  assert.equal(m([K(5, 0), K(5, 0), K(5, 2)]), null); assert.equal(m([K(5, 0), K(5, 1)]), null);
  assert.equal(m([K('A'), K(2), K(3)]).points, 6);
  assert.equal(m([K('Q'), K('K'), K('A')]).points, 31);
  assert.equal(m([K('K'), K('A'), K(2)]), null, 'never round the corner');
  assert.equal(m([K(4, 1), K(5, 1), K(6, 2)]), null);
  assert.deepEqual(m([K(6), K(5), J]).order, [K(5), K(6), J], 'the jolly takes the higher place');
  assert.equal(m([K(6), K(5), J]).points, 18);
  assert.deepEqual(m([K('A'), K('K'), J]).order, [J, K('K'), K('A')]);
  assert.deepEqual(m([K(2), K('A'), J]).order, [K('A'), K(2), J]);
  assert.equal(m([K(9, 1), J, K(9, 2)]).points, 27);
  assert.equal(m([J, J, K(9)]), null, 'one jolly');
  const long = [K('A'), ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map(r => K(r)), K('J'), K('Q'), K('K'), K('A')];
  assert.equal(m(long).order.length, 14); assert.equal(G.extend(long, J), null);
});
test('adding to a meld and swapping the jolly', () => {
  const run = [K(5), J, K(7)];
  assert.deepEqual(G.extend(run, K(8)), [K(5), J, K(7), K(8)]); assert.deepEqual(G.extend(run, K(4)), [K(4), ...run]);
  assert.equal(G.extend(run, K(6)), null, 'the jolly does not move'); assert.deepEqual(G.exchange(run, K(6)), [K(5), K(6), K(7)]);
  assert.equal(G.exchange(run, K(6, 1)), null); assert.equal(G.extend(run, J), null);
  assert.deepEqual(G.extendAll(run, [K(9), K(8)]), [...run, K(8), K(9)]); assert.equal(G.extendAll(run, [K(8), K(10)]), null);
  assert.deepEqual(G.extend([K('Q'), K('K'), K('A')], J), [J, K('Q'), K('K'), K('A')]);
  assert.deepEqual(G.extend([K(2), K(3), K(4)], K('A')), [K('A'), K(2), K(3), K(4)]);
  const set = [K(9, 0), K(9, 1), J];
  assert.ok(G.exchange(set, K(9, 2)) && G.exchange(set, K(9, 3))); assert.equal(G.exchange(set, K(9, 1)), null);
  assert.equal(G.extend(set, K(9, 2)).length, 4); assert.equal(G.extend(G.extend(set, K(9, 2)), K(9, 3)), null);
  assert.deepEqual([G.points(J), G.points(K('A')), G.points(K('J')), G.points(K(7))], [25, 11, 10, 7]);
});
test('the deal', () => {
  const s = table(4); assert.ok(G.start(s)); const st = s.table.st; check(s); wire(s);
  assert.equal(st.packs, 2); assert.equal(st.pile.length, 1); assert.equal(st.left, 108 - 52 - 1); assert.equal(st.order.at(-1), st.dealer); assert.equal(G.start(s), null);
});
test('opening needs 40 points in one turn', () => {
  const hand = [K(5), K(6), K(7), K('K', 0), K('K', 1), K('K', 2), K(2, 3), K(9, 3), K('A', 1), K(3, 2), K(8, 2), K('J', 3), K(4, 1)];
  const s = rigged([hand]); assert.equal(G.open(s, [[K(5), K(6), K(7)]]), null, 'draw first');
  assert.equal(G.why(s, 'take'), 'Before opening you may take it only to open in the same turn');
  assert.ok(G.draw(s)); assert.equal(G.why(s, 'open', [[K(5), K(6), K(7)]]), 'You need 40 points to open');
  assert.equal(G.why(s, 'lay', [K(5), K(6), K(7)]), 'Open first with 40 points');
  assert.ok(G.open(s, [[K(5), K(6), K(7)], [K('K', 0), K('K', 1), K('K', 2)]])); assert.equal(s.table.st.opened[id(0)], 1); assert.equal(s.table.st.cnt[id(0)], 8);
});
test('the top discard may be taken before opening only to open with it', () => {
  const hand = [K('K', 0), K('K', 1), K(5), K(6), K(7), K(2, 3), K(9, 3), K('A', 1), K(3, 2), K(8, 2), K('J', 3), K(4, 1), K(10, 1)];
  const s = rigged([hand], { pile: [K('K', 2)] });
  assert.equal(G.take(s), null); assert.equal(G.why(s, 'open', [[K(5), K(6), K(7)]], 1), 'Use the card from the discard pile, or put it back');
  assert.ok(G.open(s, [[K('K', 0), K('K', 1), K('K', 2)], [K(5), K(6), K(7)]], 1));
  assert.equal(s.table.st.pile.length, 0); assert.equal(s.table.st.drawn, 1); assert.equal(G.draw(s), null);
});
test('after opening: take, add, swap the jolly and use it at once', () => {
  const s = rigged([[K(6), K(2, 1), K(2, 2), K(10, 3)]], { opened: { [id(0)]: 1 }, table: [[K(5), J, K(7)]], pile: [K(8)] });
  assert.ok(G.take(s)); assert.equal(G.why(s, 'discard', K(8)), 'You just took that card: discard another one');
  assert.ok(G.add(s, 0, [K(8)])); assert.ok(G.swap(s, 0, K(6)));
  assert.equal(s.table.st.jk, 1); assert.equal(G.why(s, 'discard', K(10, 3)), 'Use the jolly first');
  assert.ok(G.lay(s, [K(2, 1), K(2, 2), J])); assert.equal(s.table.st.jk, 0); assert.ok(G.discard(s, K(10, 3)));
  assert.equal(s.table.st.ph, 'over', 'the last card discarded closes'); assert.equal(s.table.st.closer, id(0));
});
test('playing for somebody who holds a jolly they took: it is used before the discard', () => {
  const s = rigged([[K(6), K(2, 1), K(2, 2), K(10, 3), K('J', 2)]], { opened: { [id(0)]: 1 }, drawn: 1, table: [[K(5), J, K(7)]] });
  assert.ok(G.swap(s, 0, K(6))); let n = 0; while (s.table.st.turn === id(0) && s.table.st.ph === 'play' && n++ < 8) assert.ok(G.auto(s));
  assert.ok(!G.handOf(s, id(0)).includes(J)); assert.equal(s.table.st.jk, 0);
});
test('a jolly that could not be used stays on the table', () => {
  const s = rigged([[K(9, 3), K(2, 2), K(4, 1)]], { opened: { [id(0)]: 1 }, drawn: 1, table: [[K(9, 0), K(9, 1), K(9, 2), J]] });
  assert.equal(G.why(s, 'swap', 0, K(9, 3)), 'You could not use the jolly at once'); assert.equal(G.swap(s, 0, K(9, 3)), null);
});
test('nobody closes in the first round', () => {
  const s = rigged([[K(8), K(3, 2)]], { opened: { [id(0)]: 1 }, drawn: 1, tn: 0, table: [[K(5), K(6), K(7)]] });
  assert.equal(G.why(s, 'add', 0, [K(8)]), 'Nobody can close in the first round: keep two cards');
  s.table.st.tn = 2; assert.ok(G.add(s, 0, [K(8)])); assert.ok(G.discard(s, K(3, 2))); assert.equal(s.table.st.ph, 'over');
});
test('the cards left are points; over the goal is out; the last one left wins', () => {
  const hands = [[K(3)], [J, K('A'), K('K'), K(7)], [K(2), K(2, 1)]];
  const s = rigged(hands, { drawn: 1 }); s.table.score = { [id(1)]: 50, [id(2)]: 98 };
  assert.ok(G.discard(s, K(3)));
  assert.deepEqual(s.table.score, { [id(1)]: 103, [id(2)]: 102 }); assert.equal(s.table.st.res[id(1)], 53); assert.deepEqual(s.table.st.win, [id(0)]);
  assert.equal(G.start(s), null, 'the game is won'); wire(s);
  const t = rigged(hands, { drawn: 1 }); t.table.score = { [id(2)]: 98 }; G.discard(t, K(3)); assert.equal(t.table.st.win, undefined);
  assert.ok(G.start(t)); assert.deepEqual([...t.table.st.order].sort(), [id(0), id(1)], 'the one who is out only watches'); assert.equal(t.table.st.n, 2);
});
test('somebody joining later starts level with the worst still in', () => {
  const s = rigged([[K(3)], [K(9)]], { drawn: 1 }); s.table.score = { [id(1)]: 20 }; G.discard(s, K(3));
  s.players[id(9)] = { id: id(9), rev: 1, dev: 'x', name: 'Late', at: 5000, left: 0, look: null, put: null };
  assert.ok(G.start(s)); assert.equal(s.table.score[id(9)], 29);
});
test('an empty stock is filled with the discards, the same way after undo', () => {
  const s = rigged([[K(3)]], { deck: [], left: 0, pile: [K(2), K(4), K(5), K(6), K(7), K(9)] });
  assert.ok(G.draw(s)); const first = G.handOf(s, id(0)), deck = G.deckOf(s);
  assert.deepEqual(s.table.st.pile, [K(9)]); assert.equal(deck.length, 4);
  assert.ok(C.undo(s)); assert.ok(G.draw(s)); assert.deepEqual(G.handOf(s, id(0)), first); assert.deepEqual(G.deckOf(s), deck);
});
test('only whoever has the turn, or the leader', () => {
  const s = table(3); G.start(s); const other = s.table.st.order.find(x => x !== s.table.st.turn && x !== id(0));
  s.me = other; assert.equal(G.draw(s), null); assert.equal(G.auto(s), null);
  s.me = s.table.st.turn; assert.ok(G.draw(s));
});

/** A whole game with auto(); returns how many moves. */
function game(n, { goal = 101, check_ = false, leave = false } = {}) {
  const s = table(n, { goal }); let moves = 0, rounds = 0, shuffled = 0;
  while (!s.table.st?.win) {
    assert.ok(G.start(s), 'starts'); if (s.table.st.win) break; rounds++; assert.ok(rounds < 200, 'game ends');
    let k = 0;
    while (s.table.st.ph === 'play') {
      const rev = s.table.rev, before = structuredClone({ st: s.table.st, score: s.table.score });
      assert.ok(G.auto(s), 'auto moves'); assert.notEqual(s.table.rev, rev); moves++; assert.ok(++k < 300 * n + 3000, 'round ends');
      if (check_ && k % 7 === 0) { check(s); wire(s); }
      if (check_ && k % 31 === 0) { assert.ok(C.undo(s)); assert.deepEqual({ st: s.table.st, score: s.table.score }, before, 'undo restores exactly'); }
      if (leave && rounds === 1 && k === 5) s.players[s.table.st.turn === id(0) ? id(1) : s.table.st.turn].left = 1;
    }
    shuffled += s.table.st.shuffles; check(s);
  }
  assert.ok(C.here(s, s.table.st.win[0]));
  return { moves, rounds, shuffled };
}
test('whole games with auto, 2 to 12 players', () => {
  let rounds = 0, games = 0;
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 10; k++) { rounds += game(n, { goal: k % 5 ? 101 : 201, check_: k < 2 }).rounds; games++; }
  console.log(`${games} games, ${rounds} rounds`); assert.ok(games >= 100);
});
test('a player who leaves does not block', () => { for (const n of [3, 4, 7]) game(n, { leave: true }); });
test('the biggest table the shell seats, and packs for more', () => {
  const s = table(40); G.start(s); const n = s.table.st.order.length; assert.equal(n, Math.min(40, C.MAX_PLAYERS)); assert.equal(s.table.st.packs, Math.ceil(n / 3)); check(s);
  assert.ok(JSON.stringify(s.table).length < 45000); wire(s); game(40, { check_: true });
});
test('round after round stays small and deals sealed chunks', () => { const s = table(20); G.start(s); assert.ok(s.table.st.deck.length >= 1); assert.equal(G.deckOf(s).length, s.table.st.left); });
