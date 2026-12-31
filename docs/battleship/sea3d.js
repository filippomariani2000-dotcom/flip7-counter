// The battle in 3D: the enemy sea as a grid floating on moving water, one's own fleet in front of it, shells,
// splashes and burning ships. Same interface as the other 3D tables. It only draws what it is told.
import * as T from '../room3d/three-r180.js';

const Y = 0.14, EDGE = 0.7, OWN = 0.6, FLY = 0.9, HOLD = 2.4, ELEV = 64 * Math.PI / 180, FOV = 36;

export function create(box, { onLost, onTap = () => {} }) {
  box.innerHTML = '<canvas></canvas><div class="tags"></div>';
  const canvas = box.firstChild, tags = box.lastChild, r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.5, 260);
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  scene.background = new T.Color('#1d6f9f');
  scene.add(new T.HemisphereLight('#ffffff', '#35607a', 2.2));
  const sun = new T.DirectionalLight('#fff1d0', 1.6); sun.position.set(-6, 12, 5); scene.add(sun);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clock = () => performance.now() / 1000;
  const mats = new Map(), mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
  const flame = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); return o; };
  const cube = new T.BoxGeometry(1, 1, 1), tube = new T.CylinderGeometry(1, 1, 1, 12), ball = new T.SphereGeometry(1, 10, 8), cone = new T.ConeGeometry(1, 1, 8);
  const block = (m, x, y, z, sx, sy, sz) => { const o = mesh(cube, m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  const pole = (m, x, y, z, rad, h) => { const o = mesh(tube, m, x, y, z); o.scale.set(rad, h, rad); return o; };
  const orb = (m, x, y, z, s) => { const o = mesh(ball, m, x, y, z); o.scale.setScalar(s); return o; };

  /* ---------- the water ---------- */
  const ripple = () => { // soft light streaks that drift over the sea
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2a7fa8'; x.fillRect(0, 0, 128, 128); x.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const px = (i * 53) % 112 + 8, py = (i * 29) % 120 + 4; x.strokeStyle = i % 3 ? 'rgba(150,215,235,.35)' : 'rgba(8,60,95,.4)'; x.lineWidth = 2 + i % 2; x.beginPath(); x.moveTo(px - 7, py); x.quadraticCurveTo(px, py - 4, px + 7, py); x.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(16, 16); return t;
  };
  const waves = ripple(), swell = new T.PlaneGeometry(90, 90, 48, 48), flat = swell.attributes.position.array.slice();
  const sheet = mesh(swell, new T.MeshLambertMaterial({ map: waves })); sheet.rotation.x = -Math.PI / 2; scene.add(sheet);
  function roll(t) { // the plane lies flat, so its z is the height
    const p = swell.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = flat[i * 3], y = flat[i * 3 + 1]; p.array[i * 3 + 2] = (Math.sin(x * 0.9 + t * 1.3) * 0.5 + Math.sin(y * 1.2 + t * 1.7) * 0.35 + Math.sin((x - y) * 2.1 + t * 2.3) * 0.15) * 0.09; }
    p.needsUpdate = true; swell.computeVertexNormals(); waves.offset.set((t * 0.012) % 1, (t * 0.007) % 1);
  }
  roll(0);

  /* ---------- ships: along +x, the bow at the far end ---------- */
  const prism = new T.CylinderGeometry(1, 1, 1, 3); // three sides: a pointed bow
  /** A hull seen from above: rounded stern, straight sides, pointed bow. */
  function hull(len, wide, c) {
    const g = new T.Group(), from = 0.2, to = len - 0.6, rad = wide / Math.sqrt(3), long = 0.54 / (1.5 * rad), stern = mesh(tube, c, from, 0.1, 0), bow = mesh(prism, c, to + 0.5 * rad * long, 0.1, 0);
    stern.scale.set(0.14, 0.2, wide / 2); bow.rotation.y = Math.PI / 2; bow.scale.set(rad, 0.2, rad * long); // turned: its z now runs along the ship
    g.add(block(c, (from + to) / 2, 0.1, 0, to - from, 0.2, wide), stern, bow); return g;
  }
  function turret(g, x, dir, c) { g.add(pole(c, x, 0.27, 0, 0.17, 0.12)); for (const z of [-0.06, 0.06]) g.add(block('#343c44', x + dir * 0.28, 0.29, z, 0.38, 0.045, 0.045)); }
  function model(kind, len, dead) {
    const g = new T.Group(), c = (live, burnt = '#2a2d33') => (dead ? burnt : live), grey = c('#9aa7b2'), dark = c('#6b7886', '#1d1f24');
    if (kind === 3) { // submarine
      const body = mesh(new T.CapsuleGeometry(0.24, len - 0.65, 4, 10), c('#4b5d55'), len / 2, 0.08, 0); body.rotation.z = Math.PI / 2; g.add(body);
      g.add(block(c('#3d4d46'), len / 2 + 0.1, 0.37, 0, 0.5, 0.26, 0.24), pole('#222a30', len / 2 + 0.22, 0.62, 0, 0.025, 0.28), block('#222a30', len / 2 + 0.27, 0.75, 0, 0.1, 0.04, 0.04));
      return g;
    }
    g.add(hull(len, kind === 0 ? 0.76 : kind === 4 ? 0.48 : 0.62, dark));
    if (kind === 0) { // carrier: a flat deck with its island
      g.add(block(c('#56616c'), len / 2 - 0.08, 0.24, 0, len - 0.35, 0.07, 0.8));
      for (let x = 0.55; x < len - 0.6; x += 0.55) g.add(block(c('#f4f4ee', '#55585e'), x, 0.28, 0.08, 0.3, 0.012, 0.05));
      g.add(block(grey, len * 0.55, 0.45, -0.27, 0.7, 0.34, 0.2), pole(c('#d63b2f'), len * 0.55, 0.72, -0.27, 0.035, 0.22));
      for (const x of [0.6, 1.15]) g.add(block(grey, x, 0.31, -0.18, 0.28, 0.05, 0.1), block(grey, x, 0.31, -0.18, 0.08, 0.05, 0.34));
      return g;
    }
    g.add(block(grey, len * 0.45, 0.3, 0, len * 0.3, 0.22, 0.34), block(grey, len * 0.47, 0.48, 0, len * 0.14, 0.16, 0.24), pole('#4a545e', len * 0.47, 0.66, 0, 0.025, 0.24));
    if (kind === 1) { g.add(pole(c('#d63b2f'), len * 0.33, 0.52, 0, 0.09, 0.26)); turret(g, len * 0.72, 1, grey); turret(g, len * 0.16, -1, grey); }
    if (kind === 2) { g.add(pole(c('#e8a13a'), len * 0.28, 0.52, 0, 0.1, 0.24)); turret(g, len * 0.73, 1, grey); }
    if (kind === 4) turret(g, len * 0.73, 1, grey);
    return g;
  }

  /* ---------- the two seas ---------- */
  let n = 0;
  const texture = k => {
    const u = 64, size = Math.round((k + EDGE) * u), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), e = EDGE * u;
    x.fillStyle = 'rgba(8,38,74,.82)'; x.fillRect(0, 0, size, e); x.fillRect(0, e, e, size - e);
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { x.fillStyle = (i + j) % 2 ? 'rgba(190,226,248,.30)' : 'rgba(190,226,248,.18)'; x.fillRect(e + i * u, e + j * u, u, u); }
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3;
    for (let i = 0; i <= k; i++) { x.beginPath(); x.moveTo(e + i * u, e); x.lineTo(e + i * u, size); x.moveTo(e, e + i * u); x.lineTo(size, e + i * u); x.stroke(); }
    x.fillStyle = '#fff'; x.font = '900 34px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < k; i++) { x.fillText('ABCDEFGHIJ'[i], e + (i + 0.5) * u, e / 2 + 2); x.fillText(String(i + 1), e / 2, e + (i + 0.5) * u + 2); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const side = () => n + EDGE, local = c => new T.Vector3(-side() / 2 + EDGE + (c % n) + 0.5, Y, -side() / 2 + EDGE + Math.floor(c / n) + 0.5);
  function makeBoard(scale) {
    const root = new T.Group(), base = new T.Group(), things = new T.Group(), tag = document.createElement('div'); tag.className = 'tag3'; tags.append(tag); root.scale.setScalar(scale); root.add(base, things); scene.add(root);
    return { root, base, things, tag, sig: '', data: null, fires: [], scale };
  }
  const boards = { enemy: makeBoard(1), own: makeBoard(OWN) };
  function build(k) {
    n = k; const s = side(), map = texture(k), plane = new T.PlaneGeometry(s, s), m = new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false });
    for (const b of Object.values(boards)) {
      b.base.clear(); b.sig = ''; const p = mesh(plane, m, 0, Y, 0); p.rotation.x = -Math.PI / 2; b.base.add(p);
      for (const d of [-1, 1]) { b.base.add(block('#c58a4a', 0, 0.06, d * (s / 2 + 0.08), s + 0.32, 0.16, 0.16), block('#c58a4a', d * (s / 2 + 0.08), 0.06, 0, 0.16, 0.16, s)); for (const e of [-1, 1]) b.base.add(orb('#e8402c', d * (s / 2 + 0.08), 0.2, e * (s / 2 + 0.08), 0.2)); }
    }
    boards.own.root.position.set(0, 0, s / 2 + s * OWN / 2 + 0.7);
  }
  const smokeGeo = new T.SphereGeometry(1, 7, 5);
  function fireAt(b, p, big) {
    const g = new T.Group(); g.position.copy(p); if (big) g.scale.setScalar(1.5); const flames = [], puffs = [];
    for (let i = 0; i < (big ? 2 : 1); i++) { const f = mesh(cone, flame(i ? '#ffd23f' : '#ff7a1f'), i * 0.12, 0.3, i * 0.08); f.scale.set(0.15 - i * 0.05, 0.42 - i * 0.1, 0.15 - i * 0.05); g.add(f); flames.push(f); }
    for (let i = 0; i < (big ? 3 : 2); i++) { const s = mesh(smokeGeo, new T.MeshBasicMaterial({ color: '#3b3f46', transparent: true, depthWrite: false, toneMapped: false })); g.add(s); puffs.push(s); }
    b.things.add(g); b.fires.push({ flames, puffs, seed: p.x * 1.7 + p.z, big });
  }
  function fill(b) {
    const d = b.data, sig = JSON.stringify(d && [d.id, d.ships, d.hits, d.misses]);
    b.tag.textContent = d?.title ?? ''; if (sig === b.sig) return; b.sig = sig;
    b.things.traverse(o => { if (o.material?.transparent) o.material.dispose(); }); b.things.clear(); b.fires = []; if (!d) return;
    const covered = new Set();
    for (const q of d.ships) {
      const up = q.code % 2, c = q.code >> 1, first = local(c), g = model(q.kind, q.len, q.sunk), hold = new T.Group(), mid = q.len / 2;
      g.position.x = -mid; hold.add(g); hold.position.set(first.x + (up ? 0 : mid - 0.5), Y + 0.01, first.z + (up ? mid - 0.5 : 0)); hold.rotation.y = up ? -Math.PI / 2 : 0;
      if (q.sunk) { g.rotation.z = 0.09; g.rotation.x = 0.3; hold.position.y -= 0.08; fireAt(b, new T.Vector3(hold.position.x, Y + 0.28, hold.position.z), true); }
      for (let i = 0; i < q.len; i++) if (q.sunk) covered.add(c + i * (up ? n : 1));
      b.things.add(hold);
    }
    const afloat = new Set(d.ships.filter(q => !q.sunk).flatMap(q => Array.from({ length: q.len }, (_, i) => (q.code >> 1) + i * (q.code % 2 ? n : 1))));
    for (const [list, c] of [[d.hits, '#e8402c'], [d.misses, '#ffffff']]) for (const cell of list) {
      if (covered.has(cell)) continue; const p = local(cell), high = afloat.has(cell) ? 0.62 : 0.24;
      b.things.add(pole(c, p.x, Y + high / 2, p.z, 0.07, high), orb(c, p.x, Y + high, p.z, c === '#ffffff' ? 0.17 : 0.22));
      if (c !== '#ffffff') { const ring = pole('#7a1c12', p.x, Y + 0.02, p.z, 0.36, 0.03); b.things.add(ring); fireAt(b, new T.Vector3(p.x, Y + high, p.z), false); }
    }
  }

  /* ---------- the marker, the shell and what it throws up ---------- */
  const aim = new T.Group(), gold = flame('#ffcf3f'); boards.enemy.root.add(aim); aim.visible = false;
  const ring = mesh(new T.TorusGeometry(0.42, 0.07, 8, 24), gold); ring.rotation.x = Math.PI / 2; aim.add(ring, block(gold, 0, 0, 0, 1.15, 0.05, 0.07), block(gold, 0, 0, 0, 0.07, 0.05, 1.15));
  const pin = mesh(cone, gold, 0, 0.8, 0); pin.scale.set(0.2, 0.45, 0.2); pin.rotation.x = Math.PI; aim.add(pin);
  const shell = mesh(ball, '#1b1d22'); shell.scale.setScalar(0.2); shell.visible = false; scene.add(shell);
  const bits = Array.from({ length: 28 }, () => { const o = mesh(ball, new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false })); o.visible = false; scene.add(o); return o; });
  const wave = mesh(new T.RingGeometry(0.7, 1, 28), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: T.DoubleSide, depthWrite: false })); wave.rotation.x = -Math.PI / 2; wave.visible = false; scene.add(wave);
  let flight = null, burst = null;
  function explode(p, hit, scale, t) {
    burst = { p, hit, scale, t };
    bits.forEach((o, i) => {
      const a = i * 2.4, v = (0.3 + (i % 5) * 0.28) * scale;
      o.userData = { vx: Math.cos(a) * v * (hit ? 1.5 : 0.8), vz: Math.sin(a) * v * (hit ? 1.5 : 0.8), vy: (2 + (i % 7) * 0.45) * scale, s: (hit ? 0.13 + (i % 4) * 0.05 : 0.07 + (i % 3) * 0.03) * scale };
      o.material.color.set(hit ? ['#ffd23f', '#ff7a1f', '#e8402c', '#44474e'][i % 4] : ['#ffffff', '#cfeeff'][i % 2]);
    });
  }

  /* ---------- size, camera ---------- */
  const size = { w: 1, h: 1, top: 0, bottom: 0 }, P = new T.Vector3();
  function view() { cam.setViewOffset(size.w, size.h, 0, (size.bottom - size.top) / 2, size.w, size.h); }
  function resize() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; size.w = w; size.h = h; r.setSize(w, h, false); cam.aspect = w / h; view(); }
  const project = v => { P.copy(v).project(cam); return P.z < 1 && Math.abs(P.x) < 1 && Math.abs(P.y) < 1 ? { x: (P.x + 1) / 2 * size.w, y: (1 - P.y) / 2 * size.h } : null; };
  const put = (e, p) => { e.style.visibility = p ? '' : 'hidden'; if (p) e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; };
  const ro = new ResizeObserver(resize); ro.observe(box); resize();
  /** Where to look so that the whole board fills the part of the screen the buttons leave free. */
  function frameOf(b, E, L) {
    const s = side() * b.scale + 0.4, free = Math.max(160, size.h - size.top - size.bottom);
    const ppu = Math.min((size.w - 8) / s, (free - 26) / (s * Math.sin(ELEV))), d = size.h / (2 * Math.tan(FOV * Math.PI / 360) * ppu) + s / 2 * Math.cos(ELEV) * 0.6;
    L.copy(b.root.position); E.set(L.x, L.y + Math.sin(ELEV) * d, L.z + Math.cos(ELEV) * d);
  }

  /* ---------- a finger on the enemy sea ---------- */
  const hit = new T.Vector3();
  function cellAt(x, y) { // where the line from the eye through the finger meets the sea
    hit.set(x / size.w * 2 - 1, 1 - y / size.h * 2, 0.5).unproject(cam).sub(cam.position); if (hit.y >= 0) return null;
    hit.multiplyScalar((Y - cam.position.y) / hit.y).add(cam.position);
    const i = Math.floor(hit.x + side() / 2 - EDGE), j = Math.floor(hit.z + side() / 2 - EDGE); return i >= 0 && j >= 0 && i < n && j < n ? j * n + i : null;
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return; down = null;
    const b = canvas.getBoundingClientRect(), c = n ? cellAt(e.clientX - b.left, e.clientY - b.top) : null; if (c != null) onTap({ cell: c });
  });
  canvas.cellPoint = c => { const b = canvas.getBoundingClientRect(), p = project(local(c)); return p && { x: b.left + p.x, y: b.top + p.y }; }; // for the tests

  /* ---------- a new state of the battle ---------- */
  let now = null, key = '', seen = 0, dead = false, hold = null;
  const apply = () => { boards.enemy.data = now.enemy; boards.own.data = now.own; boards.own.root.visible = !!now.own; fill(boards.enemy); fill(boards.own); };
  function update(x) {
    const fresh = x.key !== key || x.n !== n; if (x.n !== n) build(x.n);
    if (fresh) { key = x.key; flight = burst = hold = null; shell.visible = false; seen = x.shot.k; }
    now = x;
    if (x.shot.k > seen) { // stay on the sea that was fired at, long enough to see it
      const b = x.shot.at === x.enemy.id ? boards.enemy : x.shot.at === x.own?.id ? boards.own : null;
      if (b && calm) hold = { b, until: clock() + HOLD };
      else if (b) {
        const to = b.root.localToWorld(local(x.shot.c)), from = to.clone().add(new T.Vector3(b === boards.enemy ? -3 : 3, 0.5, b === boards.enemy ? side() * 0.8 : -side() * 0.8));
        flight = { from, to, t: clock(), hit: x.shot.res > 0, scale: b.scale }; hold = { b, until: clock() + FLY + HOLD };
      }
    }
    seen = x.shot.k;
    if (!flight) apply(); // else when the shell lands
    if (x.mark == null) aim.visible = false; else { aim.visible = true; aim.position.copy(local(x.mark)).y = Y + 0.12; }
  }

  /* ---------- every picture ---------- */
  const eye = new T.Vector3(), look = new T.Vector3(), E = new T.Vector3(), L = new T.Vector3(); let raf = 0, prev = 0, set = false, level = 0, slow = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (dead || !now || ms - prev < 30) return;
    const dt = Math.min(0.1, (ms - prev) / 1000), t = clock();
    if (prev && ms - prev < 400) { slow = slow * 0.95 + (ms - prev > 70 ? 0.05 : 0); if (slow > 0.6 && !level) { level = 1; r.setPixelRatio(1); r.setSize(size.w, size.h, false); } }
    prev = ms;
    if (!calm) roll(t % 600);
    if (flight) {
      const k = (t - flight.t) / FLY;
      if (k >= 1) { shell.visible = false; explode(flight.to, flight.hit, flight.scale, t); flight = null; apply(); }
      else { shell.visible = true; shell.position.lerpVectors(flight.from, flight.to, k).y += Math.sin(Math.PI * k) * 4.5 * flight.scale; }
    }
    const q = burst ? t - burst.t : 9;
    bits.forEach(o => { o.visible = q < 1.1; if (!o.visible) return; const u = o.userData; o.position.set(burst.p.x + u.vx * q, Math.max(0, burst.p.y + u.vy * q - 4.5 * q * q), burst.p.z + u.vz * q); o.scale.setScalar(u.s * (burst.hit ? 1 + q : 1)); o.material.opacity = 1 - q / 1.1; });
    wave.visible = q < 1; if (wave.visible) { wave.position.copy(burst.p).y += 0.05; wave.scale.setScalar((0.2 + q * 1.6) * burst.scale); wave.material.opacity = 1 - q; wave.material.color.set(burst.hit ? '#ffb347' : '#ffffff'); }
    for (const b of Object.values(boards)) for (const f of b.fires) {
      f.flames.forEach((o, i) => { const w = calm ? 1 : 1 + Math.sin(t * 9 + f.seed + i * 2) * 0.22; o.scale.y = (0.42 - i * 0.1) * w; o.position.y = o.scale.y / 2; });
      f.puffs.forEach((o, i) => { const k = calm ? (i + 0.5) / f.puffs.length : (t * 0.45 + f.seed + i / f.puffs.length) % 1; o.position.set(k * 0.35, 0.35 + k * (f.big ? 1.3 : 0.8), -k * 0.15); o.scale.setScalar((0.08 + k * 0.17) * (f.big ? 1.4 : 1)); o.material.opacity = 0.6 * (1 - k); });
    }
    if (aim.visible && !calm) { pin.position.y = 0.8 + Math.sin(t * 5) * 0.12; ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06); }
    if (hold && t > hold.until) hold = null;
    frameOf(hold ? hold.b : boards[now.focus === 'own' && now.own ? 'own' : 'enemy'], E, L);
    const k = set && !calm ? 1 - Math.exp(-dt * 3.2) : 1; set = true; eye.lerp(E, k); look.lerp(L, k); cam.position.copy(eye); cam.lookAt(look); cam.updateMatrixWorld();
    r.render(scene, cam);
    for (const b of Object.values(boards)) { b.tag.style.display = b.root.visible && b.data ? '' : 'none'; const p = project(P.set(0, 0.2, -side() / 2 * b.scale - 0.35).add(b.root.position).clone()); put(b.tag, p && p.y > size.top + 8 && p.y < size.h - size.bottom - 8 ? p : null); }
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) onLost(); });
  raf = requestAnimationFrame(frame);
  const pop = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; tags.append(e); put(e, { x: size.w / 2, y: (size.h - size.bottom) * 0.55 }); setTimeout(() => e.remove(), 2600); };
  return {
    update, inset(top, bottom) { size.top = top; size.bottom = bottom; view(); }, emoji: (id, e) => pop('emo3', `<span>${e}</span>`), shout: (id, html) => pop('boom', html),
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); r.dispose(); r.forceContextLoss(); box.innerHTML = '';
    },
  };
}
