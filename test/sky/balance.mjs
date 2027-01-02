// Plays many games by itself and prints how each way of playing does. node test/sky/balance.mjs [games]
import * as C from '../../docs/party/core.js'; import * as G from '../../docs/sky/game.js';
const N = +process.argv[2] || 60, KEYS = [...G.KINDS.slice(1), 'marvel'], ids = 'abcdefg'.split('').map(c => c.repeat(8));
for (const n of [3, 5, 7]) {
  const like = {}, parts = {}, mar = {}, kinds = {}; let sum = 0, cnt = 0, sold = 0, acts = 0, win = 0, low = 0;
  for (let g = 0; g < N; g++) {
    const s = C.newState('ABC234'); s.table = C.newTable(G.OPTS, { len: +process.argv[3] || 5 }); ids.slice(0, n).forEach((id, i) => { s.players[id] = { id, rev: 1, name: id, at: i + 1, left: 0 }; }); s.me = s.table.host = ids[0]; G.start(s);
    const taste = Object.fromEntries(ids.slice(0, n).map((id, i) => [id, i < 2 ? KEYS[C.rand(KEYS.length)] : 'none']));
    while (s.table.st.ph !== 'over') {
      const st = s.table.st; if (st.ph === 'race') { G.next(s); continue; }
      for (const id of st.order) { const v = G.think(s, id, { [taste[id]]: 1.6 }); s.players[id].put = { k: st.k, v: C.hide(s, v) }; if (v.a === 's') sold++; acts++; }
      if (!G.resolve(s)) throw Error('stuck');
    }
    const st = s.table.st, r = G.ranking(st); win += r[0].all; low += r.at(-1).all;
    for (const q of r) { const w = st.won.includes(q.id) / st.won.length, add = (o, k) => { const a = o[k] ||= [0, 0, 0]; a[0]++; a[1] += q.all; a[2] += w; }; add(like, taste[q.id]); add(mar, G.MARVELS[st.city[q.id].m].name); sum += q.all; cnt++; for (const k of G.PARTS) parts[k] = (parts[k] || 0) + q[k]; for (const i of st.city[q.id].c) kinds[G.CARDS[i].k] = (kinds[G.CARDS[i].k] || 0) + 1; }
  }
  const show = o => Object.entries(o).map(([k, [c, p, w]]) => `${k} ${(p / c).toFixed(1)}/${Math.round(w / c * 100 * n)}%`).join('  '), each = o => Object.entries(o).map(([k, v]) => `${k} ${(v / cnt).toFixed(1)}`).join('  ');
  console.log(`\n${n} players: average ${(sum / cnt).toFixed(1)}, best ${(win / N).toFixed(1)}, last ${(low / N).toFixed(1)}, sold ${Math.round(sold / acts * 100)}%\n points ${each(parts)}\n cards ${each(kinds)}\n taste ${show(like)}\n marvel ${show(mar)}`);
}
