// The record says which cards or dice are behind a move, and why.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../../docs/party/core.js';
import { seal } from '../../docs/table/common.js';
import * as S from '../../docs/scala/game.js';
import * as D from '../../docs/dice/game.js';
import * as B from '../../docs/battleship/game.js';
import { readFileSync } from 'node:fs';
Object.assign(globalThis, { localStorage: { getItem: () => null }, document: { addEventListener() {}, documentElement: { dataset: {} }, body: {} }, MutationObserver: class { observe() {} } });
const view = async g => (await import(`../../docs/${g}/view.js`)).default;
const [vs, vd, vb] = [await view('scala'), await view('dice'), await view('battleship')];
const id = i => 'player' + 'abcdefghijklmnopqrstuvwxyz'[i] + 'a';
function table(G, n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, id(i), 'P' + i, 'dev', i + 1); s.me = id(0); C.claim(s); return s;
}
const x = { who: i => i };
// every entry is drawn, and each sentence has an Italian line
function italian(game) {
  const rules = [`docs/${game}/it.js`, 'docs/shared/lang.js'].flatMap(f => readFileSync(f, 'utf8').split('\n')).filter(l => l.includes('|'))
    .map(l => new RegExp('^' + l.split('|')[0].replace(/[.*+?^$()|[\]\\/]/g, '\\$&').replace(/\{\}/g, '.+?').replace(/#/g, '[\\d]+') + '$'));
  return t => assert.ok(rules.some(r => r.test(t)), 'no Italian for: ' + t);
}
function drawn(v, s, game) {
  const known = italian(game);
  return s.table.log.map(([, ...e]) => { assert.ok(v.line(x, e) || !e, String(e[0])); const w = v.why(x, e); for (const t of [w?.why || []].flat().filter(Boolean)) known(t); return { e, w }; });
}

test('scala: open by melds, hands only at the end, penalties are the points added', () => {
  const s = table(S, 2); S.start(s); const st = s.table.st, K = (r, u = 0) => r * 4 + u;
  st.turn = st.order[0]; st.tn = 2;
  st.hands[st.turn] = seal(s, [K(3), K(4), K(5), K(11), K(11, 1), K(11, 2), K(0, 3)]); st.drawn = 1;
  assert.ok(S.open(s, [[K(3), K(4), K(5)], [K(11), K(11, 1), K(11, 2)]]));
  const open = drawn(vs, s, 'scala').find(r => r.e[0] === 'open');
  assert.match(open.w.cards, /= 18<\/i><i>\+<\/i>.*= 30</);
  assert.ok(!s.table.log.some(e => e[1] === 'hands'));
  assert.ok(S.discard(s, K(0, 3)));
  const hands = s.table.log.find(e => e[1] === 'hands')[2];
  for (const [p, n, ...cs] of hands) { assert.equal(n, s.table.score[p] || 0); assert.equal(n, cs.reduce((a, c) => a + S.points(c), 0)); }
  drawn(vs, s, 'scala');
  for (const e of [['open', id(0), 45], ['out', id(0)], ['lay', id(0)]]) assert.doesNotThrow(() => vs.why(x, e)); // entries of an older version
});

test('scala: long games of 14 players stay small, no hand before the end', () => {
  const s = table(S, 14); let rounds = 0;
  while (!s.table.st?.win && rounds < 6) {
    S.start(s); if (s.table.st.win) break; rounds++; const from = s.table.L;
    while (s.table.st.ph === 'play') {
      const before = { ...s.table.score }; assert.ok(S.auto(s)); assert.ok(JSON.stringify(s.table).length < 60000);
      const fresh = s.table.log.slice(Math.max(0, s.table.log.length - (s.table.L - from)));
      if (s.table.st.ph === 'play') assert.ok(!fresh.some(e => e[1] === 'hands'));
      else for (const [p, n] of s.table.log.findLast(e => e[1] === 'hands')[2]) assert.equal(n, (s.table.score[p] || 0) - (before[p] || 0));
    }
    drawn(vs, s, 'scala');
  }
});

test('dice: the call shows every cup, only the counting dice with many players', () => {
  for (const n of [3, 20]) {
    const s = table(D, n); D.start(s); D.bid(s, 2, 3); assert.ok(!s.table.log.some(e => e[1] === 'call')); D.call(s);
    const e = s.table.log.find(q => q[1] === 'call'), cups = e[8];
    assert.equal(cups.length, 2 * n); assert.equal(cups.filter((_, i) => i % 2).join('').split('').filter(v => v === '3' || v === '1').length, e[6]);
    const r = drawn(vd, s, 'dice').find(q => q.e[0] === 'call'); assert.equal((r.w.cards.match(/<svg/g) || []).length, n > 10 ? e[6] : 5 * n);
    assert.doesNotThrow(() => vd.why(x, ['call', id(0), id(1), 2, 3, 1, id(1)]));
    assert.ok(JSON.stringify(s.table).length < 60000);
  }
});

test('battleship: why the round is won', () => {
  const s = table(B, 3); B.start(s); let k = 0; while (s.table.st.ph !== 'over' && k++ < 500) assert.ok(B.auto(s));
  const r = drawn(vb, s, 'battleship').find(q => q.e[0] === 'round'); assert.match(r.w.why, /sunk: 1 point/);
});
