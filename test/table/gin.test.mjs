import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/gin/game.js'), { seal } = await import('../../docs/table/common.js');

const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i >> 5] + 'abcdefghijklmnopqrstuvwxyz234567'[i & 31];
const person = i => ({ id: id(i), rev: 1, dev: 'd' + i, name: 'P' + i, at: 1000 + i, left: 0, look: null, put: null });
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) s.players[id(i)] = person(i);
  s.me = id(0); C.claim(s); return s;
}
const K = (r, s = 0) => ({ A: 12, J: 9, Q: 10, K: 11 }[r] ?? r - 2) * 4 + s;
const run = (from, to, s = 0) => { const names = ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K']; return names.slice(names.indexOf(from), names.indexOf(to) + 1).map(r => K(r, s)); };
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };
/** A hand with chosen cards; player 0 has drawn or not and has the turn. */
function rigged(hands, more = {}, opts = {}) {
  const s = table(hands.length, opts); G.start(s); const st = s.table.st;
  st.order = st.order.slice().sort(); st.turn = st.order[0]; st.dealer = st.order.at(-1); st.ph = 'play'; st.lim = opts.limit === 0 ? 0 : 10;
  hands.forEach((h, i) => { st.hands[id(i)] = seal(s, h); st.cnt[id(i)] = h.length; });
  Object.assign(st, more); return s;
}
const score = (s, i) => s.table.score[id(i)] || 0;
function check(s) {
  const st = s.table.st, hands = st.order.map(x => G.handOf(s, x)), all = [...G.deckOf(s), ...st.pile, ...hands.flat(), ...(st.ph === 'over' && st.down >= 0 ? [st.down] : [])];
  assert.equal(all.length, st.packs * 52, 'every card is somewhere once');
  const seen = Array(52).fill(0); for (const c of all) seen[c]++;
  assert.deepEqual(seen, Array(52).fill(st.packs));
  st.order.forEach((x, i) => assert.equal(st.cnt[x], hands[i].length));
  assert.equal(st.left, G.deckOf(s).length);
  for (const x of [...Object.values(st.hands), ...st.deck]) assert.ok(x.length < 3000);
  assert.ok(st.pile.length <= 500);
  if (st.ph === 'over' && !st.void) for (const x of st.order) {
    const r = st.res[x], held = G.handOf(s, x);
    assert.deepEqual([...r.m.flat(), ...r.o, ...r.x].sort(), [...held].sort(), 'the shown cards are the hand');
    for (const m of r.m) assert.ok(G.meld(m)); assert.equal(r.d, G.total(r.x));
  }
}

test('sets, runs and points; the ace is only low', () => {
  assert.equal(G.meld(run('A', 3)), 'run'); assert.equal(G.meld([K('Q'), K('K'), K('A')]), null); assert.equal(G.meld([K('K'), K('A'), K(2)]), null);
  assert.equal(G.meld([K(5, 0), K(5, 1), K(5, 2)]), 'set'); assert.equal(G.meld([K(5, 0), K(5, 0), K(5, 1)]), null, 'no twins in a set');
  assert.equal(G.meld([K(3), K(4), K(4), K(5)]), null, 'no twins in a run'); assert.equal(G.meld([K(3, 0), K(4, 1), K(5, 0)]), null);
  assert.deepEqual([K('A'), K('K'), K('J'), K(10), K(7)].map(G.points), [1, 10, 10, 10, 7]);
});

/* ---------- brute force: every way of choosing melds and lay-offs ---------- */
function slowDead(cards) {
  if (!cards.length) return 0;
  const [first, ...rest] = cards;
  let best = G.points(first) + slowDead(rest);
  for (let m = 1; m < 1 << rest.length; m++) {
    const g = [first, ...rest.filter((_, i) => m >> i & 1)];
    if (g.length >= 3 && G.meld(g)) best = Math.min(best, slowDead(rest.filter((_, i) => !(m >> i & 1))));
  }
  return best;
}
/** Can all of these go onto the melds, one at a time in some order? */
function fits(cards, melds) {
  if (!cards.length) return true;
  return cards.some((c, i) => melds.some((m, j) => G.meld([...m, c]) === G.meld(m) && fits(cards.filter((_, k) => k !== i), melds.map((v, n) => (n === j ? [...v, c] : v)))));
}
const slowLayOff = (hand, melds) => {
  let best = Infinity;
  for (let m = 0; m < 1 << hand.length; m++) if (fits(hand.filter((_, i) => m >> i & 1), melds)) best = Math.min(best, slowDead(hand.filter((_, i) => !(m >> i & 1))));
  return best;
};
/** Random cards from a few ranks and suits, so that melds are common. */
function random(n, packs, ranks) {
  const pool = C.shuffle(Array.from({ length: 52 * packs }, (_, i) => i % 52).filter(c => G.place(c) < ranks && (c & 3) < 3));
  return pool.slice(0, n);
}
test('least deadwood, exactly, against brute force (one and two packs)', () => {
  for (let k = 0; k < 1500; k++) {
    const hand = random(10 + k % 2, 1 + k % 2, 5 + k % 6), a = G.arrange(hand);
    assert.equal(a.dead, slowDead(hand), `hand ${hand}`);
    assert.deepEqual([...a.melds.flat(), ...a.loose].sort(), [...hand].sort()); assert.ok(a.melds.every(m => G.meld(m))); assert.equal(G.total(a.loose), a.dead);
  }
});
test('lay-offs against brute force, chains included', () => {
  for (let k = 0; k < 600; k++) {
    const packs = 1 + k % 2, all = random(24, packs, 8), mine = all.slice(0, 10), theirs = all.slice(10, 18);
    const melds = G.arrange(mine).melds, a = G.layOff(theirs, melds);
    assert.equal(a.dead, slowLayOff(theirs, melds), `${theirs} on ${JSON.stringify(melds)}`);
    assert.ok(fits(a.off.map(o => o[0]), melds)); assert.deepEqual([...a.melds.flat(), ...a.loose, ...a.off.map(o => o[0])].sort(), [...theirs].sort());
  }
});
test('lay-off 5 then 4 on a run, and a fourth card on a set', () => {
  const a = G.layOff([K(4), K(5), K(9, 3), K('K', 1)], [run(6, 8), [K(9, 0), K(9, 1), K(9, 2)]]);
  assert.deepEqual(a.off.map(o => o[0]).sort((x, y) => x - y), [K(4), K(5), K(9, 3)]); assert.equal(a.dead, 10);
});
test('speed: the best arrangement takes under 30 ms', () => {
  const hands = [[...run('A', 'J')], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 0, 1, 1, 2, 2, 4, 4, 5, 5, 6], ...Array.from({ length: 300 }, () => random(11, 3, 4))];
  let worst = 0; for (const h of hands) { const t = performance.now(); G.arrange(h); G.bestDiscard(h); G.layOff(h.slice(0, 10), [run('A', 4), run(5, 8), [K(2, 0), K(2, 1), K(2, 2)]]); worst = Math.max(worst, performance.now() - t); }
  console.log(`worst ${worst.toFixed(1)} ms`); assert.ok(worst < 30);
});

/* ---------- moves ---------- */
const MINE = [...run('A', 3), ...run(5, 7, 1), K(9, 0), K(9, 1), K(9, 2), K(4, 2), K('K', 3)];
test('knock: the difference, with lay-offs', () => {
  const theirs = [K(4), K(9, 3), ...run(2, 4, 3), K('Q', 0), K('J', 1), K(8, 2), K(6, 3), K(10, 2)];
  const s = rigged([MINE, theirs], { drawn: 1 });
  assert.equal(G.why(s, 'discard', K(7, 3)), 'You do not have these cards');
  assert.ok(G.knock(s, K('K', 3)), 'knocks with 4');
  const st = s.table.st, r = st.res[id(1)]; assert.equal(st.ph, 'over'); assert.equal(st.kind, 0); assert.deepEqual(r.o.slice().sort(), [K(4), K(9, 3)].sort());
  assert.equal(r.d, 44); assert.equal(score(s, 0), 40); assert.equal(score(s, 1), 0); assert.equal(st.loser, id(1)); assert.ok(!st.pile.includes(K('K', 3)), 'face down'); wire(s);
  assert.ok(s.table.log.some(l => l[1] === 'vs' && l[7] === 40));
});
test('undercut: equal or lower deadwood gets the difference plus 25', () => {
  for (const [card, pts] of [[K(4, 3), 25], [K('A', 3), 28]]) {
    const theirs = [...run(2, 4, 2), ...run(8, 10, 3), ...run('J', 'K', 1), card];
    const s = rigged([MINE, theirs], { drawn: 1 }); assert.ok(G.knock(s, K('K', 3)));
    assert.equal(score(s, 1), pts); assert.equal(score(s, 0), 0); assert.equal(s.table.st.loser, id(0));
  }
});
test('gin: no lay-offs, 25 plus the deadwood; big gin: 31', () => {
  const theirs = [K(4), K(10, 3), K('Q', 0), K('J', 1), K(8, 2), K(6, 3), K(10, 2), K(2, 1), K('K', 0), K(7, 2)];
  const gin = rigged([[...run('A', 4), ...run(5, 7, 1), K(9, 0), K(9, 1), K(9, 2), K('K', 3)], theirs], { drawn: 1 });
  const dead = G.deadwood(theirs); assert.ok(G.knock(gin, K('K', 3))); assert.equal(gin.table.st.kind, 1); assert.equal(score(gin, 0), 25 + dead); assert.deepEqual(gin.table.st.res[id(1)].o, []);
  const big = rigged([[...run('A', 4), ...run(5, 8, 1), K(9, 0), K(9, 1), K(9, 2)], theirs], { drawn: 1 });
  assert.ok(G.knock(big, null)); assert.equal(big.table.st.kind, 2); assert.equal(score(big, 0), 31 + dead); check_(big);
  function check_(s) { assert.equal(G.handOf(s, id(0)).length, 11); }
  const no = rigged([[...MINE], theirs], { drawn: 1 }); assert.equal(G.why(no, 'knock', null), 'Some cards are not matched');
});
test('the knocker takes the arrangement that leaves less to lay off on', () => {
  // 7 of spades can end the run (then the 8 goes on it) or make the fourth seven (then it cannot).
  const mine = [...run(4, 7), K(7, 1), K(7, 2), K(7, 3), K('A', 1), K('A', 2), K(2, 3)];
  const theirs = [K(8), K('K', 0), K('Q', 1), K(2, 0), K(9, 1), K('J', 3), K(5, 3), K(10, 2), K(4, 3), K(3, 1)];
  const r = G.compare(mine, [theirs], 0);
  assert.deepEqual(r.opp[0].off, []); assert.ok(r.k.melds.some(m => m.length === 4 && G.meld(m) === 'set'));
});
test('too much deadwood, only gin, and the first card decides', () => {
  const s = rigged([MINE, MINE.map(c => (c + 1) % 52)], { drawn: 1 }); assert.equal(G.why(s, 'knock', K(9, 0)), 'Too much deadwood to knock');
  const g = rigged([MINE, MINE], { drawn: 1 }, { limit: 0 }); assert.equal(G.why(g, 'knock', K('K', 3)), 'In this hand you can knock only with gin');
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const t = table(2, { limit: 1 }); G.start(t); const up = t.table.st.pile[0], want = G.place(up) === 0 ? 0 : G.points(up);
    assert.equal(t.table.st.lim, want); seen.add(want);
  }
  assert.ok(seen.has(0) && seen.has(10) && seen.size >= 9);
});
test('the first card: pass round the table, then the first player must draw', () => {
  const s = table(3); G.start(s); let st = s.table.st; const first = st.order[0];
  assert.equal(st.ph, 'first'); assert.equal(st.order.at(-1), st.dealer); assert.equal(st.turn, first);
  s.me = id(0); assert.equal(G.why(s, 'draw'), 'First take the card or pass');
  for (let i = 0; i < 3; i++) assert.ok(G.pass(s));
  st = s.table.st; assert.equal(st.ph, 'play'); assert.equal(st.turn, first); assert.equal(G.why(s, 'take'), 'Everybody passed: draw from the stock'); assert.equal(G.take(s), null); assert.equal(G.pass(s), null);
  assert.ok(G.draw(s)); assert.ok(G.discard(s, G.handOf(s, first)[0])); assert.ok(G.take(s), 'normal play goes on'); check(s);
  const t = table(2); G.start(t); assert.ok(G.pass(t)); assert.ok(G.take(t)); assert.equal(t.table.st.ph, 'play');
});
test('the card taken from the discard pile cannot be discarded, but its twin can', () => {
  const s = rigged([MINE.slice(0, 10), MINE.slice(0, 10)], { pile: [K('Q', 2)] }); assert.ok(G.take(s));
  assert.equal(G.why(s, 'discard', K('Q', 2)), 'You just took that card: discard another one'); assert.equal(G.discard(s, K('Q', 2)), null); assert.equal(G.knock(s, K('Q', 2)), null);
  assert.ok(G.discard(s, K('K', 3)) || G.discard(s, MINE[0]));
  const t = rigged([[...run('A', 9), K('Q', 2)], MINE], { pile: [K('Q', 2)] }); assert.ok(G.take(t)); assert.ok(G.discard(t, K('Q', 2)));
});
test('a void hand: two cards left in the stock, same dealer, no points', () => {
  const s = rigged([MINE.slice(0, 10), MINE.slice(0, 10)], { drawn: 0, left: 3 }); const st = s.table.st, dealer = st.dealer;
  st.deck = [seal(s, [1, 2, 3])]; assert.ok(G.draw(s)); assert.ok(G.discard(s, G.handOf(s, id(0))[0]));
  assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.void, 1); assert.deepEqual(s.table.score, {}); assert.equal(G.turn(s), null);
  assert.ok(G.start(s)); assert.equal(s.table.st.dealer, dealer);
});
test('reaching the goal wins; the loser deals', () => {
  const theirs = [K(4), K(9, 3), ...run(2, 4, 3), K('Q', 0), K('J', 1), K(8, 2), K(6, 3), K(10, 2)];
  const s = rigged([MINE, theirs], { drawn: 1 }); assert.ok(G.knock(s, K('K', 3))); assert.ok(!s.table.st.win); assert.ok(G.start(s)); assert.equal(s.table.st.dealer, id(1));
  const w = rigged([MINE, theirs], { drawn: 1, goal: 50 }); w.table.score = { [id(0)]: 20 }; G.knock(w, K('K', 3)); assert.deepEqual(w.table.st.win, [id(0)]); assert.equal(G.start(w), null); wire(w);
});
test('undo brings back the hand and the same card from the stock', () => {
  const s = table(2); G.start(s); G.pass(s); G.pass(s); const before = structuredClone(s.table.st);
  assert.ok(G.draw(s)); const got = G.handOf(s, s.table.st.turn); assert.ok(C.undo(s)); assert.deepEqual(s.table.st, before); assert.ok(G.draw(s)); assert.deepEqual(G.handOf(s, s.table.st.turn), got);
  const k = rigged([MINE, MINE], { drawn: 1 }); const was = structuredClone(k.table.st); G.knock(k, K('K', 3)); const lines = k.table.log.length; assert.ok(C.undo(k)); assert.deepEqual(k.table.st, was); assert.deepEqual(k.table.score, {}); assert.ok(k.table.log.length < lines);
});
test('only whoever has the turn, or the leader', () => {
  const s = table(3); G.start(s); const other = s.table.st.order.find(x => x !== s.table.st.turn && x !== id(0));
  s.me = other; assert.equal(G.pass(s), null); assert.equal(G.auto(s), null);
  s.me = s.table.st.turn; assert.ok(G.pass(s));
});
test('six players, two packs: each opponent is compared on their own', () => {
  const s = table(6); G.start(s); assert.equal(s.table.st.packs, 2); assert.equal(s.table.st.left, 104 - 61); check(s); wire(s);
  for (const [n, p] of [[2, 1], [3, 1], [4, 2], [7, 3], [9, 3], [10, 4]]) assert.equal(G.packsFor(n), p);
  const layer = [K(4), K(9, 3), ...run(2, 4, 3), K('Q', 0), K('J', 1), K(8, 2), K(6, 3), K(10, 2)], under = [...run(2, 4, 2), ...run(8, 10, 3), ...run('J', 'K', 1), K(4, 3)];
  const k = rigged([MINE, layer, layer, under, layer, layer], { drawn: 1, goal: 200 }); assert.ok(G.knock(k, K('K', 3)));
  for (const i of [1, 2, 4, 5]) assert.deepEqual(k.table.st.res[id(i)].o.length, 2, 'everybody lays off the same cards');
  assert.equal(score(k, 0), 160); assert.equal(score(k, 3), 25); assert.equal(k.table.st.loser, null); wire(k);
  const dealer = k.table.st.dealer; G.start(k); assert.equal(k.table.st.dealer, k.table.st.order.at(-1)); assert.notEqual(k.table.st.dealer, dealer, 'the deal passes round');
});
test('winner stays with 4: two play, the loser goes to the end of the queue', () => {
  const s = table(4, { crowd: 1 }); G.start(s); let st = s.table.st;
  assert.equal(st.order.length, 2); assert.equal(st.queue.length, 2); assert.equal(st.packs, 1); check(s); wire(s);
  for (let k = 0; k < 40 && !s.table.st.win; k++) {
    st = s.table.st; const pair = [...st.order], queue = [...st.queue];
    for (const x of queue) assert.equal(st.hands[x], undefined, 'those waiting get no cards');
    let n = 0; while (s.table.st.ph !== 'over') { assert.ok(G.auto(s)); assert.ok(++n < 300); }
    const { void: none, loser, win } = s.table.st; if (win) break; const dealer = s.table.st.dealer;
    assert.ok(G.start(s)); const now = s.table.st;
    if (none) { assert.deepEqual([...now.order].sort(), [...pair].sort()); assert.equal(now.dealer, dealer); }
    else {
      const winner = pair.find(x => x !== loser);
      assert.ok(now.order.includes(winner)); assert.ok(now.order.includes(queue[0])); assert.equal(now.dealer, queue[0]); assert.deepEqual(now.queue, [queue[1], loser]);
    }
  }
  // Somebody waiting leaves, somebody new arrives.
  while (s.table.st.ph !== 'over') G.auto(s);
  if (!s.table.st.win) {
    s.players[s.table.st.queue[0]].left = 1; if (s.table.st.queue[0] !== id(0)) { s.players[id(9)] = person(9); assert.ok(G.start(s)); const now = s.table.st; assert.equal(now.order.length + now.queue.length, 4); }
  }
});
test('somebody leaving: the leader plays on; with one left the hand is void', () => {
  const s = table(2); G.start(s); assert.equal(G.abandon(s), null); s.players[id(1)].left = 1; assert.ok(G.abandon(s)); assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.void, 1); assert.equal(G.start(s), null, 'one player cannot deal');
});

/** A whole game with auto(). */
function game(n, opts = {}, { checks = false, leave = false } = {}) {
  const s = table(n, opts); let hands = 0, voids = 0, knocks = 0;
  while (!s.table.st?.win) {
    assert.ok(G.start(s), 'starts'); assert.ok(++hands < 800, 'the game ends'); let k = 0;
    while (s.table.st.ph !== 'over') {
      const rev = s.table.rev, before = structuredClone({ st: s.table.st, score: s.table.score });
      assert.ok(G.auto(s), 'auto moves'); assert.notEqual(s.table.rev, rev); assert.ok(++k < 40 * n + 400, 'the hand ends');
      if (checks && k % 9 === 0) { check(s); wire(s); }
      if (checks && k % 17 === 0 && s.table.past.length) { assert.ok(C.undo(s)); assert.deepEqual({ st: s.table.st, score: s.table.score }, before, 'undo restores exactly'); }
      if (leave && hands === 1 && k === 3) s.players[s.table.st.turn === id(0) ? id(1) : s.table.st.turn].left = 1;
    }
    check(s); wire(s); s.table.st.void ? voids++ : knocks++;
    assert.ok(JSON.stringify(s.table.past).length <= 24000 || s.table.past.length === 1);
  }
  return { hands, voids, knocks };
}
test('whole games with auto', () => {
  let games = 0, hands = 0, voids = 0;
  const play = (...a) => { const r = game(...a); games++; hands += r.hands; voids += r.voids; };
  for (let k = 0; k < 40; k++) play(2 + k % 5, { goal: k % 7 ? 100 : 200 }, { checks: k < 8 });
  for (let k = 0; k < 10; k++) play(2 + k % 5, { crowd: 1 }, { checks: k < 3 });
  for (let k = 0; k < 10; k++) play(2 + k % 3, { limit: 1, goal: 50 });
  for (let k = 0; k < 3; k++) play(2, { limit: 0, goal: 50 });
  console.log(`${games} games, ${hands} hands, ${voids} void`); assert.ok(games >= 50);
});
test('a player who leaves does not block; a big table fits', () => {
  for (const n of [3, 4, 7]) { game(n, {}, { leave: true }); game(n, { crowd: 1 }, { leave: true }); }
  const s = table(60); G.start(s); assert.equal(s.table.st.packs, 20); check(s); wire(s);
  let k = 0; while (s.table.st.ph !== 'over') { G.auto(s); assert.ok(++k < 3000); } check(s); wire(s); assert.ok(JSON.stringify(s.table).length < 60000);
});
