// The drawings of Lagoon Mystery: seven Carnival masks, seven objects, seven places and the island. Ours, as SVG.
const svg = (body, cls) => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const eyes = (y = 25, c = '#14252b') => `<path d="M12 ${y}q5-5 10 0q-5 4-10 0zM26 ${y}q5-5 10 0q-5 4-10 0z" fill="${c}"/>`;
const MASKS = [
  // Zaira, acrobat: an eye mask with plumes
  `<path d="M24 20C20 8 12 4 7 3c1 7 4 13 11 17zM24 20C28 8 36 4 41 3c-1 7-4 13-11 17z" fill="#f2b632"/><path d="M24 20C22 11 22 6 24 1c2 5 2 10 0 19z" fill="#e4572e"/><path d="M4 20c7-3 14-2 20 1c6-3 13-4 20-1c1 11-5 19-12 18c-4-1-6-4-8-7c-2 3-4 6-8 7C9 39 3 31 4 20z" fill="#12a594"/><path d="M4 20c7-3 14-2 20 1c6-3 13-4 20-1" fill="none" stroke="#f2b632" stroke-width="2"/>${eyes(27, '#fff')}`,
  // Corvi, doctor: a long beak under a wide hat
  `<path d="M3 17h38v4H3z" fill="#1d2429"/><path d="M11 17c0-9 4-13 11-13s11 4 11 13z" fill="#2f3a41"/><path d="M11 21h23c0 6 0 7 0 9C32 38 22 41 4 45c4-8 7-15 7-24z" fill="#efe3c8"/><path d="M4 45c8-7 17-10 25-11" fill="none" stroke="#a8946a" stroke-width="1.5"/><circle cx="25" cy="27" r="4.5" fill="#14252b"/><circle cx="25" cy="27" r="5.5" fill="none" stroke="#a8946a" stroke-width="1.5"/>`,
  // Nives, glassblower: a pale face of cut glass
  `<path d="M24 3L40 13v16L24 46L8 29V13z" fill="#d9f1fb"/><path d="M24 3v43L8 29V13z" fill="#9fd3ec"/><path d="M24 3L8 13l16 7l16-7zM24 46l-5-12h10z" fill="#62aed4"/>${eyes(26)}<path d="M21 36q3 2 6 0" stroke="#c2395b" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M34 30q3 4 0 5.500q-3-1.500 0-5.500z" fill="#2c7fb0"/>`,
  // Remigi, boatman: a straw hat over a dark mask
  `<ellipse cx="24" cy="17" rx="22" ry="5.500" fill="#e9c46a"/><path d="M13 16V7q11-4 22 0v9q-11 4-22 0z" fill="#f3d78c"/><path d="M13 12q11 4 22 0v4q-11 4-22 0z" fill="#c1272d"/><path d="M36 14l6 11l-4-1l-1 4z" fill="#c1272d"/><path d="M10 21q14 4 28 0v6c0 11-6 18-14 18S10 38 10 27z" fill="#f0b88d"/><path d="M10 22q14 4 28 0v8q-8 3-14-1q-6 4-14 1z" fill="#24405e"/>${eyes(26, '#fff')}<path d="M17 37q7 5 14 0q-3-3-7-1q-4-2-7 1z" fill="#3b2a20"/>`,
  // Olimpia, salt merchant: a crown comb and a veil of lace
  `<path d="M9 17L6 4l8 5l4-7l6 6l6-6l4 7l8-5l-3 13z" fill="#e3b23c"/><path d="M9 16h30v12c0 10-7 18-15 18S9 38 9 28z" fill="#f7ead9"/><path d="M9 16h30v15q-7 5-15 5T9 31z" fill="#7b3fa0"/><path d="M9 31q3.700 5 7.500 3q3.700 4 7.500 2q3.700 2 7.500-2q3.700 2 7.500-3" fill="none" stroke="#e3b23c" stroke-width="1.800"/>${eyes(25, '#fff')}<circle cx="24" cy="18" r="2.500" fill="#e3b23c"/><path d="M20 40q4 3 8 0q-4-3-8 0z" fill="#b3203c"/>`,
  // Squama, fishmonger: a fish with open fins
  `<path d="M24 2c5 4 7 7 7 11H17c0-4 2-7 7-11zM8 20L1 13v22l7-6zM40 20l7-7v22l-7-6z" fill="#c84b12"/><path d="M24 9c11 0 17 7 17 16S33 45 24 45S7 34 7 25S13 9 24 9z" fill="#f28a2e"/><path d="M14 34q5-4 10 0q5-4 10 0M17 39q3.500-3 7 0q3.500-3 7 0" stroke="#c84b12" stroke-width="2" fill="none"/><circle cx="15.500" cy="23" r="5.500" fill="#fff"/><circle cx="32.500" cy="23" r="5.500" fill="#fff"/><circle cx="16.500" cy="23" r="2.600" fill="#14252b"/><circle cx="31.500" cy="23" r="2.600" fill="#14252b"/>`,
  // Ludo, puppeteer: a hat with two bells, a face of two halves
  `<path d="M24 20C18 6 8 6 3 15c5-1 8 2 9 8z" fill="#2f9e44"/><path d="M24 20C30 6 40 6 45 15c-5-1-8 2-9 8z" fill="#c92a4b"/><circle cx="4" cy="17" r="3.200" fill="#f2c230"/><circle cx="44" cy="17" r="3.200" fill="#f2c230"/><path d="M24 17c-8 0-13 2-13 9c0 11 6 19 13 20z" fill="#fff"/><path d="M24 17c8 0 13 2 13 9c0 11-6 19-13 20z" fill="#2b2d42"/><path d="M12 26q5-5 10 0q-5 4-10 0z" fill="#2b2d42"/><path d="M26 26q5-5 10 0q-5 4-10 0z" fill="#fff"/><path d="M17 36q3 4 7 4" stroke="#c92a4b" stroke-width="2.400" fill="none"/><path d="M31 36q-3 4-7 4" stroke="#ff8fa3" stroke-width="2.400" fill="none"/>`,
];
const THINGS = [
  `<ellipse cx="24" cy="30" rx="19" ry="13" fill="#a85a1e"/><ellipse cx="24" cy="26" rx="18" ry="12" fill="#d98a3d"/><path d="M9 24q6 4 10 0q5 5 10 1q6 3 10-2q-2-9-15-9T9 24z" fill="#fff6ea"/><path d="M33 3c6 2 7 8 2 12c-5-3-6-8-2-12z" fill="#62b53a"/><path d="M14 27v6M30 28v5" stroke="#62b53a" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="20" r="2" fill="#7a3f12"/><circle cx="28" cy="19" r="2" fill="#7a3f12"/>`,
  `<path d="M17 20L42 45L14 23z" fill="#9fd3ec" stroke="#3f8fb8" stroke-width="1.500" stroke-linejoin="round"/><circle cx="13" cy="15" r="11" fill="#3aa3c9"/><circle cx="13" cy="15" r="6" fill="#d8405f"/><path d="M8 10q3-4 7-3" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>`,
  `<path d="M43 5L29 19" stroke="#b07a42" stroke-width="5" stroke-linecap="round"/><path d="M29 15l-2 4l5 1l-2 4" stroke="#6e4720" stroke-width="2" fill="none"/><path d="M24 21l-3 2l4 1l-1 4L13 43q-5 3-8 0t0-8z" fill="#c98f52" stroke="#8a5a2b" stroke-width="1.500"/><path d="M9 39L21 27" stroke="#8a5a2b" stroke-width="1.500"/>`,
  `<path d="M6 42L33 15" stroke="#8a5a2b" stroke-width="4.500" stroke-linecap="round"/><path d="M45 3L40 20l-5-4l-3-3l-4-5z" fill="#8fa1ac"/><path d="M45 3L33 15" stroke="#4f616c" stroke-width="2"/><path d="M12 36q-9-8-4-15t12 3" fill="none" stroke="#d9a441" stroke-width="2.500"/>`,
  `<path d="M21 3h6v24h-6z" fill="#77868f"/><path d="M24 2a5 5 0 110 10a5 5 0 110-10z" fill="none" stroke="#4f616c" stroke-width="3"/><circle cx="24" cy="33" r="12" fill="#8a6a1f"/><circle cx="23" cy="32" r="11" fill="#d6a936"/><path d="M15 30q2-7 8-7" stroke="#fff3c4" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  `<path d="M14 30v17" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><path d="M11 15h14v19H11z" fill="#d8345f"/><path d="M11 20h14v4H11zM11 28h14v4H11z" fill="#fff"/><path d="M18 2l9 13H9z" fill="#2a63b8"/><path d="M22 35q4 4 9 2" stroke="#555" stroke-width="2" fill="none"/><path d="M37 29l2 5l5-2l-2 5l5 2l-5 2l2 5l-5-2l-2 4l-2-4l-5 2l2-5l-5-2l5-2l-2-5l5 2z" fill="#f5b921"/>`,
  `<path d="M6 10q18 9 36 0q2 20-9 31q-9 6-18 0Q4 30 6 10z" fill="#cfe6e4" stroke="#2f7f79" stroke-width="2"/><path d="M14 13l20 26M24 14l12 17M34 13L14 39M24 14L11 31M9 20l15 23M39 20L24 43" stroke="#2f7f79" stroke-width="1.600"/><g fill="#e4572e"><circle cx="6" cy="10" r="4"/><circle cx="18" cy="14" r="4"/><circle cx="30" cy="14" r="4"/><circle cx="42" cy="10" r="4"/></g>`,
];
const PLACES = [
  `<path d="M3 36h42v4H3z" fill="#8a5a2b"/><path d="M9 20v26M39 20v26" stroke="#6e4720" stroke-width="4"/><path d="M9 20v5M39 20v5" stroke="#d8345f" stroke-width="4"/><path d="M13 30h22l-4 6H17z" fill="#24405e"/><path d="M24 8v22" stroke="#6e4720" stroke-width="2"/><path d="M25 9l10 15H25z" fill="#fff6ea"/><path d="M1 44q4-3 8 0t8 0t8 0t8 0t8 0t7 0" stroke="#62aed4" stroke-width="2.500" fill="none"/>`,
  `<path d="M6 24h36v20H6z" fill="#b8613a"/><path d="M3 25L24 10l21 15z" fill="#7d3a20"/><path d="M34 4h6v16l-6-4z" fill="#8f4a2c"/><path d="M16 44V33q8-9 16 0v11z" fill="#3b1c10"/><path d="M19 44q-2-7 5-12q7 5 5 12z" fill="#ff9d2e"/><path d="M22 44q-1-4 2-7q3 3 2 7z" fill="#ffe27a"/>`,
  `<path d="M6 16h36v28H6z" fill="#e6c9a0"/><path d="M4 8h40l2 11H2z" fill="#d8345f"/><path d="M13 8h7l-1 11h-8zM28 8h7l2 11h-8z" fill="#fff"/><path d="M11 25h26v13H11z" fill="#3a2a52"/><path d="M15 29q5-2 9 1q4-3 9-1q0 6-5 6q-3 0-4-2q-1 2-4 2q-5 0-5-6z" fill="#f2c230"/>`,
  `<path d="M16 18h16v28H16z" fill="#c9773f"/><path d="M14 16h20v4H14zM14 32h20v2H14z" fill="#f2e3c6"/><path d="M24 1l9 15H15z" fill="#3f8f78"/><path d="M20 30v-5q4-5 8 0v5z" fill="#3b1c10"/><path d="M22 29q0-4 2-4t2 4z" fill="#f2c230"/><circle cx="24" cy="39" r="3.500" fill="#fff"/><path d="M24 37v2h2" stroke="#222" fill="none"/>`,
  `<path d="M7 20h34v8H7z" fill="#f0b88d"/><path d="M4 8h40l-3 12q-4 4-8.500 0q-4.200 4-8.500 0q-4.200 4-8.500 0Q11 24 7 20z" fill="#2f8fb0"/><path d="M14 8h7l-1 13q-3 2-6-1zM28 8h7l-1 13q-3 2-5 0z" fill="#fff"/><path d="M5 31h38v13H5z" fill="#8a5a2b"/><path d="M10 34q8-6 16 1l5-4v9l-5-4q-8 7-16-2z" fill="#dff1f7"/><circle cx="14" cy="34" r="1.300" fill="#14252b"/>`,
  `<path d="M5 6h38v38H5z" fill="#7a1f3d"/><path d="M10 14h28v20H10z" fill="#ffe9b0"/><path d="M10 14h11q0 12-11 18zM38 14H27q0 12 11 18z" fill="#d8345f"/><path d="M5 6h38v7q-4.800 5-9.500 0q-4.800 5-9.500 0q-4.800 5-9.500 0Q9.800 18 5 13z" fill="#f2c230"/><circle cx="24" cy="24" r="3.500" fill="#f0b88d"/><path d="M19 34q5-12 10 0z" fill="#2a63b8"/><path d="M24 14v6" stroke="#555"/>`,
  `<path d="M5 20h38v24H5z" fill="#9aa7ad"/><path d="M2 21L24 6l22 15z" fill="#5d6f80"/><path d="M15 44V27h18v17z" fill="#3a4650"/><path d="M12 44q12-22 24 0z" fill="#fff"/><path d="M19 39q5-8 9 0" stroke="#c9d6dc" stroke-width="2" fill="none"/>`,
];
/** The picture of a card, 0..20. */
export const pic = (c, cls = 'pic') => svg([...MASKS, ...THINGS, ...PLACES][c] || '', cls);
/** Where each place lies on the map, in hundredths of its width and height. */
export const SPOTS = [[50, 85], [19, 15], [81, 15], [50, 46], [17, 53], [83, 43], [81, 73]];
const W = 360, H = 390, at = p => [SPOTS[p][0] * W / 100, SPOTS[p][1] * H / 100];
const SHAPE = ['M-56-22Q-20-46 30-38T60 0T20 36T-46 30T-56-22z', 'M-60-16Q-30-50 20-42T58-6T36 34T-34 38T-60-16z', 'M-58-20Q-28-44 24-44T60 4T26 38T-40 34T-58-20z', 'M-54-30Q-10-56 38-36T58 14T10 42T-50 26T-54-30z', 'M-54-26Q-20-50 28-38T56 8T14 44T-48 30T-54-26z', 'M-58-14Q-36-48 16-42T56-8T36 36T-30 38T-58-14z', 'M-60-10Q-34-46 22-40T58 2T22 40T-42 34T-60-10z'];
/* ---------- night on the lagoon ---------- */
const tree = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-1.500 0h3v6h-3z" fill="#4a3220"/><circle r="6" cy="-3" fill="#2f5f48"/><circle r="3.500" cx="-2" cy="-5" fill="#417a5c"/></g>`;
const lamp = (x, y) => `<g transform="translate(${x} ${y})"><circle r="11" fill="url(#glow)"/><path d="M0 0v10" stroke="#2b1d14" stroke-width="1.800"/><circle r="2.600" fill="#ffe9a0"/></g>`;
const hut = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-6 0h12v8H-6z" fill="${c}"/><path d="M-8 0L0-7L8 0z" fill="#5b2e24"/><path d="M-1.500 3h3v5h-3z" fill="#ffd978"/></g>`;
const DECOR = [tree(-43, 2) + tree(42, 10, .8) + lamp(36, -18), hut(-40, -4, '#c98a62') + tree(38, 14) + lamp(30, -22), tree(-42, 4, .9) + hut(-34, 22, '#b9a3c9') + lamp(-36, -18), tree(-38, 12) + hut(38, -12, '#d2a35f') + lamp(-34, -12), hut(38, -14, '#8fb0b8') + tree(-38, -14) + lamp(32, 20), tree(-42, 6) + tree(42, 16, .8) + lamp(-34, -18), hut(-38, -4, '#a7b0a0') + tree(40, 12) + lamp(34, -18)];
const scene = h => `<defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17495c"/><stop offset=".45" stop-color="#0f3a4b"/><stop offset="1" stop-color="#0a2735"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#ffdf8a" stop-opacity=".85"/><stop offset="1" stop-color="#ffdf8a" stop-opacity="0"/></radialGradient><linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d9a72"/><stop offset="1" stop-color="#3e6b54"/></linearGradient><linearGradient id="home" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc92"/><stop offset="1" stop-color="#d3a850"/></linearGradient></defs>
  <rect width="${W}" height="${h}" fill="url(#water)"/><g transform="translate(186 20)"><circle r="40" fill="url(#glow)" opacity=".45"/><circle r="11" fill="#fdf3cf"/><circle cx="-3" cy="-2" r="2" fill="#e8d9a5"/><circle cx="4" cy="3" r="1.500" fill="#e8d9a5"/></g>
  <g fill="#fdf3cf">${[[18, 5], [11, 13], [22, 21], [13, 29], [7, 37]].map(([w, y], k) => `<ellipse cx="${186 + (k % 2 ? 3 : -2)}" cy="${40 + y}" rx="${w}" ry="1.800" opacity="${.34 - k * .05}"/>`).join('')}</g>`;
const islet = (p, here) => `<path d="${SHAPE[p]}" transform="translate(0 6)" fill="#061c26" opacity=".7"/><path d="${SHAPE[p]}" transform="scale(1.040)" fill="#c9b98a"/><path d="${SHAPE[p]}" transform="scale(.96)" fill="url(#${p === here ? 'home' : 'grass'})"/><g>${DECOR[p]}</g>`;
/** A boat rowing about, only for show. */
const rower = (x, y) => `<g class="rower" transform="translate(${x} ${y})"><path d="M-13 0q13 8 26 0l-3 5q-10 4-20 0z" fill="#1b1410"/><path d="M-13 0l-3-5M13 0l3-5" stroke="#1b1410" stroke-width="2"/><circle cy="-7" r="2.500" fill="#f0b88d"/><path d="M-2.500-4h5l1 6h-7z" fill="#d8345f"/><path d="M2-3l9 9" stroke="#b07a42" stroke-width="1.500"/></g>`;

/* ---------- the map for the dice: smaller islets, longer paths ---------- */
const DH = 400, DSPOT = [[128, 340], [56, 46], [293, 50], [177, 174], [52, 192], [296, 166], [288, 285]], BEND = [-14, 10, -10, 16, 12, 10, -8, 0, 10];
export const DSPOTS = DSPOT.map(([x, y]) => [x * 100 / W, y * 100 / DH]);
/** A point of path e, k steps of n from its first end: the steps lie on the water between the two islets. */
function on(e, k, n, bridges) {
  const [a, b] = bridges[e], [x, y] = DSPOT[a], [u, v] = DSPOT[b], L = Math.hypot(u - x, v - y), cx = (u - x) / L, cy = (v - y) / L;
  const edge = 1 / Math.hypot(cx / 52, cy / 37), t = (edge + (L - 2 * edge) * k / n) / L, h = BEND[e] * 4 * t * (1 - t);
  return [x + (u - x) * t - cy * h, y + (v - y) * t + cx * h];
}
/** Where a pawn on a path stands, in hundredths of the map. */
export const stepAt = (e, k, n, bridges) => { const [x, y] = on(e, k, n, bridges); return [x * 100 / W, y * 100 / DH]; };
/** The island with a path of steps for each bridge. `lit(e, k)`: this step can be reached now. */
export const paths = (bridges, steps, here, lit) => `<svg class="sea" viewBox="0 0 ${W} ${DH}" aria-hidden="true">${scene(DH)}
  <g stroke="#2b6b7d" stroke-width="1.500" opacity=".7" fill="none" stroke-linecap="round">${[[150, 85], [14, 112], [110, 245], [215, 370], [24, 300], [215, 235], [104, 118], [300, 360]].map(([x, y]) => `<path d="M${x} ${y}q8-6 16 0t16 0t16 0"/>`).join('')}</g>
  ${rower(232, 352)}
  ${bridges.map((_, e) => `<polyline points="${Array.from({ length: 13 }, (_, k) => on(e, k, 12, bridges).map(v => v.toFixed(1))).join(' ')}" fill="none" stroke="#3b2a20" stroke-width="7" stroke-linecap="round"/>`).join('')}
  ${SHAPE.map((_, p) => `<g transform="translate(${DSPOT[p]}) scale(.84)">${islet(p, here)}</g>`).join('')}
  ${bridges.map((_, e) => Array.from({ length: steps[e] - 1 }, (_, k) => { const [x, y] = on(e, k + 1, steps[e], bridges); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.800" fill="${lit(e, k + 1) ? '#ffcf3f' : '#e2c79a'}" stroke="#3b2a20" stroke-width="1.500"/>`; }).join('')).join('')}</svg>`;
/** A die showing n. */
export const die = n => `<svg class="die" viewBox="0 0 30 30" role="img" aria-label="${n}"><rect x="1" y="1" width="28" height="28" rx="7" fill="#fff"/>${[[15, 15, n % 2], [8, 8, n > 1], [22, 22, n > 1], [22, 8, n > 3], [8, 22, n > 3], [8, 15, n === 6], [22, 15, n === 6]].filter(d => d[2]).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.800" fill="#134e4a"/>`).join('')}</svg>`;

/** Water, islets and bridges. `on`: the bridges that can be crossed now, from `here`. */
export const island = (bridges, here, on = []) => `<svg class="sea" viewBox="0 0 ${W} ${H}" aria-hidden="true">${scene(H)}
  <g stroke="#2b6b7d" stroke-width="1.500" opacity=".7" fill="none" stroke-linecap="round">${[[20, 130], [250, 24], [150, 120], [20, 350], [210, 290], [300, 385], [110, 300], [255, 130], [60, 395], [165, 25]].map(([x, y]) => `<path d="M${x} ${y}q8-6 16 0t16 0t16 0"/>`).join('')}</g>
  ${rower(300, 340)}
  ${SHAPE.map((_, p) => `<g transform="translate(${at(p)})">${islet(p, here)}</g>`).join('')}
  ${bridges.map(([a, b]) => { const [x, y] = at(a), [u, v] = at(b), L = Math.hypot(u - x, v - y), r = L > 150 ? .32 : .36, f = t => `${(x + (u - x) * t).toFixed(1)} ${(y + (v - y) * t).toFixed(1)}`, lit = on.includes(a === here ? b : b === here ? a : -1), d = `M${f(r)}L${f(1 - r)}`;
    return `<path d="${d}" stroke="#3b2a20" stroke-width="17"/><path d="${d}" stroke="${lit ? '#ffcf3f' : '#c79f6b'}" stroke-width="12"/><path d="${d}" stroke="#7a5630" stroke-width="12" stroke-dasharray="1.500 5"/>`; }).join('')}</svg>`;
