// The wooden code board in the middle of the 3D room (room.js, `prop`). It only draws what it is told:
// { key, n, tries, limit, list: [colors…], marks: [[black, white]…], now: { pegs, sel } | null, code: colors | null }
// The first guess lies nearest to me; the lid at the far end opens when `code` is there. Only what is new moves.
export const board3d = ({ colors, dark }) => (T, { scene, mat, clock, calm }) => {
  const root = new T.Group(), men = new T.Group(), flags = new T.Group(); root.add(men, flags); root.visible = false; scene.add(root);
  const TILT = 0.24, TOP = 0.2, UP = TOP + 0.13;
  const cube = new T.BoxGeometry(1, 1, 1), ball = new T.SphereGeometry(0.36, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), foot = new T.CylinderGeometry(0.36, 0.33, 0.13, 28), hole = new T.CircleGeometry(0.17, 20), pin = new T.SphereGeometry(0.135, 16, 8), dent = new T.CircleGeometry(0.07, 12), num = new T.PlaneGeometry(0.44, 0.44), ring = new T.TorusGeometry(0.4, 0.045, 8, 36);
  const glow = new T.MeshBasicMaterial({ color: '#ffcf3f', toneMapped: false }), shine = colors.map(c => new T.MeshLambertMaterial({ color: new T.Color(c).multiplyScalar(0.7) })), ink = new T.MeshLambertMaterial({ color: '#0c0c10' }), ivory = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.3 }), spark = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, toneMapped: false });
  const digits = colors.map((_, i) => { // the number of the color, on top of the peg
    const c = document.createElement('canvas'); c.width = c.height = 96; const q = c.getContext('2d'); q.fillStyle = dark.includes(i) ? '#102a3a' : '#ffffff'; q.font = '900 88px Nunito,system-ui,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(i + 1), 48, 53);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false });
  });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); return o; };
  let now = null, key = '', shape = '', base = null, lid = null, shut = 1, room_ = null; const at = new Map();
  // Across: the pegs, then the answer. Along: the guesses from near to far, then the code under its lid.
  const ROW = 0.77, wide = () => now.n + 1.95, deep = () => now.tries * ROW + 1.5;
  const px = i => -wide() / 2 + 0.7 + i, pz = r => deep() / 2 - 0.55 - r * ROW, codeZ = () => -deep() / 2 + 0.62;
  const ansAt = (r, i) => { const per = Math.ceil(now.n / 2); return [wide() / 2 - 1.12 + (i % per) * 0.34, pz(r) + (Math.floor(i / per) - 0.5) * 0.34]; };
  function build() {
    if (base) { root.remove(base); base.traverse(o => o.isInstancedMesh && o.dispose()); }
    base = new T.Group(); const w = wide(), d = deep(), n = now.n, o = new T.Object3D();
    const box = (sx, sy, sz, c, x, y, z) => { const b = mesh(cube, c, x, y, z); b.scale.set(sx, sy, sz); b.castShadow = b.receiveShadow = true; base.add(b); return b; };
    box(w + 0.3, TOP, d + 0.3, '#5b3218', 0, TOP / 2 - 0.02, 0); box(w, TOP, d, '#c48a4e', 0, TOP / 2, 0);
    box(0.05, 0.02, d - 1.25, '#8a5a2c', wide() / 2 - 1.42, TOP + 0.005, 0.62); // between pegs and answers
    for (let r = 1; r < now.tries; r++) { const l = box(w - 0.2, 0.012, 0.025, '#a8713a', 0, TOP + 0.003, pz(r) + ROW / 2); l.castShadow = false; }
    const holes = new T.InstancedMesh(hole, mat('#4a2a14'), n * (now.tries + 1)), dents = new T.InstancedMesh(dent, mat('#4a2a14'), n * now.tries); let a = 0, b = 0; o.rotation.x = -Math.PI / 2;
    for (let r = 0; r < now.tries; r++) for (let i = 0; i < n; i++) { o.position.set(px(i), TOP + 0.012, pz(r)); o.updateMatrix(); holes.setMatrixAt(a++, o.matrix); const [x, z] = ansAt(r, i); o.position.set(x, TOP + 0.012, z); o.updateMatrix(); dents.setMatrixAt(b++, o.matrix); }
    for (let i = 0; i < n; i++) { o.position.set(px(i), TOP + 0.012, codeZ()); o.updateMatrix(); holes.setMatrixAt(a++, o.matrix); }
    base.add(holes, dents);
    // the lid turns about its far edge
    lid = new T.Group(); lid.position.set((px(0) + px(n - 1)) / 2, TOP + 0.02, codeZ() - 0.5); const plate = mesh(cube, '#5c1270', 0, 0.5, 0.5), knob = mesh(pin, '#f0b429', 0, 0.62, 0.9); plate.scale.set(n + 0.1, 0.1, 1); plate.castShadow = true; knob.scale.setScalar(0.9); lid.add(plate, knob);
    for (const s of [-1, 1]) { const e = mesh(cube, '#5c1270', s * (n / 2 + 0.02), 0.25, 0.5); e.scale.set(0.07, 0.5, 0.96); lid.add(e); } const lip = mesh(cube, '#7a2492', 0, 0.25, 0.98); lip.scale.set(n + 0.1, 0.5, 0.06); lid.add(lip);
    base.add(lid); root.add(base);
  }
  function man(c) { const g = new T.Group(), a = mesh(foot, shine[c], 0, 0.065), b = mesh(ball, shine[c], 0, 0.12), d = mesh(num, digits[c], 0, 0.335, 0.09); b.scale.y = 0.55; a.castShadow = b.castShadow = true; d.rotation.x = 0.3 - Math.PI / 2; const e = mesh(pin, spark, -0.19, 0.245, -0.13); e.scale.set(0.5, 0.2, 0.3); e.rotation.set(-0.35, 0.6, 0.45); g.add(a, b, d, e); return g; } // the last part is the shine
  function small(black) { const g = mesh(pin, black ? ink : ivory); g.scale.y = 0.75; g.castShadow = true; return g; }
  /** Puts a piece in its place; a new one drops in. A piece already there stays as it is. */
  function place(k, look, make, x, y, z, wait, drop) {
    const old = at.get(k); if (old?.look === look) { old.used = true; return; } if (old) men.remove(old.g);
    const g = make(); g.position.set(x, y, z); men.add(g); at.set(k, { g, look, y, used: true, t: drop && !calm ? clock() + wait : null }); if (drop && !calm) g.visible = false;
  }
  function update(s, room) {
    if (!s) { root.visible = false; now = null; return; } root.visible = true;
    const fresh = s.key !== key, was = `${s.n}.${s.tries}`; now = s; if (was !== shape) { shape = was; build(); }
    if (fresh) { for (const p of at.values()) men.remove(p.g); at.clear(); key = s.key; shut = s.code ? 0 : 1; }
    for (const p of at.values()) p.used = false;
    s.list.forEach((g, r) => {
      g.forEach((c, i) => place(`p${r}.${i}`, `c${c}`, () => man(c), px(i), TOP, pz(r), 0, !fresh));
      const [b, w] = s.marks[r]; for (let i = 0; i < b + w; i++) { const [x, z] = ansAt(r, i); place(`a${r}.${i}`, i < b ? 'b' : 'w', () => small(i < b), x, TOP + 0.05, z, 0.25 + i * 0.12, !fresh); }
    });
    const r = s.list.length; if (s.now) s.now.pegs.forEach((c, i) => { if (c !== null) place(`p${r}.${i}`, `c${c}`, () => man(c), px(i), TOP, pz(r), 0, !fresh); });
    if (s.code) s.code.forEach((c, i) => place(`s${i}`, `c${c}`, () => man(c), px(i), TOP, codeZ(), 0, false));
    for (const [k, p] of at) if (!p.used) { men.remove(p.g); at.delete(k); }
    flags.clear();
    if (s.now) { // the row to fill, with a ring round the slot that comes next
      const bar = mesh(cube, '#f3d9a6', (px(0) + px(s.n - 1)) / 2, TOP + 0.004, pz(r)); bar.scale.set(s.n + 0.02, 0.012, ROW - 0.06); bar.receiveShadow = true; flags.add(bar);
      for (let i = 0; i < s.n; i++) { const h = mesh(hole, '#4a2a14', px(i), TOP + 0.014, pz(r)); h.rotation.x = -Math.PI / 2; flags.add(h); }
      if (s.now.sel >= 0) { const o = mesh(ring, glow, px(s.now.sel), TOP + 0.05, pz(r)); o.rotation.x = Math.PI / 2; flags.add(o); }
    }
    const lost = s.tries - Math.max(s.limit, s.list.length); // rows nobody may use any more
    if (lost > 0) { const c = mesh(cube, '#7c5530', 0, TOP + 0.016, (pz(s.tries - 1) + pz(s.tries - lost)) / 2); c.scale.set(wide() - 0.12, 0.02, lost * ROW - 0.04); flags.add(c); }
    fit(room);
  }
  function fit(room) {
    room_ = room || room_; if (!now || !room_) return; const w = wide() + 0.3, d = deep() + 0.3, k = Math.min(room_.width / w, room_.deep * 1.14 / d);
    root.scale.setScalar(k); root.rotation.x = TILT; root.position.set(0, d / 2 * k * Math.sin(TILT) + 0.015, 0.1);
  }
  return {
    update, fit,
    frame(t) {
      for (const p of at.values()) { if (p.t == null) continue; const k = (t - p.t) / 0.28; if (k < 0) continue; p.g.visible = true; if (k >= 1) { p.g.position.y = p.y; p.t = null; } else p.g.position.y = p.y + (1 - k * k) * 1.5; }
      if (lid) { const to = now?.code ? 0 : 1; shut = calm ? to : shut + (to - shut) * 0.09; lid.rotation.x = -(1 - shut) * 1.9; }
    },
    /** A tap near the row to fill chooses one of its slots: { slot } or null. */
    hit(ray) { if (!now?.now) return null; const p = ray(root, UP); if (!p) return null; const i = Math.round(p.x - px(0)); return i >= 0 && i < now.n && Math.abs(p.z - pz(now.list.length)) < ROW * 1.2 ? { slot: i } : null; },
    /** For the tests: the middle of a slot of the row to fill, in the world. */
    point(i) { if (!now) return null; root.updateWorldMatrix(true, false); return new T.Vector3(px(i), UP, pz(now.list.length)).applyMatrix4(root.matrixWorld); },
  };
};
