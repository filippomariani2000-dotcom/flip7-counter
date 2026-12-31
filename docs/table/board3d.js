// The board of the board games in the middle of the 3D room (room.js, `prop`). It only draws what it is told:
// { key, n, flip, swap (the light cells are the odd ones), cells: [null | { s: side, k: king }], marks: { i: 'sel' | 'may' | 'to' | 'last' }, move: { k, path: [cells], taken: [cells] } }
// `move.k` goes up by one with each move: then the piece walks along the path and the taken ones go away as it passes.
// With `turning` the pieces have a colour on each side and turn over instead of changing (reversi).
export const board3d = ({ light, dark, rim = '#4a2814', pieces = ['#f4ecd8', '#26262b'], turning = false }) => (T, { scene, mat, clock, calm }) => {
  const root = new T.Group(), men = new T.Group(), flags = new T.Group(); root.add(men, flags); root.visible = false; scene.add(root);
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); return o; };
  const cube = new T.BoxGeometry(1, 1, 1), disk = new T.CylinderGeometry(0.4, 0.42, 0.15, 36), half = new T.CylinderGeometry(0.42, 0.42, 0.07, 36), rib = new T.TorusGeometry(0.27, 0.022, 8, 32), edge = new T.TorusGeometry(0.4, 0.02, 8, 36), ring = new T.TorusGeometry(0.44, 0.045, 8, 32), spike = new T.ConeGeometry(0.055, 0.15, 8), hoop = new T.CylinderGeometry(0.17, 0.15, 0.08, 20, 1, true), dot = new T.CylinderGeometry(0.16, 0.16, 0.03, 24), tile = new T.PlaneGeometry(1, 1);
  const glow = new T.MeshBasicMaterial({ color: '#ffcf3f', toneMapped: false }), pale = new T.MeshBasicMaterial({ color: '#ffcf3f', transparent: true, opacity: 0.38, toneMapped: false, depthWrite: false }), gold = new T.MeshLambertMaterial({ color: '#f0b429', side: T.DoubleSide });
  const THICK = 0.12, H = THICK + (turning ? 0.08 : 0.08);
  let n = 0, flip = false, swap = false, key = '', seen = 0, now = null, base = null; const at = new Map(), leaving = [];
  const where = (i, y = H) => { const q = flip ? -1 : 1; return new T.Vector3((i % n - (n - 1) / 2) * q, y, (Math.floor(i / n) - (n - 1) / 2) * q); };
  function build(k) {
    if (base) { root.remove(base); base.traverse(o => o.isInstancedMesh && o.dispose()); } n = k; base = new T.Group();
    const frame = mesh(cube, rim, 0, THICK / 2 - 0.03, 0); frame.scale.set(n + 0.7, THICK + 0.03, n + 0.7); frame.castShadow = frame.receiveShadow = true; base.add(frame);
    const half_ = n * n / 2, o = new T.Object3D();
    (swap ? [dark, light] : [light, dark]).forEach((c, odd) => { const l = new T.InstancedMesh(cube, mat(c), half_); let j = 0; for (let i = 0; i < n * n; i++) if ((Math.floor(i / n) + i % n) % 2 === odd) { o.position.copy(where(i, THICK / 2)); o.scale.set(turning ? 0.96 : 1, THICK, turning ? 0.96 : 1); o.updateMatrix(); l.setMatrixAt(j++, o.matrix); } l.receiveShadow = true; base.add(l); });
    root.add(base);
  }
  function man(c) {
    const g = new T.Group(), body = new T.Group(); g.add(body); g.userData = { s: c.s, body, spin: c.s ? Math.PI : 0 };
    if (turning) { const a = mesh(half, pieces[0], 0, 0.035), b = mesh(half, pieces[1], 0, -0.035); a.castShadow = b.castShadow = true; body.add(a, b); body.rotation.x = g.userData.spin; return g; }
    const a = mesh(disk, pieces[c.s]); a.castShadow = true; const r1 = mesh(rib, pieces[c.s], 0, 0.075), r2 = mesh(edge, pieces[c.s], 0, 0.07); r1.rotation.x = r2.rotation.x = Math.PI / 2; body.add(a, r1, r2); crown(g, c.k); return g;
  }
  function crown(g, on) { // a second piece on top, with a crown
    if (!!g.userData.k === !!on) return; g.userData.k = !!on; if (!on) { g.userData.body.remove(g.userData.top); return; }
    const t = new T.Group(), a = mesh(disk, pieces[g.userData.s], 0, 0.15); a.castShadow = true; t.add(a, mesh(hoop, gold, 0, 0.27)); for (let i = 0; i < 6; i++) t.add(mesh(spike, gold, Math.sin(i * Math.PI / 3) * 0.155, 0.37, Math.cos(i * Math.PI / 3) * 0.155)); g.userData.top = t; g.userData.body.add(t);
  }
  const walk = (g, pts, wait = 0, hop = 0.5, each = 0.34) => { g.userData.way = { pts, t: clock() + wait, hop, each }; };
  function update(x, room) {
    const s = x; if (!s) { root.visible = false; return; } root.visible = true;
    const fresh = s.key !== key || s.n !== n || !!s.flip !== flip; flip = !!s.flip; swap = !!s.swap; if (s.n !== n || fresh) build(s.n);
    if (fresh) { key = s.key; for (const g of at.values()) men.remove(g); at.clear(); for (const g of leaving) men.remove(g); leaving.length = 0; }
    now = s; fit(room); const m = s.move, go = !fresh && !calm && m && m.k === seen + 1; seen = m?.k || 0;
    const path = go ? m.path || [] : [], end = path.at(-1);
    if (go && path.length > 1 && at.has(path[0]) && s.cells[end]) { // the piece that moved keeps its body
      const g = at.get(path[0]), steps = path.length - 1; at.delete(path[0]); const under = at.get(end); if (under && under !== g) { men.remove(under); } at.set(end, g); walk(g, path.map(i => where(i)), 0, m.taken?.length ? 0.9 : 0.35);
      (m.taken || []).forEach((i, j) => { const v = at.get(i); if (!v) return; at.delete(i); v.userData.off = clock() + 0.34 * Math.min(steps, (j + 0.6) * steps / m.taken.length); leaving.push(v); });
      g.userData.crownAt = clock() + 0.34 * steps;
    }
    const far = i => (end == null ? 0 : Math.max(Math.abs(i % n - end % n), Math.abs(Math.floor(i / n) - Math.floor(end / n))));
    s.cells.forEach((c, i) => {
      let g = at.get(i);
      if (!c) { if (g) { men.remove(g); at.delete(i); } return; }
      if (g && !turning && g.userData.s !== c.s) { men.remove(g); at.delete(i); g = null; }
      if (!g) { g = man(c); g.position.copy(where(i)); men.add(g); at.set(i, g); if (go) walk(g, [where(i, 1.6), where(i)], 0, 0); }
      else if (!g.userData.way) g.position.copy(where(i));
      if (turning && g.userData.s !== c.s) { g.userData.s = c.s; const to = c.s ? Math.PI : 0; if (go) g.userData.turn = { a: g.userData.spin, b: to, t: clock() + 0.25 + far(i) * 0.12 }; else g.userData.body.rotation.x = to; g.userData.spin = to; }
      if (!turning) { if (!c.k || !g.userData.crownAt || clock() >= g.userData.crownAt) crown(g, c.k); else g.userData.wantCrown = true; }
    });
    flags.clear();
    for (const [i, k] of Object.entries(s.marks || {})) {
      const c = s.cells[i];
      if (k === 'last' || k === 'sel') { const o = mesh(tile, k === 'sel' ? glow : pale); o.rotation.x = -Math.PI / 2; o.position.copy(where(+i, THICK + 0.006)); flags.add(o); }
      if (k === 'to') { const o = mesh(dot, glow); o.position.copy(where(+i, c ? H + 0.1 : THICK + 0.02)); flags.add(o); }
      if (k === 'may') { const o = mesh(ring, glow); o.rotation.x = Math.PI / 2; o.position.copy(where(+i, THICK + 0.05)); flags.add(o); }
    }
  }
  function fit({ width, deep }) { const k = Math.min(width, deep) / (n + 0.7); root.scale.setScalar(k); }
  return {
    update, fit: r => { if (now) fit(r); },
    frame(t) {
      for (const g of at.values()) {
        const w = g.userData.way, r = g.userData.turn;
        if (w) { const q = Math.max(0, (t - w.t) / w.each), i = Math.min(w.pts.length - 2, Math.floor(q)), k = Math.min(1, q - i), e = k * k * (3 - 2 * k); g.position.lerpVectors(w.pts[i], w.pts[i + 1], e); g.position.y += Math.sin(Math.PI * k) * w.hop; if (q >= w.pts.length - 1) { g.position.copy(w.pts.at(-1)); g.userData.way = null; } }
        if (r) { const k = Math.max(0, Math.min(1, (t - r.t) / 0.42)); g.userData.body.rotation.x = r.a + (r.b - r.a) * k; g.userData.body.position.y = Math.sin(Math.PI * k) * 0.55; if (k === 1) { g.userData.turn = null; g.userData.body.position.y = 0; } }
        if (g.userData.wantCrown && t >= g.userData.crownAt) { g.userData.wantCrown = false; crown(g, true); }
      }
      for (let i = leaving.length - 1; i >= 0; i--) { const g = leaving[i], k = (t - g.userData.off) / 0.3; if (k <= 0) continue; if (k >= 1) { men.remove(g); leaving.splice(i, 1); } else { g.scale.setScalar(1 - k); g.position.y = H + k * 0.8; } }
    },
    /** The cell under a tap: { cell } or null. `ray(y)` gives the point at height y, in the space of `root`. */
    hit(ray) { if (!now) return null; const p = ray(root, H); if (!p) return null; const q = flip ? -1 : 1, c = Math.round(p.x * q + (n - 1) / 2), r = Math.round(p.z * q + (n - 1) / 2); return c >= 0 && r >= 0 && c < n && r < n ? { cell: r * n + c } : null; },
    /** For the tests: the middle of a cell in the world. */
    point(i) { root.updateWorldMatrix(true, false); return where(i).applyMatrix4(root.matrixWorld); },
  };
};
