import test from 'node:test'; import assert from 'node:assert/strict';
const C = await import('../../docs/party/core.js'), G = await import('../../docs/scopa/game.js'), T = await import('../../docs/table/common.js');
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz234567abcdefghij'[i] + (i < 26 ? 'a' : 'b');
function table(n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < Math.min(n, C.MAX_PLAYERS); i++) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i));
  s.me = id(0); C.claim(s); return s;
}
const as = (s, who, f) => { const me = s.me; s.me = who; const r = f(); s.me = me; return r; };
const wire = s => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 45000, 'fits a relay'); assert.deepEqual(C.clean(d, G.OPTS), d); };
const c = (r, u) => u * 10 + r - 1; // r = 1..10, u = cups, coins, swords, clubs
/** A round with chosen cards. */
function fixed(hands, tableCards, { left = [], opts = {} } = {}) {
  const s = table(hands.length, opts); assert.ok(G.start(s)); const st = s.table.st, order = hands.map((_, i) => id(i)), two = T.teams(order, s.table.opts.teams);
  Object.assign(st, { order, i: 0, table: [...tableCards], deck: T.seal(s, left), left: left.length, side: two || Object.fromEntries(order.map((p, i) => [p, i])) });
  st.piles = Array.from({ length: two ? 2 : hands.length }, () => []); st.scope = st.piles.map(() => 0);
  order.forEach((p, i) => { st.hands[p] = T.seal(s, hands[i]); }); return s;
}
const sorted = a => [...a].sort((x, y) => x - y);
const all = s => { const st = s.table.st; return [...st.table, ...st.piles.flat(), ...st.order.flatMap(p => T.open(s, st.hands[p])), ...T.open(s, st.deck)]; };
function whole(s, packs) {
  const list = all(s), seen = Array(40).fill(0); for (const k of list) seen[k]++;
  assert.equal(list.length, 40 * packs, 'every card once'); assert.ok(seen.every(v => v === packs));
}
function play(s, g, packs) {
  let guard = 2000;
  while (s.table.st.ph === 'play') {
    assert.ok(guard--, 'the round ends'); whole(s, packs);
    const hands = s.table.st.order.map(p => T.open(s, s.table.st.hands[p]).length); assert.ok(g.turn(s) && T.open(s, s.table.st.hands[g.turn(s)]).length, 'the turn has cards'); assert.ok(Math.max(...hands) <= 3);
    assert.ok(g.auto(s));
  }
}

test('a single card of the same value comes before a sum', () => {
  const t = [c(3, 0), c(4, 0), c(7, 2)];
  assert.deepEqual(G.captures(t, c(7, 1)), [[2]]);
  assert.deepEqual(G.captures([c(3, 0), c(4, 0)], c(7, 1)).map(sorted), [[0, 1]]);
  assert.deepEqual(G.captures([c(5, 0)], c(4, 1)), []);
  assert.equal(G.captures([c(2, 0), c(5, 0), c(3, 1), c(4, 0)], c(7, 2)).length, 2);
  assert.equal(G.captures([c(3, 0), c(3, 0), c(4, 0)], c(7, 2)).length, 1, 'twins from two packs count once');
  assert.equal(G.captures([c(7, 0), c(7, 1)], c(7, 2))[0][0], 1, 'the settebello first');
});
test('capture is compulsory, the player picks between sets, a sweep is a scopa', () => {
  const s = fixed([[c(7, 0), c(1, 0)], [c(9, 0), c(9, 1)]], [c(2, 0), c(5, 0), c(3, 1), c(4, 0)]);
  assert.equal(G.ways(s, 0).length, 2); assert.equal(G.play(s, 0), null, 'a choice is needed'); assert.equal(G.play(s, 0, 5), null);
  assert.equal(as(s, id(1), () => G.play(s, 0, 0)), null, 'not their turn');
  assert.ok(G.play(s, 0, 0)); assert.equal(s.table.st.table.length, 2); assert.equal(s.table.st.piles[0].length, 3); assert.equal(G.turn(s), id(1));
  const t = fixed([[c(7, 0), c(1, 0)], [c(9, 0), c(9, 1)]], [c(3, 0), c(4, 0)]); G.play(t, 0); assert.equal(t.table.st.scope[0], 1); assert.equal(t.table.st.ev.k, 'scopa');
});
test('no scopa with the last card; the cards left go to whoever took last', () => {
  const s = fixed([[c(7, 0)], [c(5, 1)]], [c(2, 0), c(5, 0)]);
  G.play(s, 0); G.play(s, 0); const st = s.table.st; assert.equal(st.ph, 'over'); assert.equal(st.piles[0].length + st.piles[1].length, 4); assert.deepEqual(st.table, []);
  const t = fixed([[c(9, 0)], [c(7, 1)]], [c(3, 0), c(4, 0)]); G.play(t, 0); G.play(t, 0);
  assert.equal(t.table.st.scope[1], 0, 'not with the last card'); assert.equal(t.table.st.piles[1].length, 4, 'and the nine left behind goes there too');
});
test('cards, coins, settebello, primiera and scope', () => {
  const a = [c(7, 0), c(7, 1), c(7, 2), c(6, 3), c(1, 1)], b = [c(10, 0), c(10, 1), c(1, 2)];
  const [x, y] = G.count([a, b], [2, 0]);
  assert.deepEqual([x.n, x.d, x.sb, x.pr, x.t], [5, 2, 1, 81, 6]); assert.equal(y.pr, 0, 'no clubs: no primiera'); assert.deepEqual([y.rb, y.t], [1, 1]);
  const kings = [[G.KING, c(2, 0)], []]; assert.equal(G.count(kings, [0, 0])[0].rb, 1); assert.equal(G.count(kings, [0, 0])[0].t - G.count(kings, [0, 0], 0)[0].t, 1, 're bello only when the leader wants it');
  const tie = G.count([[c(2, 0)], [c(3, 0)]], [0, 0]); assert.ok(!tie[0].won.includes('n') && !tie[0].won.includes('d'));
  assert.equal(G.count([[G.SETTEBELLO, G.SETTEBELLO], []], [0, 0])[0].sb, 2, 'each settebello of each pack');
});
test('teams of two score together; the game needs one side alone at the top', () => {
  const s = fixed([[c(7, 1)], [c(1, 0)], [c(1, 2)], [c(1, 3)]], [c(7, 0)], { opts: { goal: 11 } });
  assert.equal(s.table.st.piles.length, 2); s.table.score = { [id(0)]: 10, [id(2)]: 10, [id(1)]: 3, [id(3)]: 3 };
  for (let i = 0; i < 4; i++) G.play(s, 0);
  const st = s.table.st; assert.equal(st.ph, 'over'); assert.equal(s.table.score[id(0)], s.table.score[id(2)]); assert.ok(s.table.score[id(0)] >= 11); assert.deepEqual(st.win, [id(0), id(2)]);
  const t = fixed([[c(2, 1)], [c(3, 0)]], []); t.table.score = { [id(0)]: 12, [id(1)]: 12 }; G.play(t, 0); G.play(t, 0); assert.equal(t.table.st.win, undefined, 'a tie plays on');
});
test('three kings on the table are dealt again, the dealer moves on', () => {
  const s = table(3); let dealer;
  for (let k = 0; k < 150; k++) { s.table.st && (s.table.st.ph = 'over'); assert.ok(G.start(s)); const st = s.table.st; assert.ok(st.table.filter(x => x % 10 === 9).length < 3); if (dealer) assert.notEqual(st.dealer, dealer); dealer = st.dealer; assert.equal(st.order.at(-1), st.dealer); }
  assert.equal(G.start(s), null, 'not while a round is on');
});
test('only the leader starts, and not alone', () => {
  const one = table(1); assert.equal(G.start(one), null);
  const s = table(3); s.me = id(1); assert.equal(G.start(s), null);
});
test('whole games for 2 to 12 players', () => {
  let games = 0;
  for (let n = 2; n <= 12; n++) for (let k = 0; k < 11; k++, games++) {
    const s = table(n, { goal: 11, teams: k % 2 }), packs = Math.ceil(n / 6);
    let rounds = 0; do { assert.ok(G.start(s)); assert.equal(G.auto(s) && C.undo(s) && true, true); play(s, G, packs); whole(s, packs); wire(s); assert.ok(rounds++ < 80); } while (!s.table.st.win);
    assert.ok(Math.max(...s.table.st.win.map(p => s.table.score[p])) >= 11);
  }
  assert.ok(games > 100);
});
test('forty players (dealt directly, the shell seats fewer)', () => {
  const s = table(20); G.start(s); const st = s.table.st, order = Array.from({ length: 40 }, (_, i) => id(i)), deck = T.pack40(7), mid = deck.splice(0, 4);
  Object.assign(st, { order, i: 0, hands: {}, table: mid, side: Object.fromEntries(order.map((p, i) => [p, i % 2])), piles: [[], []], scope: [0, 0] }); G.deal(s, st, deck);
  play(s, G, 7); whole(s, 7); wire(s);
});
test('undo puts everything back exactly, and the snapshots stay small', () => {
  const s = table(4); G.start(s);
  while (s.table.st.ph === 'play') { const before = structuredClone({ st: s.table.st, score: s.table.score, log: s.table.log }); G.auto(s); C.undo(s); assert.deepEqual({ st: s.table.st, score: s.table.score, log: s.table.log }, before); G.auto(s); }
  assert.ok(JSON.stringify(s.table.past).length <= 24000 && s.table.past.length >= 9, 'ten steps back');
});
test('a player leaving mid-round does not block: the leader plays for them', () => {
  const s = table(4); G.start(s); const gone = G.turn(s) === id(0) ? id(1) : G.turn(s);
  as(s, gone, () => C.leave(s, 'x')); play(s, G, 1); assert.equal(s.table.st.ph, 'over');
  assert.ok(G.start(s)); assert.ok(!s.table.st.order.includes(gone));
});
test('everybody hears who takes the settebello and the re bello, only when they are worth a point', () => {
  const D = T.COINS, gem = s => s.table.st.ev.gem;
  const s = fixed([[c(7, D), c(10, 0)], [c(1, 0), c(10, D)]], [c(7, 0), c(10, 1), c(2, 0)]);
  G.play(s, 0); assert.deepEqual(gem(s), [[id(0), c(7, D)]], 'the card that is played counts'); G.play(s, 0); assert.equal(gem(s), undefined, 'and only once');
  C.undo(s); assert.deepEqual(gem(s), [[id(0), c(7, D)]]);
  const t = fixed([[c(10, 0)], [c(1, 0)]], [c(10, D), c(3, 0)]); G.play(t, 0); assert.deepEqual(gem(t), [[id(0), c(10, D)]], 'also from the table');
  const off = fixed([[c(10, 0)], [c(1, 0)]], [c(10, D), c(3, 0)], { opts: { king: 0 } }); G.play(off, 0); assert.equal(gem(off), undefined);
  const no7 = fixed([[c(7, D), c(1, 0)], [c(1, 1)]], [c(7, 0), c(2, 0)], { opts: { seven: 0 } }); G.play(no7, 0); assert.equal(gem(no7), undefined); assert.deepEqual([1, 0].map(k => G.count([[c(7, D), c(10, D)], []], [0, 0], k, 1 - k)[0]).map(r => [r.sb, r.rb]), [[0, 1], [1, 0]], 'each has its own option');
  const lay = fixed([[c(7, D), c(1, 0)], [c(1, 1)]], []); G.play(lay, 0); assert.equal(gem(lay), undefined, 'putting it down is not taking it');
  const end = fixed([[c(1, 0)], [c(7, D)]], [c(1, 1), c(10, 0)]); G.play(end, 0); G.play(end, 0); assert.equal(end.table.st.ph, 'over'); assert.deepEqual(gem(end), [[id(0), c(7, D)]], 'what is left goes to whoever took last');
});
