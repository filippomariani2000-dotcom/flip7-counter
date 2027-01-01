// The drink counter in 3D: a night ceremony in an arena. The first five places stand on a golden podium (equal players
// share a step, which grows to hold them), everybody else parties on the arena floor, and each phone sees it through its
// own player's eyes. It only draws what it is told.
import * as T from '../room3d/three-r180.js';
import { person, lookOf } from '../room3d/room.js';

const STAGE = 0.6, LIFT = 0.62, STEP_H = [2.1, 1.55, 1.15, 0.75, 0.45];
// On a step: room for one, then so much per neighbour; big ties stand in rows, each on a ledge higher than the one before.
const ONE = 1.62, PITCH = 1.45, ROW_D = 1.15, RISE = 0.75, RADIUS = 6.4;
const ADD = 2, BACK = 1; // three's AdditiveBlending and BackSide: the small build does not name them
const GOLD = '#e8b02e', CRIMSON = '#9f1239', MARBLE = '#ece4d6', LONG = 3.3, FLY = 1.1, DRINKERS = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
// BufferGeometry and its attributes, taken from a shape that has them.
const Geometry = Object.getPrototypeOf(T.BoxGeometry.prototype).constructor;

/* Where the crowd stands: a loose party all over the floor, never so far to the side that the steps hide each other. Little groups with gaps
   between them, seeded so that every phone sees the same. Angle from straight ahead and distance, for the small stage. */
const SPOTS = (() => {
  let seed = 20261231; const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const all = [], centres = [], groups = [], near = (l, x, z, d) => l.some(o => Math.hypot(o.x - x, o.z - z) < d);
  const fits = (x, z) => { const r = Math.hypot(x, z); return r > 7.7 && r < 28 && Math.abs(x) > 1.95 && Math.abs(Math.atan2(x, z)) < 0.84 && !near(all, x, z, 1.35); };
  for (let tries = 0; all.length < 118 && tries < 20000; tries++) {
    const r = Math.sqrt(lerp(7.9 ** 2, 27.5 ** 2, R())), a = (R() * 2 - 1) * 0.8, cx = Math.sin(a) * r, cz = Math.cos(a) * r;
    if (near(centres, cx, cz, 2.7)) continue;
    const n = R() < 0.1 ? 1 : 2 + (R() * 2.7 | 0), turned = R() * 6.29, members = [];
    for (let i = 0; i < n; i++) {
      const q = turned + i / n * 6.29 + (R() - 0.5), w = n === 1 ? 0 : 0.7 + R() * 0.45, x = cx + Math.sin(q) * w, z = cz + Math.cos(q) * w;
      if (!fits(x, z)) continue; const s = { x, z, r: Math.hypot(x, z), a: Math.atan2(x, z) }; all.push(s); members.push(s);
    }
    if (!members.length) continue; centres.push({ x: cx, z: cz });
    const mx = members.reduce((t, s) => t + s.x, 0) / members.length, mz = members.reduce((t, s) => t + s.z, 0) / members.length;
    for (const s of members) { s.face = Math.atan2(-s.x, -s.z) + (R() - 0.5) * 0.6; if (members.length > 1 && R() < 0.4) s.face += turn(s.face, Math.atan2(mx - s.x, mz - s.z)) * 0.65; }
    groups.push({ members, key: r + Math.abs(a) * 5 + R() * 7 });
  }
  return groups.sort((a, b) => a.key - b.key).flatMap(g => g.members);
})();
// The floor is flat around the stage and then rises gently, so that the last one still sees the podium.
const slope = (r, R) => { const u = r - R - 2.5; return u <= 0 ? 0 : 0.2 * (u < 3 ? u * u / 6 : u - 1.5); };

/* The podium for so many people in each place: which steps there are, how wide, and where they stand. */
function layoutOf(count) {
  const taken = new Set(); count.forEach((n, i) => { for (let k = 0; k < n; k++) taken.add(i + k); });
  let left = 0, right = 0, depth = 1; const steps = [];
  for (let i = 0; i < 5; i++) {
    const n = count[i]; if (!n && taken.has(i)) continue; // a place lost to a tie has no step
    const rows = n > 4 ? Math.max(2, Math.ceil(n / 5)) : 1, cols = Math.max(1, Math.ceil(n / rows)), w = ONE + (cols - 1) * PITCH;
    let x = 0; if (!steps.length) { left = -w / 2; right = w / 2; } else if (steps.length % 2) { x = left - w / 2; left -= w; } else { x = right + w / 2; right += w; }
    if (rows > 1) depth = Math.max(depth, (rows - 1) * ROW_D + 0.8);
    steps.push({ place: i + 1, n, rows, cols, w, x, h: STEP_H[i] });
  }
  const half = Math.max(-left, right), dx = Math.max(0, half - 4.05);
  return { steps, half, depth, dx, R: Math.max(RADIUS, 5.2 + dx + 1.2, Math.hypot(half, depth) + 0.5), crowded: count.some(n => n > 1), sig: count.join() };
}
// The k-th of a step: front row first, and full rows shifted against each other so that faces show between faces.
function slot(step, k) {
  const row = Math.floor(k / step.cols), here = Math.min(step.cols, step.n - row * step.cols), shift = step.rows > 1 && here === step.cols ? (row % 2 ? 0.17 : -0.17) : 0;
  return { x: step.x + (k % step.cols - (here - 1) / 2) * PITCH + shift, y: STAGE + step.h + row * RISE, z: -row * ROW_D, face: 0, row, rows: step.rows, n: step.n };
}

export function create(box, { onLost, onTap = () => {} }) {
  box.innerHTML = '<canvas></canvas><div class="tags"></div>';
  const canvas = box.firstChild, tags = box.lastChild, r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(70, 1, 0.1, 220);
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  scene.background = new T.Color('#0b0a24'); scene.add(cam);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clock = () => performance.now() / 1000;
  scene.add(new T.HemisphereLight('#c9d2ff', '#5a2030', 1.7));
  const sun = new T.DirectionalLight('#ffe6c0', 1.5); sun.position.set(4, 9, 10); scene.add(sun);
  const spot = new T.SpotLight('#fff0c8', 2.2, 0, 0.36, 0.6, 0); spot.position.set(0, 16, 12); spot.target.position.set(0, 2.5, 0); scene.add(spot, spot.target);

  /* ---------- building blocks ---------- */
  const solid = new T.MeshLambertMaterial({ vertexColors: true }), shine = new T.MeshLambertMaterial({ vertexColors: true }); shine.emissive = new T.Color('#3a2400');
  const flat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const owned = [];
  const d = new T.Object3D(), C = new T.Color();
  // Many shapes, one mesh: every part keeps its colour in its corners.
  function pile() {
    const pos = [], nor = [], col = [], uv = [], idx = [];
    return {
      take(g, color, matrix) {
        if (matrix) g.applyMatrix4(matrix);
        const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, at = pos.length / 3, c = C.set(color);
        for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
        if (g.index) for (const i of g.index.array) idx.push(at + i); else for (let i = 0; i < p.count; i++) idx.push(at + i);
        g.dispose(); return this;
      },
      put(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.set(sx, sy, sz); d.updateMatrix(); return this.take(g, color, d.matrix); },
      geometry() {
        const g = new Geometry(), F = new T.BoxGeometry().attributes.position.constructor;
        g.setAttribute('position', new F(pos, 3)); g.setAttribute('normal', new F(nor, 3)); g.setAttribute('color', new F(col, 3)); g.setAttribute('uv', new F(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); owned.push(g); return g;
      },
      mesh(m = solid, parent = scene) { const o = new T.Mesh(this.geometry(), m); parent.add(o); return o; },
    };
  }
  const box_ = (w, h, l) => new T.BoxGeometry(w, h, l), tube = (a, b, h, n = 24, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open), ball = (s = 12, t = 8) => new T.SphereGeometry(1, s, t);
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const sign = (tex, extra = {}) => new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, ...extra });
  const glowing = (extra = {}) => new T.MeshBasicMaterial({ transparent: true, blending: ADD, depthWrite: false, toneMapped: false, forceSinglePass: true, ...extra });
  const plane = (w, h, m, x, y, z, parent = scene) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); parent.add(o); return o; };

  /* ---------- the sky, the arena wall and the floor ---------- */
  {
    const g = new T.SphereGeometry(100, 24, 16), p = g.attributes.position, cols = [], F = p.constructor;
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 100; C.set('#5c1b4c').lerp(new T.Color('#141747'), smooth(h * 4)).lerp(new T.Color('#04040f'), smooth((h - 0.25) * 1.8)); cols.push(C.r, C.g, C.b); }
    g.setAttribute('color', new F.prototype.constructor(cols, 3)); scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: BACK, toneMapped: false })));
    const stars = pile(); for (let i = 0; i < 420; i++) { const a = rnd(6.29), h = rnd(0.98, 0.1), q = Math.sqrt(1 - h * h); d.position.set(Math.sin(a) * q * 95, h * 95, Math.cos(a) * q * 95); d.lookAt(0, 0, 0); d.scale.setScalar(i % 23 ? rnd(0.28, 0.1) : 0.6); d.updateMatrix(); stars.take(new T.CircleGeometry(1, 4), i % 7 ? '#dfe4ff' : '#ffe3a0', d.matrix); } stars.mesh(flat);
    const wall = paint(512, 256, (x, w, h) => {
      x.fillStyle = '#2a1630'; x.fillRect(0, 40, w, h); x.fillStyle = '#c89530'; x.fillRect(0, 40, w, 10); x.fillRect(0, 62, w, 4);
      for (let i = 0; i < 16; i++) x.fillRect(i * 32 + 4, 20, 20, 22);
      for (let i = 0; i < 4; i++) { const X = i * 128 + 64; const g2 = x.createLinearGradient(0, 90, 0, h); g2.addColorStop(0, '#ffb347'); g2.addColorStop(1, '#5a1a20'); x.fillStyle = g2; x.beginPath(); x.moveTo(X - 36, h); x.lineTo(X - 36, 135); x.arc(X, 135, 36, Math.PI, 0); x.lineTo(X + 36, h); x.fill(); x.fillStyle = '#7c0f2e'; x.fillRect(X + 52, 70, 24, 120); x.fillStyle = '#e8b02e'; x.beginPath(); x.arc(X + 64, 110, 8, 0, 7); x.fill(); }
    });
    wall.wrapS = T.RepeatWrapping; wall.repeat.x = 10;
    const ring = new T.Mesh(tube(34, 34, 11, 48, true), new T.MeshBasicMaterial({ map: wall, side: BACK, transparent: true, alphaTest: 0.5, color: '#b9a8c8' })); ring.position.y = 8.5; scene.add(ring);
    const ground = pile(); ground.put(new T.CircleGeometry(34, 48), '#2b1c33', 0, -0.01, 0, -Math.PI / 2); ground.mesh();
  }

  /* ---------- pictures for the stage ---------- */
  const laurel = (x, cx, cy, R, leaf) => { x.fillStyle = '#f4c33f'; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const a = Math.PI / 2 + s * (0.3 + i * 0.235), px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; for (const o of [-1, 1]) { x.save(); x.translate(px, py); x.rotate(a + s * Math.PI / 2 + o * 0.6); x.beginPath(); x.ellipse(leaf * 0.8, 0, leaf, leaf * 0.38, 0, 0, 7); x.fill(); x.restore(); } } };
  const cup = (x, cx, cy, k) => { x.save(); x.translate(cx, cy); x.scale(k, k); x.fillStyle = x.strokeStyle = '#ffd34d'; x.beginPath(); x.moveTo(-42, -52); x.lineTo(42, -52); x.bezierCurveTo(40, 8, 18, 22, 8, 24); x.lineTo(8, 44); x.lineTo(30, 52); x.lineTo(30, 62); x.lineTo(-30, 62); x.lineTo(-30, 52); x.lineTo(-8, 44); x.lineTo(-8, 24); x.bezierCurveTo(-18, 22, -40, 8, -42, -52); x.fill(); x.lineWidth = 9; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 41, -28, 18, -Math.PI / 2, Math.PI / 2, s < 0); x.stroke(); } x.restore(); };
  const banner = paint(128, 384, (x, w, h) => { x.fillStyle = CRIMSON; x.beginPath(); x.moveTo(4, 0); x.lineTo(w - 4, 0); x.lineTo(w - 4, h - 4); x.lineTo(w / 2, h - 46); x.lineTo(4, h - 4); x.fill(); x.strokeStyle = '#e8b02e'; x.lineWidth = 7; x.stroke(); laurel(x, 64, 130, 46, 11); cup(x, 64, 130, 0.48); x.fillStyle = '#f4c33f'; x.font = '44px system-ui'; x.textAlign = 'center'; x.fillText('★', 64, 240); });
  const flagMat = new T.MeshBasicMaterial({ map: banner, transparent: true, alphaTest: 0.4, color: '#d8c8cc' });
  {
    const emblem = paint(512, 512, x => { const g = x.createRadialGradient(256, 256, 20, 256, 256, 250); g.addColorStop(0, 'rgb(255 205 90/.6)'); g.addColorStop(0.55, 'rgb(190 40 80/.28)'); g.addColorStop(1, 'rgb(0 0 0/0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); laurel(x, 256, 256, 175, 34); cup(x, 256, 258, 1.75); });
    plane(7, 7, sign(emblem), 0, 8.4, -6);
  }
  const numbers = [1, 2, 3, 4, 5].map(i => sign(paint(128, 128, x2 => { x2.font = '900 108px Nunito,system-ui,sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.lineWidth = 10; x2.strokeStyle = '#4a1606'; x2.strokeText(i, 64, 70); const gr = x2.createLinearGradient(0, 20, 0, 115); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.5, '#f4bd2a'); gr.addColorStop(1, '#b9740c'); x2.fillStyle = gr; x2.fillText(i, 64, 70); })));
  const titleCanvas = document.createElement('canvas'); titleCanvas.width = 1024; titleCanvas.height = 160;
  const titleTex = new T.CanvasTexture(titleCanvas); titleTex.colorSpace = T.SRGBColorSpace; plane(9, 1.4, sign(titleTex), 0, 12.4, -6); let title = null;
  function setTitle(t) {
    if (t === title) return; title = t; const x = titleCanvas.getContext('2d'); x.clearRect(0, 0, 1024, 160);
    let size = 110; do { x.font = `900 ${size}px Nunito,system-ui,sans-serif`; size -= 4; } while (size > 30 && x.measureText(t).width > 980);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = '#5a0a1e'; x.strokeText(t, 512, 84); x.fillStyle = '#ffd766'; x.fillText(t, 512, 84); titleTex.needsUpdate = true;
  }

  /* ---------- fire, light beams, confetti, sparks, fireworks ---------- */
  const fires = Array.from({ length: 8 }, () => [0, 0, 0, 1]);
  const instanced = (g, m, n) => { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; scene.add(o); return o; };
  const flameGeo = new T.ConeGeometry(0.36, 1.1, 8, 1, true); flameGeo.translate(0, 0.55, 0);
  const flames = instanced(flameGeo, glowing({ side: T.DoubleSide, opacity: 0.85 }), fires.length * 3);
  fires.forEach((f, i) => { ['#ff4a12', '#ff9a1f', '#ffe27a'].forEach((c, j) => flames.setColorAt(i * 3 + j, C.set(c))); });
  const halo = paint(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgb(255 170 60/.8)'); g.addColorStop(1, 'rgb(255 80 20/0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const haloMat = glowing({ map: halo });
  function flicker(t) {
    fires.forEach(([x, y, z, k], i) => { for (let j = 0; j < 3; j++) { const s = k * (1 - j * 0.27), w = calm ? 0 : Math.sin(t * (9 + j * 3) + i * 2 + j) * 0.16; d.position.set(x + w * 0.2, y, z + j * 0.02); d.rotation.set(0, 0, w * 0.5); d.scale.set(s, s * (1 + w), s); d.updateMatrix(); flames.setMatrixAt(i * 3 + j, d.matrix); } });
    flames.instanceMatrix.needsUpdate = true;
  }
  const beamGeo = tube(1.7, 0.12, 24, 14, true); beamGeo.translate(0, 12, 0);
  { const p = beamGeo.attributes.position, cols = []; for (let i = 0; i < p.count; i++) { const k = 0.2 * (1 - p.getY(i) / 24) ** 1.3; cols.push(k, k, k); } beamGeo.setAttribute('color', new p.constructor(cols, 3)); }
  const beams = instanced(beamGeo, glowing({ vertexColors: true, side: T.DoubleSide }), 6);
  const BEAMS = [[-7, -5, 0.35], [7, -5, -0.35], [-12, -3, -0.15], [12, -3, 0.15], [-2, -8, 0.5], [2, -8, -0.5]];
  BEAMS.forEach((b, i) => beams.setColorAt(i, C.set(['#ffd27a', '#ff6a9a', '#8fb4ff'][i >> 1])));
  function sweep(t) { BEAMS.forEach(([x, z, lean], i) => { d.position.set(x + Math.sign(x) * plan.dx, 0.3, z); d.rotation.set(-0.12 + (calm ? 0 : Math.sin(t * 0.5 + i) * 0.14), 0, lean + Math.sin((calm ? 0 : t * 0.7) + i * 2.1) * 0.3); d.scale.setScalar(1); d.updateMatrix(); beams.setMatrixAt(i, d.matrix); }); beams.instanceMatrix.needsUpdate = true; }

  const confetti = instanced(new T.PlaneGeometry(0.09, 0.14), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 150);
  const rain = Array.from({ length: 150 }, (_, i) => { confetti.setColorAt(i, C.set(['#ffd34d', '#f0a81c', '#fff0b0', '#e8b02e', '#e0456a'][i % 5])); return [rnd(11, -11), rnd(14), rnd(19, -3), rnd(9), rnd(1.3, 0.6)]; });
  function fall(t) {
    rain.forEach(([x, y, z, q, v], i) => { const h = 13 - (t * v + y) % 13; d.position.set(x + Math.sin(t + q) * 0.4, h, z); d.rotation.set(q + t * 2 * v, q + t * 1.7, q); d.scale.setScalar(d.position.distanceTo(cam.position) < 3 ? 0 : 1); d.updateMatrix(); confetti.setMatrixAt(i, d.matrix); });
    confetti.instanceMatrix.needsUpdate = true;
  }
  // A pool of glowing specks: trails, sparkles and fireworks.
  function specks(n, gravity) {
    const mesh = instanced(ball(4, 2), glowing(), n), list = Array.from({ length: n }, () => ({ life: 0, p: new T.Vector3(), v: new T.Vector3() })); let next = 0;
    d.scale.setScalar(0); d.updateMatrix(); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, C.set('#ffffff')); }
    return {
      mesh,
      add(x, y, z, vx, vy, vz, life, size, color) { const i = next++ % n, s = list[i]; s.p.set(x, y, z); s.v.set(vx, vy, vz); s.life = s.max = life; s.size = size; mesh.setColorAt(i, C.set(color)); mesh.instanceColor.needsUpdate = true; },
      step(dt) { list.forEach((s, i) => { if (s.life <= -1) return; s.life -= dt; if (s.life > 0) { s.v.y -= gravity * dt; s.p.addScaledVector(s.v, dt); d.position.copy(s.p); d.scale.setScalar(s.size * Math.min(1, s.life / s.max * 2)); } else { s.life = -1; d.scale.setScalar(0); } d.rotation.set(0, 0, 0); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }); mesh.instanceMatrix.needsUpdate = true; },
    };
  }
  const sparks = specks(260, 1.5), works = specks(240, 2.2); let boomAt = 0, side = 1;
  function firework() {
    side = -side; const behind = Math.random() < 0.65 ? -1 : 1, x = rnd(20, 4) * side, y = rnd(27, 15), z = behind * rnd(48, 38), color = ['#ffd34d', '#ff5c8a', '#7db8ff', '#8dffb0', '#ffffff'][Math.random() * 5 | 0];
    for (let i = 0; i < 60; i++) { const a = rnd(6.29), h = rnd(1, -1), q = Math.sqrt(1 - h * h), v = rnd(5.5, 3.5); works.add(x, y, z, Math.cos(a) * q * v, h * v, Math.sin(a) * q * v, rnd(2.4, 1.5), 0.2, color); }
  }

  /* ---------- the stage, the podium, the columns: built again only when the layout changes ---------- */
  const stageMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  let plan = null, built = null, risen = 0;
  function build(next, gently) {
    if (plan?.sig === next.sig) return; plan = next;
    if (built) for (const o of built) { o.removeFromParent(); o.traverse(m => { if (!m.geometry) return; m.geometry.dispose(); const i = owned.indexOf(m.geometry); if (i >= 0) owned.splice(i, 1); }); }
    const { R, dx, steps } = plan, y = r => slope(r, R), s = pile(), g = pile(), ps = pile(), pg = pile(), podium = new T.Group();
    podium.position.y = STAGE; scene.add(podium); risen = gently ? clock() : 0;
    s.put(tube(R, R + 0.2, STAGE, 64), '#6d0d29', 0, STAGE / 2, 0).put(new T.CircleGeometry(R - 0.2, 64), '#46324a', 0, STAGE + 0.004, 0, -Math.PI / 2);
    for (const [rad, at] of [[R, STAGE], [R + 0.2, 0.05], [R - 1.5, STAGE + 0.01]]) g.put(new T.TorusGeometry(rad, 0.07, 6, 96), GOLD, 0, at, 0, Math.PI / 2);
    // red carpet: down from the podium, over three stairs, and away through the crowd
    const red = '#b3123f', long = R - 1.2;
    s.put(box_(2.6, 0.02, long), red, 0, STAGE + 0.02, 1 + long / 2); for (let i = 0; i < 3; i++) s.put(box_(2.6, STAGE * (3 - i) / 4, 0.45), red, 0, STAGE * (3 - i) / 8, R + 0.15 + i * 0.45);
    const strip = (into, w, x, up, color) => { const o = new T.PlaneGeometry(w, 18, 1, 36); o.rotateX(-Math.PI / 2); o.translate(x, 0, R + 10.3); const p = o.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y(p.getZ(i)) + up); into.put(o, color); };
    strip(s, 2.6, 0, 0.03, red);
    for (const x of [-1.34, 1.34]) { g.put(box_(0.09, 0.03, long), GOLD, x, STAGE + 0.035, 1 + long / 2); strip(g, 0.09, x, 0.04, GOLD); }
    // the floor that rises away from the stage, strewn with what the party dropped
    { const o = new T.RingGeometry(R + 2.5, 34, 72, 16); o.rotateX(-Math.PI / 2); const p = o.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, y(Math.hypot(p.getX(i), p.getZ(i)))); o.computeVertexNormals(); s.put(o, '#2b1c33'); }
    for (let i = 0; i < 260; i++) { const r = R + 0.8 + (i * 0.6180339 % 1) * 18, a = i * 2.39996; if (Math.abs(Math.sin(a) * r) > 1.5 || Math.cos(a) < 0) s.put(new T.CircleGeometry(0.07 + (i % 5) * 0.012, 4), ['#c89530', '#8a2a55', '#5a4a8a', '#a8742a'][i % 4], Math.sin(a) * r, y(r) + 0.02, Math.cos(a) * r, -Math.PI / 2, 0, i); }
    // the steps, in the coordinates of the stage top, so that they can rise
    for (const p of steps) {
      const { x, w, h, rows } = p;
      for (let j = 0; j < rows; j++) {
        const front = j ? -j * ROW_D + ROW_D / 2 : 1, back = j === rows - 1 ? (j ? -j * ROW_D - 0.8 : -1) : -j * ROW_D - ROW_D / 2, tall = h + j * RISE, mid = (front + back) / 2, deep = front - back;
        ps.put(box_(w - 0.04, tall, deep), j % 2 ? '#d9cfbf' : MARBLE, x, tall / 2, mid);
        pg.put(box_(w + 0.02, 0.1, deep + 0.08), GOLD, x, tall - 0.045, mid);
      }
      ps.put(box_(w - 0.32, Math.max(0.1, h - 0.2), 0.05), CRIMSON, x, h / 2 - 0.02, 1.01); pg.put(box_(w + 0.02, 0.08, 2.08), GOLD, x, 0.04, 0);
      const k = Math.min(1.15, h * 0.98); plane(k, k, numbers[p.place - 1], x, h / 2 - 0.02, 1.045, podium);
    }
    ps.mesh(solid, podium); pg.mesh(shine, podium);
    // columns, banners and braziers move apart with the podium
    const cols = [[-6.3 - dx * 1.1, -3.8], [6.3 + dx * 1.1, -3.8], [-9.4 - dx * 1.1, -4.6], [9.4 + dx * 1.1, -4.6], [-3.3 - dx, -5.9], [3.3 + dx, -5.9]];
    for (const [x, z] of cols) {
      s.put(tube(0.36, 0.44, 7.4, 14), MARBLE, x, 3.9, z).put(box_(1.2, 0.5, 1.2), '#cfc4b2', x, 0.25, z).put(box_(1.05, 0.28, 1.05), '#cfc4b2', x, 7.7, z);
      for (const at of [0.6, 7.45]) g.put(new T.TorusGeometry(0.43, 0.08, 6, 20), GOLD, x, at, z, Math.PI / 2);
      g.put(tube(0.55, 0.22, 0.45, 14), GOLD, x, 8.05, z);
    }
    const urn = 5.2 + dx;
    for (const x of [-urn, urn]) g.put(tube(0.12, 0.3, 1.3, 10), GOLD, x, STAGE + 0.65, -1.8).put(tube(0.55, 0.2, 0.4, 14), GOLD, x, STAGE + 1.45, -1.8);
    const flags = pile(); for (const [x, z] of [[-4.65, -4.8], [4.65, -4.8], [-7.8, -3.5], [7.8, -3.5]]) flags.put(new T.PlaneGeometry(1.7, 5.1), '#ffffff', x + Math.sign(x) * dx, 4.6, z);
    [[-urn, STAGE + 1.6, -1.8, 1], [urn, STAGE + 1.6, -1.8, 1], ...cols.map(([x, z]) => [x, 8.2, z, 1.2])].forEach((f, i) => { fires[i] = f; });
    const halos = pile(); for (const [x, at, z, k] of fires) halos.put(new T.PlaneGeometry(2.6 * k, 2.6 * k), '#ffffff', x, at + 0.45, z - 0.1);
    built = [podium, s.mesh(stageMat), g.mesh(shine), flags.mesh(flagMat), halos.mesh(haloMat)];
    spot.angle = clamp(Math.atan((plan.half + 2) / 18), 0.36, 0.6);
  }

  /* ---------- people ---------- */
  // Fewer corners than the room's character: a hundred of them share one phone.
  function low(mesh, fine) {
    const g = mesh.geometry, p = g.parameters, big = Math.max(mesh.scale.x, mesh.scale.y) > 0.2;
    if (g.type === 'SphereGeometry') return new T.SphereGeometry(p.radius, fine ? (big ? 16 : 9) : big ? 10 : 6, fine ? (big ? 12 : 6) : big ? 7 : 4);
    if (g.type === 'CapsuleGeometry') return new T.CapsuleGeometry(p.radius, p.height, fine ? 4 : 2, fine ? 12 : 8);
    if (g.type === 'TorusGeometry') return new T.TorusGeometry(p.radius, p.tube, 4, fine ? 16 : 8, p.arc);
    if (g.type === 'CylinderGeometry') return new T.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, fine ? 14 : 8);
    if (g.type === 'ConeGeometry') return new T.ConeGeometry(p.radius, p.height, 6);
    return g.clone();
  }
  // Everything visible under `node`, in the coordinates of `from`.
  function bake(into, node, from, fine, skip = [], lift = 0) {
    const inv = from.matrixWorld.clone().invert();
    (function walk(o) {
      if (!o.visible || skip.includes(o)) return;
      if (o.isMesh && !o.material.map) { const m = inv.clone().multiply(o.matrixWorld), g = low(o, fine); g.applyMatrix4(m); if (lift) g.translate(0, lift, 0); into.take(g, o.material.color); }
      o.children.forEach(walk);
    })(node);
  }
  function legs(into, look, fine) {
    const cloth = ['#232a4d', '#2a2a30', '#3a2a22', '#1f3d4a'][(look[1] + look[2]) % 4];
    for (const s of [-1, 1]) into.put(new T.CapsuleGeometry(0.16, 0.36, fine ? 4 : 2, fine ? 10 : 6), cloth, s * 0.19, 0.39, 0).put(ball(fine ? 10 : 6, fine ? 6 : 4), '#15151a', s * 0.2, 0.09, 0.07, 0, 0, 0, 0.17, 0.1, 0.25);
  }
  const baked = new Map();
  function crowdGeo(look, cheer) {
    const key = `${look}|${cheer}`;
    if (!baked.has(key)) {
      const p = person(look); if (cheer) p.arms.forEach(a => { a.rotation.z = a.userData.side * (cheer === 2 && a.userData.side < 0 ? 0.15 : 2.55); });
      p.root.updateMatrixWorld(true); const b = pile(); bake(b, p.root, p.root, false, [], LIFT); legs(b, look, false); baked.set(key, b.geometry());
    }
    return baked.get(key);
  }
  function fullGeo(look) {
    const key = `${look}|full`;
    if (!baked.has(key)) {
      const p = person(look); p.root.updateMatrixWorld(true);
      const body = pile(), head = pile(), arms = [pile(), pile()];
      bake(body, p.root, p.root, true, [p.head, ...p.arms], LIFT); legs(body, look, true); bake(head, p.head, p.head, true); p.arms.forEach((a, i) => bake(arms[i], a, a, true));
      baked.set(key, { body: body.geometry(), head: head.geometry(), arms: arms.map(a => a.geometry()) });
    }
    return baked.get(key);
  }
  function fullModel(look) {
    const g = fullGeo(look), root = new T.Group(), head = new T.Mesh(g.head, solid), arms = g.arms.map((a, i) => { const o = new T.Mesh(a, solid); o.position.set(i ? 0.43 : -0.43, 0.88 + LIFT, 0.05); return o; });
    head.position.set(0, 1.45 + LIFT, 0.04); root.add(new T.Mesh(g.body, solid), head, ...arms); return { root, head, arms, full: true };
  }

  /* ---------- glasses ---------- */
  const glassMat = new T.MeshLambertMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }); glassMat.emissive = new T.Color('#33404a');
  function glass(kind, colour) {
    const root = new T.Group(), shell = pile(), hard = pile(), c = /^#[0-9a-f]{3,8}$/i.test(colour) ? colour : '#f0a81c';
    const liquid = new T.MeshLambertMaterial({ color: c }); liquid.emissive = new T.Color(c).multiplyScalar(0.3);
    let lq = null; // [top radius, bottom radius, height, bottom y]
    const vessel = (a, b, h, y) => { shell.put(tube(a, b, h, 14, true), '#ffffff', 0, y + h / 2, 0); hard.put(new T.TorusGeometry(a, 0.01, 4, 18), '#ffffff', 0, y + h, 0, Math.PI / 2).put(tube(b, b, 0.02, 14), '#cfe6f2', 0, y, 0); lq = [lerp(b, a, 0.85) * 0.9, b * 0.9, h * 0.85, y + 0.012]; };
    const stem = () => hard.put(tube(0.018, 0.018, 0.2, 6), '#e8f4fb', 0, -0.13, 0).put(tube(0.02, 0.11, 0.025, 14), '#e8f4fb', 0, -0.23, 0);
    const handle = (x, col) => hard.put(new T.TorusGeometry(0.09, 0.024, 6, 14, Math.PI), col, x, 0, 0, 0, 0, -Math.PI / 2);
    if (kind === 'mug') { vessel(0.15, 0.14, 0.4, -0.2); handle(0.15, '#e8f4fb'); for (const [x, z, s] of [[-0.07, 0, 0.09], [0.06, 0.03, 0.1], [0, -0.05, 0.08]]) hard.put(ball(8, 6), '#fff8e6', x, 0.2, z, 0, 0, 0, s, s * 0.7, s); }
    else if (kind === 'wine') { vessel(0.13, 0.085, 0.27, -0.03); stem(); }
    else if (kind === 'flute') { vessel(0.085, 0.045, 0.34, -0.09); stem(); }
    else if (kind === 'coupe') { vessel(0.2, 0.035, 0.14, -0.02); stem(); }
    else if (kind === 'tumbler') { vessel(0.15, 0.13, 0.27, -0.14); hard.put(box_(0.08, 0.08, 0.08), '#eefaff', 0.02, 0.07, 0, 0.5, 0.6); }
    else if (kind === 'shot') vessel(0.1, 0.075, 0.22, -0.11);
    else if (kind === 'cup') { hard.put(tube(0.14, 0.11, 0.26, 16, true), '#ffffff', 0, 0, 0).put(tube(0.11, 0.11, 0.02, 16), '#ffffff', 0, -0.13, 0).put(tube(0.2, 0.15, 0.025, 16), '#e9e4da', 0, -0.145, 0); handle(0.13, '#ffffff'); lq = [0.128, 0.115, 0.2, -0.11]; }
    else if (kind === 'bottle') { hard.put(tube(0.11, 0.11, 0.34, 14), c, 0, -0.1, 0).put(tube(0.04, 0.11, 0.1, 14), c, 0, 0.12, 0).put(tube(0.04, 0.04, 0.12, 10), c, 0, 0.21, 0).put(tube(0.048, 0.048, 0.035, 10), GOLD, 0, 0.28, 0).put(tube(0.113, 0.113, 0.13, 14, true), '#f4ead2', 0, -0.1, 0); }
    else if (kind === 'can') { hard.put(tube(0.115, 0.115, 0.34, 16), c, 0, 0, 0).put(tube(0.095, 0.115, 0.035, 16), '#d7dce2', 0, 0.187, 0).put(tube(0.115, 0.095, 0.035, 16), '#d7dce2', 0, -0.187, 0).put(tube(0.117, 0.117, 0.07, 16, true), '#ffffff', 0, 0.02, 0); }
    else { vessel(0.115, 0.095, 0.46, -0.23); hard.put(tube(0.014, 0.014, 0.5, 6), '#ff4a6e', 0.04, 0.1, 0, 0, 0, -0.18); }
    hard.mesh(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), root);
    let fill = null;
    if (lq) { const [a, b, h, y] = lq, g = tube(a, b, h, 14); g.translate(0, h / 2, 0); fill = new T.Mesh(g, liquid); fill.position.y = y; root.add(fill); }
    if (shell && kind !== 'cup' && kind !== 'bottle' && kind !== 'can') shell.mesh(glassMat, root).renderOrder = 2;
    root.userData.level = k => { if (fill) fill.scale.set(0.9 + 0.1 * k, Math.max(0.04, k), 0.9 + 0.1 * k); };
    return root;
  }
  function drop(o) {
    o.removeFromParent();
    o.traverse(m => { if (!m.geometry) return; m.geometry.dispose(); const i = owned.indexOf(m.geometry); if (i >= 0) owned.splice(i, 1); if (m.material !== glassMat && m.material !== solid) m.material.dispose(); });
  }

  /* ---------- the actors ---------- */
  const actors = new Map(), queue = [];
  let me = null, first = true, now = null, cheerUntil = 0, dead = false;
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const home = a => { if (a.top) return a.at; const o = SPOTS[a.spot], r = o.r + plan.R - RADIUS; return { x: Math.sin(o.a) * r, y: slope(r, plan.R), z: Math.cos(o.a) * r, face: o.face }; };
  function dress(a) {
    // a packed step (five or more) is drawn like the crowd, one mesh each, until one of them drinks
    const full = !!(a.top && a.at.n <= 4 || a.drink || a.fly?.full), want = full ? 'full' : 'crowd';
    if (a.kind !== want + a.look) {
      if (a.model) a.g.remove(a.model.root);
      a.kind = want + a.look;
      if (full) a.model = fullModel(a.look); else { const m = new T.Mesh(crowdGeo(a.look, a.cheer), solid), root = new T.Group(); root.add(m); a.model = { root }; }
      a.g.add(a.model.root);
    }
    a.g.visible = a.id !== me;
  }
  function newActor(p) {
    const h = hash(p.id), a = { id: p.id, g: new T.Group(), phase: (h % 100) / 16, cheer: h % 9 < 2 ? 1 : h % 9 === 2 ? 2 : 0, top: -1, spot: -1, t: p.last?.t || 0, tag: null, pos: new T.Vector3(), face: 0 };
    scene.add(a.g); return a;
  }
  function forget(a) {
    stopDrink(a); scene.remove(a.g); a.tag?.remove(); actors.delete(a.id);
  }
  function update(state) {
    now = state; const wasMe = me; me = state.me; setTitle(String(state.title ?? '').slice(0, 40));
    const people = state.people.slice(0, 100), ids = new Set(people.map(p => p.id));
    for (const a of [...actors.values()]) if (!ids.has(a.id)) forget(a);
    const taken = new Set([...actors.values()].filter(a => a.spot >= 0 && people.some(p => p.id === a.id && !p.top)).map(a => a.spot));
    const drinks = [], count = [0, 0, 0, 0, 0], topOf = p => clamp(p.top | 0, 0, 5);
    for (const p of people) if (topOf(p)) count[topOf(p) - 1]++;
    build(layoutOf(count), !first && !calm);
    const filled = [0, 0, 0, 0, 0];
    for (const p of people) {
      let a = actors.get(p.id); const born = !a; if (born) { a = newActor(p); actors.set(p.id, a); }
      const look = lookOf(p).join(), top = topOf(p), was = a.top;
      a.look = look.split(',').map(Number); a.name = String(p.name ?? ''); a.v = String(p.v ?? '');
      a.top = top;
      if (top) { a.spot = -1; a.at = slot(plan.steps.find(o => o.place === top), filled[top - 1]++); }
      else if (a.spot < 0) { let i = 0; while (taken.has(i)) i++; a.spot = i; taken.add(i); }
      // a new place is a flight; a new slot on the same step, or a wider stage, just a glide
      const h = home(a), to = [h.x, h.y, h.z].map(v => v.toFixed(2)).join();
      if (to !== a.dest) {
        a.dest = to; const jump = was !== top;
        if (born || calm || first) { a.pos.set(h.x, h.y, h.z); a.face = h.face; a.fly = null; }
        else a.fly = { from: a.pos.clone(), face: a.face, t: clock(), jump: jump || !!a.fly?.jump, full: top > 0 || was > 0 };
      }
      const t = p.last?.t || 0; if (!born && t > a.t) drinks.push([a, { g: p.last.g, c: p.last.c, i: String(p.last.i ?? '').slice(0, 8) }]); a.t = t;
      dress(a);
    }
    if (wasMe !== me) for (const a of actors.values()) a.g.visible = a.id !== me;
    for (const [a, what] of drinks) want(a, what);
    first = false;
  }
  const busy = () => [...actors.values()].filter(a => a.drink).length;
  function want(a, what) {
    if (a.drink) a.next = what; else if (busy() < DRINKERS || a.id === me) startDrink(a, what); else if (queue.length < 12) queue.push([a.id, what]);
  }

  /* gold ring and shaft of light around whoever drinks */
  const shaftGeo = tube(0.6, 1.05, 4.6, 20, true); shaftGeo.translate(0, 2.3, 0);
  { const p = shaftGeo.attributes.position, cols = []; for (let i = 0; i < p.count; i++) { const k = 0.34 * (1 - p.getY(i) / 4.6); cols.push(k, k * 0.72, k * 0.25); } shaftGeo.setAttribute('color', new p.constructor(cols, 3)); }
  const ringGeo = new T.TorusGeometry(0.85, 0.06, 6, 36); ringGeo.rotateX(Math.PI / 2);
  const shafts = instanced(shaftGeo, glowing({ vertexColors: true, side: BACK }), DRINKERS + 1), rings = instanced(ringGeo, glowing({ color: '#ffd34d' }), DRINKERS + 1); let auras = 0;
  function startDrink(a, what) {
    a.drink = { ...what, t: clock(), mine: a.id === me };
    const k = a.drink;
    k.glass = glass(k.g, k.c); cheerUntil = clock() + 2.5;
    k.emo = document.createElement('div'); k.emo.className = 'emo3'; const s = document.createElement('span'); s.textContent = k.i; k.emo.append(s); tags.append(k.emo);
    if (k.mine) { const g = fullGeo(a.look); k.arm = new T.Mesh(g.arms[0], solid); cam.add(k.arm, k.glass); }
    else {
      dress(a); a.model.root.add(k.glass);
    }
  }
  function stopDrink(a) {
    const k = a.drink; if (!k) return; a.drink = null; drop(k.glass); k.arm?.removeFromParent(); k.emo.remove();
  }

  // hand x, y, z, glass x, y, z, tilt, how full — in the body's coordinates, before the legs
  const REST = [-0.43, 0.32, 0.05, -0.43, 0.42, 0.12, 0, 1], HOLD = [-0.62, 0.8, 0.45, -0.6, 0.94, 0.5, 0, 1], TOAST = [-0.78, 1.95, 0.3, -0.76, 2.14, 0.34, 0.12, 1];
  const SIP = [-0.19, 1.3, 0.68, -0.02, 1.36, 0.69, 0.95, 0.95], GULP = [-0.19, 1.34, 0.67, -0.02, 1.42, 0.67, 1.35, 0.1], DONE = [-0.8, 1.75, 0.3, -0.78, 1.92, 0.33, -0.05, 0.1];
  const KEYS = [[0, REST], [0.3, HOLD], [0.75, TOAST], [1.2, TOAST], [1.65, SIP], [2.4, GULP], [2.8, DONE], [3.05, DONE], [LONG, REST]];
  function keyed(keys, s) {
    let i = 1; while (i < keys.length - 1 && keys[i][0] < s) i++;
    const [t0, a] = keys[i - 1], [t1, b] = keys[i], k = smooth((s - t0) / (t1 - t0)); return a.map((v, j) => lerp(v, b[j], k));
  }
  const DOWN = new T.Vector3(0, -1, 0), V = new T.Vector3(), W = new T.Vector3();
  function reach(arm, x, y, z, len = 0.56) { V.set(x, y, z).sub(W.set(arm.userData.sx ?? -0.43, 0.88 + LIFT, 0.05)).normalize(); arm.position.set(x, y, z).addScaledVector(V, -len); arm.quaternion.setFromUnitVectors(DOWN, V); }

  function pose(a, t, dt) {
    const h = home(a); let y = 0, scale = 1, want_ = h.face, flying = false;
    if (a.fly) {
      const k = (t - a.fly.t) / FLY;
      if (k >= 1) { if (a.fly.jump) { a.land = t; for (let i = 0; i < 18; i++) sparks.add(h.x, h.y + 0.2, h.z, rnd(2.2, -2.2), rnd(2.5, 0.3), rnd(2.2, -2.2), rnd(0.9, 0.4), 0.07, '#ffd34d'); } a.fly = null; dress(a); }
      else {
        const q = smooth(k), f = a.fly.from, jump = a.fly.jump; flying = true; a.pos.set(lerp(f.x, h.x, q), lerp(f.y, h.y, q) + Math.sin(Math.PI * k) * (jump ? 3.2 : a.top ? 0.45 : 0), lerp(f.z, h.z, q)); a.face = a.fly.face + turn(a.fly.face, h.face) * q + (jump ? q * Math.PI * 2 : 0);
        if (jump) for (let i = 0; i < 2; i++) sparks.add(a.pos.x + rnd(0.3, -0.3), a.pos.y + rnd(1.6, 0.2), a.pos.z + rnd(0.3, -0.3), 0, rnd(0.2, -0.4), 0, 0.7, 0.09, i ? '#fff0b0' : '#ffb21f');
      }
    }
    const k = a.drink, s = k ? t - k.t : 0;
    if (k && s >= LONG) { stopDrink(a); const n = a.next; a.next = null; if (n) queue.unshift([a.id, n]); dress(a); }
    if (!flying) {
      a.pos.set(h.x, h.y, h.z);
      if (a.drink && !a.drink.mine) { const up = smooth(s / 0.4) * smooth((LONG - s) / 0.4); if (!a.top) { const off = smooth((Math.hypot(cam.position.x - h.x, cam.position.z - h.z) - 3) / 4); want_ = Math.atan2(cam.position.x - h.x, cam.position.z - h.z); scale = 1 + 0.3 * up * off; y += 0.45 * up * off; } else want_ = clamp(Math.atan2(cam.position.x - h.x, cam.position.z - h.z), -0.5, 0.5) * up; if (!calm && s > 2.75) y += Math.abs(Math.sin((s - 2.75) / 0.55 * Math.PI)) * 0.35; }
      a.face += turn(a.face, want_) * (calm ? 1 : 1 - Math.exp(-dt * 8));
      if (!calm && !a.drink) { const hot = t < cheerUntil ? 2.2 : 1; y += a.top ? Math.abs(Math.sin(t * 2.2 + a.phase)) * 0.04 : Math.max(0, Math.sin(t * (a.cheer ? 6 : 2.4) + a.phase * 3)) * (a.cheer ? 0.16 : 0.035) * hot; }
    }
    const land = !calm && a.land && t - a.land < 0.35 ? Math.sin((t - a.land) / 0.35 * Math.PI) : 0;
    a.g.position.set(a.pos.x, a.pos.y + y, a.pos.z); a.g.rotation.y = a.face; a.g.scale.set(scale * (1 + land * 0.12), scale * (1 - land * 0.18), scale * (1 + land * 0.12));
    const m = a.model; if (!m.full) return;
    m.head.rotation.set(0, 0, 0); m.arms.forEach((arm, i) => { arm.position.set(i ? 0.43 : -0.43, 0.88 + LIFT, 0.05); arm.rotation.set(0, 0, (i ? 1 : -1) * (flying && a.fly?.jump ? 2.8 : calm ? 0.1 : 0.1 + Math.sin(t * 2 + a.phase) * 0.04)); });
    if (!flying && a.top === 1 && !a.drink) { m.arms[1].rotation.z = 2.5 + (calm ? 0 : Math.sin(t * 4) * 0.2); }
    if (a.drink && !a.drink.mine) {
      const p = calm ? TOAST : keyed(KEYS, s), g = a.drink.glass, shake = !calm && s > 0.75 && s < 1.2 ? Math.sin(s * 30) * 0.03 : 0;
      reach(m.arms[0], p[0] + shake, p[1] + LIFT, p[2]); g.position.set(p[3] + shake, p[4] + LIFT, p[5]); g.rotation.set(-p[6], 0, 0); g.userData.level(p[7]); g.scale.setScalar(a.top || Math.hypot(cam.position.x - a.pos.x, cam.position.z - a.pos.z) > 6 ? 1.45 : 1);
      m.head.rotation.x = -Math.max(0, p[6]) * 0.3;
    }
    if (a.drink && !a.drink.mine && auras <= DRINKERS) {
      const fade = smooth(s / 0.3) * smooth((LONG - s) / 0.4); d.position.set(a.pos.x, a.pos.y + 0.04, a.pos.z); d.rotation.set(0, 0, 0); const slim = a.top && plan.crowded ? 0.72 : 1; d.scale.set(fade * slim, fade, fade * slim); d.updateMatrix(); shafts.setMatrixAt(auras, d.matrix);
      d.scale.setScalar(fade * slim * (1 + (calm ? 0 : Math.sin(t * 8) * 0.07))); d.updateMatrix(); rings.setMatrixAt(auras++, d.matrix);
      if (!calm && Math.random() < dt * 22) { const q = rnd(6.29); sparks.add(a.pos.x + Math.cos(q) * 0.9, a.pos.y + rnd(1.4), a.pos.z + Math.sin(q) * 0.9, 0, rnd(1.6, 0.7), 0, rnd(1, 0.5), 0.06, Math.random() < 0.5 ? '#ffd34d' : '#fff6cf'); }
    }
  }
  // My own glass: it comes up from the lower right, tips towards my eyes and goes down again.
  function myDrink(a, t) {
    const k = a.drink, s = t - k.t, D = 0.7, free = size.h - size.top - size.bottom, cy = size.top + free / 2;
    const at = (px, py) => [(px - size.w / 2) * D / focal, -(py - cy) * D / focal];
    const w = size.w, low_ = size.h + free * 0.3, high = cy + free * 0.05, sip = cy + free * 0.27, mid = w / 2 + Math.min(w * 0.27, free * 0.3);
    const P0 = [...at(w * 0.95, low_), 0, 1], P1 = [...at(mid, high), -0.1, 1], P2 = [...at(mid - w * 0.04, high - free * 0.08), 0.1, 1], P3 = [...at(w / 2 + w * 0.04, sip), 0.75, 0.9], P4 = [...at(w / 2 + w * 0.02, sip - free * 0.08), 1.15, 0.08], P5 = [...at(mid, high), 0, 0.08];
    const p = calm ? P1 : keyed([[0, P0], [0.55, P1], [1.1, P2], [1.6, P3], [2.4, P4], [2.75, P5], [LONG, [...at(w, low_), 0, 0.08]]], s);
    const tall = Math.min(free * 0.3, size.w * 0.45), q = tall * D / focal / 0.5;
    k.glass.position.set(p[0], p[1], -D); k.glass.rotation.set(p[2], -0.25, p[2] * 0.15); k.glass.scale.setScalar(q); k.glass.userData.level(p[3]);
    V.set(-0.55, 0.75, -0.15).normalize(); const long = 0.56 * q * 2.2;
    k.arm.position.set(p[0] + q * 0.15, p[1] - q * 0.13, -D - q * 0.13).addScaledVector(V, -long); k.arm.quaternion.setFromUnitVectors(DOWN, V); k.arm.scale.set(q * 0.8, q * 2.2, q * 0.8);
  }

  /* ---------- a crown for everybody in place one ---------- */
  let crowns; { const c = pile(); c.put(tube(0.36, 0.32, 0.17, 18, true), '#ffd34d', 0, 0, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; c.put(new T.ConeGeometry(0.09, 0.26, 6), '#ffd34d', Math.sin(a) * 0.33, 0.2, Math.cos(a) * 0.33).put(ball(6, 4), i % 2 ? '#e0245e' : '#4aa8ff', Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35, 0, 0, 0, 0.05); } const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.emissive = new T.Color('#6a4300'); crowns = instanced(c.geometry(), m, 20); }
  function crownAll(t) {
    let n = 0;
    for (const a of actors.values()) {
      if (a.top !== 1 || a.id === me || a.fly || n >= 20) continue;
      d.position.set(a.g.position.x, a.g.position.y + LIFT + 2.22 + (calm ? 0 : Math.sin(t * 2 + a.phase) * 0.06), a.g.position.z); d.rotation.set(0, calm ? 0 : t * 0.9, 0); d.scale.setScalar(plan.crowded ? 0.8 : 1); d.updateMatrix(); crowns.setMatrixAt(n++, d.matrix);
    }
    crowns.count = n; crowns.instanceMatrix.needsUpdate = true;
  }

  /* ---------- size, camera ---------- */
  const size = { w: 1, h: 1, top: 0, bottom: 0 }; let focal = 500, placed = false;
  function resize() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; size.w = w; size.h = h; r.setSize(w, h, false); placed = false; }
  const ro = new ResizeObserver(resize); ro.observe(box); resize();
  const gaze = { yaw: 0, pitch: 0, held: false, free: 0 }; let grab = null;
  const down = e => { grab = { x: e.clientX, y: e.clientY, yaw: gaze.yaw, pitch: gaze.pitch, far: 0 }; gaze.held = true; canvas.setPointerCapture?.(e.pointerId); };
  const move = e => { if (!grab) return; const x = e.clientX - grab.x, y = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(x, y)); if (grab.far < 8) return; gaze.yaw = clamp(grab.yaw + x * 0.0046, -2.4, 2.4); gaze.pitch = clamp(grab.pitch + y * 0.003, -0.45, 0.6); };
  const up = e => { if (!grab) return; const tap = e.type === 'pointerup' && grab.far < 8; grab = null; gaze.held = false; gaze.free = clock(); if (tap) onTap(); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  const E = new T.Vector3(), eye = new T.Vector3(), aim = { yaw: 0, pitch: 0, f: 500 }, cur = { yaw: 0, pitch: 0 };
  const probe = new T.Object3D();
  // Everything that has to be in the picture: each step, the heads on it and the names above them.
  function outline() {
    const l = [];
    for (const p of plan.steps) {
      for (const s of [-1, 1]) l.push(new T.Vector3(p.x + s * p.w / 2, STAGE + 0.2, 1));
      for (const row of [0, p.rows - 1]) { const y = STAGE + p.h + row * RISE + LIFT + 1.9, z = -row * ROW_D; l.push(new T.Vector3(p.x, y + (p.place === 1 ? 1.25 : 0.85), z)); for (const s of [-1, 1]) l.push(new T.Vector3(p.x + s * (p.w / 2 - 0.1), y - 0.5, z)); }
    }
    return l;
  }
  // Where my eyes are and where they look: the whole podium stays in the free part of the screen.
  function view() {
    const a = actors.get(me), free = Math.max(120, size.h - size.top - size.bottom);
    const least = size.h / 2 / Math.tan(62 * Math.PI / 180), most = size.h / 2 / Math.tan(19 * Math.PI / 180);
    if (a?.top) {
      // on the podium: behind my own head, looking out over everybody. Among neighbours no further back than my own
      // place, and from a back row a little higher, over the heads in front.
      const p = a.pos, rear = a.at.row > 0, back = !plan.crowded ? 2.2 : rear ? -0.35 : 0.2; E.set(p.x, p.y + (rear ? 4.15 : 3.15), p.z - back);
      aim.yaw = Math.atan2(p.x * 0.55, -16); aim.pitch = -Math.atan2(E.y - 1.3, 15);
      aim.f = clamp(Math.min(size.w / 2 / 0.6, free / 2 / 0.72), least, most);
    } else {
      if (a) { const p = a.pos, to = Math.atan2(-p.x, -p.z); E.set(p.x + Math.sin(to) * 0.15, p.y + LIFT + 2.9, p.z + Math.cos(to) * 0.15); }
      else { const r = plan.R + 9; E.set(0, slope(r, plan.R) + LIFT + 3.2, r); }
      let yaw = Math.atan2(E.x, E.z), pitch = Math.atan2(3.4 - E.y, Math.hypot(E.x, E.z)), x0, x1, y0, y1;
      const points = outline();
      for (let pass = 0; pass < 4; pass++) {
        probe.position.copy(E); probe.rotation.set(-pitch, yaw + Math.PI, 0, 'YXZ'); probe.updateMatrix(); const inv = probe.matrix.clone().invert(); // an Object3D looks along +z
        x0 = y0 = 1e9; x1 = y1 = -1e9;
        for (const p of points) { V.copy(p).applyMatrix4(inv); const z = Math.max(1, V.z), x = -V.x / z, y = V.y / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (pass < 3) { yaw -= Math.atan((x0 + x1) / 2); pitch += Math.atan((y0 + y1) / 2); }
      }
      aim.f = clamp(Math.min(size.w * 0.445 / Math.max(-x0, x1), free * 0.44 / Math.max(-y0, y1)), least, most);
      aim.yaw = yaw; aim.pitch = pitch + Math.atan(free * 0.07 / aim.f); // a little below the middle: the sky is the show
    }
  }
  // Whoever stands right before my eyes is not drawn: I look past their shoulder.
  function clear() {
    const yaw = cur.yaw + gaze.yaw, mine = actors.get(me), high = mine && !mine.top;
    for (const a of actors.values()) {
      if (a.id === me) continue; const x = a.g.position.x - eye.x, z = a.g.position.z - eye.z, far = Math.hypot(x, z);
      a.g.visible = !(far < 1.25 && eye.y - a.g.position.y < 4 || high && !a.top && far < 2.6 && Math.abs(turn(yaw + Math.PI, Math.atan2(x, z))) < 0.6);
    }
  }

  /* ---------- tags ---------- */
  const P = new T.Vector3();
  const project = (x, y, z) => { P.set(x, y, z).project(cam); return P.z < 1 && Math.abs(P.x) < 1.02 && Math.abs(P.y) < 1.05 ? { x: (P.x + 1) / 2 * size.w, y: (1 - P.y) / 2 * size.h } : null; };
  const headTop = a => ({ x: a.g.position.x, y: a.g.position.y + (LIFT + 2.02) * a.g.scale.y, z: a.g.position.z });
  const put = (e, x, y) => { e.style.visibility = ''; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; };
  function label(a, cls, wide = 0) {
    if (!a.tag) { a.tag = document.createElement('div'); a.tag.append(document.createElement('b'), document.createElement('span')); tags.append(a.tag); a.cls = a.text = null; }
    const key = `${cls}|${wide}`;
    if (a.cls !== key || a.text !== `${a.name}\n${a.v}`) {
      a.cls = key; a.text = `${a.name}\n${a.v}`; a.tag.className = cls; const [b, s] = a.tag.children; b.textContent = a.name; s.textContent = a.v;
      const big = !cls.includes('tiny'), line = !!wide, st = a.tag.style; st.padding = big ? '1px 6px' : line ? '0 4px' : ''; st.boxShadow = big || line ? `0 0 0 ${line ? 1 : 2}px #e8b02e,0 2px 8px #0008` : ''; st.zIndex = big || line ? 2 : 1; st.maxWidth = big ? '84px' : line ? `${wide}px` : '';
      // many on the podium: one small line, the name cut before the number is
      st.display = line ? 'flex' : ''; st.gap = line ? '3px' : ''; b.style.maxWidth = big ? '72px' : ''; b.style.minWidth = line ? '0' : ''; b.style.whiteSpace = 'nowrap'; s.style.fontSize = big ? '15px' : '11px'; s.style.fontWeight = 900;
      a.tw = a.tag.offsetWidth; a.th = a.tag.offsetHeight;
    }
    return a.tag;
  }
  function labels() {
    const placedBoxes = [], shown = new Set();
    const hits = (x, y, w, h) => placedBoxes.find(o => Math.abs(o.x - x) < (o.w + w) / 2 + 2 && y - h < o.y + 2 && y > o.y - o.h - 2);
    const covered = (x, y, w, h) => placedBoxes.reduce((sum, o) => sum + Math.max(0, Math.min(x + w / 2, o.x + o.w / 2) - Math.max(x - w / 2, o.x - o.w / 2)) * Math.max(0, Math.min(y, o.y) - Math.max(y - h, o.y - o.h)) * o.cost, 0);
    const all = [...actors.values()].filter(a => a.id !== me && a.g.visible);
    const near = a => a.g.position.distanceToSquared(cam.position);
    const podium = all.filter(a => a.top).sort((a, b) => a.at.row - b.at.row || a.top - b.top);
    // faces on the podium are kept free: nothing of the crowd's, and as little as possible of the names, goes over them
    for (const a of podium) { const p = project(a.g.position.x, a.g.position.y + LIFT + 1.45, a.g.position.z); if (!p) continue; const q = 0.36 * focal / Math.sqrt(near(a)); placedBoxes.push({ x: p.x, y: p.y + q, w: q * 2, h: q * 2, cost: 1 }); }
    const order = [...podium, ...all.filter(a => !a.top && a.drink), ...all.filter(a => !a.top && !a.drink).sort((a, b) => near(a) - near(b))];
    let tiny = 0;
    for (const a of order) {
      const must = a.top || a.drink; if (!must && tiny >= 8) break;
      const crowd = a.top && plan.crowded, h = headTop(a), p = project(h.x, h.y + (a.top === 1 ? 0.55 : 0.08), h.z); if (!p || (!must && (near(a) < 7 || p.y > size.h - size.bottom || p.y < size.top + 30))) continue;
      if (crowd) label(a, 'tag3 tiny', Math.round(clamp(PITCH * focal / Math.sqrt(near(a)), 74, 96))); else label(a, `tag3${must ? '' : ' tiny'}`);
      let x = clamp(p.x, a.tw / 2 + 2, size.w - a.tw / 2 - 2), y = p.y, o;
      if (crowd) {
        // above the head or on the chest, a little up, down or aside: wherever it hides the least
        const c = project(a.g.position.x, a.g.position.y + LIFT + 0.55, a.g.position.z) || p, chestFirst = a.at.row === 0 && a.at.rows > 1;
        let best = 1e12;
        for (const [base, extra] of [[p.y, chestFirst ? 40 : 0], [c.y, chestFirst ? 0 : 60]]) for (const dy of [0, -1, 1, -2, 2]) for (const dx of [0, -0.3, 0.3]) {
          const X = clamp(p.x + dx * a.tw, a.tw / 2 + 2, size.w - a.tw / 2 - 2), Y = base + dy * a.th, cost = covered(X, Y, a.tw, a.th) + extra + Math.abs(dy) * 25 + Math.abs(dx) * 60;
          if (cost < best) { best = cost; x = X; y = Y; }
        }
      } else if (must) { for (let i = 0; i < 6 && (o = hits(x, y, a.tw, a.th)); i++) y = o.y - o.h - 3; } else if (hits(x, y, a.tw, a.th)) continue;
      placedBoxes.push({ x, y, w: a.tw, h: a.th, cost: 6 }); put(a.tag, x, y); a.ty = y; shown.add(a); if (!must) tiny++;
    }
    for (const a of actors.values()) if (a.tag && !shown.has(a)) a.tag.style.visibility = 'hidden';
    for (const a of actors.values()) {
      const k = a.drink; if (!k) continue;
      if (k.mine) put(k.emo, size.w * 0.24, size.top + (size.h - size.top - size.bottom) * 0.82);
      else { const h = headTop(a), p = project(h.x, h.y + 0.2, h.z); if (!p) k.emo.style.visibility = 'hidden'; else put(k.emo, clamp(p.x, 26, size.w - 26), (shown.has(a) ? Math.min(a.ty - a.th, p.y) - 4 : p.y)); }
    }
    // my own tag is not needed: the buttons around the picture already say who I am
  }

  /* ---------- every picture ---------- */
  let raf = 0, prev = 0, tick = 0, slow = 0, level = 0;
  function pace(ms) { if (tick < 20 || ms > 400) return; slow = slow * 0.95 + (ms > 52 ? 1 : 0) * 0.05; if (slow > 0.6 && level < 3) { level++; slow = 0; tick = 0; if (level === 1) r.setPixelRatio(1.4); if (level === 2) beams.visible = confetti.visible = false; if (level === 3) r.setPixelRatio(1); r.setSize(size.w, size.h, false); } }
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (dead || !now || ms - prev < 24) return; pace(ms - prev); const dt = Math.min(0.1, (ms - prev) / 1000), t = clock(), soft = k => 1 - Math.exp(-dt * k); prev = ms; tick++;
    while (queue.length && busy() < DRINKERS) { const [id, what] = queue.shift(), a = actors.get(id); if (!a) continue; if (a.drink) { a.next = what; continue; } startDrink(a, what); }
    auras = 0; for (const a of actors.values()) pose(a, t, dt);
    shafts.count = rings.count = auras; shafts.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    view();
    let glance = 0;
    if (actors.get(me)?.top && !calm) { const who = [...actors.values()].find(a => a.drink && a.id !== me); if (who) glance = clamp(turn(aim.yaw, Math.atan2(E.x - who.pos.x, E.z - who.pos.z)), -0.22, 0.22); }
    const k = placed && !calm ? soft(3) : 1; placed = true; eye.lerp(E, k); cur.yaw += turn(cur.yaw, aim.yaw + glance) * k; cur.pitch += (aim.pitch - cur.pitch) * k; focal += (aim.f - focal) * k;
    if (!gaze.held && t - gaze.free > 2.5) { gaze.yaw *= 1 - soft(2.4); gaze.pitch *= 1 - soft(2.4); }
    cam.position.copy(eye); cam.rotation.set(cur.pitch + gaze.pitch, cur.yaw + gaze.yaw, 0, 'YXZ');
    cam.aspect = size.w / size.h; cam.fov = 2 * Math.atan(size.h / 2 / focal) * 180 / Math.PI; cam.setViewOffset(size.w, size.h, 0, (size.bottom - size.top) / 2, size.w, size.h); cam.updateMatrixWorld();
    clear();
    const mine = actors.get(me); if (mine?.drink?.mine) myDrink(mine, t);
    crownAll(t);
    if (risen) { const k = smooth((t - risen) / 0.7); built[0].scale.y = lerp(0.6, 1, k); if (k === 1) risen = 0; }
    flicker(t); sweep(t);
    if (!calm) { if (confetti.visible) fall(t); if (t > boomAt) { firework(); boomAt = t + (t < cheerUntil ? 0.6 : rnd(2.4, 1.2)); } } else confetti.visible = false;
    sparks.step(dt); works.step(dt);
    r.render(scene, cam);
    labels();
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) onLost(); });
  raf = requestAnimationFrame(frame);

  function pop(cls, id, make) {
    const e = document.createElement('div'); e.className = cls; make(e); tags.append(e);
    const a = id !== me && actors.get(id), h = a && headTop(a), p = h && project(h.x, h.y + 0.2, h.z);
    const x = p ? clamp(p.x, 86, size.w - 86) : size.w / 2, y = p ? Math.max(size.top + 70, p.y - 30) : size.top + (size.h - size.top - size.bottom) * 0.3;
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; setTimeout(() => e.remove(), 2600);
  }
  return {
    update, inset(top, bottom) { size.top = top; size.bottom = bottom; placed = false; },
    emoji: (id, e) => pop('emo3', id, el => { const s = document.createElement('span'); s.textContent = e; el.append(s); }),
    shout: (id, html) => pop('boom', id, el => { el.innerHTML = html; }),
    dispose() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect();
      for (const a of [...actors.values()]) forget(a);
      scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
      owned.forEach(g => g.dispose()); for (const m of [solid, shine, flat, glassMat, stageMat, flagMat, haloMat, ...numbers]) { m.map?.dispose(); m.dispose(); }
      r.dispose(); r.forceContextLoss(); box.innerHTML = '';
    },
  };
}
