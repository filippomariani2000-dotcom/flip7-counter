// The record: every move that gives points or sips has its cards and a reason.
import test from 'node:test'; import assert from 'node:assert/strict';
Object.assign(globalThis, { localStorage: { getItem: () => 'en' }, document: { addEventListener() {} } });
const C = await import('../../docs/party/core.js');
const load = async k => ({ G: await import(`../../docs/${k}/game.js`), V: await import(`../../docs/${k}/view.js`) });
const F = await load('flip'), B = await load('bus'), H = await load('horses');
const ID = Array.from({ length: 20 }, (_, i) => String.fromCharCode(97 + i).repeat(8));
function table(G, n, opts = {}) {
  const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, opts);
  for (let i = 0; i < n; i++) C.join(s, ID[i], 'P' + i, 'dev' + i, i + 1); s.me = ID[0]; C.claim(s); return s;
}
const x = s => ({ t: s.table, st: s.table.st, me: s.me, who: id => 'P' + ID.indexOf(id), sips: n => `${n} ${n === 1 ? 'sip' : 'sips'}` });
/** Draws every new line of the record as the shell does, and checks it. */
function reader(V, s, seen) {
  const done = new Set();
  return () => { for (const l of s.table.log) { if (done.has(l)) continue; const key = JSON.stringify(l); if (done.has(key)) continue; done.add(key);
    const e = l.slice(1), line = V.default.line(x(s), e), w = V.default.why(x(s), e), texts = [w?.why || []].flat().filter(Boolean);
    for (const t of [line, w?.cards || '', ...texts]) assert.ok(!/undefined|NaN|\[object/.test(t), `${key}: ${t}`);
    for (const t of texts) assert.match(t, /^[^<>]+\.$/);
    seen.set(e[0], { e, w, line, texts });
  } };
}
test('flip: the reckoning is always the same as the points', () => {
  const seen = new Map();
  for (let g = 0; g < 90; g++) {
    const v = g % 3, s = table(F.G, [2, 5, 9, 20][g % 4], { v }), read = reader(F.V, s, seen); let guard = 1500;
    F.G.start(s);
    while (guard--) {
      read(); const st = s.table.st, q = F.G.waiting(st);
      if (!q) {
        const end = s.table.log.at(-1).slice(1); assert.equal(end[0], 'end'); const [, , all, ver, flip, hit] = end;
        for (const [id, t] of Object.entries(all)) {
          const [n, is, ...h] = t.split(' '), r = F.V.reckon(h.filter(Boolean), is, ver, flip === id && hit, hit === id);
          assert.equal(r.total, +n, `${v} ${t} ${r.parts}`); const last = / = (−?\d+)$/.exec(r.parts.at(-1) || ''); if (last && !/Never/.test(r.parts.at(-1))) assert.equal(+last[1].replace('−', '-'), +n);
        }
        if (st.win || st.n >= 6 || !F.G.start(s)) break; continue;
      }
      if (q.k === 'turn') assert.ok(F.G.canStay(st, q.id) && C.rand(4) === 0 ? F.G.stay(s) : F.G.hit(s)); else if (q.k === 'flip') assert.ok(F.G.flip(s));
      else { const o = F.G.options(st, q); let p = o[C.rand(o.length)]; if (q.c === 'SW') p = `${p} ${o.find(y => y.split('.')[0] !== p.split('.')[0])}`; assert.ok(F.G.use(s, p), `${q.c} ${p}`); }
    }
    assert.ok(JSON.stringify(s.table).length < 60000);
  }
  for (const k of ['card', 'bust', 'saved', 'stay', 'use', 'take', 'flip7', 'wipe', 'end']) assert.ok(seen.has(k), k);
  for (const k of ['bust', 'saved', 'stay', 'use', 'take', 'flip7', 'wipe']) assert.ok(seen.get(k).texts.length, k);
});
test('flip: a sum with every step', () => {
  assert.deepEqual(F.V.reckon(['3', '5', '8', 'X2', 'P10'], 'stay', 0).parts, ['3 + 5 + 8 = 16', '×2 = 32', '+10 = 42']);
  assert.deepEqual(F.V.reckon(['1', '2', '3', '4', '5', '6', '7'], 'in', 0).parts.at(-1), '+15 Flip 7 = 43');
});
test('a long 20-player game stays small enough', () => {
  const s = table(F.G, 20, { v: 2 }); F.G.start(s); let most = 0;
  for (let i = 0; i < 1500; i++) {
    const st = s.table.st, q = F.G.waiting(st);
    if (!q) { if (!F.G.start(s)) { s.table.st = null; F.G.start(s); } } else if (q.k === 'turn') F.G.canStay(st, q.id) && C.rand(6) === 0 ? F.G.stay(s) : F.G.hit(s); else if (q.k === 'flip') F.G.flip(s);
    else { const o = F.G.options(st, q); let p = o[C.rand(o.length)]; if (q.c === 'SW') p = `${p} ${o.find(y => y.split('.')[0] !== p.split('.')[0])}`; F.G.use(s, p); }
    most = Math.max(most, JSON.stringify(s.table).length);
  }
  assert.ok(most < 60000, String(most));
});
test('bus: cards and reason for every line', () => {
  const seen = new Map(), R = B.G.right;
  for (let g = 0; g < 40; g++) {
    const s = table(B.G, 1 + g % 8, { pyramid: g % 4 ? 1 : 0 }), read = reader(B.V, s, seen); B.G.start(s); let guard = 3000;
    while (guard-- && s.table.st.ph !== 'over') {
      const st = s.table.st;
      if (st.ph === 'pyramid') { st.pyr.length < 10 ? B.G.flip(s) : B.G.board(s); } else { const q = st.ph === 'guess' ? st.q : B.G.busAsk(st.row.length); B.G.guess(s, B.G.CHOICES[q][C.rand(B.G.CHOICES[q].length)]); }
      read();
    }
    if (g === 1 && s.table.st.ph !== 'over') B.G.mercy(s); read();
  }
  for (const k of ['right', 'wrong', 'bus', 'gives', 'rider', 'off']) assert.ok(seen.get(k)?.texts.length, k);
  const say = (q, g, before, c) => B.V.default.why(x(table(B.G, 1)), ['wrong', ID[0], q + 1, c, q, g, before]).why[0];
  assert.equal(say(1, 'h', [12], 28), 'Said higher: the 9 is higher than the 5.');
  assert.equal(say(1, 'l', [28], 29), 'The same number is always wrong.');
  assert.equal(say(2, 'i', [28, 4], 40), 'Said inside: the Q is outside 3 and 9.');
  assert.ok(R(1, [12], 28, 'h'));
});
test('horses: the winner, who gives and who drinks', () => {
  const seen = new Map(), s = table(H.G, 4), read = reader(H.V, s, seen); H.G.start(s);
  for (let i = 0; i < 4; i++) { s.me = ID[i]; C.put(s, { h: i, n: i + 1 }, 'dev' + i); } s.me = ID[0];
  H.G.go(s); while (s.table.st.ph === 'race') H.G.step(s); read();
  for (const k of ['win', 'gives', 'drinks']) assert.ok(seen.get(k).texts.length, k);
});
test('lines noted by an older version', () => {
  const s = table(F.G, 2); F.G.start(s);
  for (const [V, list] of [[F.V, [['bust', ID[0], '5'], ['stay', ID[0]], ['wipe', ID[0]], ['flip7', ID[0]], ['use', ID[0], 'FZ', ID[1]], ['end', 1, { [ID[0]]: '8 stay 8' }]]],
    [B.V, [['wrong', ID[0], 1, 5], ['gives', ID[0], 2, 5], ['rider', ID[0]], ['off', ID[0], 2], ['start']]], [H.V, [['win', 1], ['gives', ID[0], 2], ['drinks', ID[0], 2]]]])
    for (const e of list) { const w = V.default.why(x(s), e); assert.ok(!/undefined|NaN/.test(V.default.line(x(s), e) + JSON.stringify(w || '')), JSON.stringify(e)); }
});
