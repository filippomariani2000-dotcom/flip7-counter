// The optional 3D table: only draws what app.js tells it, and holds no rules or secrets.
// A card whose face this phone may not see is never given one.
import * as T from './three-r180.js';
import { RANKS, SUITS } from './cards.js';

const SKIN = ['#ffd9b8', '#f2bd92', '#d99a6c', '#a86b42', '#6f432a'];
const HAIR = ['#2b1b12', '#6b3d1e', '#d8a13a', '#b5432a', '#9aa3ab', '#d65aa0'];
const SHIRT = ['#d63b2f', '#f28c28', '#ffcf3f', '#2fa66a', '#29a3c2', '#6b5bd6', '#c94f9b', '#f3f3ee'];
/** How many choices each part of a character has: skin, hair colour, shirt, headwear, face. */
export const PARTS = [SKIN.length, HAIR.length, SHIRT.length, 8, 6];
export function lookOf(p) {
  if (p.look?.length === PARTS.length) return p.look.map((v, i) => v % PARTS[i]);
  let h = 2166136261; const n = () => { h = Math.imul(h ^ (h >>> 13), 16777619) >>> 0; return h; };
  for (const c of p.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return PARTS.map(k => n() % k);
}

/* ---------- shapes shared by everybody ---------- */
const geo = {}, G = (k, f) => (geo[k] ||= f());
const mats = new Map(), mat = c => { if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c })); return mats.get(c); };
const part = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); return o; };
const ball = () => G('ball', () => new T.SphereGeometry(1, 24, 18));
const orb = (m, x, y, z, sx, sy = sx, sz = sx) => { const o = part(ball(), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const tube = (k, a, b, h) => G(k, () => new T.CylinderGeometry(a, b, h, 24));

function headwear(kind, hair) {
  const g = new T.Group(), cap = (m, sy = 0.46) => orb(m, 0, 0.12, -0.05, 0.44, sy, 0.44);
  if (kind === 0) g.add(cap(hair), orb(hair, 0, 0.2, 0.24, 0.3, 0.16, 0.16));                                   // short hair
  if (kind === 1) g.add(cap(hair), orb(hair, -0.33, -0.2, -0.1, 0.15, 0.36, 0.2), orb(hair, 0.33, -0.2, -0.1, 0.15, 0.36, 0.2)); // long hair
  if (kind === 2) g.add(cap(hair), orb(hair, 0, 0.62, -0.08, 0.2));                                             // bun
  if (kind === 3) g.add(part(tube('brim', 0.68, 0.68, 0.05), '#8a5a2b', 0, 0.24), part(tube('crown', 0.32, 0.4, 0.36), '#8a5a2b', 0, 0.43), part(tube('band', 0.405, 0.415, 0.08), '#2b1b12', 0, 0.3)); // cowboy
  if (kind === 4) { g.add(orb('#2d5bd1', 0, 0.16, -0.02, 0.45, 0.4, 0.45)); const v = part(tube('visor', 0.3, 0.3, 0.05), '#1d3f9a', 0, 0.2, 0.4); v.scale.z = 0.9; g.add(v); } // baseball cap
  if (kind === 5) { g.add(part(tube('gold', 0.36, 0.33, 0.16), '#ffc62b', 0, 0.38)); for (let i = 0; i < 6; i++) g.add(part(G('spike', () => new T.ConeGeometry(0.09, 0.22, 10)), '#ffc62b', Math.sin(i * Math.PI / 3) * 0.29, 0.54, Math.cos(i * Math.PI / 3) * 0.29)); } // crown
  if (kind === 6) g.add(orb('#d63b2f', 0, 0.16, -0.02, 0.46, 0.44, 0.46), orb('#ffffff', 0, 0.64, -0.02, 0.13), part(tube('cuff', 0.45, 0.45, 0.13), '#ffffff', 0, 0.16)); // woolly hat
  if (kind === 7) g.add(orb(hair, 0, 0.36, -0.02, 0.11, 0.3, 0.38));                                            // mohawk
  return g;
}
function person(look) {
  const [skin, hair, shirt, hat, extra] = [SKIN[look[0]], HAIR[look[1]], SHIRT[look[2]], look[3], look[4]];
  const root = new T.Group(), body = new T.Group(), head = new T.Group(), arms = [];
  body.add(part(G('torso', () => new T.CapsuleGeometry(0.42, 0.5, 6, 20)), shirt, 0, 0.55, 0));
  for (const side of [-1, 1]) {
    const arm = new T.Group(); arm.position.set(side * 0.43, 0.88, 0.05);
    arm.add(part(G('arm', () => new T.CapsuleGeometry(0.12, 0.38, 4, 12)), shirt, 0, -0.24, 0), orb(skin, 0, -0.54, 0, 0.14));
    arm.userData.side = side; arms.push(arm); body.add(arm);
  }
  head.position.set(0, 1.45, 0.04);
  head.add(orb(skin, 0, 0, 0, 0.42), orb(skin, 0, -0.04, 0.42, 0.07, 0.07, 0.07), orb(skin, -0.41, -0.02, 0, 0.09), orb(skin, 0.41, -0.02, 0, 0.09));
  const eyes = new T.Group();
  for (const x of [-0.15, 0.15]) eyes.add(orb('#ffffff', x, 0.07, 0.35, 0.095, 0.115, 0.06), orb('#1b1b1f', x, 0.06, 0.405, 0.045, 0.055, 0.03));
  const mouth = part(G('smile', () => new T.TorusGeometry(0.12, 0.022, 8, 16, Math.PI)), '#7a2b22', 0, -0.13, 0.385); mouth.rotation.z = Math.PI;
  head.add(eyes, mouth, headwear(hat, hair));
  if (extra === 1) { for (const x of [-0.16, 0.16]) head.add(part(G('rim', () => new T.TorusGeometry(0.13, 0.02, 8, 20)), '#1b1b1f', x, 0.07, 0.42)); head.add(part(G('bridge', () => new T.BoxGeometry(0.08, 0.02, 0.02)), '#1b1b1f', 0, 0.08, 0.44)); }
  if (extra === 2) head.add(orb(hair, -0.09, -0.1, 0.41, 0.11, 0.045, 0.05), orb(hair, 0.09, -0.1, 0.41, 0.11, 0.045, 0.05));
  if (extra === 3) head.add(orb(hair, 0, -0.28, 0.17, 0.31, 0.2, 0.24));
  if (extra === 4) head.add(part(G('shade', () => new T.BoxGeometry(0.56, 0.16, 0.06)), '#15151a', 0, 0.08, 0.41));
  if (extra === 5) for (const x of [-0.24, 0.24]) head.add(orb('#ff8f8f', x, -0.08, 0.33, 0.07, 0.045, 0.03));
  body.add(head); root.add(body);
  return { root, body, head, arms, eyes, mouth };
}

/* ---------- cards and chips ---------- */
const tex = new Map();
function paint(key, draw) {
  if (tex.has(key)) return tex.get(key);
  const c = document.createElement('canvas'); c.width = 160; c.height = 224;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 224); draw(x);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const m = new T.MeshBasicMaterial({ map: t }); tex.set(key, m); return m;
}
const backMat = () => paint('back', x => { x.fillStyle = '#d63b2f'; x.fillRect(10, 10, 140, 204); x.strokeStyle = '#f2958c'; x.lineWidth = 5; x.beginPath(); for (let i = -224; i < 384; i += 26) { x.moveTo(i, 10); x.lineTo(i + 204, 214); x.moveTo(i, 214); x.lineTo(i + 204, 10); } x.save(); x.beginPath(); x.rect(10, 10, 140, 204); x.clip(); x.beginPath(); for (let i = -224; i < 384; i += 26) { x.moveTo(i, 10); x.lineTo(i + 204, 214); x.moveTo(i, 214); x.lineTo(i + 204, 10); } x.stroke(); x.restore(); });
const blank = () => paint('blank', () => {});
const faceMat = c => (c == null ? blank() : paint(c, x => {
  x.fillStyle = [1, 2].includes(c & 3) ? '#d63b2f' : '#102a3a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 104px Nunito,system-ui,sans-serif'; x.fillText(RANKS[c >> 2], 80, 70, 146);
  x.font = '104px system-ui,sans-serif'; x.fillText(SUITS[c & 3] + '\uFE0E', 80, 166);
}));
const W = 0.62, H = 0.87;
function cardMesh() { const e = mat('#e9edf0'); return new T.Mesh(G('card', () => new T.BoxGeometry(W, 0.018, H)), [e, e, blank(), backMat(), e, e]); }
const VALUES = [[1000, '#e0a100'], [500, '#6b3fa0'], [100, '#1b1b1f'], [25, '#1e8a50'], [5, '#d63b2f'], [1, '#f3f3ee']];
/** The chips that make up an amount, biggest first, never more than `max`. */
export function breakdown(n, max = 9) {
  const out = []; VALUES.forEach(([v], i) => { while (n >= v && out.length < max) { out.push(i); n -= v; } });
  // Change big chips into smaller ones, so a good pot also looks like one.
  for (let i; out.length < max - 4 && (i = out.findIndex(k => k < 5)) >= 0;) { const k = out[i], times = VALUES[k][0] / VALUES[k + 1][0]; if (out.length - 1 + times > max) break; out.splice(i, 1, ...Array(times).fill(k + 1)); }
  return out.sort((a, b) => a - b).map(i => VALUES[i][1]);
}
function pile(amount, max = 9) {
  const g = new T.Group(), all = breakdown(amount, max), cols = Math.ceil(all.length / 5);
  all.forEach((c, i) => {
    const col = i % cols, y = Math.floor(i / cols), x = (col - (cols - 1) / 2) * 0.36;
    g.add(part(tube('chip', 0.165, 0.165, 0.055), c, x, 0.03 + y * 0.062), part(tube('dot', 0.09, 0.09, 0.058), c === '#f3f3ee' ? '#9fb3c0' : '#ffffff', x, 0.031 + y * 0.062));
  });
  return g;
}

/* ---------- the table ---------- */
const RX = 2.5, RZ = 3.2, TOP = 0; // the felt is at height 0
const ease = k => 1 - (1 - k) ** 3;
function light(scene) { scene.add(new T.HemisphereLight('#ffffff', '#8c93b8', 2.3)); const d = new T.DirectionalLight('#fff4dc', 1.7); d.position.set(3, 9, 5); scene.add(d); }
function renderer(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); return r;
}
export function create(box, { onLost }) {
  box.innerHTML = '<canvas></canvas><div class="tags"></div>';
  const canvas = box.firstChild, tags = box.lastChild, r = renderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.5, 60);
  light(scene);
  const oval = (rx, rz, h, y, c) => { const m = part(G('oval', () => new T.CylinderGeometry(1, 1, 1, 72)), c, 0, y, 0); m.scale.set(rx, h, rz); return m; };
  scene.add(oval(RX + 0.26, RZ + 0.26, 0.3, -0.17, '#6d3f1f'), oval(RX + 0.05, RZ + 0.05, 0.3, -0.158, '#8a5428'), oval(RX, RZ, 0.3, -0.15, '#17805a'));
  const line = new T.Mesh(new T.RingGeometry(0.985, 1, 72), new T.MeshBasicMaterial({ color: '#5fb894' })); line.rotation.x = -Math.PI / 2; line.position.y = 0.006; line.scale.set(RX * 0.8, RZ * 0.8, 1); scene.add(line);
  const spot = new T.Mesh(new T.RingGeometry(0.42, 0.56, 40), new T.MeshBasicMaterial({ color: '#ffcf3f' })); spot.rotation.x = -Math.PI / 2; spot.visible = false; scene.add(spot);
  const dealer = part(tube('dealer', 0.2, 0.2, 0.05), '#ffffff'); dealer.visible = false; scene.add(dealer);
  const d = document.createElement('canvas'); d.width = d.height = 96; const x = d.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 96); x.fillStyle = '#102a3a'; x.font = '900 70px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('D', 48, 52);
  const dt = new T.CanvasTexture(d); dt.colorSpace = T.SRGBColorSpace; const face = new T.Mesh(new T.CircleGeometry(0.185, 28), new T.MeshBasicMaterial({ map: dt })); face.rotation.x = -Math.PI / 2; face.position.y = 0.03; dealer.add(face);

  const people = new Map(), cards = new Map(), bets = new Map(), moving = []; let pot = null, potN = 0, now = null, wonKey = null, dead = false, view = 1;
  const clock = () => performance.now() / 1000;
  const angle = (i, n) => (n === 1 ? Math.PI : Math.PI * (1 + Math.min(0.7, 0.16 * n) * (2 * i / (n - 1) - 1))); // 0 is my own place at the front
  const at = (a, k, y = 0) => new T.Vector3(-Math.sin(a) * RX * k, y, Math.cos(a) * RZ * k);
  const potAt = new T.Vector3(0, 0, -1.25);

  function tagFor(id) { const e = document.createElement('div'); e.className = 'tag3'; tags.append(e); return e; }
  const last = new WeakMap(), text = (e, html) => { if (last.get(e) !== html) { last.set(e, html); e.innerHTML = html; } };
  const P = new T.Vector3();
  function place(e, v, dy = 0) { P.copy(v).project(cam); const w = box.clientWidth, h = box.clientHeight, half = e.offsetWidth / 2 + 3; const x = Math.max(half, Math.min(w - half, (P.x + 1) / 2 * w)), y = (1 - P.y) / 2 * h + dy; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }

  function resize() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h;
    // Wide enough for the side players on a narrow phone, tall enough for the ones at the back.
    const need = Math.max(2 * Math.atan(3.72 / 9.4 / cam.aspect), 0.76); cam.fov = Math.min(80, need * 180 / Math.PI);
    cam.position.set(0, 7.9, 7.1); cam.lookAt(0, 0.3, 0.12); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); view++;
  }
  const ro = new ResizeObserver(resize); ro.observe(box); resize();

  /* A card or pile glides to its place instead of jumping there. */
  function glide(o, pos, rx, ry, size, wait = 0, time = 0.5) {
    const u = o.userData, k = [pos.x, pos.y, pos.z, rx, ry, size].map(v => v.toFixed(3)).join();
    if (u.k === k) return; u.k = k;
    u.a = { p: o.position.clone(), rx: o.rotation.x, ry: o.rotation.y, s: o.scale.x }; u.b = { p: pos.clone(), rx, ry, s: size }; u.t = clock() + wait; u.d = time;
  }
  function step(o, t) {
    const u = o.userData; if (!u.b) return;
    const k = Math.max(0, Math.min(1, (t - u.t) / u.d)), e = ease(k);
    o.position.lerpVectors(u.a.p, u.b.p, e); o.position.y += Math.sin(Math.PI * k) * 0.45; // lifts off, so nothing cuts through anything
    o.rotation.set(u.a.rx + (u.b.rx - u.a.rx) * e, u.a.ry + (u.b.ry - u.a.ry) * e, 0); o.scale.setScalar(u.a.s + (u.b.s - u.a.s) * e);
    if (k === 1) { u.b = null; if (u.gone) scene.remove(o); }
  }
  function fly(amount, from, to, wait = 0) { if (amount <= 0) return; const g = pile(amount); g.position.copy(from); scene.add(g); moving.push(g); g.userData.gone = true; glide(g, to, 0, 0, 1, wait, 0.65); }
  function card(key, from) { let c = cards.get(key); if (!c) { c = cardMesh(); c.position.copy(from); c.rotation.x = Math.PI; c.scale.setScalar(0.8); scene.add(c); cards.set(key, c); c.userData.fresh = true; } c.userData.used = true; return c; }

  function update(s) {
    const t = clock(), others = s.seats.filter(p => p.id !== s.me), mine = s.seats.find(p => p.id === s.me), n = others.length;
    // Everyone sits in table order, going left from me.
    const i0 = s.seats.findIndex(p => p.id === s.me), order = i0 < 0 ? others : [...s.seats.slice(i0 + 1), ...s.seats.slice(0, i0)], size = n > 13 ? 0.62 : n > 9 ? 0.74 : n > 6 ? 0.88 : 1;
    const newHand = now && s.hand !== now.hand; const old = now; now = s;
    const spots = new Map(order.map((p, i) => [p.id, angle(i, n)])); if (mine) spots.set(s.me, 0);
    for (const p of order) {
      const a = spots.get(p.id), look = lookOf(p).join();
      let o = people.get(p.id);
      if (o && o.look !== look) { scene.remove(o.root); o.tag.remove(); people.delete(p.id); o = null; }
      if (!o) { o = { ...person(lookOf(p)), look, tag: tagFor(p.id), born: t, beat: Math.random() * 6 }; scene.add(o.root); people.set(p.id, o); }
      const v = at(a, 1.27 + (n > 9 ? 0.03 : 0), -0.62); o.root.position.copy(v); o.root.rotation.y = Math.atan2(-v.x, -v.z); o.size = size;
      const was = old?.seats.find(q => q.id === p.id);
      if (was && !was.folded && p.folded && !newHand) o.fold = t;
      if (was && !was.allin && p.allin) o.cheer = t;
      if (was && !newHand && p.bet > was.bet) o.push = t;
      o.p = p;
      text(o.tag, `<b>${p.html}</b><span>${p.chips}${p.badge ? ` <i>${p.badge}</i>` : ''}</span>${p.state ? `<em>${p.state}</em>` : ''}`);
      o.tag.className = `tag3${p.turn ? ' on' : ''}${p.folded || p.away ? ' dim' : ''}${n > 9 ? ' tiny' : ''}`;
    }
    for (const [id, o] of people) if (!spots.has(id)) { scene.remove(o.root); o.tag.remove(); people.delete(id); }
    // cards
    if (newHand) { for (const c of cards.values()) scene.remove(c); cards.clear(); }
    for (const c of cards.values()) c.userData.used = false;
    const deck = potAt.clone().setY(0.3); let k = 0; const fresh = s.live && (!old || newHand);
    for (const round of [0, 1]) for (const p of [...order, ...(mine ? [mine] : [])]) {
      if (!p.cards) continue; // [null, null] face down, or two real cards
      const c = card(`${p.id}.${round}`, deck), a = spots.get(p.id), me = p.id === s.me, wait = c.userData.fresh && fresh ? 0.07 * k++ : 0; c.userData.fresh = false;
      const open = p.cards[round] != null; c.material[2] = faceMat(p.cards[round]);
      if (p.folded && !me) { glide(c, new T.Vector3(1.0 + round * 0.1, 0.02 + k * 0.002 + round * 0.02, -1.35), Math.PI, 0.5 + round, 0.7); k++; continue; }
      if (me) { glide(c, new T.Vector3((round - 0.5) * (p.folded ? 0.8 : 1.12), p.folded ? 0.03 : 0.54, RZ * 0.7), open ? (p.folded ? 0 : 0.72) : Math.PI + (p.folded ? 0 : 0.72), 0, p.folded ? 1 : 1.62, wait); continue; }
      const big = n > 10 ? 0.46 : n > 4 ? 0.62 : 0.95, d = open ? (n > 4 ? 0.9 : 0.8) : 0.86, side = (round - 0.5) * (open ? big * 0.64 : 0.34), v = at(a, d, 0.02 + round * 0.024), ry = open ? 0 : Math.atan2(-v.x, -v.z);
      if (open) v.x += side; else { v.x += Math.cos(ry) * side; v.z -= Math.sin(ry) * side; }
      glide(c, v, open ? 0 : Math.PI, ry, open ? big : 0.72 * Math.min(1, size + 0.1), wait);
    }
    (s.board || []).forEach((v, i) => { const had = cards.has('b' + i), c = card('b' + i, deck); c.material[2] = faceMat(v); glide(c, new T.Vector3((i - 2) * 0.74, 0.03, -0.1), 0, 0, 1.13, had ? 0 : 0.14 * (i < 3 ? i : 0)); });
    for (const [key, c] of cards) if (!c.userData.used) { scene.remove(c); cards.delete(key); }
    // chips
    const collected = [...bets].filter(([id, b]) => b.n && !(s.seats.find(p => p.id === id)?.bet));
    if (!newHand) for (const [id, b] of collected) if (spots.has(id)) fly(b.n, b.g.position, potAt);
    for (const [id, b] of bets) if (!s.seats.find(p => p.id === id)?.bet) { scene.remove(b.g); b.tag.remove(); bets.delete(id); }
    for (const p of s.seats) if (p.bet) {
      let b = bets.get(p.id); if (b?.n === p.bet) continue;
      const v = spots.get(p.id) === 0 ? new T.Vector3(1.55, 0, RZ * 0.45) : at(spots.get(p.id), 0.58);
      if (b) scene.remove(b.g); const g = pile(p.bet, 8); g.position.copy(b ? v : at(spots.get(p.id), 0.9)); scene.add(g); glide(g, v, 0, 0, 1, 0, 0.4);
      bets.set(p.id, { g, n: p.bet, v, tag: b?.tag || Object.assign(tagFor(), { className: 'bet3' }) }); text(bets.get(p.id).tag, String(p.bet));
    }
    const rest = s.pot - s.seats.reduce((x, p) => x + p.bet, 0);
    if (rest !== potN) { if (pot) scene.remove(pot); pot = rest > 0 ? pile(rest, 15) : null; if (pot) { pot.position.copy(potAt); scene.add(pot); } potN = rest; }
    if (s.won && s.won.key !== wonKey) {
      if (wonKey !== null) for (const [id, v] of Object.entries(s.won.by)) if (v && spots.has(id)) { fly(v, potAt, at(spots.get(id), 0.9), 0.15); const o = people.get(id); if (o) o.win = t; burst(spots.get(id) === 0 ? new T.Vector3(0, 0.6, RZ * 0.5) : at(spots.get(id), 1.1, 1.3)); }
      wonKey = s.won.key;
    } else if (!s.won && wonKey === null) wonKey = '';
    const b = s.seats.find(p => p.button); dealer.visible = !!b && spots.has(b.id);
    if (dealer.visible) { const a = spots.get(b.id), v = a === 0 ? new T.Vector3(-1.45, 0.03, RZ * 0.68) : at(a + (n > 4 ? 0.7 * Math.PI / (n - 1) : 0.36), n > 4 ? 0.7 : 0.86, 0.03); dealer.position.copy(v); }
    const turn = others.find(p => p.turn); spot.visible = !!turn; if (turn) { spot.position.copy(at(spots.get(turn.id), 0.86, 0.008)); }
    view++;
  }

  /* confetti */
  const bits = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.13), new T.MeshBasicMaterial({ side: 2 }), 60), dummy = new T.Object3D(); let party = null;
  bits.frustumCulled = false; bits.visible = false; scene.add(bits); const COL = ['#ffcf3f', '#d63b2f', '#29a3c2', '#2fa66a', '#c94f9b'].map(c => new T.Color(c));
  for (let i = 0; i < 60; i++) bits.setColorAt(i, COL[i % 5]);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function burst(v) { if (calm) return; party = { t: clock(), v, d: Array.from({ length: 60 }, () => [Math.random() * 2 - 1, 1.6 + Math.random() * 1.9, Math.random() * 2 - 1, Math.random() * 9]) }; bits.visible = true; }

  const HEAD = new T.Vector3(); let raf = 0, prev = 0, seenView = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (dead || ms - prev < 24) return; prev = ms; // about 30 pictures a second saves battery
    const t = clock(), since = x => (x == null ? 99 : t - x);
    for (const o of people.values()) {
      const p = o.p, b = calm ? 0 : Math.sin(t * 1.7 + o.beat), win = since(o.win), cheer = since(o.cheer), push = since(o.push), joy = win < 2.6 ? 1 : cheer < 1.6 ? 0.8 : 0, sad = p.folded || p.away ? Math.min(1, since(o.fold) * 2) : 0;
      const pop = Math.min(1, since(o.born) * 2.5); o.root.scale.setScalar(o.size * (0.3 + 0.7 * ease(pop)));
      o.body.position.y = joy && !calm ? Math.abs(Math.sin(t * 8)) * 0.28 * joy : b * 0.012;
      o.body.rotation.x = p.turn ? 0.16 : sad * 0.1; o.body.rotation.z = joy && !calm ? Math.sin(t * 8) * 0.1 : 0;
      o.head.rotation.x = sad * 0.5 + (p.turn ? 0.08 : 0); o.head.rotation.z = p.turn && !calm ? Math.sin(t * 2.4) * 0.12 : b * 0.03; o.head.position.y = 1.45 - sad * 0.1;
      o.mouth.rotation.z = sad > 0.5 && !joy ? 0 : Math.PI; o.mouth.position.y = sad > 0.5 && !joy ? -0.2 : -0.13;
      o.eyes.scale.y = (t * 0.31 + o.beat) % 1 < 0.035 ? 0.12 : 1;
      const reach = push < 0.5 ? Math.sin(push * 2 * Math.PI) * 0.7 : 0;
      for (const arm of o.arms) { const s = arm.userData.side; arm.rotation.z = joy ? s * (2.6 + (calm ? 0 : Math.sin(t * 10) * 0.25)) : s * 0.14; arm.rotation.x = joy ? 0 : -0.75 - (s > 0 ? reach : 0) + sad * 0.55; }
    }
    for (const c of cards.values()) step(c, t);
    for (const b of bets.values()) step(b.g, t);
    for (let i = moving.length - 1; i >= 0; i--) { step(moving[i], t); if (!moving[i].parent) moving.splice(i, 1); }
    if (spot.visible) spot.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 4) * 0.07);
    if (party) {
      const e = t - party.t; if (e > 2.4) { party = null; bits.visible = false; } else {
        party.d.forEach(([x, y, z, q], i) => { dummy.position.set(party.v.x + x * e * 1.3, Math.max(0.05, party.v.y + y * e - 2 * e * e), party.v.z + z * e * 1.3); dummy.rotation.set(q + e * 5, q + e * 4, q); dummy.scale.setScalar(e > 2 ? (2.4 - e) / 0.4 : 1); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); }); bits.instanceMatrix.needsUpdate = true;
      }
    }
    if (seenView !== view) { // names only move when the table changes
      seenView = view;
      for (const o of people.values()) { HEAD.copy(o.root.position); HEAD.y += 2.12 * o.size; place(o.tag, HEAD, -13); }
      for (const b of bets.values()) { HEAD.copy(b.v); HEAD.y = 0.1; place(b.tag, HEAD, 17); }
      apart();
    }
    r.render(scene, cam);
  }
  // Names that would cover each other move apart.
  function apart() {
    const l = [...people.values()].map(o => { const m = /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(o.tag.style.transform); return { e: o.tag, x: +m[1], y: +m[2], w: o.tag.offsetWidth, h: o.tag.offsetHeight }; }).sort((a, b) => b.y - a.y);
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (Math.abs(l[i].x - l[j].x) < (l[i].w + l[j].w) / 2 && Math.abs(l[i].y - l[j].y) < (l[i].h + l[j].h) / 2) l[i].y = l[j].y - (l[i].h + l[j].h) / 2 - 1;
    for (const o of l) o.e.style.transform = `translate(${o.x}px,${Math.max(o.h / 2 + 2, o.y).toFixed(1)}px) translate(-50%,-50%)`;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) onLost(); });
  raf = requestAnimationFrame(frame);
  return {
    update,
    emoji(id, e) {
      const o = people.get(id), el = document.createElement('div'); el.className = 'emo3'; el.innerHTML = '<span></span>'; el.firstChild.textContent = e; tags.append(el);
      place(el, o ? HEAD.copy(o.root.position).setY(o.root.position.y + 1.7 * o.size) : new T.Vector3(0, 0.5, RZ * 0.6)); setTimeout(() => el.remove(), 2600);
    },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); r.forceContextLoss(); box.innerHTML = ''; clearShared(); },
  };
}
// Shapes and pictures belong to one drawing surface; start clean when it closes.
function clearShared() { for (const k in geo) { geo[k].dispose(); delete geo[k]; } for (const m of mats.values()) m.dispose(); mats.clear(); for (const m of tex.values()) { m.map.dispose(); m.dispose(); } tex.clear(); }

/** A turning portrait for the character picker. */
export function portrait(canvas, look) {
  const r = renderer(canvas), scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 20); light(scene); cam.position.set(0, 1.35, 4.6); cam.lookAt(0, 0.98, 0); r.setSize(200, 200, false);
  let o = null, raf = 0; const set = l => { if (o) scene.remove(o.root); o = person(l); for (const a of o.arms) a.rotation.z = a.userData.side * 0.14; scene.add(o.root); }; set(look);
  const run = t => { raf = requestAnimationFrame(run); o.root.rotation.y = Math.sin(t / 900) * 0.55; r.render(scene, cam); }; raf = requestAnimationFrame(run);
  return { set, dispose() { cancelAnimationFrame(raf); r.dispose(); r.forceContextLoss(); } };
}
