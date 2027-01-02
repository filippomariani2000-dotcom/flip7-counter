// The optional 3D room, shared by the card games: you sit at the table and look around.
// It only draws what a game tells it. A card whose face this phone may not see is never given one.
import { box as tagBox, covers, shared, place as freePlace } from './clear.js';
import * as T from './three-r180.js';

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
const orb = (m, x, y, z, sx, sy = sx, sz = sx) => { const o = part(ball(), m, x, y, z); o.scale.set(sx, sy, sz); o.castShadow = Math.max(sx, sy) > 0.25; return o; };
const cast = o => { o.castShadow = true; return o; };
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
  body.add(cast(part(G('torso', () => new T.CapsuleGeometry(0.42, 0.5, 6, 20)), shirt, 0, 0.55, 0)), part(G('collar', () => new T.TorusGeometry(0.2, 0.06, 8, 20)), '#ffffff', 0, 1.06, 0.03));
  body.children[1].rotation.x = 1.4;
  for (const side of [-1, 1]) {
    const arm = new T.Group(); arm.position.set(side * 0.43, 0.88, 0.05);
    arm.add(cast(part(G('arm', () => new T.CapsuleGeometry(0.12, 0.38, 4, 12)), shirt, 0, -0.24, 0)), orb(skin, 0, -0.56, 0, 0.13), orb(skin, -side * 0.1, -0.54, 0.05, 0.05, 0.08, 0.05));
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
  if (extra === 4) { const b = part(G('band2', () => new T.TorusGeometry(0.425, 0.014, 6, 40)), '#15151a', 0, 0.12, 0); b.rotation.set(1.45, 0.16, 0); head.add(b, orb('#15151a', 0.16, 0.07, 0.385, 0.115, 0.12, 0.05)); } // eye patch: sunglasses belong to the chip leader
  if (extra === 5) for (const x of [-0.24, 0.24]) head.add(orb('#ff8f8f', x, -0.08, 0.33, 0.07, 0.045, 0.03));
  // For the player with the most chips, and for the one who has lost the most.
  const cool = new T.Group(), sweat = new T.Group(), black = '#101014'; head.add(cool, sweat); cool.visible = sweat.visible = false;
  for (const x of [-0.17, 0.17]) { const l = orb(black, x, 0.07, 0.4, 0.15, 0.115, 0.07); cool.add(l, orb('#6f86b8', x - 0.05, 0.11, 0.46, 0.035, 0.02, 0.015)); }
  cool.add(part(G('bar', () => new T.BoxGeometry(0.62, 0.035, 0.04)), black, 0, 0.14, 0.42)); for (const x of [-0.37, 0.37]) { const t = part(G('temple', () => new T.BoxGeometry(0.03, 0.035, 0.46)), black, x, 0.13, 0.2); cool.add(t); }
  for (const [x, z] of [[-0.3, 0.33], [0.32, 0.31], [0.05, 0.44]]) { const d = new T.Group(); d.add(orb('#7fd0ff', 0, 0, 0, 0.045, 0.05, 0.04), part(G('drop', () => new T.ConeGeometry(0.036, 0.09, 10)), '#7fd0ff', 0, 0.06, 0)); d.position.set(x, 0.2, z); sweat.add(d); }
  // Knocked out: crosses for eyes, the tongue out, and stars that circle above.
  const ko = new T.Group(), stars = new T.Group(); ko.visible = stars.visible = false; head.add(ko); root.add(stars);
  for (const x of [-0.16, 0.16]) for (const s of [-1, 1]) { const b = part(G('cross', () => new T.BoxGeometry(0.25, 0.055, 0.03)), '#1b1b1f', x, 0.07, 0.42); b.rotation.z = s * Math.PI / 4; ko.add(b); }
  ko.add(orb('#7a2b22', 0, -0.17, 0.37, 0.13, 0.08, 0.05), orb('#ff6f7d', 0.05, -0.25, 0.4, 0.065, 0.11, 0.04), orb('#ff9a9a', 0.2, 0.3, 0.27, 0.1, 0.09, 0.08)); // and a bump on the head
  // Annoyed: eyebrows that meet in the middle.
  const brows = new T.Group(); brows.visible = false; head.add(brows);
  for (const s of [-1, 1]) { const b = part(G('brow3', () => new T.BoxGeometry(0.23, 0.06, 0.05)), '#1b1b1f', s * 0.15, 0.185, 0.43); b.rotation.z = s * 0.45; brows.add(b); }
  for (let i = 0; i < 4; i++) stars.add(part(G('star', () => new T.PlaneGeometry(0.26, 0.26)), picture('star', () => board_(96, 96, x => { x.fillStyle = '#ffcf3f'; x.strokeStyle = '#8a5a00'; x.lineWidth = 5; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 18 : 42, a = k * Math.PI / 5 - Math.PI / 2; x.lineTo(48 + Math.cos(a) * r, 50 + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }), m => new T.MeshBasicMaterial({ map: m, transparent: true, side: T.DoubleSide, toneMapped: false }))));
  body.add(head); root.add(body);
  return { root, body, head, arms, eyes, mouth, cool, sweat, ko, stars, brows, down: 0 };
}

/** The same characters for a scene of a game's own. */
export { person };

/* ---------- cards and chips ---------- */
const tex = new Map();
function picture(key, canvas, make = m => new T.MeshBasicMaterial({ map: m, toneMapped: false })) {
  if (tex.has(key)) return tex.get(key);
  const t = new T.CanvasTexture(canvas()); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const m = make(t); tex.set(key, m); return m;
}
const board_ = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const VALUES = [[1000, '#e0a100'], [500, '#6b3fa0'], [100, '#1b1b1f'], [25, '#1e8a50'], [5, '#d63b2f'], [1, '#e9e6dc']];
/** The chips that make up an amount, biggest first, never more than `max`. */
export function breakdown(n, max = 9) {
  const out = []; VALUES.forEach(([v], i) => { while (n >= v && out.length < max) { out.push(i); n -= v; } });
  // Change big chips into smaller ones, so a good pot also looks like one.
  for (let i; out.length < max - 4 && (i = out.findIndex(k => k < 5)) >= 0;) { const k = out[i], times = VALUES[k][0] / VALUES[k + 1][0]; if (out.length - 1 + times > max) break; out.splice(i, 1, ...Array(times).fill(k + 1)); }
  return out.sort((a, b) => a - b).map(i => VALUES[i][1]);
}
/** A word on somebody's forehead, for the guessing game. */
function browCard(words) {
  const m = picture('brow' + words, () => board_(512, 256, (x, w, h) => {
    x.fillStyle = '#ffcf3f'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(14, 14, w - 28, h - 28); x.fillStyle = '#102a3a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const parts = words.split(' '), half = Math.ceil(parts.length / 2), lines = words.length > 11 && parts.length > 1 ? [parts.slice(0, half).join(' '), parts.slice(half).join(' ')] : [words];
    let size = lines.length > 1 ? 104 : 140; do { x.font = `900 ${size}px Nunito,system-ui,sans-serif`; size -= 4; } while (size > 24 && lines.some(l => x.measureText(l).width > w - 56));
    lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (size + 10)));
  }));
  const o = part(G('brow', () => new T.PlaneGeometry(1.5, 0.75)), m, 0, 0.5, 0.62); o.rotation.x = -0.1; return o;
}
const CHIP = 0.056, light_ = c => c === '#e9e6dc';
// A column of chips of one colour is a single shape with a striped picture around it.
const column = n => G('col' + n, () => { const g = new T.CylinderGeometry(0.155, 0.155, CHIP * n, 26), uv = g.attributes.uv; for (let i = 0; i < 54; i++) uv.setY(i, uv.getY(i) * n); return g; });
function chipMats(c) {
  const mark = light_(c) ? '#7b8f9d' : '#f7f4ea';
  const side = picture('side' + c, () => board_(256, 32, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = mark; for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 4, 0, 12, h); x.fillStyle = 'rgb(0 0 0/.45)'; x.fillRect(0, 0, w, 4); }), t => { t.wrapS = t.wrapT = T.RepeatWrapping; return new T.MeshLambertMaterial({ map: t }); });
  const top = picture('top' + c, () => board_(128, 128, x => { x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.translate(64, 64); x.fillStyle = mark; for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.fillRect(44, -8, 20, 16); } x.beginPath(); x.arc(0, 0, 36, 0, 7); x.lineWidth = 5; x.strokeStyle = mark; x.stroke(); }), t => new T.MeshLambertMaterial({ map: t }));
  return [side, top, top];
}
// With `one` colour every chip is worth one, so the pile shows exactly that many, in columns of ten.
function pile(amount, max = 9, one = null) {
  const g = new T.Group(), all = one ? Array(Math.min(amount, 80)).fill(one) : breakdown(amount, max), tall = one ? 10 : 6, cols = [];
  for (const c of all) { const l = cols.at(-1); if (l && l.c === c && l.n < tall) l.n++; else cols.push({ c, n: 1 }); }
  cols.forEach(({ c, n }, i) => { // two rows, so a big pile stays together
    const m = new T.Mesh(column(n), chipMats(c)), rows = cols.length > 3 ? 2 : 1, per = Math.ceil(cols.length / rows), row = Math.floor(i / per), here = Math.min(per, cols.length - row * per);
    m.position.set((i % per - (here - 1) / 2) * 0.33, CHIP * n / 2 + 0.005, row * -0.3); m.rotation.y = i; m.castShadow = true; g.add(m);
  });
  return g;
}

/* ---------- the room ---------- */
const LOOKS = {
  poker: { felt: '#17704f', edge: '#4fb58c', wall: '#2a3f78', low: '#5b3720', floor: '#6e4527', rug: '#7c2230' },
  flip: { felt: '#5a3a94', edge: '#ffc62b', wall: '#c98a1f', low: '#4a2a1a', floor: '#6e4527', rug: '#27163f' },
  bus: { felt: '#a8481b', edge: '#f3b48a', wall: '#8c4a2f', low: '#4a2a1a', floor: '#6e4527', rug: '#7a2f12' },
  impostor: { felt: '#8f2430', edge: '#e79aa1', wall: '#3b3f4d', low: '#2a2027', floor: '#54382a', rug: '#4d1119' },
  werewolf: { felt: '#4a2a78', edge: '#a98bd8', wall: '#2f2a4a', low: '#2b1f33', floor: '#4a3426', rug: '#2b1650' },
  forehead: { felt: '#0f7482', edge: '#8fd6df', wall: '#d9b26a', low: '#6b4a2a', floor: '#8a5a36', rug: '#074e58' },
  scopa: { felt: '#8a6200', edge: '#f1cf7a', wall: '#4f6f5a', low: '#5b3720', floor: '#8a5a36', rug: '#6b2d1f' },
  briscola: { felt: '#48700f', edge: '#c3dc8f', wall: '#c9a25c', low: '#5b3720', floor: '#7a4c2c', rug: '#8a3b22' },
  tressette: { felt: '#1b4fc0', edge: '#a9c3ff', wall: '#c9a25c', low: '#4a2a1a', floor: '#7a4c2c', rug: '#0e2b70' },
  maraffone: { felt: '#9a4e2a', edge: '#f0c09a', wall: '#55714f', low: '#5b3720', floor: '#8a5a36', rug: '#5f2a14' },
  bestia: { felt: '#8a3a14', edge: '#f2bd8c', wall: '#c9a25c', low: '#4a2a1a', floor: '#7a4c2c', rug: '#4f1d0a' },
  scala: { felt: '#465468', edge: '#b4c0d0', wall: '#7a3f3a', low: '#3a2620', floor: '#6e4527', rug: '#232c39' },
  ruba: { felt: '#b23f60', edge: '#f3b3c4', wall: '#3f6c78', low: '#4a2a1a', floor: '#8a5a36', rug: '#6a1f37' },
  dice: { felt: '#34343b', edge: '#c9a24a', wall: '#6a4a2a', low: '#2f1e14', floor: '#54382a', rug: '#7a1f1f' },
  memory: { felt: '#0a74ae', edge: '#a5dcf7', wall: '#e0b65f', low: '#6b4a2a', floor: '#8a5a36', rug: '#b5542a' },
  dama: { felt: '#6d1a2d', edge: '#e6a9b4', wall: '#c9a25c', low: '#4a2a1a', floor: '#7a4c2c', rug: '#3b0a16' },
  reversi: { felt: '#1b6b38', edge: '#a6dcb4', wall: '#d8b98a', low: '#5b3720', floor: '#8a5a36', rug: '#7a3a1f' },
  code: { felt: '#8a2496', edge: '#edb4f3', wall: '#4d5a78', low: '#2b2238', floor: '#5e3f2e', rug: '#4a1052' },
  gin: { felt: '#7d5070', edge: '#e3bcd6', wall: '#4f7480', low: '#3f2a30', floor: '#7a4c2c', rug: '#46263c' },
  sette: { felt: '#a33a1c', edge: '#f0b46c', wall: '#d8a45e', low: '#6b3a1e', floor: '#8a5a36', rug: '#2f5d47' },
};
function decorate(scene, look, signs) {
  const wood = picture('floor' + look.floor, () => board_(256, 256, (x, w) => { x.fillStyle = look.floor; x.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) { x.fillStyle = `rgb(${i % 2 ? '255 230 190' : '30 10 0'}/${0.05 + (i * 7 % 5) * 0.018})`; x.fillRect(i * 32, 0, 32, w); x.fillStyle = 'rgb(20 8 0/.55)'; x.fillRect(i * 32, 0, 2, w); x.fillRect(i * 32, (i * 97) % w, 32, 2); } }), t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); return new T.MeshLambertMaterial({ map: t }); });
  const flat = (w, h, m, x, y, z, ry = 0, rx = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); scene.add(o); return o; };
  const box = (w, h, d, c, x, y, z, ry = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
  const FL = -2.1, R = 9, HI = 6;
  flat(2 * R, 2 * R, wood, 0, FL, 0, 0, -Math.PI / 2).receiveShadow = true;
  const rug = new T.Mesh(new T.CircleGeometry(1, 48), mat(look.rug)); rug.rotation.x = -Math.PI / 2; rug.scale.set(6.4, 6, 1); rug.position.y = FL + 0.02; rug.receiveShadow = true; scene.add(rug);
  for (const [x, z, ry] of [[0, -R, 0], [-R, 0, Math.PI / 2], [R, 0, -Math.PI / 2], [0, R, Math.PI]]) {
    flat(2 * R, HI - FL, look.wall, x, (HI + FL) / 2, z, ry);
    const n = new T.Vector3(Math.sin(ry), 0, Math.cos(ry));
    box(2 * R, 2.1, 0.12, look.low, x + n.x * 0.06, FL + 1.05, z + n.z * 0.06, ry); box(2 * R, 0.14, 0.24, '#3a2112', x + n.x * 0.12, FL + 2.15, z + n.z * 0.12, ry);
    for (let i = -4; i <= 4; i++) box(0.09, 1.9, 0.05, '#3a2112', x + n.x * 0.14 + (n.z ? i * 2 : 0), FL + 1.05, z + n.z * 0.14 + (n.x ? i * 2 : 0), ry);
  }
  // Pictures with the signs of the game, a night window and a shelf with bottles.
  const frame = (x, y, z, ry, w, h, m) => { const n = new T.Vector3(Math.sin(ry), 0, Math.cos(ry)); box(w + 0.24, h + 0.24, 0.1, '#c98f2f', x + n.x * 0.05, y, z + n.z * 0.05, ry); flat(w, h, m, x + n.x * 0.11, y, z + n.z * 0.11, ry); };
  const art = signs.map((f, i) => picture('art' + i, () => board_(160, 200, (x, w, h) => { x.fillStyle = '#f3ead6'; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h / 2); f(x); x.restore(); }), t => new T.MeshLambertMaterial({ map: t })));
  frame(-4.7, 2.5, -R, 0, 1.5, 1.9, art[0]); frame(4.7, 2.5, -R, 0, 1.5, 1.9, art[1]); frame(-R, 2.5, -3.4, Math.PI / 2, 1.5, 1.9, art[2]); frame(R, 2.5, -3.4, -Math.PI / 2, 1.5, 1.9, art[3]);
  const sky = picture('sky', () => board_(256, 192, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1538'); g.addColorStop(1, '#3a4f8f'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 46; i++) x.fillRect((i * 73) % w, (i * 41) % 130, 1 + i % 2, 1 + i % 2); x.fillStyle = '#fdf3c8'; x.beginPath(); x.arc(196, 44, 17, 0, 7); x.fill(); x.fillStyle = '#0a1024'; for (let i = 0; i < 9; i++) x.fillRect(i * 30, h - 26 - (i * 37) % 38, 27, 80); x.fillStyle = '#ffd36b'; for (let i = 0; i < 22; i++) x.fillRect(5 + i * 12, h - 20 - (i * 5) % 16, 3, 4); }));
  frame(0, 2.75, -R, 0, 3, 2.3, sky); box(0.09, 2.3, 0.08, '#c98f2f', 0, 2.75, -R + 0.15); box(3, 0.09, 0.08, '#c98f2f', 0, 2.75, -R + 0.15);
  for (const side of [-1, 1]) {
    const x = side * (R - 0.35); box(0.6, 0.12, 3.6, '#3a2112', x, 1.3, 1); box(0.6, 0.12, 3.6, '#3a2112', x, 2.7, 1);
    for (let i = 0; i < 14; i++) { const c = ['#2f7d4f', '#8a2f22', '#d9a441', '#3b5fa3', '#6d3f8a'][(i * 3) % 5], y = i < 7 ? 1.36 : 2.76, z = 1 + ((i % 7) - 3) * 0.48; scene.add(part(tube('bottle', 0.13, 0.14, 0.62), c, x, y + 0.31, z), part(tube('neck', 0.05, 0.08, 0.3), c, x, y + 0.74, z)); }
  }
  for (const [x, z] of [[-7.6, -7.6], [7.6, -7.6]]) { scene.add(part(tube('pot', 0.55, 0.4, 0.8), '#b5562c', x, FL + 0.4, z)); for (let i = 0; i < 7; i++) { const l = orb('#2f7d4f', x + Math.sin(i * 2.4) * 0.4, FL + 1.5 + (i % 3) * 0.42, z + Math.cos(i * 2.4) * 0.4, 0.2, 0.75, 0.12); l.rotation.set(Math.cos(i * 2.4) * 0.5, i, -Math.sin(i * 2.4) * 0.5); scene.add(l); } }
}
const ease = k => 1 - (1 - k) ** 3;
function light(scene, k = 1) { scene.add(new T.HemisphereLight('#ffffff', '#8c93b8', 2.3 * k)); const d = new T.DirectionalLight('#fff4dc', 1.7 * k); d.position.set(3, 9, 5); scene.add(d); }
function renderer(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); return r;
}
/** `paint(card or null)` gives a canvas with a face or the back, `signs` are four small drawings for the walls,
    `ratio` is the height of a card over its width; `one` is the colour of the chips when they are all alike.
    `prop` puts something else on the table, such as a board: a function (T, tools) that gives { update(state.prop, room), fit(room), frame(t), hit(ray), point(i) },
    with room = { width, deep } of the free middle. The camera then sits higher. */
export function create(box, { game = 'poker', paint, signs, ratio = 1.4, onLost, onTap = () => {}, plaque = 'D', one = null, cube = false, prop = null }) {
  box.innerHTML = '<canvas></canvas><div class="shade3"></div><div class="tags"></div>';
  const look = LOOKS[game], canvas = box.firstChild, tags = box.lastChild, r = renderer(canvas), scene = new T.Scene(), front = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.1, 60), hold = new T.PerspectiveCamera(40, 1, 0.1, 20);
  scene.background = new T.Color('#1a120d'); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false;
  const CW = 0.62, CH = CW * ratio, faceMat = c => picture('f' + c, () => paint(c)), backMat = () => picture('back', () => paint(null)), blank = () => G('blank', () => new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  // With `cube` the "cards" are dice: the value lies on top, the sides carry the faces a real die has there. The tens are the game's marks; 100 more is a side of that die.
  const DIE = 0.3, dieFace = v => faceMat(v), dress6 = (m, v, front = 0) => { // `front`: the value looks at me (my hand) instead of up
    const n = v % 10, a = n % 3 + 1, b = a % 3 + 1, up = 100 + v - n, [p, q, w, z] = (n > 3 ? [a, 7 - a, b, 7 - b] : [7 - a, a, 7 - b, b]).map(k => dieFace(up + k)), back = dieFace(up + 7 - n);
    (front ? [p, q, w, z, dieFace(v), back] : [p, q, dieFace(v), back, w, z]).forEach((k, i) => { m.material[i] = k; }); };
  const show = (c, v) => { if (cube && v != null) dress6(c, v); else c.material[2] = faceMat(v); };
  const edges = () => picture('edges', () => board_(64, 64, x => { x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#b9b3a4'; for (let y = 0; y < 64; y += 8) x.fillRect(0, y, 64, 3); }), t => new T.MeshLambertMaterial({ map: t })); // the side of a pile of cards
  const cardMesh = () => { if (cube) { const o = new T.Mesh(G('die', () => new T.BoxGeometry(DIE, DIE, DIE)), Array(6).fill(blank())); o.rotation.order = 'YXZ'; o.castShadow = true; return o; } return flatCard(); }, flatCard = () => { const e = mat('#e9edf0'), o = new T.Mesh(G('card', () => new T.BoxGeometry(CW, 0.014, CH)), [e, e, blank(), backMat(), e, e]); o.rotation.order = 'YXZ'; o.castShadow = true; return o; };

  /* light: a warm lamp over the table, a soft glow everywhere else */
  const glow = new T.HemisphereLight('#fff1de', '#8a6a5c', 1.75); scene.add(glow); light(front, 0.8);
  const lamp = new T.SpotLight('#ffe2b8', 105, 22, 1.02, 0.55, 2); lamp.position.set(0, 5.6, 0.2); lamp.target.position.set(0, 0, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.camera.near = 2; lamp.shadow.camera.far = 11; lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.03; scene.add(lamp, lamp.target);
  const fill = new T.DirectionalLight('#bcd0ff', 0.75); fill.position.set(0, 3, 8); scene.add(fill);
  const shade = part(G('lamp', () => new T.CylinderGeometry(0.35, 1.05, 0.62, 40, 1, true)), new T.MeshLambertMaterial({ color: look.rug, emissive: look.rug, emissiveIntensity: 0.5, side: T.DoubleSide }), 0, 4.5, -0.5), bulb = part(ball(), new T.MeshBasicMaterial({ color: '#fff3cf' }), 0, 4.36, -0.5); bulb.scale.setScalar(0.22); scene.add(shade, bulb, part(tube('cord', 0.02, 0.02, 2.2), '#1b1b1f', 0, 5.8, -0.5));
  decorate(scene, look, signs);

  /* the table grows with the number of players */
  let RX = 2.5, RZ = 2.3; const table = new T.Group(); scene.add(table);
  const oval = (rx, rz, h, y, c, k = 1) => { const m = part(G('oval' + k, () => new T.CylinderGeometry(1, k, 1, 72)), c, 0, y, 0); m.scale.set(rx, h, rz); m.receiveShadow = true; return m; };
  const felt = picture('felt' + look.felt, () => board_(256, 256, (x, w) => { x.fillStyle = look.felt; x.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgb(${i % 2 ? '255 255 255' : '0 0 0'}/.05)`; x.fillRect(Math.random() * w, Math.random() * w, 2, 2); } }), t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); return new T.MeshLambertMaterial({ map: t }); });
  function setTable(n) {
    const big = Math.min(28, Math.max(0, n - 6)); // no bigger than the room
    RX = Math.min(2.45, 1.85 + n * 0.1) + big * 0.17; RZ = 2.05 + big * 0.13; table.clear();
    table.add(cast(oval(RX + 0.32, RZ + 0.32, 0.26, -0.15, '#4a2814', 0.96)), oval(RX + 0.22, RZ + 0.22, 0.05, -0.012, '#8a4f26'), oval(RX + 0.02, RZ + 0.02, 0.05, -0.006, '#2a170c'), oval(RX, RZ, 0.05, -0.025, felt));
    [-0.15, -0.03, -0.023, -0.014].forEach((y, i) => { table.children[i].position.y = y; });
    const line = new T.Mesh(G('line', () => new T.RingGeometry(0.985, 1, 72)), mat(look.edge)); line.rotation.x = -Math.PI / 2; line.position.y = 0.0115; line.scale.set(RX * 0.86, RZ * 0.86, 1); line.receiveShadow = true;
    const foot = part(tube('foot', 0.5, 1.1, 1.9), '#4a2814', 0, -1.2, 0); table.add(line, foot);
  }
  setTable(1); const TOP = 0.012;

  const spot = new T.Mesh(new T.RingGeometry(0.62, 0.72, 48), new T.MeshBasicMaterial({ color: '#ffcf3f', transparent: true, opacity: 0.95, toneMapped: false })); spot.rotation.x = -Math.PI / 2; spot.visible = false; scene.add(spot);
  const sign = new T.Group(); sign.visible = false; scene.add(sign); // the dealer button, or the plaque of the bank
  const word = picture('word', () => board_(256, 128, (x, w, h) => { x.fillStyle = plaque.length > 1 ? '#ffcf3f' : '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#102a3a'; x.font = `900 ${plaque.length > 1 ? 66 : 110}px Nunito,system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (plaque.length > 1) { x.lineWidth = 7; x.strokeStyle = '#102a3a'; x.strokeRect(9, 9, w - 18, h - 18); } else x.scale(1, 1); x.fillText(plaque, w / 2, h / 2 + 5, w - 40); }));
  if (plaque.length > 1) { const e = mat('#102a3a'), m = new T.Mesh(new T.BoxGeometry(0.86, 0.43, 0.05), [e, e, e, e, word, word]); m.rotation.x = -0.45; m.position.y = 0.2; m.castShadow = true; sign.add(m); }
  else { const m = cast(part(tube('dealer', 0.17, 0.17, 0.05), '#ffffff', 0, 0.03)), f = new T.Mesh(new T.CircleGeometry(0.155, 28), picture('dealer', () => board_(96, 96, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 96); x.fillStyle = '#102a3a'; x.font = '900 70px Nunito,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(plaque, 48, 52); }))); f.rotation.x = -Math.PI / 2; f.position.y = 0.058; sign.add(m, f); }
  const pack = new T.Group(); for (let i = 0; i < 7; i++) { const c = cardMesh(); c.rotation.set(Math.PI, i * 0.03 - 0.1, 0); c.position.y = 0.02 + i * 0.016; pack.add(c); } pack.scale.setScalar(0.62); scene.add(pack);

  const thing = prop?.(T, { scene, mat, clock: () => performance.now() / 1000, calm: matchMedia('(prefers-reduced-motion:reduce)').matches });
  let own_ = null; const cups = new Map(), people = new Map(), cards = new Map(), bets = new Map(), stacks = new Map(), heaps = new Map(), moving = []; let pot = null, potN = 0, potTag = null, now = null, wonKey = null, dead = false, count = -1, spots = new Map(), focus = null;
  const clock = () => performance.now() / 1000, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // I sit at the front; the others share the far side, wider apart when there are more of them.
  const angle = (i, n) => (n === 1 ? Math.PI : Math.PI * (1 + Math.min(0.7, 0.06 + 0.072 * n) * (2 * i / (n - 1) - 1)));
  const at = (a, k, y = 0, more = 0) => new T.Vector3(-Math.sin(a) * (RX * k + more), y, Math.cos(a) * (RZ * k + more));
  const middle = () => new T.Vector3(0.36, TOP, -RZ * 0.24), deckAt = () => (game === 'poker' ? new T.Vector3(-0.5, TOP, -RZ * 0.24) : new T.Vector3(0, TOP, -0.1));

  /* ---------- names over the heads ---------- */
  function tagFor(cls) { const e = document.createElement('div'); e.className = cls; tags.append(e); return e; }
  const last = new WeakMap(), text = (e, html) => { if (last.get(e) !== html) { last.set(e, html); e.innerHTML = html; e.w = 0; } };
  const P = new T.Vector3(), size = { w: 1, h: 1, top: 0, bottom: 0 };
  /** Where a point is on the screen, or null when it is outside the view. */
  function project(v) { P.copy(v).project(cam); return P.z < 1 && Math.abs(P.x) < 1.12 ? { x: (P.x + 1) / 2 * size.w, y: (1 - P.y) / 2 * size.h } : null; }
  function put(e, p) { if (!p) { if (!e.off) { e.off = true; e.style.visibility = 'hidden'; } return; } if (e.off) { e.off = false; e.style.visibility = ''; } e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }

  /* ---------- nothing lies on top of the cards ---------- */
  const Q = new T.Vector3(), ghost = new T.Object3D(); ghost.rotation.order = 'YXZ'; // the three.js here is trimmed: no Box3 or Matrix4 of its own
  /** The box on the screen around some points of the room, seen through camera c; null when they are behind it. */
  function outline(points, c) {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const v of points) { Q.copy(v).project(c); if (Q.z >= 1) return null; const x = (Q.x + 1) / 2 * size.w, y = (1 - Q.y) / 2 * size.h; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); }
    return b;
  }
  const corners = (m, w, d, upright = false) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => new T.Vector3(i * w / 2, upright ? j * d / 2 : 0, upright ? 0 : j * d / 2).applyMatrix4(m));
  // Every card on the table (those in other players' hands show their back and don't count). `landed`: where it is going to be.
  const onTable = (c, landed) => {
    const b = landed && c.userData.b; let o = c;
    if (b) { o = ghost; o.position.copy(b.p); o.rotation.set(b.rx, b.ry, 0); o.scale.setScalar(b.s); }
    o.updateWorldMatrix(true, false); return corners(o.matrixWorld, cube ? DIE : CW, cube ? DIE : CH);
  };
  // `d` is how far from my eyes the card is.
  const cardBoxes = (c, landed) => [...cards.values()].filter(o => !o.userData.held && (landed || o.visible)).map(o => { const at_ = onTable(o, landed), b = outline(at_, c); if (b) b.d = at_.reduce((n, v) => n + v.distanceTo(cam.position), 0) / 4; return b; }).filter(Boolean);
  // Chips hide a card only from in front of it: those behind it stay where they are.
  const hiding = (v, list) => list.filter(c => c.d > v.distanceTo(cam.position) - 0.2);
  const handBoxes = (list = own) => list.map(c => { c.updateWorldMatrix(true, false); return outline(corners(c.matrixWorld, CW, CH, !cube), hold); }).filter(Boolean);
  /** Where chips would like to be: what they are, and what to tell when they had to move. */
  const homes = new Map(), keepClear = (g, home, moved = null) => homes.set(g, { home: home.clone(), moved });
  const probe = new T.PerspectiveCamera();
  /** The corners of everything drawn in g, where it is now. */
  const solid = g => { const out = []; g.updateWorldMatrix(true, true); g.traverse(m => { if (!m.isMesh) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const { min: a, max: z } = m.geometry.boundingBox; for (let k = 0; k < 8; k++) out.push(new T.Vector3(k & 1 ? z.x : a.x, k & 2 ? z.y : a.y, k & 4 ? z.z : a.z).applyMatrix4(m.matrixWorld)); }); return out; };
  function tidy() {
    probe.copy(cam, false); probe.rotation.set(base, 0, 0, 'YXZ'); probe.updateMatrixWorld();
    const blocked = cardBoxes(probe, true), free_ = (x, z) => (x / RX) ** 2 + (z / RZ) ** 2;
    clearHand([...blocked]);
    for (const b of blocked) { b.x0 -= 7; b.x1 += 7; b.y0 -= 7; b.y1 += 7; } // chips keep a little way off: my head turns, and the boxes change shape with it
    for (const [g, { home, moved }] of homes) {
      if (!g.parent || !g.visible) { if (!g.parent) homes.delete(g); continue; }
      const u = g.userData, shape = solid(g).map(w => w.sub(g.position)); if (!shape.length) continue;
      const seen_ = v => outline(shape.map(w => w.clone().add(v)), probe);
      const first = seen_(home), rim = Math.max(0.9, free_(home.x, home.z)), v = new T.Vector3(); let best = home, least = first ? covers(first, hiding(home, blocked)) : 0;
      for (let r_ = 1; r_ <= 18 && least; r_++) for (let k = 0; k < 24 && least; k++) {
        const a = k / 24 * Math.PI * 2; v.set(home.x + Math.cos(a) * r_ * 0.11, home.y, home.z + Math.sin(a) * r_ * 0.11); if (free_(v.x, v.z) > rim) continue;
        const b = seen_(v); if (!b || (first && first.x0 >= 0 && first.x1 <= size.w && (b.x0 < 0 || b.x1 > size.w))) continue;
        const n = covers(b, hiding(v, blocked)); if (n < least) { least = n; best = v.clone(); }
      }
      if (u.b) u.b.p.copy(best); else g.position.copy(best);
      const got = seen_(best); if (got) { got.d = Infinity; blocked.push(got); } moved?.(best); // other chips keep off these ones
    }
  }
  // For the tests: which labels and chips lie on a card.
  canvas.covered = () => {
    const q = canvas.getBoundingClientRect(), table_ = cardBoxes(cam, false), all = [...table_, ...handBoxes()], out = [];
    for (const e of tags.children) { if (!/tag3|bet3|heap3/.test(e.className) || e.off) continue; const r_ = e.getBoundingClientRect(), b = { x0: r_.left - q.left + 1, x1: r_.right - q.left - 1, y0: r_.top - q.top + 1, y1: r_.bottom - q.top - 1 }; if (covers(b, all) > 12) out.push(`${e.className}: ${e.textContent}`); }
    for (const h of handBoxes(own.filter(c => !c.userData.up))) for /* a picked card stands up on purpose */ (const c of table_) if (shared(h, c) > 0.08 * (c.x1 - c.x0) * (c.y1 - c.y0)) out.push('my hand');
    for (const [g] of homes) { if (!g.parent || !g.visible) continue; const shape = solid(g), b = shape.length && outline(shape, cam); if (b && b.x1 > 0 && b.x0 < size.w && hiding(g.position, table_).some(c => shared(b, c) > 0.08 * (c.x1 - c.x0) * (c.y1 - c.y0))) out.push(`chips at ${g.position.x.toFixed(2)},${g.position.z.toFixed(2)}`); }
    return out;
  };

  /* ---------- the camera: my eyes ---------- */
  const gaze = { yaw: 0, pitch: 0, ty: 0, tp: 0, dy: 0, dp: 0, held: false, free: 0 };
  let base = 0;
  function resize() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    size.w = w; size.h = h; r.setSize(w, h, false); cam.aspect = hold.aspect = w / h;
    cam.fov = w < h ? 70 : 50; seatMe();
  }
  function seatMe() {
    const tall = size.w < size.h, z = RZ + (prop ? (tall ? 1.7 : 1.2) : tall ? 2.35 : 1.7), y = prop ? (tall ? 3.5 : 2.9) : tall ? 2.5 : 2.0; cam.position.set(0, y, z);
    // Look so that the table is in the part of the screen the buttons leave free.
    base = -Math.atan2(y - (tall ? 0.2 : 0.45), z + (tall ? 0.2 : 0.6)) - (size.bottom - size.top) / 2 / size.h * cam.fov * Math.PI / 180;
    cam.updateProjectionMatrix(); hold.updateProjectionMatrix(); fan(); thing?.fit(free());
    if (now) tidy();
  }
  /** The middle of the table that is free and in sight, for a prop. */
  const free = () => ({ width: Math.min(RX * 1.5, 2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * Math.hypot(cam.position.z - RZ * 0.55, cam.position.y) * 0.95), deep: RZ * 1.5 });
  let grab = null;
  canvas.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, dy: gaze.dy, dp: gaze.dp, far: 0 }; gaze.held = true; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!grab) return; const x = e.clientX - grab.x, y = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(x, y)); if (grab.far < 8) return; gaze.dy = Math.max(-2, Math.min(2, grab.dy + x * 0.0042)); gaze.dp = Math.max(-0.5, Math.min(0.75, grab.dp + y * 0.003)); });
  const drop = e => { if (!grab) return; const tap = e.type === 'pointerup' && grab.far < 8; grab = null; gaze.held = false; gaze.free = clock(); if (tap) onTap(hitAt(e)); };
  /** What a tap is on: { hand: i } for one of my cards, { row, i } for a card laid out in rows, { heap: id } for somebody's pile, or null. */
  const from = new T.Vector3(), to = new T.Vector3();
  function through(o, x, y, c, w, h, d) { // where the line from the eye crosses a box, in the box's own space; null when it misses
    o.updateWorldMatrix(true, false); const back_ = o.matrixWorld.clone().invert(); from.set(x, y, -1).unproject(c).applyMatrix4(back_); to.set(x, y, 1).unproject(c).applyMatrix4(back_).sub(from);
    let lo = 0, hi = 1; for (const [k, r_] of [['x', w / 2], ['y', h / 2], ['z', d / 2]]) { if (Math.abs(to[k]) < 1e-9) { if (Math.abs(from[k]) > r_) return null; continue; } const p = (-r_ - from[k]) / to[k], q = (r_ - from[k]) / to[k]; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); }
    return lo <= hi ? lo : null;
  }
  const nearest = (list, ...a) => list.reduce((best, o) => { const k = through(o, ...a); return k != null && (!best || k < best.k) ? { o, k } : best; }, null)?.o;
  function hitAt(e) {
    const q = canvas.getBoundingClientRect(), x = (e.clientX - q.left) / q.width * 2 - 1, y = 1 - (e.clientY - q.top) / q.height * 2;
    const h = nearest(own, x, y, hold, CW, CH, 0.05); if (h) return { hand: own.indexOf(h) };
    const on = thing?.hit((o, up) => { o.updateWorldMatrix(true, false); const back_ = o.matrixWorld.clone().invert(); from.set(x, y, -1).unproject(cam).applyMatrix4(back_); to.set(x, y, 1).unproject(cam).applyMatrix4(back_).sub(from); const k = (up - from.y) / to.y; return k > 0 ? from.clone().addScaledVector(to, k) : null; }); if (on) return on;
    const c = nearest([...cards.values()].filter(o => o.userData.at), x, y, cam, cube ? DIE : CW, cube ? DIE : 0.06, cube ? DIE : CH); return c ? { ...c.userData.at } : null;
  }
  canvas.propPoint = i => { const v = thing?.point(i), q = canvas.getBoundingClientRect(), p = v && project(v); return p && { x: q.left + p.x, y: q.top + p.y }; }; // for the tests
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  /* ---------- things that glide to their place instead of jumping ---------- */
  function glide(o, pos, rx, ry, s, wait = 0, time = 0.5, hop = 0.45) {
    const u = o.userData, k = [pos.x, pos.y, pos.z, rx, ry, s].map(v => v.toFixed(3)).join();
    if (u.k === k) return; u.k = k; u.home = null;
    u.a = { p: o.position.clone(), rx: o.rotation.x, ry: o.rotation.y, s: o.scale.x }; u.b = { p: pos.clone(), rx, ry, s }; u.t = clock() + wait; u.d = time; u.hop = hop;
  }
  function step(o, t) {
    const u = o.userData; if (!u.b) return;
    const k = Math.max(0, Math.min(1, (t - u.t) / u.d)), e = ease(k);
    if (k > 0) o.visible = true;
    o.position.lerpVectors(u.a.p, u.b.p, e); o.position.y += Math.sin(Math.PI * k) * u.hop; // lifts off, so nothing cuts through anything
    o.rotation.set(u.a.rx + (u.b.rx - u.a.rx) * e, u.a.ry + (u.b.ry - u.a.ry) * e, 0); o.scale.setScalar(u.a.s + (u.b.s - u.a.s) * e);
    if (k === 1) { u.b = null; if (u.gone) scene.remove(o); }
  }
  function fly(amount, from, to, wait = 0) { if (amount <= 0) return; const g = pile(amount, 9, one); g.position.copy(from); scene.add(g); moving.push(g); g.userData.gone = true; glide(g, to, 0, 0, 1, wait, 0.75, 0.6); }
  function card(key) { let c = cards.get(key); if (!c) { c = cardMesh(); c.position.copy(deckAt()).setY(0.16); c.rotation.x = Math.PI; c.scale.setScalar(0.8); c.visible = false; scene.add(c); cards.set(key, c); c.userData.fresh = true; } c.userData.used = true; return c; }

  /* ---------- my own hands, drawn in front of everything ---------- */
  const mine = new T.Group(), fists = new T.Group(); front.add(mine, fists); let own = [], ownLook = '', threw = null;
  function dress(l) {
    const k = l.join(); if (k === ownLook) return; ownLook = k; fists.clear();
    for (const s of [-1, 1]) {
      const g = new T.Group(), skin = SKIN[l[0]], arm = part(G('fore', () => new T.CapsuleGeometry(0.2, 1.4, 6, 16)), SHIRT[l[2]], s * 0.3, -1.0, -0.05); arm.rotation.z = s * 0.3;
      g.add(arm, part(tube('wrist', 0.19, 0.21, 0.12), '#ffffff', s * 0.06, -0.24, 0), orb(skin, 0, 0, -0.02, 0.2, 0.22, 0.16)); g.children[1].rotation.z = s * 0.3;
      for (let i = 0; i < 4; i++) g.add(orb(skin, -s * 0.14, 0.12 - i * 0.085, -0.1, 0.12, 0.05, 0.06)); // fingers behind the cards
      const th = orb(skin, -s * 0.13, 0.12, 0.13, 0.065, 0.16, 0.06); th.rotation.z = s * 0.7; g.add(th); g.userData.s = s; fists.add(g);
    }
  }
  const half_ = () => 4 * Math.tan(hold.fov * Math.PI / 360);
  let handAt = { y: -1, k: 1, w: 1 }, fit = { s: 1, drop: 0 }; // `fit`: smaller and lower when the hand would lie on the table's cards
  function fan() { // sized to the screen, sitting just above the buttons
    const d = 4, half = d * Math.tan(hold.fov * Math.PI / 360), w = half * hold.aspect, up = 2 * half * size.bottom / size.h;
    hold.position.set(0, 0, d); const k = Math.min(1.25, w * 0.62, half * 0.5) / 0.9; handAt = { y: -half + up + 0.52 * k * CH / 0.87, k, w }; seatCards(true);
  }
  function seatCards(now_) {
    if (cube) { // my dice side by side, each one whole
      const n = own.length, wide = CW * 1.3, s = handAt.k * Math.min(size.w < size.h ? 1 : 0.7, handAt.w * 1.72 / handAt.k / Math.max(1, n * wide)), y = handAt.y - 0.5 * CH * (handAt.k - s) + 0.24 * s;
      own.forEach((c, i) => { c.userData.goal = { x: (i - (n - 1) / 2) * wide * s, y, z: 0, a: 0, s, rx: 0.42, ry: 0.3 }; if (now_ && c.userData.set) place(c, 1); });
      for (const f of fists.children) { f.userData.x = f.userData.s * (n ? n / 2 * wide * s + 0.12 * handAt.k : handAt.k); f.userData.y = y - (n ? 0.42 : 0.62) * handAt.k; f.scale.setScalar(handAt.k * 0.9); }
      return;
    }
    const n = own.length, spread = Math.min(0.26, 1.0 / Math.max(1, n)), gap = Math.min(CW * 0.94, (handAt.w * 1.36 / handAt.k - CW) / Math.max(1, n - 1)), k = handAt.k * fit.s, y = handAt.y - fit.drop;
    own.forEach((c, i) => { const q = i - (n - 1) / 2, a = -q * spread * 0.55, down = c.userData.low ? -0.42 : c.userData.up ? 0.3 : 0; c.userData.goal = { x: q * gap * k, y: y + (down - Math.abs(q) ** 1.6 * 0.05) * k, z: i * 0.02, a, s: k }; if (now_ && c.userData.set) place(c, 1); });
    const edge = ((n - 1) / 2 * gap + CW * 0.44) * k; for (const f of fists.children) { f.userData.x = f.userData.s * (n ? edge : k); f.userData.y = y - (n ? (n === 1 ? 0.46 : 0.3) + (own[0].userData.low ? 0.42 : 0) : 0.62) * k; f.scale.setScalar(k * 0.9); }
  }
  /** My hand keeps off the cards on the table: it slides down (its top stays in sight), and gets smaller if that is not enough. */
  function clearHand(table_) {
    if (cube) return; // dice sit low and small already
    const unit = size.h / (2 * half_()); // pixels for one unit, as far away as my hand is
    mine.updateWorldMatrix(true, false);
    let best = null;
    for (const s of [1, 0.9, 0.8, 0.7, 0.6]) {
      fit = { s, drop: 0 }; seatCards(false);
      const boxes = own.map(c => { const g = c.userData.goal; ghost.position.set(g.x, g.y - (c.userData.up ? 0.3 * g.s : 0), g.z); ghost.rotation.set(0, 0, g.a); ghost.scale.setScalar(g.s); ghost.updateWorldMatrix(true, false); return outline(corners(ghost.matrixWorld, CW, CH, true).map(v => v.applyMatrix4(mine.matrixWorld)), hold); }).filter(Boolean);
      let need = 0; for (const h of boxes) for (const c of table_) if (shared(h, c)) need = Math.max(need, c.y1 - h.y0);
      const drop = Math.min(need, 0.5 * CH * handAt.k * s * unit), left = boxes.reduce((n, h) => n + covers({ ...h, y0: h.y0 + drop, y1: h.y1 + drop }, table_), 0);
      if (!best || left < best.left - 20) best = { s, drop: drop / unit, left };
      if (!left) break;
    }
    fit = best; seatCards(false);
  }
  function place(c, k) { const g = c.userData.goal; c.position.lerp(P.set(g.x, g.y, g.z), k); c.rotation.z += (g.a - c.rotation.z) * k; c.scale.setScalar(c.scale.x + (g.s - c.scale.x) * k); c.rotation.y += ((c.userData.open ? g.ry || 0 : Math.PI) - c.rotation.y) * k; c.rotation.x += ((g.rx || 0) - c.rotation.x) * k; }
  function ownCards(p, newHand) {
    const list = p?.folded && game === 'poker' ? [] : p?.cards || []; if (newHand) { for (const c of own) mine.remove(c); own = []; } while (own.length > list.length) mine.remove(own.pop());
    list.forEach((v, i) => {
      let c = own[i]; const e = mat('#e9edf0');
      if (!c) { c = new T.Mesh(G('mine', () => new T.BoxGeometry(CW, CH, cube ? CW : 0.012)), [e, e, e, e, blank(), backMat()]); c.position.set(0, 0.9, -2); c.scale.setScalar(0.25); c.rotation.y = Math.PI; c.userData.at = clock() + i * 0.12 * (newHand ? 1 : 0) + 0.15; mine.add(c); own.push(c); }
      if (v != null) { if (cube) dress6(c, v, 1); else c.material[4] = faceMat(v); } c.userData.open = v != null; c.userData.up = !!p.picked?.includes(i); c.userData.low = p.folded;
    });
    seatCards(false);
  }

  const ro = new ResizeObserver(resize); ro.observe(box); resize();

  /* ---------- a new state of the table ---------- */
  function update(s) {
    const t = clock(); if (s.night != null) { lamp.intensity = s.night ? 26 : 105; lamp.color.set(s.night ? '#9db4ff' : '#ffe2b8'); glow.intensity = s.night ? 0.7 : 1.75; }
    const others = s.seats.filter(p => p.id !== s.me), me = s.seats.find(p => p.id === s.me), n = others.length;
    if (count !== n) { count = n; setTable(n); for (const c of [...cards.values(), ...[...stacks.values(), ...bets.values()].map(b => b.g)]) c.userData.k = ''; seatMe(); }
    // Everyone sits in table order, going left from me.
    const i0 = s.seats.findIndex(p => p.id === s.me), order = i0 < 0 ? others : [...s.seats.slice(i0 + 1), ...s.seats.slice(0, i0)], small = n > 12 ? 0.8 : n > 8 ? 0.9 : 1;
    const newHand = !now || s.hand !== now.hand, old = now; now = s;
    spots = new Map(order.map((p, i) => [p.id, angle(i, n)])); if (me) spots.set(s.me, 0);
    const folds = p => { const was = old?.seats.find(q => q.id === p.id); return !!was && !was.folded && p.folded && !newHand; };
    if (me) { dress(lookOf(me)); ownCards(me, newHand); if (folds(me)) threw = t; }
    for (const p of order) {
      const a = spots.get(p.id), l = lookOf(p).join();
      let o = people.get(p.id);
      if (o && o.look !== l) { scene.remove(o.root); o.tag.remove(); people.delete(p.id); o = null; }
      if (!o) {
        o = { ...person(lookOf(p)), look: l, tag: tagFor('tag3'), born: t, beat: Math.random() * 6 }; o.head.rotation.order = 'YXZ'; scene.add(o.root); people.set(p.id, o);
        const chair = new T.Group(); chair.add(cast(part(G('back', () => new T.CapsuleGeometry(0.2, 0.72, 4, 14)), '#5a2f18', 0, 0.72, -0.5))); chair.children[0].scale.set(2.5, 1, 0.5); chair.add(part(G('seat', () => new T.CylinderGeometry(0.55, 0.5, 0.14, 24)), '#5a2f18', 0, -0.18, -0.06)); o.root.add(chair);
      }
      const v = at(a, 1, -0.5, 0.82); o.root.position.copy(v); o.root.rotation.y = Math.atan2(-v.x, -v.z); o.size = small;
      const was = old?.seats.find(q => q.id === p.id);
      if (folds(p)) { o.fold = t; o.huff = game === 'poker'; }
      if (was && !was.allin && p.allin) o.cheer = t;
      if (was && !newHand && (p.bet > was.bet || (p.cards?.length || 0) > (was.cards?.length || 0))) o.push = t;
      if (o.brow !== (p.brow || '')) { o.brow = p.brow || ''; if (o.browCard) o.head.remove(o.browCard); o.browCard = o.brow ? browCard(o.brow) : null; if (o.browCard) o.head.add(o.browCard); }
      // `ko` is a short label for somebody who is out: they fall on the table until it is gone.
      if (p.ko && o.out == null) o.out = was && !was.ko ? t : t - 9; if (!p.ko) o.out = null;
      o.p = p; o.cool.visible = !!p.cool && !p.ko; o.sweat.visible = !!p.sweat && !p.ko; o.eyes.visible = !p.cool && !p.ko; o.mouth.visible = !p.ko; o.ko.visible = !!p.ko;
      text(o.tag, `<b>${p.html}</b><span>${p.badge ? `<i>${p.badge}</i> ` : ''}${p.label ?? p.chips}</span>${p.ko ? `<i class="ko">${p.ko}</i>` : ''}${p.state ? `<em>${p.state}</em>` : ''}`);
      o.tag.className = `tag3${p.turn ? ' on' : ''}${p.folded || p.away ? ' dim' : ''}${n > 7 ? ' tiny' : ''}`;
    }
    if (me?.ko) { own_ ||= tagFor('ko me3'); text(own_, me.ko); } else if (own_) { own_.remove(); own_ = null; }
    for (const [id, o] of people) if (!spots.has(id)) { scene.remove(o.root); o.tag.remove(); people.delete(id); }

    thing?.update(s.prop, free());
    // cards: hidden ones are held up by their owner, open ones lie tilted towards me
    if (newHand) { for (const c of cards.values()) scene.remove(c); cards.clear(); }
    for (const c of cards.values()) c.userData.used = false;
    // Folded poker cards are thrown face down on a messy heap beside the pack.
    const heap = (c, i, j, wait) => { const q = i * 2 + j, w = x => (q * x) % 1 - 0.5; glide(c, new T.Vector3(-1.08 + w(0.618) * 0.34, 0.02 + q * 0.004, -RZ * 0.24 + w(0.382) * 0.3), Math.PI, Math.PI * 2 + w(0.755) * 2.6, 0.6, wait, 0.5, 0.55); };
    if (me?.folded && me.cards && game === 'poker') me.cards.forEach((v, j) => {
      const c = card('*' + j); if (c.userData.fresh && threw === t) { c.position.copy(cam.localToWorld(new T.Vector3((j - 0.5) * 0.4, -0.75, -1.9))); c.rotation.set(1.3, 0, 0); c.scale.setScalar(0.6); c.visible = true; if (v != null) c.material[2] = faceMat(v); }
      c.userData.fresh = false; heap(c, 0, j, threw === t ? 0.05 + j * 0.06 : 0);
    });
    let k = 0; const pace_ = Math.min(0.09, 1.1 / Math.max(1, order.reduce((x, p) => x + (p.cards?.length || 0), 0))), most = Math.max(1, ...others.map(p => p.cards?.length || 0));
    for (let round = 0; round < most; round++) for (const p of order) {
      if (!p.cards || round >= p.cards.length) continue;
      const key = `${p.id}.${round}`, c = card(key), a = spots.get(p.id), v0 = p.cards[round], open = v0 != null, wait = c.userData.fresh ? pace_ * k++ : 0, fresh = c.userData.fresh; c.userData.fresh = false;
      if (open) show(c, v0);
      const turn = Math.atan2(cam.position.x - at(a, 0.8).x, cam.position.z - at(a, 0.8).z);
      if (p.folded && game === 'poker') { heap(c, order.indexOf(p) + 1, round, people.get(p.id).fold === t ? 0.34 + round * 0.06 : wait); continue; }
      c.userData.held = !open;
      if (!open) { // held: the back is towards the table
        const f = Math.atan2(-at(a, 1).x, -at(a, 1).z), hold_ = at(a, 1, 0.33 * small, 0.1), shut = p.cards.length > 2 && p.cards.every(q => q == null), side = shut ? (round - (p.cards.length - 1) / 2) * Math.min(0.3, 1.1 / p.cards.length) : (round - (p.cards.length === 2 && p.cards[1] == null ? 0.5 : 0)) * 0.3; hold_.x += Math.cos(f) * side; hold_.z -= Math.sin(f) * side;
        glide(c, hold_, -1.25, f + side * 0.5, 0.62 * small, wait, fresh ? 0.6 : 0.45); continue;
      }
      const list = p.cards.map((x, i) => [x, i]).filter(x => x[0] != null), i = list.findIndex(x => x[1] === round), room_ = n < 2 ? 2 : Math.min(2, at(angle(0, n), 0.76).distanceTo(at(angle(1, n), 0.76)) * 0.93), big = Math.min(0.92, Math.max(0.42, room_ / CW * (list.length > 1 ? 0.62 : 0.9))), gap = Math.min(CW * big * 0.98, Math.max(0.1, room_ - CW * big) / Math.max(1, list.length - 1)), v = at(a, 0.76, 0.03 + 0.5 * CH * big * Math.sin(0.62) + i * 0.012);
      v.x += Math.cos(turn) * (i - (list.length - 1) / 2) * gap; v.z -= Math.sin(turn) * (i - (list.length - 1) / 2) * gap;
      if (cube) { // dice in one or two short rows
        const per = list.length > 3 ? Math.ceil(list.length / 2) : list.length, row = Math.floor(i / per), k6 = 0.95 * small, q = i % per - (Math.min(per, list.length - row * per) - 1) / 2, d = at(a, 0.78 - row * 0.23, DIE / 2 * k6 + TOP);
        d.x += Math.cos(turn) * q * DIE * 1.2 * k6; d.z -= Math.sin(turn) * q * DIE * 1.2 * k6; glide(c, d, 0, turn + (i * 0.37 % 0.3 - 0.15), k6, 0, 0.4, 0.5); continue;
      }
      glide(c, v, 0.62, turn, big, wait, fresh ? 0.6 : 0.5);
    }
    const half = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, far = cam.position.z - RZ * 0.2, bs = Math.min(1.12, 2 * half * far * 0.9 / (5 * CW * 1.07));
    (s.board || []).forEach((v, i) => { const had = cards.has('b' + i), c = card('b' + i); c.userData.fresh = false; c.material[2] = faceMat(v); glide(c, new T.Vector3((i - (s.center ? (s.board.length - 1) / 2 : 2)) * CW * 1.07 * bs, 0.03 + 0.5 * CH * bs * Math.sin(0.42), RZ * 0.2), 0.42, 0, bs, had ? 0 : 0.16 * (i < 3 ? i : 0), 0.6); });
    // Cards laid out in rows (undefined leaves a gap): as big as the free middle of the table allows.
    if (s.rows?.length) {
      const heaped = s.heaps === 'rows', W = Math.min(2 * half * far * 0.86, RX * (heaped ? 1.3 : 1.75)), D = RZ * (heaped ? (s.rows.length === 2 ? 0.76 : 0.62) : 1.12), unit = cube ? DIE * 1.25 : CW * 1.07, tall = cube ? DIE * 1.25 : CH * 1.06, long = Math.max(1, ...s.rows.map(l => l.length)), rs = Math.min(cube ? 1.1 : heaped ? 0.86 : 1, Math.max(0.34, Math.min(W / (Math.min(long, 9) * unit), D / (s.rows.length * tall)))), lean = cube ? 0 : s.rows.length > 1 || heaped ? 0.12 : 0.42, deep = Math.min(tall * rs, D / s.rows.length);
      s.rows.forEach((l, y) => { const gap = Math.min(unit * rs, W / l.length); l.forEach((v, i) => {
        if (v === undefined) return; const key = `r${y}.${i}`, had = cards.has(key), c = card(key); c.userData.fresh = false; c.userData.at = { row: y, i }; if (v != null) show(c, v);
        const up = s.lifted?.includes(`${y}.${i}`) ? 0.16 : 0; glide(c, new T.Vector3((i - (l.length - 1) / 2) * gap, (cube ? DIE / 2 * rs + TOP : 0.03 + 0.5 * CH * rs * Math.sin(lean)) + up + i * 0.002, RZ * (heaped ? (s.rows.length > 1 ? -0.06 : 0.04) : 0.12) + (y - (s.rows.length - 1) / 2) * deep), v == null ? Math.PI : lean, 0, rs, had ? 0 : Math.min(0.6, 0.03 * (y * long + i)), had ? 0.35 : 0.5, had && !up ? 0.25 : 0.1);
      }); });
    }
    // `heap`: the cards somebody has won, a pile on the table on their side, with a label: { n, c (the top card, null = face down), html, from, under (cards sticking out sideways, face up) }.
    // `s.heaps`: 'rows' keeps the rows in the middle clear of them, 'rim' makes them small, along the edge.
    for (const p of s.seats) if (p.heap && spots.has(p.id)) {
      const a = spots.get(p.id), mine_ = a === 0, rim = s.heaps === 'rim', k3 = (rim ? 0.55 : 0.95) * (mine_ ? 1 : n > 12 ? 0.52 : n > 8 ? 0.65 : n > 5 ? 0.82 : 1), under = p.heap.under || [], lift = under.length ? 0.012 + under.length * 0.003 : 0, high = Math.min(p.heap.n - 1, 40) * 0.011 + 0.004, v = mine_ ? (rim ? new T.Vector3(-RX * 0.25, 0, RZ * 0.86) : size.w < size.h ? new T.Vector3(-RX * 0.4, 0, RZ * 0.48) : new T.Vector3(-RX * 0.8, 0, RZ * 0.14)) : at(a, rim ? 0.88 : 0.8), way = mine_ ? 0 : Math.atan2(cam.position.x - v.x, cam.position.z - v.z);
      let h = heaps.get(p.id); if (!h) { const e = mat('#e9edf0'), g = new T.Mesh(G('heap', () => new T.BoxGeometry(CW, 1, CH)), [edges(), edges(), e, e, edges(), edges()]); g.castShadow = g.receiveShadow = true; scene.add(g); heaps.set(p.id, h = { g, tag: tagFor('heap3') }); }
      h.g.scale.set(k3 * 0.985, high, k3 * 0.985); h.g.position.copy(v).setY(TOP + lift + high / 2); h.g.rotation.y = way; h.v = v.clone(); h.v.z += 0.5 * CH * k3; h.deep = CH * k3; h.id = p.id; h.tag.className = `heap3${mine_ ? ' myheap' : ''}`; text(h.tag, p.heap.html);
      const c = card('h' + p.id); c.userData.fresh = false; c.userData.at = { heap: p.id }; if (p.heap.c != null) show(c, p.heap.c);
      if (h.n !== p.heap.n && h.n != null || !c.visible) { const f = p.heap.from != null && spots.has(p.heap.from) && old && !newHand ? at(spots.get(p.heap.from), 0.7, 0.3) : new T.Vector3(0, 0.3, 0); c.userData.k = ''; c.position.copy(f); c.rotation.x = p.heap.c == null ? Math.PI : 0; }
      h.n = p.heap.n; glide(c, v.clone().setY(TOP + lift + high + 0.008), p.heap.c == null ? Math.PI : 0, way, k3, 0, 0.5, 0.35);
      under.forEach((q, j) => { // half of each looks out on the right, one below the other
        const u = card(`u${p.id}.${j}`), x = (0.5 * CW + 0.02) * k3, z = (under.length > 1 ? (j / (under.length - 1) - 0.5) * Math.min(CH - CW * 0.6, 0.2 * (under.length - 1)) : 0) * k3, w = v.clone().setY(TOP + 0.008 + j * 0.003); u.userData.fresh = false; if (q != null) show(u, q);
        w.x += Math.cos(way) * x + Math.sin(way) * z; w.z += -Math.sin(way) * x + Math.cos(way) * z; glide(u, w, q == null ? Math.PI : 0, way + Math.PI / 2, k3, 0, 0.5, 0.35);
      });
    }
    for (const [id, h] of heaps) if (!spots.has(id) || !s.seats.find(p => p.id === id)?.heap) { scene.remove(h.g); h.tag.remove(); heaps.delete(id); }
    // A leather cup over the dice nobody may see yet.
    for (const [id, c] of cups) if (!spots.has(id) || !s.seats.find(p => p.id === id)?.cup) { scene.remove(c); cups.delete(id); }
    for (const p of order) if (p.cup) { let c = cups.get(p.id); if (!c) { c = new T.Group(); c.add(cast(part(tube('cup', 0.24, 0.34, 0.62), '#6b3a1e', 0, 0.31)), part(tube('cuprim', 0.355, 0.355, 0.07), '#c98f2f', 0, 0.035), part(tube('cuptop', 0.255, 0.255, 0.04), '#4a2814', 0, 0.62)); scene.add(c); cups.set(p.id, c); } c.position.copy(at(spots.get(p.id), 0.72, TOP)); c.scale.setScalar(small * 1.05); }
    for (const [key, c] of cards) if (!c.userData.used) { scene.remove(c); cards.delete(key); }
    pack.position.copy(deckAt()); pack.visible = !!s.live && !s.show && !cube && !s.nopack;

    // chips: what everybody has beside them, what they bet in front
    const besides = id => { const a = spots.get(id); if (a === 0) return new T.Vector3(-RX * 0.42, TOP, RZ * 0.72); const v = at(a, 0.93), f = Math.atan2(-v.x, -v.z), d = n > 7 ? 0.42 : 0.62; v.x -= Math.cos(f) * d; v.z += Math.sin(f) * d; return v; };
    for (const p of s.seats) { let b = stacks.get(p.id); const v = besides(p.id), have = Math.max(0, p.chips); if (b?.n !== have) { if (b) scene.remove(b.g); b = { g: pile(have, n > 9 ? 5 : 10, one), n: have }; b.g.scale.setScalar(small * 0.9); scene.add(b.g); stacks.set(p.id, b); } b.g.position.copy(v); keepClear(b.g, v); }
    for (const [id, b] of stacks) if (!spots.has(id)) { scene.remove(b.g); stacks.delete(id); }
    const front_ = id => (spots.get(id) === 0 ? new T.Vector3(game === 'poker' ? RX * 0.4 : 0, TOP, RZ * (game === 'poker' ? 0.62 : 0.44)) : at(spots.get(id), game === 'poker' ? 0.62 : 0.5, TOP));
    if (!newHand && !s.banker) for (const [id, b] of bets) if (b.n && spots.has(id) && !s.seats.find(p => p.id === id)?.bet) fly(b.n, b.g.position, middle());
    for (const [id, b] of bets) if (!s.seats.find(p => p.id === id)?.bet) { scene.remove(b.g); b.tag.remove(); bets.delete(id); }
    for (const p of s.seats) if (p.bet) {
      const b = bets.get(p.id), v = front_(p.id); if (b?.n === p.bet) { b.v = v; b.g.position.copy(v); b.g.userData.b = null; keepClear(b.g, v, w => b.v.copy(w)); continue; }
      if (b) scene.remove(b.g); const g = pile(p.bet, 8, one); g.position.copy(b ? v : besides(p.id)); scene.add(g); glide(g, v, 0, 0, 1, 0, 0.45);
      const it_ = { id: p.id, g, n: p.bet, v, tag: b?.tag || tagFor('bet3') }; bets.set(p.id, it_); text(it_.tag, String(p.bet)); keepClear(g, v, w => it_.v.copy(w));
    }
    const rest = s.banker ? 0 : s.pot - s.seats.reduce((x, p) => x + p.bet, 0);
    if (rest !== potN) { if (pot) scene.remove(pot); pot = rest > 0 ? pile(rest, 15, one) : null; if (pot) { pot.position.copy(middle()); scene.add(pot); } potN = rest; }
    if (pot) keepClear(pot, middle());
    if (s.potLabel && pot) { potTag ||= tagFor('bet3 pot3'); text(potTag, s.potLabel); } else if (potTag) { potTag.remove(); potTag = null; }
    if (s.won && s.won.key !== wonKey) {
      if (wonKey !== null) {
        const bank = s.won.bank, place_ = id => (spots.get(id) === 0 ? new T.Vector3(0, TOP, RZ * 0.8) : at(spots.get(id), 0.9, TOP)); let top = 0, star = null;
        for (const [id, v] of Object.entries(s.won.by)) {
          if (!v || !spots.has(id)) continue;
          if (s.won.plain) {} else if (bank) { if (id !== bank && spots.has(bank)) v > 0 ? fly(v, place_(bank), place_(id), 0.9) : fly(-v, front_(id), place_(bank), 0.3); } else fly(v, middle(), place_(id), 0.15);
          const o = people.get(id); if (o) v > 0 ? o.win = t : o.lose = t; if (v > top) { top = v; star = id; }
        }
        if (star) { const a = spots.get(star); burst(a === 0 ? new T.Vector3(0, 0.7, RZ * 0.6) : at(a, 1.05, 1.5)); }
      }
      wonKey = s.won.key;
    } else if (!s.won && wonKey === null) wonKey = '';
    const b = s.seats.find(p => p.button); sign.visible = !!b && spots.has(b.id);
    if (sign.visible) { const a = spots.get(b.id), wide = plaque.length > 1; if (a === 0) { sign.position.set(wide ? RX * 0.5 : -RX * 0.5, TOP, RZ * (wide ? 0.6 : 0.42)); sign.rotation.y = 0; } else { const v = at(a, 0.93, TOP), f = Math.atan2(-v.x, -v.z), d = wide ? 0.62 : 0.45; v.x += Math.cos(f) * d * (n > 7 ? 0.75 : 1); v.z -= Math.sin(f) * d; sign.position.copy(v); sign.rotation.y = Math.atan2(cam.position.x - v.x, cam.position.z - v.z); } sign.scale.setScalar(n > 7 ? 0.8 : 1); }
    if (sign.visible) keepClear(sign, sign.position);
    tidy();
    const turn = s.seats.find(p => p.turn); focus = turn?.id ?? null; spot.visible = !!turn && turn.id !== s.me; if (spot.visible) spot.position.copy(front_(turn.id)).setY(0.016);
  }

  /* confetti */
  const bits = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.13), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 70), dummy = new T.Object3D(); let party = null;
  bits.frustumCulled = false; bits.visible = false; scene.add(bits); const COL = ['#ffcf3f', '#d63b2f', '#29a3c2', '#2fa66a', '#c94f9b'].map(c => new T.Color(c));
  for (let i = 0; i < 70; i++) bits.setColorAt(i, COL[i % 5]);
  function burst(v) { if (calm) return; party = { t: clock() + 0.3, v, d: Array.from({ length: 70 }, () => [Math.random() * 2 - 1, 1.6 + Math.random() * 1.9, Math.random() * 2 - 1, Math.random() * 9]) }; }

  /* ---------- a look at the neighbour's cards: only for show, on this phone ---------- */
  let peek_ = null, nextPeek = clock() + 9 + Math.random() * 12;
  const holds = p => !p.folded && !p.ko && !p.away && !!p.cards?.some(v => v == null), idle = (o, t) => [o.fold, o.win, o.cheer, o.push, o.lose, o.born].every(x => x == null || t - x > 2.5);
  function startPeek(t) {
    nextPeek = t + 14 + Math.random() * 20; if (calm || !now || now.live === false || now.night) return;
    const ids = now.seats.map(p => p.id), pairs = []; // next to each other, and neither of them is me
    ids.forEach((id, i) => { const to = ids[(i + 1) % ids.length], a = people.get(id), b = people.get(to); if (a && b && a !== b && idle(a, t) && idle(b, t)) for (const [x, y] of [[a, b], [b, a]]) if (holds(y.p) && !x.p.ko && !x.p.away && !x.p.turn) pairs.push([x, y]); });
    if (!pairs.length) return; const [by, of] = pairs[Math.floor(Math.random() * pairs.length)];
    peek_ = { by, of, t, cards: of.p.cards.map((v, i) => v == null && cards.get(`${of.p.id}.${i}`)).filter(c => c && !c.userData.b) };
    for (const c of peek_.cards) c.userData.home = { p: c.position.clone(), rx: c.rotation.x };
  }
  function peeking(t) {
    if (!peek_) { if (t > nextPeek) startPeek(t); return; }
    const { by, of } = peek_, f = t - peek_.t, over = f > 2 || !holds(of.p) || by.p.ko || by.p.away || by.p.folded && t - (by.fold ?? -99) < 2 || people.get(of.p.id) !== of || people.get(by.p.id) !== by;
    const part = (from, long) => ease(Math.max(0, Math.min(1, (f - from) / long))), side = (o, q) => { const a = Math.atan2(q.root.position.x - o.root.position.x, q.root.position.z - o.root.position.z) - o.root.rotation.y; return Math.atan2(Math.sin(a), Math.cos(a)); };
    const lean = over ? 0 : part(0, 0.4) - part(0.95, 0.22), caught = over ? 0 : part(0.95, 0.2) - part(1.75, 0.25), guard = over ? 0 : part(0.65, 0.2) - part(1.72, 0.28);
    const a = side(by, of), s = Math.sign(a) || 1, b = side(of, by), q = Math.sign(b) || 1, look = (o, y, k) => { o.head.rotation.y += (y - o.head.rotation.y) * k; };
    // One stretches over, is seen, and then looks at the ceiling as if nothing had happened.
    by.body.rotation.z -= s * 0.36 * lean; by.head.rotation.z -= s * 0.16 * lean; look(by, Math.max(-1.3, Math.min(1.3, a)), lean); look(by, -s * 0.7, caught); by.head.rotation.x += 0.25 * lean - 0.4 * caught; if (lean > 0.3) by.eyes.scale.y = 1.25;
    const me_ = side(of, { root: cam }), glare = Math.max(-1.35, Math.min(1.35, Math.max(me_ - 0.85, Math.min(me_ + 0.85, b + q * 0.3)))); // never so far round that I miss the face
    // The other turns away, holds the cards to the chest with a hand in front, and glares.
    of.body.rotation.y = -q * 0.3 * guard; look(of, glare, guard); of.head.rotation.x += (0.12 - of.head.rotation.x) * guard;
    if (guard > 0.2) { of.brows.visible = true; of.eyes.scale.y = Math.min(of.eyes.scale.y, 0.65); of.mouth.rotation.z = 0; of.mouth.position.y = -0.2; }
    for (const arm of of.arms) if (arm.userData.side === q) { arm.rotation.z += (-q * 0.95 - arm.rotation.z) * guard; arm.rotation.x += (-1.4 - arm.rotation.x) * guard; }
    const w = of.root.rotation.y, z = of.size;
    for (const c of peek_.cards) { const h = c.userData.home; if (!h) continue; const back = -0.17 * guard * z, away = -q * 0.12 * guard * z; c.position.set(h.p.x + Math.sin(w) * back + Math.cos(w) * away, h.p.y - 0.05 * guard * z, h.p.z + Math.cos(w) * back - Math.sin(w) * away); c.rotation.x = h.rx - 0.25 * guard; if (over) c.userData.home = null; }
    if (over) { of.body.rotation.y = 0; peek_ = null; }
  }

  /* ---------- every picture ---------- */
  const HEAD = new T.Vector3(), aim = new T.Object3D(), lie = new T.Object3D().quaternion, turn_ = new T.Object3D().quaternion; let raf = 0, prev = 0, tick = 0, slow = 0, level = 0;
  // Phones that can't keep up get a simpler picture instead of a jerky one.
  function pace(ms) { if (tick < 20 || ms > 400) return; slow = slow * 0.95 + (ms > 52 ? 1 : 0) * 0.05; if (slow > 0.6 && level < 3) { level++; slow = 0; tick = 0; if (level === 1) r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.4)); if (level === 2) { lamp.castShadow = false; } if (level === 3) r.setPixelRatio(1); r.setSize(size.w, size.h, false); } }
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (dead || ms - prev < 24) return; pace(ms - prev); const dt = Math.min(0.1, (ms - prev) / 1000); prev = ms; tick++; // about 30 pictures a second saves battery
    const t = clock(), since = x => (x == null ? 99 : t - x), soft = k => 1 - Math.exp(-dt * k);
    // look towards whoever is playing; a finger on the screen looks around, and lets go after a moment
    const a = focus && focus !== now?.me && spots.get(focus) != null ? spots.get(focus) : null;
    if (a != null && !prop) { HEAD.copy(at(a, 1, 0, 0.8)); gaze.ty = Math.atan2(-(HEAD.x - cam.position.x), -(HEAD.z - cam.position.z)) * 0.8; } else gaze.ty = 0;
    if (!gaze.held && t - gaze.free > 2.2) { gaze.dy *= 1 - soft(2.4); gaze.dp *= 1 - soft(2.4); }
    gaze.yaw += (gaze.ty + gaze.dy - gaze.yaw) * (gaze.held ? soft(18) : calm ? 1 : soft(3.2)); gaze.pitch += (gaze.dp - gaze.pitch) * (gaze.held ? soft(18) : soft(3.2));
    cam.rotation.set(base + gaze.pitch + (calm ? 0 : Math.sin(t * 0.6) * 0.003), gaze.yaw, 0, 'YXZ'); cam.updateMatrixWorld();
    const eyes = focus === now?.me || !focus ? cam.position : null, where = !eyes && people.get(focus)?.root.position;
    for (const [id, o] of people) {
      const p = o.p, b = calm ? 0 : Math.sin(t * 1.7 + o.beat), win = since(o.win), cheer = since(o.cheer), push = since(o.push), joy = win < 2.8 ? 1 : cheer < 1.6 ? 0.8 : 0, sad = p.folded || p.away ? Math.min(1, since(o.fold) * 2) : since(o.lose) < 2.5 ? Math.min(1, since(o.lose) * 2) : 0;
      const pop = Math.min(1, since(o.born) * 2.5); o.root.scale.setScalar(o.size * (0.3 + 0.7 * ease(pop)));
      o.body.position.y = joy && !calm ? Math.abs(Math.sin(t * 8)) * 0.24 * joy : b * 0.012;
      o.body.rotation.x = p.turn ? 0.14 : sad * 0.1; o.body.rotation.z = joy && !calm ? Math.sin(t * 8) * 0.1 : 0;
      // heads turn to the player everybody is waiting for
      let turn = 0; const to = id === focus ? null : where || eyes; if (to) { turn = Math.atan2(to.x - o.root.position.x, to.z - o.root.position.z) - o.root.rotation.y; turn = Math.max(-1, Math.min(1, Math.atan2(Math.sin(turn), Math.cos(turn)))); }
      o.turn = (o.turn || 0) + ((sad > 0.5 ? 0 : turn * 0.85) - (o.turn || 0)) * soft(4); o.head.rotation.y = o.turn;
      o.head.rotation.x = sad * 0.28 + (p.turn ? 0.2 + (calm ? 0 : Math.sin(t * 1.3) * 0.08) : -0.12); o.head.rotation.z = p.turn && !calm ? Math.sin(t * 2.1) * 0.07 : b * 0.03; o.head.position.y = 1.45 - sad * 0.08;
      o.mouth.rotation.z = sad > 0.5 && !joy ? 0 : Math.PI; o.mouth.position.y = sad > 0.5 && !joy ? -0.2 : -0.13;
      o.eyes.scale.y = (t * 0.31 + o.beat) % 1 < 0.035 ? 0.12 : 1;
      if (p.sweat) o.sweat.children.forEach((d, i) => { const q = calm ? 0.3 : (t * 0.55 + i * 0.37) % 1; d.position.y = 0.24 - q * 0.42; d.scale.setScalar(Math.min(1, q * 6, (1 - q) * 5)); });
      const reach = push < 0.6 ? Math.sin(push / 0.6 * Math.PI) : 0;
      for (const arm of o.arms) { const s = arm.userData.side; arm.rotation.z = joy ? s * (2.6 + (calm ? 0 : Math.sin(t * 10) * 0.25)) : -s * (0.42 - sad * 0.2); arm.rotation.x = joy ? 0 : -1.32 - (s > 0 ? reach * 0.35 : 0) + sad * 0.25; }
      // An annoyed fold: lean back, slam the cards down, shake the head, then sulk.
      const f = since(o.fold), huff = p.folded && !p.ko && !joy && game === 'poker'; o.brows.visible = huff && f < 4.5;
      if (huff && f > 0.34 && o.huff) { o.huff = false; emoji(id, '💢'); }
      if (huff && f < 1.9 && !calm) {
        const part_ = (from, long) => ease(Math.max(0, Math.min(1, (f - from) / long))), back = part_(0, 0.28), slam = part_(0.28, 0.16), rest = part_(1.4, 0.5), mix = (a, b) => a + (b - a) * rest, shake = f > 0.55 ? Math.sin((f - 0.55) * 15) * (1 - rest) : 0;
        o.body.rotation.x = mix(-0.24 * back + 0.56 * slam, o.body.rotation.x); o.head.rotation.x = mix(-0.15 * back + 0.05 * slam, o.head.rotation.x); o.head.rotation.y += shake * 0.32; o.head.position.y = 1.45 - 0.08 * rest;
        for (const arm of o.arms) { arm.rotation.x = mix(-1.32 - 0.75 * back + 1.0 * slam, arm.rotation.x); arm.rotation.z = mix(-arm.userData.side * (0.42 - 0.3 * slam), arm.rotation.z); }
        o.mouth.rotation.z = 0; o.mouth.position.y = -0.2;
      }
      if (o.brows.visible) o.eyes.scale.y = Math.min(o.eyes.scale.y, 0.7);
    }
    for (const o of people.values()) {
      const gone = since(o.out), out = o.p.ko && gone < 90; o.down += ((out && gone > 1.1 ? 1 : 0) - o.down) * (calm ? 1 : soft(gone < 90 ? 9 : 4)); if (o.down < 0.002) o.down = 0;
      o.stars.visible = !!o.p.ko; if (!out && !o.down) continue;
      const k = o.down, dizzy = calm || k > 0.5 ? 0 : 1; o.body.position.y *= 1 - k; o.body.rotation.z = dizzy * Math.sin(t * 7) * 0.13 + k * 0.05;
      o.body.rotation.x = Math.acos(Math.min(1, (0.5 / o.size + 0.44) / 1.45)) * k + dizzy * Math.cos(t * 7) * 0.08; // far enough for the head to touch the table
      if (dizzy) o.head.rotation.set(0.1, Math.sin(t * 5) * 0.3, Math.sin(t * 7 + 1) * 0.3);
      if (k) { // the cheek on the table, the face where I can see it
        o.root.updateMatrixWorld(); aim.position.copy(o.root.position); aim.rotation.set(0, Math.atan2(cam.position.x - aim.position.x, cam.position.z - aim.position.z) + 0.25, 1.32, 'YXZ');
        lie.copy(o.body.quaternion).invert(); turn_.copy(o.root.quaternion).invert(); lie.multiply(turn_).multiply(aim.quaternion); o.head.quaternion.slerp(lie, k);
      }
      for (const arm of o.arms) { const s = arm.userData.side; arm.rotation.z = -s * 0.42 * (1 - k) + s * 0.75 * k; arm.rotation.x = -1.32 * (1 - k) - 1.95 * k; }
      const hx = Math.sin(o.body.rotation.x) * 1.45, hy = Math.cos(o.body.rotation.x) * 1.45 + 0.62; o.stars.position.set(0, hy, hx);
      o.stars.children.forEach((q, i) => { const a = i * Math.PI / 2 + (calm ? 0 : t * 2.6); q.position.set(Math.cos(a) * 0.5, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.5); q.lookAt(cam.position); });
    }
    peeking(t);
    thing?.frame(t);
    for (const c of cards.values()) step(c, t);
    for (const b of bets.values()) step(b.g, t);
    for (let i = moving.length - 1; i >= 0; i--) { step(moving[i], t); if (!moving[i].parent) moving.splice(i, 1); }
    if (spot.visible) spot.scale.setScalar(calm ? 1 : 1 + Math.sin(t * 4) * 0.06);
    if (party) {
      const e = t - party.t; if (e > 2.4) { party = null; bits.visible = false; } else if (e > 0) {
        bits.visible = true; party.d.forEach(([x, y, z, q], i) => { dummy.position.set(party.v.x + x * e * 1.3, Math.max(0.05, party.v.y + y * e - 2 * e * e), party.v.z + z * e * 1.3); dummy.rotation.set(q + e * 5, q + e * 4, q); dummy.scale.setScalar(e > 2 ? (2.4 - e) / 0.4 : 1); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); }); bits.instanceMatrix.needsUpdate = true;
      }
    }
    for (const c of own) if (t > c.userData.at) { place(c, c.userData.set ? soft(9) : soft(7)); if (t > c.userData.at + 1) c.userData.set = true; }
    const toss = since(threw) < 0.45 && !calm ? Math.sin(since(threw) / 0.45 * Math.PI) * 0.5 * handAt.k : 0;
    for (const f of fists.children) { f.position.x += (f.userData.x - f.position.x) * soft(9); f.position.y += (f.userData.y + (calm ? 0 : Math.sin(t * 1.5) * 0.012) + toss - f.position.y) * soft(toss ? 16 : 9); }
    names();
    if (tick % 3 === 1 && lamp.castShadow) r.shadowMap.needsUpdate = true;
    r.clear(); r.render(scene, cam); r.clearDepth(); r.render(front, hold);
  }
  // Names follow the heads. Two that would cover each other move apart; people out of sight have none.
  const behind = (p, w = (handAt.k * CW * (0.5 + own.length * 0.45)) / half_() * size.h / 2) => own.length > 0 && p.y > size.h * (1 - (handAt.y + 0.5 * CH * handAt.k + half_()) / 2 / half_()) - 8 && Math.abs(p.x - size.w / 2) < w; // under my own cards
  function names() {
    const blocked = [...cardBoxes(cam, false), ...handBoxes()], area = { x0: 2, y0: size.top + 2, x1: size.w - 2, y1: size.h - size.bottom - 2 };
    // Puts a label where it is wanted, or as near as it can be without covering a card or another label.
    const label = (e, p) => {
      if (!p) return put(e, null);
      if (!e.w) { e.w = e.offsetWidth; e.h = e.offsetHeight; }
      const q = e.spot = freePlace(p.x, p.y, e.w, e.h, blocked, area, e.spot); blocked.push(tagBox(q.x, q.y, e.w, e.h)); put(e, q);
    };
    const l = [];
    for (const o of people.values()) { HEAD.copy(o.root.position); HEAD.y += (2.08 - 0.42 * o.down) * o.size; if (o.down) { const f = o.root.rotation.y, d = o.down * 0.9 * o.size; HEAD.x += Math.sin(f) * d; HEAD.z += Math.cos(f) * d; } const p = project(HEAD), e = o.tag; if (!p) { put(e, null); continue; } if (!e.w) { e.w = e.offsetWidth; e.h = e.offsetHeight; } p.e = e; p.w = e.w; p.h = e.h; p.y -= 12; p.x = Math.max(p.w / 2 + 3, Math.min(size.w - p.w / 2 - 3, p.x)); l.push(p); }
    l.sort((a, b) => b.y - a.y || a.x - b.x);
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) if (Math.abs(l[i].x - l[j].x) < (l[i].w + l[j].w) / 2 && Math.abs(l[i].y - l[j].y) < (l[i].h + l[j].h) / 2) l[i].y = l[j].y - (l[i].h + l[j].h) / 2 - 1;
    for (const p of l) label(p.e, p);
    if (own_) put(own_, { x: size.w / 2, y: size.h - size.bottom - 26 });
    if (potTag) { const p = pot && project(HEAD.copy(pot.position).setY(0.02)); if (p) p.y += 22; label(potTag, p); }
    for (const b of bets.values()) { HEAD.copy(b.v).setY(0.02); const p = project(HEAD); if (p) p.y += 15; label(b.tag, p && b.id === now?.me && behind(p, size.w * 0.36) ? null : p); }
    for (const h of heaps.values()) { let p = project(HEAD.copy(h.v).setY(0.02)); if (p && h.id !== now?.me && behind(p)) { HEAD.z -= h.deep; p = project(HEAD); } if (p) p.y += h.id === now?.me ? 10 : 3; label(h.tag, p); }
  }
  function emoji(id, e) {
    const o = people.get(id), el = tagFor('emo3'); el.innerHTML = '<span></span>'; el.firstChild.textContent = e;
    const p = o && project(HEAD.copy(o.root.position).setY(o.root.position.y + 1.6 * o.size)); put(el, p || { x: size.w / 2, y: size.h - size.bottom - 120 }); setTimeout(() => el.remove(), 2600);
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) onLost(); });
  raf = requestAnimationFrame(frame);
  return {
    update,
    /** Pixels at the top and bottom that are covered by buttons. */
    inset(top, bottom) { if (top === size.top && bottom === size.bottom) return; size.top = top; size.bottom = bottom; seatMe(); },
    emoji,
    /** A comic bubble above somebody's head, or in the middle for me. */
    shout(id, words) {
      const o = people.get(id), el = tagFor('boom'); el.innerHTML = words; el.shout = o || 1; const t0 = clock();
      const stay = () => { if (dead || clock() - t0 > 2.6) return el.remove(); const at_ = o && project(HEAD.copy(o.root.position).setY(o.root.position.y + 1.25 * o.size)); if (at_) at_.x = Math.max(90, Math.min(size.w - 90, at_.x)); put(el, at_ || { x: size.w / 2, y: (size.h - size.bottom) * 0.55 }); requestAnimationFrame(stay); }; stay();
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
