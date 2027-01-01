import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/lagoon/game.js'), K = await import('../../docs/table/common.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567'[i % 32] + (i < 32 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i);
  s.me = id(0); C.claim(s); return s;
}
const as = (s, p, f) => { const me = s.me; s.me = p; const r = f(); s.me = me; return r; };
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.deepEqual(C.clean(d, G.OPTS), d, 'survives the network unchanged'); };

// hidden: Zaira, fritter, fish market (place 4, one bridge from the landing)
const SOL = [0, 7, 18], HANDS = [[1, 2, 8, 9, 15, 16], [3, 4, 10, 11, 14, 17], [5, 6, 12, 13, 19, 20]];
/** A started round of three teams (two players and the caretaker, or three players) with a known deal. */
function fixed(n = 3, opts = {}) {
  const s = table(n, opts); assert.ok(G.start(s));
  s.table.st.sol = K.seal(s, SOL); s.table.st.hands = HANDS.map(h => K.seal(s, h)); return s;
}
const st = s => s.table.st;
const act = (s, f, ...a) => as(s, G.turn(s), () => f(s, ...a));
const go = (s, p) => act(s, G.go, p), ask = (s, a, b) => act(s, G.ask, a, b), pass = s => act(s, G.pass), accuse = (s, ...c) => act(s, G.accuse, ...c);
const show = (s, c) => act(s, G.show, c);
const who = (s, i) => st(s).teams[i][0];
const leave = (s, p) => { s.players[p].left = 1; };
const same = (a, b) => { for (const k of ['st', 'score', 'L', 'log']) assert.deepEqual(a[k], b[k], k); };

test('the deal: three hidden, the rest in hands, teams and who gets the longer ones', () => {
  for (const n of [...Array.from({ length: 11 }, (_, i) => i + 2), 18, 40]) for (let k = 0; k < 30; k++) {
    const s = table(n); assert.ok(G.start(s)); const q = st(s), sol = G.truth(s, q), hands = q.teams.map((_, i) => G.hand(s, q, i));
    assert.deepEqual(sol.map(G.kindOf), [0, 1, 2]);
    assert.deepEqual([...sol, ...hands.flat()].sort((a, b) => a - b), G.CARDS.map((_, c) => c), 'each of the 21 once');
    const size = hands.map(h => h.length); assert.ok(Math.max(...size) - Math.min(...size) <= 1); assert.deepEqual(size, [...size].sort((a, b) => a - b), 'longer ones later');
    assert.equal(q.teams.length, n === 2 ? 3 : n >= 10 ? 6 : n);
    if (n === 2) assert.deepEqual(q.teams[2], []);
    const players = q.teams.flat(); assert.equal(players.length, n); assert.equal(new Set(players).size, n);
    const t = q.teams.filter(m => m.length).map(m => m.length); assert.ok(Math.max(...t) - Math.min(...t) <= 1);
    for (const p of players) assert.ok(q.teams[G.teamOf(q, p)].includes(p));
    assert.deepEqual(q.pos, q.teams.map(() => G.LANDING)); assert.deepEqual(q.boats, q.teams.map(() => G.BOATS)); assert.equal(q.ph, 'go'); assert.equal(G.turn(s), q.teams[0][0]);
    assert.equal(typeof q.sol, 'string'); assert.ok(q.hands.every(h => typeof h === 'string')); assert.ok(!JSON.stringify(q).includes(JSON.stringify(sol)), 'sealed');
    wire(s);
  }
});
test('only the leader starts, and never alone', () => {
  assert.equal(G.start(table(1)), null); const s = table(3); assert.equal(as(s, id(1), () => G.start(s)), null);
});

test('moving: one bridge or two, never staying, boats and their tickets', () => {
  assert.equal(G.PLACES.length, 7);
  const s = fixed(); assert.deepEqual(G.reach(st(s), 0).walk.sort(), [4, 6]); assert.deepEqual(G.reach(st(s), 0).boat.sort(), [1, 2, 3, 5]);
  for (const p of [0, -1, 7, 1.5, '4']) assert.equal(go(s, p), null);
  assert.ok(go(s, 4)); assert.equal(st(s).boats[0], 3); assert.equal(st(s).ph, 'ask'); assert.equal(go(s, 1), null, 'once a turn'); pass(s);
  assert.ok(go(s, 1)); assert.equal(st(s).boats[1], 2); assert.equal(st(s).pos[1], 1);
  const two = fixed(3, { walk: 2 }); assert.deepEqual(G.reach(st(two), 0).walk.sort(), [1, 3, 4, 5, 6]); assert.deepEqual(G.reach(st(two), 0).boat, [2]);
  assert.ok(go(two, 5)); assert.equal(st(two).boats[0], 3, 'two bridges are free');
});
test('no tickets, no boat; the landing gives one back, three at most', () => {
  const s = fixed(), q = () => st(s);
  q().boats[0] = 0; q().pos[0] = 1; assert.deepEqual(G.reach(q(), 0).boat, []); assert.equal(go(s, 6), null);
  assert.ok(go(s, 2)); assert.ok(C.undo(s));
  q().pos[0] = 4; assert.ok(go(s, 0)); assert.equal(q().boats[0], 1, 'walked back'); assert.ok(C.undo(s));
  q().boats[0] = 3; q().pos[0] = 4; assert.ok(go(s, 0)); assert.equal(q().boats[0], 3); assert.ok(C.undo(s));
  q().boats[0] = 1; q().pos[0] = 1; assert.ok(go(s, 0)); assert.equal(q().boats[0], 1, 'one paid, one back');
});

test('asking: the place is where you stand and the teams after you are checked in order', () => {
  const s = fixed(); assert.equal(ask(s, 1, 8), null, 'move first'); assert.ok(go(s, 4));
  for (const [a, b] of [[7, 8], [1, 2], [1, 14], [1.5, 8], [-1, 8], ['1', 8]]) assert.equal(ask(s, a, b), null);
  assert.ok(ask(s, 5, 12)); assert.deepEqual(st(s).q.c, [5, 12, 18]); assert.equal(st(s).q.by, 2); assert.deepEqual(st(s).q.none, [1]); assert.equal(st(s).ph, 'show');
  assert.equal(G.acting(st(s)), 2); assert.equal(G.turn(s), who(s, 2));
  assert.equal(C.canUndo(s), false, 'somebody has passed: no way back');
  const r = fixed(); go(r, 4); assert.ok(ask(r, 3, 12)); assert.ok(C.undo(r), 'nobody has answered yet'); assert.equal(st(r).ph, 'ask');
  assert.ok(ask(r, 3, 12)); assert.equal(st(r).q.by, 1, 'first with a match'); assert.deepEqual(st(r).q.none, []);
  for (const f of [() => pass(s), () => accuse(s, ...SOL), () => go(s, 1), () => ask(s, 1, 8)]) assert.equal(f(), null, 'first the answer');
});
test('nobody has any of the three', () => {
  const s = fixed(); go(s, 4); assert.ok(ask(s, 0, 7)); const q = st(s);
  assert.equal(q.ph, 'done'); assert.equal(q.q.by, -1); assert.deepEqual(q.q.none, [1, 2]); assert.equal(q.q.x, null); assert.deepEqual(G.choices(s, q), []);
  assert.deepEqual(q.asks, [[0, 0, 7, 18, -1, 0]]); assert.equal(show(s, 0), null); assert.equal(C.canUndo(s), false); wire(s);
});
test('show: only a card held and asked, only by the answering team or the leader', () => {
  const s = fixed(); go(s, 4); ask(s, 3, 10); const by = who(s, 1);
  assert.deepEqual(G.choices(s, st(s)), [3, 10]);
  for (const c of [18, 4, 5, 0]) assert.equal(as(s, by, () => G.show(s, c)), null, 'card ' + c);
  const other = [1, 2, 0].map(i => who(s, i)).find(p => p !== by && p !== id(0));
  assert.equal(as(s, other, () => G.show(s, 3)), null);
  const t = structuredClone(s.table);
  assert.ok(as(s, by, () => G.show(s, 10))); assert.equal(st(s).ph, 'done'); assert.equal(K.open(s, st(s).q.x), 10); assert.equal(K.open(s, st(s).asks[0][5]), 10);
  assert.equal(show(s, 3), null, 'once');
  s.table = t; assert.ok(as(s, id(0), () => G.show(s, 3)), 'the leader may'); wire(s);
});
test('any member of the answering team may show', () => {
  const s = table(12); G.start(s); st(s).sol = K.seal(s, SOL);
  st(s).hands = Array.from({ length: 6 }, (_, i) => K.seal(s, HANDS.flat().filter((_, k) => k % 6 === i)));
  go(s, 4); ask(s, 2, 7); const by = st(s).q.by, m = st(s).teams[by].find(p => p !== G.turn(s) && p !== id(0));
  if (m) assert.ok(as(s, m, () => G.show(s, 2)));
});

test('undo: after moving and while waiting, not after a card was shown', () => {
  const s = fixed(), asker = G.turn(s), start = structuredClone(s.table);
  go(s, 4); assert.ok(as(s, asker, () => C.undo(s))); same(s.table, start);
  go(s, 4); const moved = structuredClone(s.table); ask(s, 3, 10);
  const other = [who(s, 1), who(s, 2)].find(p => p !== id(0));
  assert.equal(as(s, other, () => C.undo(s)), null);
  assert.ok(as(s, asker, () => C.undo(s))); same(s.table, moved);
  ask(s, 3, 10); show(s, 3); assert.equal(s.table.past.length, 0); assert.equal(C.canUndo(s), false);
  assert.ok(pass(s)); assert.ok(C.canUndo(s)); assert.ok(C.undo(s)); assert.equal(st(s).ph, 'done'); assert.equal(C.canUndo(s), false, 'no further back than the card');
});
test('passing: after moving or after the answer, only by the one whose turn it is', () => {
  const s = fixed(); assert.equal(pass(s), null, 'move first'); go(s, 4);
  const other = [who(s, 1), who(s, 2)].find(p => p !== id(0)); if (st(s).turn !== G.teamOf(st(s), other)) assert.equal(as(s, other, () => G.pass(s)), null);
  assert.ok(pass(s)); assert.equal(st(s).turn, 1); assert.equal(st(s).ph, 'go'); assert.equal(st(s).q, null);
});
test('members of a team take turns', () => {
  const s = table(12); G.start(s); const seen = [];
  for (let k = 0; k < 18; k++) { seen.push(G.turn(s)); go(s, G.reach(st(s), st(s).turn).walk[0]); pass(s); }
  for (let i = 0; i < 6; i++) assert.deepEqual([seen[i], seen[i + 6], seen[i + 12]], [st(s).teams[i][0], st(s).teams[i][1], st(s).teams[i][0]]);
});

test('accusing right: a point for each of the team, and the round is over', () => {
  for (const ph of ['go', 'ask', 'done']) {
    const s = fixed(); if (ph !== 'go') go(s, 4); if (ph === 'done') ask(s, 0, 7);
    const w = who(s, 0);
    for (const c of [[7, 0, 18], [0, 7, 21], [0, 7, 1.5], [0, 7]]) assert.equal(accuse(s, ...c), null);
    assert.ok(accuse(s, ...SOL)); assert.equal(st(s).ph, 'over'); assert.equal(st(s).won, 0); assert.deepEqual(s.table.score, { [w]: 1 });
    assert.equal(G.turn(s), null); assert.equal(G.auto(s), null); assert.equal(C.canUndo(s), false); assert.equal(accuse(s, ...SOL), null); assert.equal(pass(s), null); wire(s);
  }
  const s = table(12); G.start(s); const t = st(s).teams[0]; accuse(s, ...G.truth(s, st(s))); assert.deepEqual(s.table.score, Object.fromEntries(t.map(p => [p, 1])));
});
test('accusing wrong: out, still answers, turn skipped; the last one may only accuse', () => {
  const s = fixed(); go(s, 4); pass(s);
  assert.ok(accuse(s, 1, 7, 18)); assert.deepEqual(st(s).out, [1]); assert.equal(st(s).turn, 2); assert.equal(st(s).last, 0); assert.equal(C.canUndo(s), false);
  go(s, 4); pass(s); go(s, 6); ask(s, 3, 7); assert.equal(st(s).q.by, 1, 'the one who is out answers'); assert.ok(show(s, 3)); pass(s);
  assert.equal(st(s).turn, 2, 'team 1 is skipped');
  assert.ok(accuse(s, 1, 7, 18)); assert.equal(st(s).turn, 0); assert.equal(st(s).last, 1);
  assert.equal(go(s, 4), null); assert.equal(ask(s, 3, 7), null); assert.equal(pass(s), null); assert.equal(st(s).ph, 'go');
  assert.ok(accuse(s, 1, 7, 18)); assert.equal(st(s).ph, 'over'); assert.equal(st(s).won, null); assert.deepEqual(s.table.score, {}); wire(s);
});
test('the last one left can still be right', () => {
  const s = fixed(); accuse(s, 1, 7, 18); accuse(s, 1, 7, 18); const w = G.turn(s); assert.equal(st(s).last, 1);
  assert.ok(G.auto(s)); assert.equal(st(s).ph, 'over'); assert.ok(st(s).won === 2 || st(s).won === null);
  assert.equal(s.table.score[w] || 0, st(s).won === 2 ? 1 : 0);
});

test('the caretaker answers by itself', () => {
  const s = fixed(2); go(s, 4); assert.ok(ask(s, 5, 7));
  assert.equal(st(s).ph, 'done'); assert.equal(st(s).q.by, 2); assert.deepEqual(st(s).q.none, [1]); assert.equal(K.open(s, st(s).q.x), 5); assert.equal(C.canUndo(s), false);
  pass(s); go(s, 4); pass(s); assert.equal(st(s).turn, 0, 'the caretaker never plays'); wire(s);
});
test('a team that all left answers by itself and is skipped', () => {
  const s = fixed(); const gone = [1, 2].find(i => who(s, i) !== id(0)); leave(s, who(s, gone));
  const card = HANDS[gone][0], other = 7; go(s, 4); assert.ok(ask(s, card, other)); assert.equal(st(s).ph, 'done'); assert.equal(K.open(s, st(s).q.x), card);
  pass(s); assert.notEqual(st(s).turn, gone);
});
test('leaving on your own turn', () => {
  for (const ph of ['go', 'ask', 'done']) {
    const s = fixed(); go(s, 4); pass(s); let i = 1; if (who(s, 1) === id(0)) { go(s, 4); pass(s); i = 2; }
    if (ph !== 'go') go(s, 4); if (ph === 'done') ask(s, 0, 7);
    leave(s, who(s, i)); assert.ok(G.auto(s)); assert.equal(st(s).ph, 'go'); assert.equal(st(s).turn, (i + 1) % 3); wire(s);
  }
});
test('leaving while answering: the leader shows for you', () => {
  const s = fixed(); const by = [1, 2].find(i => who(s, i) !== id(0)); go(s, 4); ask(s, HANDS[by][0], 7); const p = who(s, by);
  leave(s, p); assert.equal(G.turn(s), p); assert.ok(G.auto(s)); assert.equal(st(s).ph, 'done'); assert.equal(K.open(s, st(s).q.x), HANDS[by][0]);
});
test('the host leaves: another leads and the round goes on', () => {
  const s = fixed(); leave(s, id(0)); s.me = C.leader(s); assert.notEqual(s.me, id(0)); assert.ok(C.claim(s));
  for (let k = 0; st(s).ph !== 'over'; k++) { assert.ok(G.auto(s)); assert.ok(k < 2000); }
  wire(s);
});
test('a member who leaves: the rest of the team plays on', () => {
  const s = table(12); G.start(s); const [a, b] = st(s).teams[0]; leave(s, a); s.me = C.leader(s); assert.equal(G.turn(s), b); assert.ok(G.hunting(s, st(s), 0));
});
test('everybody who could still guess is gone: nobody wins', () => {
  const s = fixed(); accuse(s, 1, 7, 18); for (const i of [1, 2]) leave(s, who(s, i)); s.me = C.leader(s);
  assert.ok(G.auto(s)); assert.equal(st(s).ph, 'over'); assert.equal(st(s).won, null);
});
test('somebody who comes back can play again, and the other can move again', () => {
  const r = fixed(2), other = who(r, 1) === id(0) ? 0 : 1; if (!other) { go(r, 4); pass(r); }
  const p = who(r, other); leave(r, p); r.me = C.leader(r); go(r, 4); pass(r); assert.equal(st(r).last, 1);
  r.players[p].left = 0;
  assert.ok(go(r, 6), 'two are hunting again, so moving is allowed');
});

function honest(s) {
  const q = st(s), n = q.teams.length, hands = q.teams.map((_, i) => G.hand(s, q, i)), sol = G.truth(s, q);
  for (let i = 0; i < n; i++) for (const level of [0, 1, 2]) {
    const has = G.facts(s, q, i, level);
    has.forEach((row, c) => row.forEach((v, j) => { if (v) assert.equal(v === 1, hands[j].includes(c), `team ${i} level ${level} card ${c} of team ${j}`); else if (level && j === i) assert.fail('own hand is known'); if (!level) assert.equal(v, 0); }));
    for (const k of [0, 1, 2]) { const f = G.found(has, k, q.open); if (f != null) assert.equal(f, sol[k], 'found is never wrong'); }
  }
}
test('facts: what each level knows', () => {
  const s = fixed(); go(s, 4); ask(s, 5, 12); const f = l => G.facts(s, st(s), 0, l);
  assert.equal(f(2)[5][1], -1, 'team 1 passed while the answer is awaited'); assert.equal(f(1)[5][1], 0);
  show(s, 12); assert.equal(f(1)[12][2], 1); assert.equal(f(2)[12][2], 1); assert.equal(f(1)[5][1], 0); assert.equal(f(2)[18][1], -1);
  assert.equal(G.facts(s, st(s), 1, 2)[12][2], 0, 'others do not see the card'); assert.ok(f(0).flat().every(v => v === 0)); assert.ok(G.facts(s, st(s), -1).flat().every(v => v === 0));
  pass(s); go(s, 4); ask(s, 0, 7);
  const h = G.facts(s, st(s), 1, 2); assert.equal(G.found(h, 0), 0); assert.equal(G.found(h, 1), 7);
  assert.equal(G.found(G.facts(s, st(s), 0, 0), 0), null);
});

let longest = 0;
function whole(s, leaving) {
  const seats = C.seats(s).length; s.me = C.leader(s); assert.ok(G.start(s)); let moves = 0;
  while (st(s).ph !== 'over') {
    if (leaving && moves % 9 === 5 && C.seats(s).length > 1) { const p = moves % 2 ? G.turn(s) : C.oneOf(C.seats(s)).id; leave(s, p); s.me = C.leader(s); if (p === s.table.host) C.claim(s); }
    s.me = leaving ? C.leader(s) : G.turn(s);
    assert.ok(G.auto(s), 'there is always a move'); honest(s);
    assert.ok(++moves < 1000, 'the round ends'); if (moves % 10 === 0) wire(s);
  }
  longest = Math.max(longest, moves); wire(s);
  const q = st(s); if (!leaving) assert.ok(q.won === null || q.won >= 0);
  if (q.won != null) for (const p of q.teams[q.won]) assert.ok(s.table.score[p] >= 1);
  assert.equal(q.teams.flat().length, seats);
}
test('whole games with 2 to 12 and 40 players, facts true at every step', t => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 40]) for (let k = 0; k < (n === 40 ? 4 : 10); k++) whole(table(n, { walk: 1 + k % 3, notes: k % 3, open: (k >> 1) % 3, wrong: k % 4 === 3 ? 1 : 0 }), false);
  for (let k = 0; k < 120; k++) whole(table(k % 20 ? 2 + k % 11 : 40, { walk: 1 + k % 3 }), true);
  t.diagnostic('longest round: ' + longest + ' steps');
});
test('dice: roll, arrive or stop on the path, go on or turn back', () => {
  const s = fixed(3, { walk: 3 }), q = () => st(s), dice = (a, b) => { assert.ok(act(s, G.roll)); q().roll = [a, b]; }, skip = () => { while (q().turn) { act(s, G.roll); go(s, G.reach(q(), q().turn).walk[0]); pass(s); } };
  assert.deepEqual(q().boats, [1, 1, 1]); assert.deepEqual(G.ahead(q(), 0), { 6: 7, 4: 8 }); assert.deepEqual(G.reach(q(), 0).walk, [], 'roll first'); assert.equal(go(s, 0), null);
  const other = who(s, 1) === s.me ? who(s, 2) : who(s, 1); if (other !== G.turn(s) && !C.isLeader({ ...s, me: other })) assert.equal(as(s, other, () => G.roll(s)), null, 'not your turn');
  dice(3, 4); assert.equal(act(s, G.roll), null, 'once a turn'); assert.ok(!C.canUndo(s), 'a roll stays'); assert.deepEqual(G.reach(q(), 0).boat, [], 'no boat after the roll');
  for (const p of [1, 2, 3, 5, 0, -1, 1.5, '4']) assert.equal(go(s, p), null);
  assert.ok(go(s, 4)); assert.deepEqual(q().pos[0], [0, 4, 7]); assert.equal(q().ph, 'done'); assert.equal(ask(s, 0, 7), null, 'no question on a path'); wire(s);
  assert.ok(act(s, C.undo)); assert.deepEqual(q().roll, [3, 4], 'the same roll'); assert.ok(go(s, 6)); assert.equal(q().pos[0], 6); assert.equal(q().ph, 'ask'); assert.ok(act(s, C.undo)); assert.ok(go(s, 4)); pass(s); assert.equal(q().roll, null);
  skip(); assert.deepEqual(G.ahead(q(), 0), { 0: 7, 4: 1 }); dice(1, 1); assert.ok(go(s, 0)); assert.deepEqual(q().pos[0], [0, 4, 5]); pass(s);
  skip(); dice(1, 1); assert.ok(go(s, 4)); assert.deepEqual(q().pos[0], [0, 4, 7]); pass(s);
  skip(); dice(6, 6); assert.ok(go(s, 4)); assert.equal(q().pos[0], 4); assert.equal(q().ph, 'ask'); assert.ok(ask(s, 3, 7)); assert.equal(q().q.c[2], 18);
});
test('dice: the boat goes instead of the roll; the ticket comes back on foot', () => {
  const s = fixed(3, { walk: 3 }), q = () => st(s); q().pos[0] = [0, 4, 3];
  assert.equal(G.reach(q(), 0).boat.length, 7, 'from a path anywhere'); assert.ok(go(s, 0)); assert.equal(q().boats[0], 0, 'no ticket for arriving by boat'); assert.ok(act(s, C.undo));
  assert.ok(go(s, 2)); assert.equal(q().ph, 'ask'); assert.equal(q().pos[0], 2); assert.equal(q().boats[0], 0); assert.ok(act(s, C.undo));
  q().boats[0] = 0; assert.deepEqual(G.reach(q(), 0).boat, []); assert.equal(go(s, 2), null);
  assert.ok(act(s, G.roll)); q().roll = [2, 1]; assert.ok(go(s, 0)); assert.equal(q().boats[0], 1); assert.ok(act(s, C.undo)); q().boats[0] = 1; assert.ok(go(s, 0)); assert.equal(q().boats[0], 1, 'never more than one');
});
test('open cards: public, never the solution, equal hands', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 12]) for (const open of [0, 1, 2]) for (let k = 0; k < 10; k++) {
    const s = table(n, { open }); G.start(s); const q = st(s), hands = q.teams.map((_, i) => G.hand(s, q, i)), all = [...G.truth(s, q), ...q.open, ...hands.flat()];
    assert.equal(all.length, 21); assert.equal(new Set(all).size, 21); assert.ok(hands.every(h => h.length));
    if (open) assert.equal(new Set(hands.map(h => h.length)).size, 1); else assert.equal(q.open.length, 0);
    if (open === 2) assert.ok(q.open.length >= 3);
    for (let j = 0; j < 3; j++) { const f = G.found(G.facts(s, q, 0), j, q.open); if (f != null) assert.equal(f, G.truth(s, q)[j]); }
  }
});
test('wrong accusation with "miss a turn": one turn lost, still in the hunt', () => {
  const s = fixed(3, { wrong: 1 }), q = () => st(s); assert.ok(accuse(s, 1, 8, 15)); assert.deepEqual(q().out, []); assert.equal(q().skip[0], 1); assert.equal(q().turn, 1); assert.equal(q().last, 0);
  const skipTurn = () => { go(s, G.reach(q(), q().turn).walk[0]); pass(s); };
  skipTurn(); assert.equal(q().turn, 2); skipTurn(); assert.equal(q().turn, 1, 'team 0 missed its turn'); assert.equal(q().skip[0], 0); skipTurn(); skipTurn(); assert.equal(q().turn, 0);
  assert.ok(accuse(s, 1, 8, 15)); assert.ok(accuse(s, 1, 8, 15)); assert.ok(accuse(s, 1, 8, 15)); assert.equal(q().ph, 'go', 'all three missed one'); assert.equal(q().turn, 0); wire(s);
});
test('a round dealt by the version before goes on', () => {
  const s = fixed(); for (const k of ['open', 'skip', 'wrong', 'roll']) delete st(s)[k];
  let n = 0; while (st(s).ph !== 'over' && n++ < 500) { s.me = G.turn(s); assert.ok(G.auto(s)); } assert.equal(st(s).ph, 'over'); wire(s);
});
test('dice: no roll without the option or when only an accusation is left; every total comes up', () => {
  const a = fixed(); assert.equal(act(a, G.roll), null); assert.deepEqual(st(a).boats, [3, 3, 3]);
  const s = fixed(3, { walk: 3 }); st(s).out = [1, 2]; st(s).last = 1; assert.equal(act(s, G.roll), null); assert.equal(go(s, 2), null);
  const n = {}; for (let i = 0; i < 3000; i++) { const r = fixed(3, { walk: 3 }); act(r, G.roll); const t = st(r).roll[0] + st(r).roll[1]; n[t] = (n[t] || 0) + 1; }
  assert.deepEqual(Object.keys(n).map(Number), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); assert.ok(n[7] > n[3] && n[7] > n[11]);
  assert.equal(G.STEPS.length, G.BRIDGES.length);
});
test('the next round starts with another player and keeps the score', () => {
  for (const n of [2, 3, 12]) {
    const s = table(n); G.start(s); const first = G.turn(s), second = st(s).teams[1][0]; accuse(s, ...G.truth(s, st(s))); const score = { ...s.table.score };
    assert.ok(G.start(s)); assert.equal(st(s).r, 2); assert.notEqual(G.turn(s), first); assert.equal(G.turn(s), second); assert.deepEqual(s.table.score, score);
    assert.deepEqual([st(s).out, st(s).asks, st(s).won, st(s).last], [[], [], null, 0]); assert.equal(C.canUndo(s), false); wire(s);
  }
});
