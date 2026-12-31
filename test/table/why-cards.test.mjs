// The record of Scopa, Rubamazzo, Briscola and Memory: the cards behind a move and why it counts.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any), apply: () => any, set: () => true });
Object.assign(globalThis, {
  localStorage: { getItem: () => null }, MutationObserver: class { observe() {} },
  document: { addEventListener() {}, documentElement: { dataset: {} }, body: {}, head: { appendChild: () => ({ append() {} }) }, createElement: () => ({ getContext: () => any, toDataURL: () => '' }) },
});
const C = await import('../../docs/party/core.js'), { seal } = await import('../../docs/table/common.js');
const load = async g => [await import(`../../docs/${g}/game.js`), (await import(`../../docs/${g}/view.js`)).default];
const [[S, vs], [R, vr], [B, vb], [M, vm]] = [await load('scopa'), await load('ruba'), await load('briscola'), await load('memory')];
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz'[i] + 'a', x = { who: i => i };
function table(G, n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) assert.ok(C.join(s, id(i), 'P' + i, 'dev' + i, 1000 + i)); s.me = id(0); C.claim(s); return s;
}
// every sentence has an Italian line, and no suit is written as a word
const known = Object.fromEntries(['scopa', 'ruba', 'briscola', 'memory'].map(g => [g, [`docs/${g}/it.js`, 'docs/shared/lang.js'].flatMap(f => readFileSync(f, 'utf8').split('\n')).filter(l => l.includes('|'))
  .map(l => new RegExp('^' + l.split('|')[0].replace(/[.*+?^$()|[\]\\/]/g, '\\$&').replace(/\{\}/g, '.+?').replace(/#/g, '\\d+') + '$'))]));
function why(v, g, e) {
  const line = v.line(x, e), w = v.why(x, e);
  for (const t of [line, ...[w?.why || []].flat()]) assert.doesNotMatch(t, /(?<!\[)\b(cups|coins|swords|clubs)\b/i);
  for (const t of [w?.why || []].flat()) assert.ok(known[g].some(r => r.test(t)), 'no Italian for: ' + t);
  return w;
}
/** The entries added since the table counted `from`. */
const since = (s, from) => s.table.log.slice(s.table.log.length - (s.table.L - from)).map(e => e.slice(1));
/** The points each name is given by the sentences of an entry. */
const told = w => [w.why].flat().reduce((o, t) => { const m = /^(.+?): .*, (\d+) points?\.$/.exec(t); if (m) for (const p of m[1].split(' + ')) o[p] = (o[p] || 0) + +m[2]; return o; }, {});
const added = (s, before) => Object.fromEntries(Object.keys(s.table.score).map(p => [p, s.table.score[p] - (before[p] || 0)]).filter(p => p[1]));

for (const [g, G, v, last, n, opts] of [['scopa', S, vs, 'end', 2], ['scopa', S, vs, 'end', 4], ['scopa', S, vs, 'end', 7], ['ruba', R, vr, 'pts', 2], ['ruba', R, vr, 'pts', 8, { sums: 1 }]]) {
  test(`${g}, ${n} players: the points explained are the points added`, () => {
    for (let k = 0; k < 6; k++) {
      const s = table(G, n, { ...opts, goal: g === 'scopa' ? 21 : 11 }); assert.ok(G.start(s));
      const sum = {}; let from = s.table.L, ended = 0;
      while (s.table.st.ph === 'play') {
        assert.ok(G.auto(s));
        for (const e of since(s, from)) {
          const w = why(v, g, e); if (['lay', 'take', 'steal', 'scopa'].includes(e[0])) assert.match(w.cards, /class="it /);
          if (e[0] === last) { ended++; for (const [p, q] of Object.entries(told(w))) sum[p] = q; }
        }
        from = s.table.L;
      }
      assert.equal(ended, 1); assert.deepEqual(sum, added(s, {}));
    }
  });
}
test('scopa, 20 players: the table stays small', () => {
  for (const teams of [0, 1]) {
    const s = table(S, 20, { teams }); assert.ok(S.start(s));
    while (s.table.st.ph === 'play') { assert.ok(S.auto(s)); assert.ok(JSON.stringify(s.table).length < 60000); }
    const e = s.table.log.map(q => q.slice(1)).find(q => q[0] === 'end'); assert.deepEqual(told(why(vs, 'scopa', e)), added(s, {}));
  }
});
test('briscola: every trick and the end add up', () => {
  for (const [n, opts] of [[2], [4], [6], [20, { teams: 0 }], [5]]) {
    const s = table(B, n, { ...opts, goal: 5 }); assert.ok(B.start(s));
    if (n === 5) { assert.ok(B.bid(s, 'r0', B.turn(s))); while (s.table.st.ph === 'bid') assert.ok(B.bid(s, 'pass', B.turn(s))); }
    let from = 0, total = 0; const taken = {};
    while (s.table.st.ph !== 'over') {
      assert.ok(B.auto(s)); assert.ok(JSON.stringify(s.table).length < 60000);
      for (const e of since(s, from)) {
        const w = why(vb, 'briscola', e);
        if (e[0] === 'trick') { const m = /(\d+)\.$/.exec(w.why[2]); taken[e[1]] = (taken[e[1]] || 0) + (m ? +m[1] : 0); total += m ? +m[1] : 0; assert.equal(e[3].length, n); }
        if (['won', 'tie', 'made', 'failed'].includes(e[0])) {
          const rows = e[e.length - 1]; for (const [ids, p, cards] of rows) { assert.equal(p, ids.reduce((a, q) => a + (taken[q] || 0), 0)); assert.equal(p, cards.reduce((a, c) => a + B.points(c), 0)); }
          assert.ok(w.why.length > rows.length);
        }
      }
      from = s.table.L;
    }
    assert.equal(total, s.table.st.res.s.reduce((a, q) => a + q[1], 0)); assert.ok(total > 0);
  }
});
test('memory: the pair is shown, a miss never', () => {
  const s = table(M, 3); assert.ok(M.start(s)); let from = s.table.L, k = 0;
  while (s.table.st.ph === 'play' && k++ < 2000) {
    assert.ok(M.auto(s));
    for (const e of since(s, from)) {
      const w = why(vm, 'memory', e);
      if (e[0] === 'miss') assert.equal(w?.cards, undefined);
      if (e[0] === 'pair') assert.ok(w.cards);
      if (e[0] === 'over') assert.equal(w.why.length, 3);
    }
    from = s.table.L;
  }
  assert.equal(s.table.st.ph, 'over');
});
test('entries of an older version do not throw', () => {
  const p = id(0), q = id(1);
  for (const [v, list] of [[vs, [['lay', p], ['take', p, 3], ['scopa', p, 3], ['end', 1, [[[p], 2]]]]], [vr, [['take', p, 3], ['steal', p, 3, q, 4], ['pts', 1, [[p, 1]]]]],
    [vb, [['trick', p], ['call', p], ['won', [p], 70], ['tie', [], 60], ['made', p, q, 70, 61], ['passed']]], [vm, [['pair', p, 3], ['miss', p, 1, 2], ['over', [p], 4]]]]) for (const e of list) assert.doesNotThrow(() => v.why(x, e));
});
