import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js'), W = await import('../../docs/party/words.js'), P = await import('../../docs/likely/prompts.js');
const G = Object.fromEntries(await Promise.all(['bus', 'horses', 'likely', 'impostor', 'werewolf', 'forehead'].map(async k => [k, await import(`../../docs/${k}/game.js`)])));
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz'[i % 26] + 'abc'[Math.floor(i / 26)];
/** A table seen by its leader, player 0. */
function table(g, n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G[g].OPTS, opts);
  for (let i = 0; i < n; i++) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i));
  s.me = id(0); C.claim(s); return s;
}
const as = (s, i, f) => { const me = s.me; s.me = id(i); const r = f(); s.me = me; return r; };
const put = (s, i, v) => as(s, i, () => C.put(s, v, 'dev' + i));
const wire = (s, g) => { const d = JSON.parse(JSON.stringify(s.table)); assert.ok(JSON.stringify(d).length < 55000, 'fits a relay'); assert.deepEqual(C.clean(d, G[g].OPTS), d, 'survives the network unchanged'); };

test('the word database', () => {
  for (let l = 0; l < 3; l++) {
    assert.ok(W.wordsFor(-1, l).length >= 150, 'at least 150 words in level ' + l);
    for (let c = 0; c < W.CATS.length; c++) assert.ok(W.wordsFor(c, l).length >= 15, `${W.CATS[c]} ${l}`);
  }
  for (const list of [W.WORDS, P.PROMPTS]) for (const k of ['en', 'it']) { assert.ok(list.every(w => w[k])); assert.equal(new Set(list.map(w => w[k].toLowerCase())).size, list.length, 'no doubles'); }
});
test('undo goes back step by step, for the leader and for the last to move', () => {
  const s = table('bus', 3); G.bus.start(s); const first = structuredClone(s.table), who = first.st.order[0], other = [0, 1, 2].find(i => id(i) !== who && i);
  as(s, 'abc'.indexOf(who[6]), () => G.bus.guess(s, 'r'));
  assert.equal(as(s, other, () => C.canUndo(s)), false);
  assert.equal(as(s, 'abc'.indexOf(who[6]), () => C.canUndo(s)), true);
  const rev = s.table.rev; assert.ok(C.undo(s)); assert.ok(s.table.rev > rev);
  for (const k of ['st', 'score', 'L', 'log']) assert.deepEqual(s.table[k], first[k]);
  for (let i = 0; i < 12; i++) G.bus.guess(s, ['r', 'h', 'i', '0'][s.table.st.q]); wire(s, 'bus');
  let n = 0; while (C.undo(s)) n++; assert.equal(n, C.UNDO);
  C.end(s); assert.equal(s.table.ended, 1); C.undo(s); assert.equal(s.table.ended, 0);
});
test('bad documents are refused or made harmless', () => {
  assert.equal(C.clean({ id: 'x' }, {}), null); assert.equal(C.clean({ id: 'table', rev: 1 }, {}), null);
  const d = C.clean({ id: 'table', rev: 2, g: 1, st: { ph: '<img src=x>', a: [[['<b>']]], '<k>': 1 }, score: [], past: 'x', log: [1, ['a']], opts: { stops: 99 } }, G.bus.OPTS);
  assert.ok(!/[<>]/.test(JSON.stringify(d))); assert.equal(d.opts.stops, 3); assert.deepEqual(d.log, [['a']]);
});
test('secrets survive the trip and are not readable as they are', () => {
  const s = table('impostor', 4), x = C.hide(s, { w: 5, imp: ['à'] }); assert.deepEqual(C.peek(s, x), { w: 5, imp: ['à'] }); assert.ok(!atob(x).includes('imp')); assert.equal(C.peek(s, '%%'), null);
});

test('bus: what counts as right', () => {
  const c = (r, s) => r * 4 + s, R = G.bus.right;
  assert.ok(R(0, [], c(3, 1), 'r') && R(0, [], c(3, 2), 'r') && R(0, [], c(3, 0), 'b') && !R(0, [], c(3, 3), 'r'));
  assert.ok(R(1, [c(5, 0)], c(6, 1), 'h') && !R(1, [c(5, 0)], c(5, 1), 'h') && !R(1, [c(5, 0)], c(5, 1), 'l') && R(1, [c(12, 0)], c(11, 0), 'l'));
  const b = [c(9, 0), c(3, 0)]; assert.ok(R(2, b, c(5, 0), 'i') && !R(2, b, c(5, 0), 'o') && R(2, b, c(1, 0), 'o') && R(2, b, c(12, 0), 'o') && !R(2, b, c(9, 1), 'i') && !R(2, b, c(9, 1), 'o'));
  assert.ok(R(3, [], c(7, 3), '3') && !R(3, [], c(7, 3), '0'));
  assert.deepEqual([...Array(10).keys()].map(G.bus.rowOf), [1, 1, 1, 1, 2, 2, 2, 3, 3, 4]);
});
for (const [n, pyramid, stops] of [[1, 1, 3], [4, 1, 4], [20, 1, 5], [5, 0, 4], [60, 1, 3], [60, 0, 5]]) test(`bus: a whole game with ${n} players, pyramid ${pyramid}`, () => {
  const s = table('bus', n, { pyramid, stops }); assert.ok(G.bus.start(s)); let sips = 0;
  while (s.table.st.ph === 'guess') { const q = s.table.st.q; assert.ok(G.bus.guess(s, G.bus.CHOICES[q][C.rand(G.bus.CHOICES[q].length)])); if (!s.table.st.last.ok) sips += s.table.st.last.n; }
  assert.ok(Object.values(s.table.st.hands).every(h => h.length === 4));
  const all = Object.values(s.table.st.hands).flat(), seen = {}; for (const c of all) assert.ok((seen[c] = (seen[c] || 0) + 1) <= s.table.st.decks);
  if (pyramid) {
    let cards = 4 * n; assert.equal(s.table.st.ph, 'pyramid');
    for (let i = 0; i < 10; i++) {
      assert.ok(G.bus.flip(s)); const l = s.table.st.last, now = Object.values(s.table.st.hands).flat().length;
      assert.equal(Object.values(l.gives).reduce((a, b) => a + b, 0), (cards - now) * l.sips); cards = now;
    }
    assert.equal(G.bus.flip(s), null); wire(s, 'bus'); assert.ok(G.bus.board(s));
    const h = s.table.st.hands; assert.equal(h[s.table.st.rider].length, Math.max(...Object.values(h).map(x => x.length)));
  }
  assert.equal(s.table.st.ph, 'bus'); let guard = 20000;
  while (s.table.st.ph === 'bus' && guard--) { const q = G.bus.busAsk(s.table.st.row.length); G.bus.guess(s, G.bus.CHOICES[q][C.rand(G.bus.CHOICES[q].length)]); if (!s.table.st.last.ok) sips += s.table.st.last.n; }
  assert.equal(s.table.st.ph, 'over'); assert.equal(s.table.st.row.length, stops); assert.equal(Object.values(s.table.score).reduce((a, b) => a + b, 0), sips); wire(s, 'bus');
});
test('bus: only the one who has the turn, or the leader; a player who left is passed over', () => {
  const s = table('bus', 3); G.bus.start(s); const o = s.table.st.order, k = o[1][6].charCodeAt(0) - 97;
  as(s, k, () => { if (!C.isLeader(s)) assert.equal(G.bus.guess(s, 'r'), null); });
  if (o[1] !== id(0)) { as(s, k, () => C.leave(s, 'x')); G.bus.guess(s, 'r'); assert.equal(s.table.st.order[s.table.st.i], o[2]); }
});
test('horses: a race follows the cards, links step back, bets are settled', () => {
  for (let k = 0; k < 60; k++) {
    const s = table('horses', 4, { len: [4, 6, 8][k % 3], give: 2 }); G.horses.start(s); assert.equal(G.horses.go(s), null, 'no bets, no race');
    for (let i = 0; i < 4; i++) put(s, i, { h: i, n: i + 1 }); assert.ok(G.horses.go(s));
    while (s.table.st.ph === 'race') {
      const was = s.table.st, now = G.horses.step(s).st, want = [...was.pos]; want[now.last.c & 3]++; for (const l of now.last.back) want[l & 3]--;
      assert.deepEqual(now.pos, want); const out = [...now.drawn, ...now.links]; assert.equal(new Set(out).size, out.length); assert.ok(out.every(c => c < 48)); assert.ok(now.pos.every(p => p >= 0));
      assert.ok(now.ph === 'over' || Math.min(...now.pos) <= now.links.length);
    }
    const w = s.table.st.win; for (let i = 0; i < 4; i++) assert.equal(s.table.score[id(i)] || 0, i === w ? 0 : i + 1); wire(s, 'horses');
    C.undo(s); assert.equal(s.table.st.ph, 'race'); assert.deepEqual(s.table.score, {});
  }
});
test('horses: each suit wins about as often', () => {
  const won = [0, 0, 0, 0]; for (let k = 0; k < 1200; k++) { const s = table('horses', 1, { len: 4 }); G.horses.start(s); put(s, 0, { h: 0, n: 1 }); G.horses.go(s); while (s.table.st.ph === 'race') G.horses.step(s); won[s.table.st.win]++; }
  assert.ok(won.every(n => n > 230 && n < 370), won.join());
});
test('likely: votes, ties, a vote changed after going back', () => {
  const s = table('likely', 4, { sips: 2 }); G.likely.start(s); const q = s.table.st.q; assert.equal(G.likely.show(s), null);
  put(s, 0, id(1)); put(s, 1, id(1)); put(s, 2, id(3)); G.likely.show(s); assert.deepEqual(s.table.st.top, [id(1)]); assert.equal(s.table.score[id(1)], 2);
  C.undo(s); assert.equal(Object.keys(G.likely.votes(s)).length, 3, 'the votes are still there'); put(s, 1, id(3)); G.likely.show(s); assert.deepEqual(s.table.st.top, [id(3)]); assert.deepEqual(s.table.score, { [id(3)]: 2 });
  G.likely.start(s); assert.notEqual(s.table.st.q, q); assert.equal(s.table.st.n, 2); assert.equal(Object.keys(G.likely.votes(s)).length, 0, 'old votes do not count');
  const one = s.table.st.q; G.likely.start(s); assert.notEqual(s.table.st.q, one); assert.equal(s.table.st.n, 2, 'skipping is not a new round');
  const b = table('likely', 3, { set: 0 }); for (let i = 0, seen = new Set(); i < P.promptsFor(0).length; i++) { G.likely.start(b); assert.ok(!seen.has(b.table.st.q)); seen.add(b.table.st.q); }
});
test('impostor: the word, the vote and the points', () => {
  for (let k = 0; k < 40; k++) {
    const n = 3 + k % 8, s = table('impostor', n, { imps: 1 + k % 3, cat: k % 10, level: k % 3 }); G.impostor.start(s); const x = G.impostor.secret(s);
    assert.equal(W.WORDS[x.w].cat, k % 10); assert.equal(W.WORDS[x.w].level, k % 3); assert.ok(x.imp.length >= 1 && x.imp.length < n - x.imp.length);
    G.impostor.openVote(s); const bad = x.imp[0], good = s.table.st.in.find(i => !x.imp.includes(i));
    const vote = who => { for (let i = 0; i < n; i++) put(s, i, id(i) === who ? s.table.st.in.find(q => q !== who) : who); };
    vote(good); G.impostor.close(s); assert.equal(s.table.st.win, 'imp'); assert.equal(s.table.score[bad], 3);
    C.undo(s); vote(bad); G.impostor.close(s); assert.equal(s.table.st.ph, 'last'); assert.equal(s.table.st.w, undefined, 'the word is still hidden');
    G.impostor.lastGuess(s, false); assert.equal(s.table.st.win, 'crew'); assert.equal(s.table.score[good], 2); assert.equal(s.table.score[bad], undefined);
    C.undo(s); G.impostor.lastGuess(s, true); assert.equal(s.table.score[bad], 2); wire(s, 'impostor');
  }
  const s = table('impostor', 4); G.impostor.start(s); G.impostor.openVote(s); put(s, 0, id(1)); put(s, 1, id(0)); G.impostor.close(s); assert.equal(s.table.st.win, 'imp', 'a tie saves the impostor');
});
test('werewolf: whole games, played at random', () => {
  const wins = { v: 0, w: 0 };
  for (let k = 0; k < 150; k++) {
    const n = 5 + k % 16, nar = k % 2, s = table('werewolf', n, { nar }), g = G.werewolf; g.start(s); const r = g.roles(s), count = x => Object.values(r).filter(v => v === x).length;
    assert.equal(Object.keys(r).length, n - nar); assert.equal(r[id(0)] === undefined, !!nar); assert.equal(count('s'), 1); assert.equal(count('d'), 1); assert.equal(count('w'), g.wolfCount(n - nar, 0));
    let guard = 40; g.night(s);
    const all = () => { for (let i = 0; i < n; i++) if (g.isAlive(s, id(i))) { const can = s.table.st.in.filter(v => g.canPick(s, id(i), v)); if (can.length) put(s, i, C.oneOf(can)); } };
    while (guard--) {
      all(); assert.equal(s.table.st.ph, 'night'); const wolf = g.alive(s).filter(i => r[i] === 'w').map(i => g.choice(s, i)), doc = g.alive(s).find(i => r[i] === 'd'), saved = doc && g.choice(s, doc); g.dawn(s); const o = s.table.st.out;
      if (o) assert.ok(wolf.includes(o) && o !== saved && r[o] !== 'w'); else assert.ok(wolf.includes(saved)); wire(s, 'werewolf');
      if (s.table.st.ph === 'over') break; assert.ok(g.openVote(s)); all(); g.closeVote(s); if (s.table.st.ph === 'over') break; assert.ok(g.night(s));
    }
    assert.ok(guard > 0); const up = g.alive(s), w = up.filter(i => r[i] === 'w').length; assert.equal(s.table.st.win, w ? 'w' : 'v'); wins[s.table.st.win]++;
    for (const i of s.table.st.in) assert.equal(s.table.score[i] || 0, (r[i] === 'w') === (s.table.st.win === 'w') ? 1 : 0);
  }
  assert.ok(wins.v && wins.w);
});
test('werewolf: rules for the choices', () => {
  const s = table('werewolf', 9, { nar: 0 }), g = G.werewolf; g.start(s); const r = g.roles(s), of = x => Object.keys(r).filter(i => r[i] === x); assert.equal(of('w').length, 2); g.night(s);
  assert.ok(!g.canPick(s, of('w')[0], of('w')[1]) && !g.canPick(s, of('s')[0], of('s')[0]) && g.canPick(s, of('d')[0], of('d')[0]));
  const at = i => i[6].charCodeAt(0) - 97; put(s, at(of('d')[0]), of('v')[0]); put(s, at(of('w')[0]), of('v')[0]); put(s, at(of('w')[1]), of('v')[0]); g.dawn(s);
  assert.equal(s.table.st.out, null, 'the doctor saves'); g.openVote(s); put(s, 0, 'none'); g.closeVote(s); assert.equal(s.table.st.out, null); g.night(s); assert.ok(!g.canPick(s, of('d')[0], of('v')[0]), 'not the same person twice in a row');
});
test('forehead: words, corrections and turns', () => {
  const s = table('forehead', 3, { level: 2, cat: 1 }), g = G.forehead; g.start(s); assert.equal(s.table.st.who, id(0)); assert.ok(g.begin(s));
  assert.equal(g.mark(s, 1), null, 'the guesser cannot tap'); const seen = [];
  for (let i = 0; i < 6; i++) { seen.push(s.table.st.w); as(s, 1, () => assert.ok(g.mark(s, i % 2))); } assert.equal(new Set(seen).size, 6); assert.ok(seen.every(w => W.WORDS[w].cat === 1 && W.WORDS[w].level === 2));
  as(s, 1, () => assert.ok(C.undo(s))); assert.equal(s.table.st.got.length, 5); assert.equal(s.table.st.w, seen[5]);
  g.stop(s); assert.equal(C.undo(s), null, 'no way back into a finished turn'); g.flip(s, 0); g.done(s); assert.equal(s.table.score[id(0)], 3); assert.equal(s.table.st.who, id(1));
  C.undo(s); assert.equal(s.table.st.ph, 'sum'); g.done(s); assert.ok(as(s, 1, () => g.begin(s))); g.stop(s); g.done(s); assert.equal(s.table.st.who, id(2)); g.pass(s); assert.equal(s.table.st.who, id(0)); wire(s, 'forehead');
});
test('leader: hand over, successor, undo after that, new game', () => {
  const s = table('likely', 4); C.nominate(s, id(2)); assert.equal(C.leader(s), id(2)); assert.equal(C.nominate(s, id(1)), null);
  as(s, 2, () => { G.likely.start(s); assert.ok(C.undo(s)); assert.equal(C.leader(s), id(2)); G.likely.start(s); C.end(s); C.again(s); assert.equal(s.table.g, 2); assert.equal(s.table.st, null); C.leave(s, 'x'); });
  assert.ok(C.leader(s) && C.leader(s) !== id(2));
});

/* ---------- more players than suggested ---------- */
const N = await import('../../docs/shared/players.js'), { GAMES } = await import('../../docs/shared/games.js');
test('every game has a suggestion and a text, and the numbers it promises', async () => {
  const { NAMES } = await import('../../docs/shared/hop.js');
  for (const g of Object.keys(NAMES)) assert.match(N.count(g), /^<small class="many">\d+(–\d+)? players</);
  for (const [g, [, most]] of [...Object.entries(GAMES), ...Object.values(GAMES).flatMap(g => Object.entries(g.modes || {}))].map(([g, i]) => [g, i.players])) { const [t, html] = N.more(g); assert.match(t, /^More than \d+ players$/); assert.ok(html.includes('<li>')); assert.ok(!N.badge(g, most).includes('button') && N.badge(g, most + 1).includes('button') && N.badge(g).includes('button') === most < (GAMES[g]?.most || 60), g); }
  assert.deepEqual([18, 19, 36, 37].map((await import('../../docs/flip/game.js')).packsFor), [1, 2, 2, 3]); assert.deepEqual([9, 10, 22, 23].map(G.bus.packs), [1, 2, 2, 3]);
  assert.deepEqual([3, 6, 7, 12, 13, 16, 17].map(n => G.impostor.impostors(n, 0)), [1, 1, 2, 2, 3, 3, 4]); assert.equal(G.impostor.impostors(20, 1), 1);
  assert.deepEqual([4, 7, 8, 15, 16, 19, 20].map(n => G.werewolf.wolfCount(n, 0)), [1, 1, 2, 2, 3, 3, 4]);
});
test('60 players: nobody is left out and the table still fits', () => {
  const all = Array.from({ length: 60 }, (_, i) => i);
  const h = table('horses', 60); G.horses.open(h); for (const i of all) put(h, i, { h: i % 4, n: 1 + i % 10 }); G.horses.go(h); assert.equal(Object.keys(h.table.st.bets).length, 60); while (h.table.st.ph === 'race') assert.ok(G.horses.step(h)); wire(h, 'horses');
  const l = table('likely', 60); for (let r = 0; r < 12; r++) { G.likely.start(l); for (const i of all) put(l, i, id((i * 7 + r) % 60)); assert.ok(G.likely.show(l)); } wire(l, 'likely');
  const m = table('impostor', 60); G.impostor.start(m); assert.equal(G.impostor.secret(m).imp.length, 14); G.impostor.openVote(m); for (const i of all) put(m, i, id((i + 1) % 60)); assert.equal(Object.keys(G.impostor.votes(m)).length, 60); assert.ok(G.impostor.close(m)); wire(m, 'impostor');
  const w = table('werewolf', 60, { nar: 0 }); G.werewolf.start(w); assert.equal(Object.keys(G.werewolf.roles(w)).length, 60); assert.equal(w.table.st.wolves, 14); G.werewolf.night(w); G.werewolf.dawn(w); wire(w, 'werewolf');
  assert.equal(C.join(w, id(61), 'late', 'dev', 9999), null);
});
