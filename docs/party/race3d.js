// The race in 3D: four horses with jockeys on a grass track, the cards beside it, and a camera that follows.
// Same interface as the 3D room, so the panel around it can stay the same. It only draws what it is told.
import * as T from '../room3d/three-r180.js';
const SIGN = ['♠', '♥', '♦', '♣'], SILK = ['#27408f', '#d63b2f', '#f28c28', '#1e8a50'], COAT = ['#2a2424', '#9a4f24', '#e9dfcf', '#6b4a33'], MANE = ['#0f0d0d', '#5a2a10', '#c9b48f', '#1f1510'];
const STEP = 2.3, LANE = 1.55, laneX = h => (h - 1.5) * LANE, ease = k => 1 - (1 - k) ** 3;

export function create(box, { paint, onLost, onTap = () => {} }) {
  box.innerHTML = '<canvas></canvas><div class="tags"></div>';
  const canvas = box.firstChild, tags = box.lastChild, r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, 0.1, 120);
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.2; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  scene.background = new T.Color('#8fcdf0'); scene.add(cam);
  scene.add(new T.HemisphereLight('#ffffff', '#6f8f5a', 2.1));
  const sun = new T.DirectionalLight('#fff1d0', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, near: 1, far: 40 }); scene.add(sun, sun.target);
  const mats = new Map(), mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
  const picture = (w, h, f, lit) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return lit ? new T.MeshLambertMaterial({ map: t }) : new T.MeshBasicMaterial({ map: t, toneMapped: false }); };
  const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = shadow; return o; };
  const ball = new T.SphereGeometry(1, 20, 14), orb = (m, x, y, z, sx, sy = sx, sz = sx) => { const o = mesh(ball, m, x, y, z); o.scale.set(sx, sy, sz); return o; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clock = () => performance.now() / 1000;

  /* ---------- horses: they look towards -z, the way they run ---------- */
  const leg = new T.CapsuleGeometry(0.075, 0.5, 4, 8), hoof = new T.CylinderGeometry(0.085, 0.1, 0.1, 10);
  function horse(h) {
    const root = new T.Group(), body = new T.Group(), coat = COAT[h], mane = MANE[h], legs = []; root.add(body);
    const trunk = mesh(new T.CapsuleGeometry(0.33, 0.8, 6, 16), coat, 0, 1.12, 0); trunk.rotation.x = Math.PI / 2; body.add(trunk, orb(coat, 0, 1.17, 0.45, 0.35, 0.37, 0.36));
    const neck = new T.Group(); neck.position.set(0, 1.3, -0.62); neck.rotation.x = -0.62;
    neck.add(mesh(new T.CapsuleGeometry(0.17, 0.55, 5, 12), coat, 0, 0.32, 0), mesh(new T.BoxGeometry(0.07, 0.78, 0.13), mane, 0, 0.4, 0.17));
    const head = new T.Group(); head.position.set(0, 0.74, -0.04); head.rotation.x = 0.42; const snout = mesh(new T.CapsuleGeometry(0.125, 0.34, 5, 12), coat, 0, 0, -0.2); snout.rotation.x = Math.PI / 2;
    head.add(snout, orb(coat, 0, 0.03, 0, 0.17), orb(mane, 0, -0.01, -0.43, 0.1, 0.09, 0.07), orb('#111111', -0.13, 0.07, -0.1, 0.035), orb('#111111', 0.13, 0.07, -0.1, 0.035));
    for (const x of [-0.09, 0.09]) head.add(mesh(new T.ConeGeometry(0.05, 0.17, 8), coat, x, 0.21, 0.03)); neck.add(head); body.add(neck);
    for (const [x, z] of [[-0.18, -0.46], [0.18, -0.46], [-0.18, 0.5], [0.18, 0.5]]) { const g = new T.Group(); g.position.set(x, 0.95, z); g.add(mesh(leg, coat, 0, -0.38, 0), mesh(hoof, '#1b1b1f', 0, -0.82, 0)); legs.push(g); body.add(g); }
    const tail = new T.Group(); tail.position.set(0, 1.32, 0.78); tail.add(orb(mane, 0, -0.26, 0.12, 0.09, 0.36, 0.1)); body.add(tail);
    // The saddle cloth carries the suit, on both sides and behind, where the camera sees it.
    const sign = picture(128, 128, (x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = h === 1 || h === 2 ? '#d63b2f' : '#102a3a'; x.font = '110px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(SIGN[h] + '\uFE0E', w / 2, w / 2 + 6); }, true);
    for (const s of [-1, 1]) { const c = mesh(new T.PlaneGeometry(0.46, 0.46), sign, s * 0.345, 1.16, 0.08, false); c.rotation.y = s * Math.PI / 2; body.add(c); }
    body.add(mesh(new T.BoxGeometry(0.42, 0.07, 0.42), '#4a2814', 0, 1.47, 0.02));
    const rider = new T.Group(); rider.position.set(0, 1.5, 0.05); const silk = SILK[h], torso = mesh(new T.CapsuleGeometry(0.19, 0.32, 5, 14), silk, 0, 0.42, -0.1); torso.rotation.x = -0.55; rider.add(torso);
    const back = mesh(new T.PlaneGeometry(0.34, 0.34), sign, 0, 0.5, 0.12, false); back.rotation.x = -0.55; rider.add(back);
    rider.add(orb('#f2bd92', 0, 0.86, -0.3, 0.17), orb(silk, 0, 0.93, -0.28, 0.2, 0.16, 0.21), mesh(new T.BoxGeometry(0.22, 0.03, 0.16), silk, 0, 0.9, -0.5));
    for (const s of [-1, 1]) { const a = mesh(new T.CapsuleGeometry(0.06, 0.34, 4, 8), silk, s * 0.2, 0.42, -0.36); a.rotation.x = -1.15; const l = mesh(new T.CapsuleGeometry(0.085, 0.34, 4, 8), '#ffffff', s * 0.27, 0.06, -0.05); l.rotation.x = 0.5; rider.add(a, l, mesh(new T.BoxGeometry(0.12, 0.13, 0.26), '#1b1b1f', s * 0.3, -0.2, -0.02)); }
    body.add(rider); const tag = document.createElement('div'); tag.className = 'tag3'; tags.append(tag);
    root.position.x = laneX(h); scene.add(root); return { root, body, legs, neck, tail, rider, tag, z: 0, goal: 0, speed: 0, beat: h * 1.7, p: h * 1.7 };
  }
  const horses = [0, 1, 2, 3].map(horse);

  /* ---------- the course, built for its length ---------- */
  const course = new T.Group(); scene.add(course); let len = 0; const links = [];
  const faces = new Map(), faceMat = c => { if (!faces.has(c)) { const t = new T.CanvasTexture(paint(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; faces.set(c, new T.MeshBasicMaterial({ map: t, toneMapped: false })); } return faces.get(c); };
  const cardGeo = new T.BoxGeometry(1, 1.4, 0.03), card = c => { const e = mat('#e9edf0'); return new T.Mesh(cardGeo, [e, e, e, e, faceMat(c), faceMat(null)]); };
  function build(n) {
    len = n; course.clear(); links.length = 0; const end = -(n + 1) * STEP, W = LANE * 4 + 0.5, L = -end + 26, mid = end / 2;
    const flat = (w, l, m, x, y, z) => { const o = new T.Mesh(new T.PlaneGeometry(w, l), typeof m === 'string' ? mat(m) : m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; course.add(o); return o; };
    flat(150, 190, '#5fa84e', 0, -0.03, mid - 20); flat(W, L, '#c99c66', 0, 0, mid - 2);
    for (let i = 0; i <= 4; i++) flat(0.06, L, '#f7efe0', (i - 2) * LANE, 0.01, mid - 2);
    for (let i = 0; i <= n; i++) flat(W, 0.07, i ? '#e2c193' : '#ffffff', 0, 0.012, 0.95 - 1.9 - i * STEP);
    const at = end - 0.95, check = picture(256, 32, (x, w, h) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#15151a'; x.fillRect(i * 8, j * 8, 8, 8); } }, true); flat(W, 0.8, check, 0, 0.014, at);
    for (const s of [-1, 1]) course.add(mesh(new T.CylinderGeometry(0.11, 0.11, 4.2, 12), '#ffffff', s * (W / 2 + 0.25), 2.1, at));
    const banner = picture(512, 96, (x, w, h) => { x.fillStyle = '#d63b2f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 70px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★  ★  ★  ★  ★', w / 2, h / 2 + 4); }, true), b = mesh(new T.BoxGeometry(W + 0.8, 0.95, 0.12), banner, 0, 3.8, at); course.add(b);
    for (const s of [-1, 1]) { const x = s * (W / 2 + (s < 0 ? 0.35 : 0.35)); course.add(mesh(new T.BoxGeometry(0.08, 0.08, L), '#ffffff', x, 0.8, mid - 2)); for (let i = 0; i * 2.3 < L; i++) course.add(mesh(new T.BoxGeometry(0.09, 0.8, 0.09), '#ffffff', x, 0.4, mid - 2 + L / 2 - i * 2.3)); }
    // the stand with the public on the right, trees on the left
    const COL = ['#d63b2f', '#ffcf3f', '#29a3c2', '#f3f3ee', '#c94f9b', '#2fa66a', '#6b5bd6'], seats = [];
    for (let k = 0; k < 4; k++) { course.add(mesh(new T.BoxGeometry(1.2, 0.7 * (k + 1), L * 0.8), k % 2 ? '#b9c3cc' : '#cfd8de', W / 2 + 2.6 + k * 1.2, 0.35 * (k + 1), mid - 2, false)); for (let i = 0; i < L * 0.8 / 0.85; i++) if ((i * 7 + k * 5) % 6) seats.push([W / 2 + 2.6 + k * 1.2, 0.7 * (k + 1), mid - 2 - L * 0.4 + 0.5 + i * 0.85, COL[(i * 3 + k * 2) % 7]]); }
    const bodies = new T.InstancedMesh(new T.CapsuleGeometry(0.2, 0.3, 3, 8), new T.MeshLambertMaterial({}), seats.length), heads = new T.InstancedMesh(new T.SphereGeometry(0.17, 10, 8), new T.MeshLambertMaterial({ color: '#f2bd92' }), seats.length), d = new T.Object3D();
    seats.forEach(([x, y, z, c], i) => { d.position.set(x, y + 0.35, z); d.updateMatrix(); bodies.setMatrixAt(i, d.matrix); bodies.setColorAt(i, new T.Color(c)); d.position.y += 0.52; d.updateMatrix(); heads.setMatrixAt(i, d.matrix); }); course.add(bodies, heads); crowd = [bodies, heads];
    const roof = picture(8, 64, (x, w, h) => { x.fillStyle = '#d63b2f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff4e6'; x.fillRect(0, 0, w, h / 2); }, true); roof.map.wrapT = T.RepeatWrapping; roof.map.repeat.y = Math.round(L / 2.4);
    course.add(mesh(new T.BoxGeometry(6, 0.2, L * 0.82), roof, W / 2 + 4.6, 5.3, mid - 2, false)); for (let i = 0; i < 4; i++) course.add(mesh(new T.CylinderGeometry(0.09, 0.09, 5.3, 8), '#ffffff', W / 2 + 2, 2.65, mid - 2 + (i - 1.5) * L * 0.25, false));
    for (let i = 0; i < 16; i++) { const x = -W / 2 - 5.5 - (i * 5 % 7) * 1.3, z = 9 - i * (L / 14), k = 0.9 + (i * 3 % 5) * 0.16; course.add(mesh(new T.CylinderGeometry(0.16, 0.22, 1.5, 8), '#6b4423', x, 0.7, z, false)); const a = orb('#2f7d4f', x, 2.1 * k, z, 1.05 * k, 1.25 * k, 1.05 * k), c = orb('#3c9159', x + 0.4, 2.8 * k, z + 0.2, 0.75 * k); a.castShadow = c.castShadow = false; course.add(a, c); }
    for (let i = 0; i < 9; i++) { const c = orb(new T.MeshBasicMaterial({ color: '#ffffff' }), (i - 4) * 9, 13 + (i * 7 % 4) * 1.6, end - 34, 3 + i % 3, 0.9, 1); c.castShadow = false; course.add(c); }
    for (let i = 0; i < n; i++) { const g = new T.Group(), c = card(null); g.position.set(-W / 2 - 1.15, 0.98, -(i + 1) * STEP - 0.2); g.rotation.set(-0.12, 0.42, 0, 'YXZ'); c.rotation.y = Math.PI; c.castShadow = true; g.add(c, mesh(new T.CylinderGeometry(0.05, 0.05, 1, 8), '#6b4423', 0, -0.6, -0.1)); course.add(g); links.push({ g, c, up: false, turn: 0 }); }
  }
  let crowd = [];

  /* the card just drawn hangs in front of the camera and turns over */
  let drawn = null, shownCard = '';
  function showCard(c, key) { if (key === shownCard) return; shownCard = key; if (drawn) cam.remove(drawn); drawn = null; if (c == null) return; drawn = card(c); drawn.userData.t = clock(); cam.add(drawn); }

  /* ---------- size, tags ---------- */
  const size = { w: 1, h: 1, top: 0, bottom: 0 }, P = new T.Vector3();
  function resize() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; size.w = w; size.h = h; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 58 : 42; cam.setViewOffset ? view() : cam.updateProjectionMatrix(); }
  // Keep the middle of the picture in the part of the screen that the buttons leave free.
  function view() { cam.setViewOffset(size.w, size.h, 0, (size.bottom - size.top) / 2, size.w, size.h); }
  const project = v => { P.copy(v).project(cam); return P.z < 1 && Math.abs(P.x) < 1.15 && Math.abs(P.y) < 1.2 ? { x: (P.x + 1) / 2 * size.w, y: (1 - P.y) / 2 * size.h } : null; };
  const put = (e, p) => { e.style.visibility = p ? '' : 'hidden'; if (p) e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; };
  const ro = new ResizeObserver(resize); ro.observe(box); resize();
  let grab = null, side = 0; // a finger looks around the track
  canvas.addEventListener('pointerdown', e => { grab = { x: e.clientX, s: side, far: 0 }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!grab) return; const d = e.clientX - grab.x; grab.far = Math.max(grab.far, Math.abs(d)); side = Math.max(-1.3, Math.min(1.3, grab.s - d * 0.006)); });
  const drop = () => { if (grab && grab.far < 8) onTap(); grab = null; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  /* ---------- a new state of the race ---------- */
  let now = null, first = true, won = null, dead = false;
  function update(x) {
    const st = x.st, pos = st.pos || [0, 0, 0, 0]; if (x.len !== len) build(x.len);
    horses.forEach((o, h) => {
      o.goal = -pos[h] * STEP - (pos[h] > len ? 1.9 : 0); /* the winner right over the line */ if (first) o.z = o.goal;
      const by = Object.entries(x.bets).filter(e => e[1].h === h).length, html = `<b>${x.mine === h ? '★ ' : ''}${SIGN[h]}\uFE0E</b>${by ? `<span>× ${by}</span>` : ''}`; if (o.html !== html) { o.html = html; o.tag.innerHTML = html; }
      o.tag.className = `tag3${x.mine === h ? ' on' : ''}`; o.tag.style.color = h === 1 || h === 2 ? '#d63b2f' : '';
    });
    links.forEach((l, i) => { const c = st.links?.[i]; if (c == null) { l.up = false; return; } if (l.v !== c) { l.v = c; l.c.material[4] = faceMat(c); } l.up = true; });
    showCard(st.last?.c, st.last ? `${st.drawn.length}.${st.last.c}` : '');
    if (st.ph === 'over' && now?.st.ph !== 'over') won = { h: st.win, t: clock() + (first ? -2 : 0.5) }; if (st.ph !== 'over') won = null;
    if (st.ph === 'bet' && now && now.st.ph !== 'bet') { set = false; for (const o of horses) { o.z = o.goal; o.speed = 0; } } // back at the start for the next race
    now = x; first = false;
  }

  /* confetti for the winner */
  const bits = new T.InstancedMesh(new T.PlaneGeometry(0.12, 0.17), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 90), dummy = new T.Object3D(), rain = Array.from({ length: 90 }, () => [Math.random() * 7 - 3.5, Math.random() * 5, Math.random() * 7 - 3.5, Math.random() * 9]);
  bits.visible = false; bits.frustumCulled = false; for (let i = 0; i < 90; i++) bits.setColorAt(i, new T.Color(['#ffcf3f', '#d63b2f', '#29a3c2', '#2fa66a', '#c94f9b'][i % 5])); scene.add(bits);

  /* ---------- every picture ---------- */
  const eye = new T.Vector3(3, 5, 8), look = new T.Vector3(0, 1, -2), E = new T.Vector3(), L = new T.Vector3(); let raf = 0, prev = 0, tick = 0, slow = 0, level = 0, set = false;
  // Steps back until these horses, their riders and their names are in the free part of the screen.
  const inside = (x, y, z) => { P.set(x, y, z).project(cam); const u = (1 - P.y) / 2 * size.h; return P.z < 1 && Math.abs(P.x) < 0.98 && u > size.top + 4 && u < size.h - size.bottom - 4; };
  function fit(list) {
    const dir = E.clone().sub(L);
    for (let k = 1; k < 3; k += 0.06) {
      E.copy(L).addScaledVector(dir, k); cam.position.copy(E); cam.lookAt(L); cam.updateMatrixWorld();
      if (list.every(o => { const x = o.root.position.x; return inside(x, 3.25, o.z) && inside(x - 0.35, 0, o.z + 0.75) && inside(x + 0.35, 0, o.z + 0.75) && inside(x, 0, o.z - 0.9); })) return;
    }
  }
  function pace(ms) { if (tick < 20 || ms > 400) return; slow = slow * 0.95 + (ms > 52 ? 1 : 0) * 0.05; if (slow > 0.6 && level < 3) { level++; slow = 0; tick = 0; if (level === 1) r.setPixelRatio(1.4); if (level === 2) sun.castShadow = false; if (level === 3) r.setPixelRatio(1); r.setSize(size.w, size.h, false); } }
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (dead || !now || ms - prev < 24) return; pace(ms - prev); const dt = Math.min(0.1, (ms - prev) / 1000), t = clock(), soft = k => 1 - Math.exp(-dt * k); prev = ms; tick++;
    const party = won && t > won.t;
    horses.forEach((o, h) => {
      const gone = o.goal - o.z; o.z += gone * soft(3.2); if (Math.abs(gone) < 0.01) o.z = o.goal; o.speed += (Math.min(1, Math.abs(gone) * 1.4) - o.speed) * soft(8);
      const back = gone > 0.02, run = o.speed, p = o.p += dt * (9 + run * 6) * (back ? -0.5 : 1), hop = party && won.h === h && !calm; o.root.position.z = o.z;
      o.body.position.y = calm ? 0 : Math.abs(Math.sin(p)) * 0.16 * run + (hop ? Math.abs(Math.sin(t * 5)) * 0.2 : Math.sin(t * 1.6 + o.beat) * 0.012); o.body.rotation.x = calm ? 0 : Math.sin(p) * 0.07 * run + (hop ? 0.12 + Math.sin(t * 5) * 0.08 : 0);
      o.legs.forEach((g, i) => { g.rotation.x = Math.sin(p + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * 0.85 * run; }); o.neck.rotation.x = -0.62 - run * 0.22 + Math.sin(p + 1) * 0.1 * run + (run < 0.1 ? Math.sin(t * 0.9 + o.beat) * 0.05 : 0);
      o.tail.rotation.x = -run * 0.9; o.tail.rotation.z = calm ? 0 : Math.sin(t * 2.2 + o.beat) * 0.22; o.rider.position.y = 1.5 + (calm ? 0 : Math.abs(Math.sin(p + 0.7)) * 0.09 * run); o.rider.rotation.x = hop ? 0.35 : 0;
    });
    links.forEach(l => { l.turn += ((l.up ? 1 : 0) - l.turn) * soft(5); l.c.rotation.y = Math.PI * (1 - l.turn); l.c.position.y = Math.sin(Math.PI * l.turn) * 0.35; });
    const zs = horses.map(o => o.z), lead = Math.min(...zs), rear = Math.max(...zs), tall = size.w < size.h, spread = rear - lead;
    if (party) { const o = horses[won.h], a = (won.h > 1 ? -2.6 : 2.6) + (calm ? 0 : Math.sin(t * 0.4) * 0.5) + side; E.set(o.root.position.x + Math.sin(a) * 4.4, 2.3, o.z + Math.cos(a) * 4.4 - 0.3); L.set(o.root.position.x, 1.45, o.z - 0.2); fit([o]); }
    else { E.set((tall ? 2.1 : 1.7) + side * 6, (tall ? 4.9 : 3.7) + spread * (tall ? 0.3 : 0.16), rear + (tall ? 6.6 : 5.6) + spread * 0.12); L.set(side * 1.5, 0.7, (lead + rear) / 2 - 2.4); fit(horses); }
    const k = set ? soft(party ? 1.6 : 2.4) : 1; set = true; eye.lerp(E, k); look.lerp(L, k); cam.position.copy(eye); cam.lookAt(look); cam.updateMatrixWorld();
    if (!grab) side *= 1 - soft(0.35);
    sun.position.set(-7, 13, look.z + 6); sun.target.position.set(0, 0, look.z);
    if (drawn) { const q = ease(Math.min(1, (t - drawn.userData.t) / 0.6)), half = 4 * Math.tan(cam.fov * Math.PI / 360), w = half * cam.aspect, s = tall ? 0.42 : 0.62, top = half - 2 * half * (size.top + 12) / size.h - (size.bottom - size.top) / size.h * half; drawn.position.set(w - 0.62 * s - 0.12, top - 0.75 * s - (1 - q) * 2.5, -4); drawn.rotation.set(0, Math.PI * (1 - q), (1 - q) * 0.5); drawn.scale.setScalar(s); }
    if (drawn) drawn.visible = !party;
    bits.visible = !!party && !calm; if (bits.visible) { const o = horses[won.h]; rain.forEach(([x, y, z, q], i) => { const f = 5.2 - ((t - won.t) * 1.3 + y) % 5; dummy.position.set(o.root.position.x + x, f, o.z + z); dummy.rotation.set(q + t * 4, q + t * 3, q); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); }); bits.instanceMatrix.needsUpdate = true; }
    if (!calm) for (const c of crowd) c.position.y = Math.abs(Math.sin(t * (party ? 7 : 2.5))) * (party ? 0.22 : 0.05);
    r.render(scene, cam);
    for (const o of horses) put(o.tag, project(L.set(o.root.position.x, 2.95, o.z - 0.1)));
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
