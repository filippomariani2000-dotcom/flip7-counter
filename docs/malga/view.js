// The screens of Malga: the village with its places, the farm on its mountain, the other farms, what each season brought and the final score.
import * as G from './game.js';
import { GOOD, ANIMAL, PLOT, LEVEL, PLACE, SHOP, TALENT, PRIZE, WHY, LINES, WORTHS, GRAND_RULE, GRAND_WORTHS } from './text.js';

const SEASON = [['🌱', 'Spring'], ['☀️', 'Summer'], ['🍂', 'Autumn'], ['❄️', 'Winter']];
const COLORS = ['#1d4ed8', '#b91c1c', '#15803d', '#7e22ce', '#b45309', '#0f766e', '#be185d', '#4d5d11', '#334155', '#78350f'];
const TABS = [['village', '🏘️', 'Village'], ['farm', '🏔️', 'My farm'], ['all', '🗺️', 'All farms']];

/* ---------- what this phone has open ---------- */
let tab = 'village', sel = null, job = null, jump = false, reveal = false;
const keyOf = x => `${x.t.g}.${x.st.r}.${x.st.turn}`;
const playing = x => x.st.order.includes(x.me);
const mine = x => x.st.ph === 'play' && x.st.turn === x.me;
/** Drops a selection of an earlier turn, and opens the right tab when a job starts or ends. */
function sync(x) {
  const st = x.st, d = mine(x) && st.doing, now = d ? `${keyOf(x)}.${d.a}` : null;
  if (sel && sel.key !== keyOf(x)) sel = null;
  if (now !== job) {
    if (d) { tab = d.a === 'land' ? 'farm' : 'village'; sel = null; jump = true; } else if (job?.endsWith('.land')) { tab = 'village'; jump = true; }
    job = now;
  }
  if (!playing(x) && tab === 'farm') tab = 'village';
}

/* ---------- small pieces ---------- */
const ic = e => `<i class="ic" aria-hidden="true">${e}</i>`;
const sr = t => `<span class="sr">${t}</span>`;
/** A good or animal with its number; `sign` goes before the number. */
const gd = (k, n, sign = '') => `<span class="gd">${ic(GOOD[k][0])}<b>${sign}${n}</b>${sr(GOOD[k][1])}</span>`;
const an = (k, n, sign = '') => `<span class="gd">${ic(ANIMAL[k][0])}<b>${sign}${n}</b>${sr(ANIMAL[k][2])}</span>`;
const cost = c => Object.entries(c).map(([k, n]) => gd(k, n)).join('');
const colorOf = (x, id) => COLORS[Math.max(0, Object.values(x.s.players).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).findIndex(p => p.id === id)) % COLORS.length];
const dot = (x, id) => `<i class="who" style="--p:${colorOf(x, id)}" translate="no" aria-hidden="true">${x.esc(([...x.whoText(id)][0] || '?').toUpperCase())}</i>`;
const nm = (x, id) => `<b class="nm" translate="no">${x.who(id)}</b>`;
const tag = (x, id) => `${dot(x, id)}${nm(x, id)}`;
const names = (x, ids) => { const l = ids.map(x.who); return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]; };

/* ---------- the art of the plots ---------- */
const fir = (a, b, s) => `<path d="M${a} ${b - 22 * s}l${8 * s} ${11 * s}h${-4 * s}l${8 * s} ${10 * s}h${-24 * s}l${8 * s} ${-10 * s}h${-4 * s}z" fill="#1f5a36"/><rect x="${a - 2 * s}" y="${b - s}" width="${4 * s}" height="${6 * s}" fill="#6b4423"/>`;
const rock = (d, c) => `<path d="${d}" fill="${c}" stroke="#55606a" stroke-width="1.5" stroke-linejoin="round"/>`;
const FURROWS = '<path d="M0 10q30-5 60 0M0 23q30-5 60 0M0 36q30-5 60 0M0 49q30-5 60 0" stroke="#7a4a22" stroke-width="4" fill="none"/>';
const flower = (a, b, c) => `<circle cx="${a}" cy="${b}" r="3.6" fill="${c}"/><circle cx="${a}" cy="${b}" r="1.3" fill="#e08a00"/>`;
const apple = (a, b) => `<circle cx="${a}" cy="${b}" r="2.8" fill="#d62828"/>`;
const tree = (a, b) => `<rect x="${a - 2}" y="${b + 6}" width="4" height="9" fill="#6b4423"/><circle cx="${a}" cy="${b}" r="11" fill="#2f7d3a"/>${apple(a - 5, b - 2)}${apple(a + 4, b - 5)}${apple(a + 3, b + 5)}`;
const ART = [
  ['#a7c463', '<path d="M8 20l3-8 3 8M30 40l3-9 3 9M44 17l3-7 3 7M13 50l3-8 3 8M46 48l3-7 3 7" stroke="#5f8a2c" stroke-width="2" fill="none"/>'],
  ['#8fb262', fir(16, 36, .95) + fir(43, 30, .85) + fir(32, 52, 1)],
  ['#b3bd8b', rock('M6 44l7-17 13-4 9 12-4 11z', '#9aa4ac') + rock('M30 30l9-16 13 5 3 14-12 5z', '#b9c1c7') + rock('M33 52l5-10 12-1 6 11z', '#8b959e')],
  ['#b07a46', FURROWS],
  ['#a9713f', FURROWS + '<path d="M9 16v-6m0 3l-4-3m4 3l4-3M29 14v-6m0 3l-4-3m4 3l4-3M49 16v-6m0 3l-4-3m4 3l4-3M17 42v-6m0 3l-4-3m4 3l4-3M39 41v-6m0 3l-4-3m4 3l4-3M9 29v-6M29 27v-6M49 29v-6" stroke="#b6e23a" stroke-width="2.6" fill="none"/>'],
  ['#c3da6c', flower(11, 13, '#fff') + flower(32, 22, '#f472b6') + flower(50, 11, '#fff') + flower(18, 37, '#8b5cf6') + flower(45, 36, '#fff') + flower(30, 49, '#facc15') + flower(9, 53, '#f472b6')],
  ['#8cb955', '<path d="M3 8h54M3 16h54M3 49h54M3 56h54" stroke="#a2703f" stroke-width="2.5"/><path d="M6 3v17M22 3v17M38 3v17M54 3v17M6 44v15M22 44v15M38 44v15M54 44v15" stroke="#7c5330" stroke-width="4"/>'],
  ['#b7d47a', '<path d="M0 55h60" stroke="#8aa94a" stroke-width="10"/>' + tree(17, 23) + tree(43, 20) + tree(30, 42)],
];
const art = p => `<svg viewBox="0 0 60 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="60" fill="${ART[p][0]}"/>${ART[p][1]}</svg>`;
const PEAKS = '<svg class="peaks" viewBox="0 0 360 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V62L55 20l38 34 62-50 58 52 34-30 55 44 28-22 30 24v18z" fill="#8aa3b8"/><path d="M155 4l24 21-11-4-8 9-9-8-14 5zM55 20l17 15-9-2-6 7-7-6-8 3zM247 26l17 14-9-2-6 6-6-5-8 3z" fill="#fff"/><path d="M0 90V74l70-20 66 30 80-34 66 30 78-22v32z" fill="#6f9160"/></svg>';
const RIVER = '<svg class="river" viewBox="0 0 360 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8q30-9 60 0t60 0t60 0t60 0t60 0t60 0V30H0z" fill="#3b8fd0"/><path d="M12 17q15-6 30 0t30 0M130 22q15-6 30 0t30 0M245 16q15-6 30 0t30 0" stroke="#d5ecfa" stroke-width="2.5" fill="none"/></svg>';

/* ---------- a farm on its mountain ---------- */
/** `pick`: the wild plots can be tapped; `on` is the chosen one. */
function mountain(x, f, { mini = false, pick = false, on = -1 } = {}) {
  const beasts = ['k', 'g', 's', ...(f.big ? ['p'] : [])].flatMap(k => Array(f.an[k]).fill(ANIMAL[k][0])), levels = f.p.length / G.WIDE;
  const cell = (p, i) => {
    const here = p === G.PASTURE ? beasts.splice(0, G.HIGH(i) ? 3 : 2) : [];
    const yields = mini ? '' : p === G.FIELD || p === G.SOWN ? `<span class="yl">${gd('r', G.ryeOf(f, i))}</span>` : p === G.MEADOW ? `<span class="yl">${gd('h', G.hayOf(f, i))}</span>` : p === G.ORCHARD ? `<span class="yl">${gd('a', G.applesOf(f, i))}</span>` : '';
    const inside = `${art(p)}${here.length ? `<span class="beasts" aria-hidden="true">${here.join('')}</span>` : ''}${yields}`;
    return pick && G.wild(p) ? `<button type="button" class="plot pick" data-do="plot" data-arg="${i}" aria-pressed="${on === i}" aria-label="${PLOT[p]}">${inside}</button>`
      : `<div class="plot ${pick ? 'dim' : ''}" role="img" aria-label="${PLOT[p]}">${inside}</div>`;
  };
  return `<div class="mount ${mini ? 'mini' : ''}${levels > 3 ? ' river4' : ''}">${mini ? '' : PEAKS}${Array.from({ length: levels }, (_, r) => `<div class="ter t${r}">${mini ? '' : `<span class="lv">${LEVEL[r]}</span>`}<div class="row">${f.p.slice(r * 4, r * 4 + 4).map((p, j) => cell(p, r * 4 + j)).join('')}</div></div>`).join('')}${levels > 3 ? RIVER : ''}</div>`;
}
/** The animals that are not on a pasture: they stand in the big stall. */
function stalled(f) {
  let n = Math.max(0, G.herd(f) - f.p.reduce((a, p, i) => a + (p === G.PASTURE ? (G.HIGH(i) ? 3 : 2) : 0), 0));
  return [...(f.big ? ['p'] : []), 's', 'g', 'k'].flatMap(k => { const u = Math.min(n, f.an[k]); n -= u; return Array(u).fill(ANIMAL[k][0]); }).join('');
}
const herdLine = f => G.kinds(f).map(k => an(k, f.an[k])).join('');
const shopTags = f => (f.b.length ? `<p class="works">${f.b.map(b => `<span>${ic(SHOP[b][0])}<b>${SHOP[b][1]}</b></span>`).join('')}</p>` : '<p class="note">No workshops yet</p>');
const talentTag = f => (f.t ? `<p class="talent">${ic(TALENT[f.t][0])}<span><b>${TALENT[f.t][1]}</b><small>${TALENT[f.t][2]}</small></span></p>` : '');
const goodsRow = (f, cls = '') => `<ul class="goods ${cls}${f.big ? ' nine' : ''}">${G.goods(f).map(k => `<li>${ic(GOOD[k][0])}<b>${f.g[k]}</b>${sr(GOOD[k][1])}</li>`).join('')}</ul>`;

/* ---------- the top of the body: goods and winter ---------- */
function stock(x) {
  const st = x.st, f = st.f[x.me], n = G.needs(f), rye = G.ryeAll(f), milk = G.season(st) < 2 ? G.milkAll(f) : 0;
  const line = (ok, text) => `<span class="${ok ? 'ok' : 'bad'}"><i aria-hidden="true">${ok ? '✓' : '✗'}</i><b>${text}</b></span>`;
  return `<div class="stock">${goodsRow(f)}<button type="button" class="winter${n.wood ? ' three' : ''}" data-do="winter">
    <span class="w">${ic('❄️')}<b>Winter</b></span>${line(n.have >= n.food, `Food ${n.have}/${n.food}`)}${line(n.hayHave >= n.hay, `Hay ${n.hayHave}/${n.hay}`)}${n.wood ? line(f.g.w >= n.wood, `Wood ${f.g.w}/${n.wood}`) : ''}<i class="chev" aria-hidden="true">›</i>
    ${rye || milk ? `<span class="come"><span>Still to come:</span>${rye ? gd('r', rye, '+') : ''}${milk ? gd('m', milk, '+') : ''}</span>` : ''}</button></div>`;
}
function winterSheet(x) {
  const f = x.st.f[x.me], n = G.needs(f), m = G.meal(f), h = G.fodder(f), burnt = Math.min(n.wood, f.g.w), lost = G.kinds(f).filter(k => h.lost[k]), eats = Object.entries(m.eat);
  const order = [['m', '1 food'], ['f', '1 food'], ...(f.big ? [['a', '1 food']] : []), ['r', G.has(f, 'oven') ? '2 food' : '1 food'], ['c', '2 food'], ['o', '1 food']];
  x.sheet('Winter', `<div class="wsheet"><p>Winter comes after autumn. People eat food, animals eat hay.</p>
    <h3>${f.ppl} people need ${n.food} food</h3>${G.has(f, 'herbs') ? '<p class="note">Your herb garden already takes 2 off.</p>' : ''}<p>It is eaten in this order:</p>
    <ol>${order.map(([k, v]) => `<li>${ic(GOOD[k][0])}<b>${GOOD[k][1]}</b><span>${v}</span><span class="has">${f.g[k]}</span></li>`).join('')}</ol>
    <p class="note">Only what is needed is eaten. Milk left after winter is lost. Each missing meal takes 2 points off.</p>
    <h3>Animals need ${n.hay} hay</h3><p class="note">${f.big ? 'Goats, sheep and pigs eat 1, cows 2. Cows are fed first, then goats, sheep and pigs. Who gets no hay leaves the farm.' : 'Goats and sheep eat 1, cows 2. Cows are fed first, then goats, then sheep. Who gets no hay leaves the farm.'}</p>${G.has(f, 'sty') ? '<p class="note">Thanks to the pigsty your pigs need no hay.</p>' : ''}${G.has(f, 'well') ? '<p class="note">Your stone well already takes 2 off.</p>' : ''}
    ${n.wood ? `<h3>The house needs ${n.wood} wood</h3><p class="note">1 wood for every 2 people, rounded up. Each missing wood takes 1 point off.</p><p class="chipsline"><span>You have:</span>${gd('w', f.g.w)}</p>` : ''}
    <div class="say ${m.miss || lost.length || burnt < n.wood ? 'bad' : 'good'}"><p>If winter came today:</p>
      <p class="chipsline"><span>Eaten:</span>${eats.length ? eats.map(([k, v]) => gd(k, v)).join('') : '<span>nothing</span>'}${h.used ? gd('h', h.used) : ''}${burnt ? gd('w', burnt) : ''}</p>
      ${burnt < n.wood ? `<p>No firewood: ${n.wood - burnt}</p>` : ''}
      ${m.miss ? `<p>Missing meals: ${m.miss}</p>` : ''}${lost.length ? `<p class="chipsline"><span>Would leave:</span>${lost.map(k => an(k, h.lost[k])).join('')}</p>` : ''}</div></div>`);
}

/* ---------- the village ---------- */
/** The rule of a place: the grand farm changes some. */
const rule = (st, a) => (st?.big && GRAND_RULE[a]) || PLACE[a][3];
/** Why not, in words; a mason pays less for a bedroom. */
const whyText = (f, why) => (why === 'norooms' && f && G.has(f, 'mason') ? 'You need 1 wood and 1 stone' : WHY[why]);
/** What the next helper of player `id` gets at a: pieces to show and a few words. */
export function gets(x, id, a) {
  const st = x.st, f = st.f[id], i = G.taken(st, a).length, out = [], text = [];
  if (G.PLACES[a].good) out.push(gd(G.PLACES[a].good, G.yields(st, a) + G.extra(f, a), '+'));
  else if (a === 'work') out.push(gd('o', G.workPay(f), '+'));
  else if (a === 'inn') { out.push(gd('o', G.innPay(f), '+')); text.push('You start the next season'); }
  else if (a === 'sow') { const n = G.plots(f, G.FIELD), rye = (i ? 0 : 1) + (G.has(f, 'sower') ? n : 0); text.push(`Fields sown: ${n}`); if (rye) out.push(gd('r', rye, '+')); }
  else if (a === 'mow') out.push(gd('h', G.hayAll(f) + (i ? 0 : 2) + (G.has(f, 'mower') ? 2 : 0), '+'));
  else if (a === 'apples') out.push(gd('a', G.applesAll(f) + (i ? 0 : 2) + (G.has(f, 'picker') ? 1 : 0), '+'));
  else if (a === 'alp') out.push(gd('m', G.alpMilk(f), '+'));
  else if (a === 'dairy') { const n = Math.min(f.g.m, G.nth(G.CHURN, i)); out.push(gd('m', n, '−'), gd('c', n + G.has(f, 'kettle') + G.has(f, 'cheeser'), '+')); }
  else if (a === 'rooms') { const c = G.roomCost(f); out.push(gd('w', c.w, '−'), gd('s', c.s, '−')); text.push('1 more bed'); }
  else if (a === 'welcome') { const c = G.welcomeCost(f); if (c) out.push(gd('o', c, '−')); text.push('1 more helper from next season'); }
  else if (a === 'land') text.push(`Plots to change: up to ${G.landSteps(f, i)}`);
  else if (a === 'build') text.push('Then choose a workshop');
  else if (a === 'stock') text.push('Then buy up to 2 animals');
  else if (a === 'fair') text.push('Then sell what you like');
  else if (a === 'deliver') text.push(`Requests to bring: up to ${G.loads(f, i)}`);
  else if (a === 'pedlar') text.push(`Then buy up to ${G.LOAD} goods`);
  else if (a === 'feast') text.push('Then put food on the table');
  const b = st.gift?.[0] === a ? st.gift : null; if (b) out.push(`<span class="gift">${ic('🎁')}${gd(b[1], b[2], '+')}</span>`);
  return { out: out.join(''), text };
}
/** What the circle of free place i shows. */
const freeText = (st, a, i) => (G.PLACES[a].good ? G.yields(st, a, i) : a === 'land' || a === 'deliver' ? G.nth(G.PLACES[a].gain, i) : a === 'dairy' ? G.nth(G.CHURN, i) : a === 'sow' && !i ? '+1' : (a === 'mow' || a === 'apples') && !i ? '+2' : '');
function circles(x, a) {
  const st = x.st, in_ = G.taken(st, a), n = G.slots(st, a), here = in_.map(id => `${dot(x, id)}<span class="sr" translate="no">${x.who(id)}</span>`).join('');
  if (n === Infinity) return `<span class="slots">${here}<i class="free inf" aria-hidden="true">∞</i></span>`;
  return `<span class="slots">${here}${Array.from({ length: Math.max(0, n - in_.length) }, (_, i) => `<i class="free">${freeText(st, a, in_.length + i)}</i>`).join('')}</span>`;
}
function tile(x, a) {
  const st = x.st, [icon, name, short] = PLACE[a], good = G.PLACES[a].good, off = playing(x) && G.barred(st, x.me, a), b = st.gift?.[0] === a ? st.gift : null, season = G.PLACES[a].in ? `seas s${G.season(st)}` : '';
  return `<button type="button" class="tile ${season} ${off ? 'off' : ''}" data-do="pick" data-arg="${a}" aria-pressed="${sel?.a === a}">
    <span class="th">${ic(icon)}<b>${name}</b></span><span class="short">${good ? ic(GOOD[good][0]) : ''}<span>${short}</span></span>${circles(x, a)}
    ${b ? `<span class="basket">${ic('🎁')}${gd(b[1], b[2], '+')}</span>` : ''}</button>`;
}
function village(x) {
  const st = x.st, ids = G.places(st), s = G.season(st), open = ids.filter(a => G.PLACES[a].in && G.open(st, a)), all = ids.filter(a => !G.PLACES[a].in), shut = ids.filter(a => !G.open(st, a));
  const when = a => (Math.min(...G.PLACES[a].in) > s ? 'Later this year' : 'Over for this year');
  return `<h2 class="sh s${s}">${ic(SEASON[s][0])}<span>${SEASON[s][1]} places</span></h2><div class="tiles">${open.map(a => tile(x, a)).join('')}</div>
    <h2 class="sh">${ic('🏘️')}<span>All year</span></h2><div class="tiles">${all.map(a => tile(x, a)).join('')}</div>
    <div class="later">${shut.map(a => `<button type="button" data-do="pick" data-arg="${a}" aria-pressed="${sel?.a === a}">${ic(PLACE[a][0])}<b>${PLACE[a][1]}</b><small>${when(a)}</small></button>`).join('')}</div>
    <h2 class="sh">${ic('🔨')}<span>Workshops on show</span></h2><ul class="shops">${st.shop.map(b => shopRow(x, b)).join('')}</ul>
    ${st.big && st.req.length ? `<h2 class="sh">${ic('📜')}<span>Requests of the village</span></h2><ul class="shops reqs">${st.req.map(q => reqRow(x, q, playing(x) && G.canBring(st, st.f[x.me]).includes(q) ? '<span class="can"><i aria-hidden="true">✓</i><b>You can bring it</b></span>' : '')).join('')}</ul>` : ''}
    ${st.prizes.length ? `<h2 class="sh">${ic('🏅')}<span>Village prizes</span></h2><ul class="prizes">${st.prizes.map(p => leading(x, p)).join('')}</ul><p class="note">At the end: 4 points to the first, 2 to the second with 3 or more players.</p>` : ''}`;
}
function shopRow(x, b, button = '') {
  const [icon, name, what] = SHOP[b];
  return `<li>${ic(icon)}<div class="d"><b>${name}</b><small>${what}</small><span class="cost">${cost(G.SHOPS[b].cost)}<span class="pts">${x.points(G.SHOPS[b].pts)}</span></span></div>${button}</li>`;
}
/** A request of the village: what to bring, what it gives. The carter gets more coins. */
function reqRow(x, q, button = '') {
  const [need, pts, coins] = G.REQUESTS[q], f = x.st.f[x.me], tip = coins + (f && G.has(f, 'carter') ? G.TIP : 0);
  return `<li><div class="d"><span class="need">${cost(need)}</span><span class="cost"><span class="pts">${x.points(pts)}</span>${tip ? gd('o', tip, '+') : ''}</span></div>${button}</li>`;
}
function leading(x, p) {
  const st = x.st, v = st.order.map(id => [id, G.PRIZES[p](st.f[id])]), most = Math.max(...v.map(e => e[1]));
  return `<li>${ic(PRIZE[p][0])}<b>${PRIZE[p][1]}</b><span class="lead">${most ? `${v.filter(e => e[1] === most).map(e => `${dot(x, e[0])}<span class="sr" translate="no">${x.who(e[0])}</span>`).join('')}<b class="v">${most}</b>` : '<small>Nobody yet</small>'}</span></li>`;
}

/* ---------- a job in steps, in the body ---------- */
const row = (icon, name, note, extra, button) => `<li>${ic(icon)}<div class="d"><b>${name}</b><small>${note}</small><span class="cost">${extra}</span></div>${button}</li>`;
const doBtn = (act, arg, label, ok = true) => `<button type="button" class="btn do" data-do="${act}" data-arg="${arg}" ${ok ? '' : 'disabled'}>${label}</button>`;
function workbench(x) {
  const st = x.st, f = st.f[x.me], a = st.doing.a;
  if (a === 'talent') return `<h2 class="sh">${ic('⭐')}<span>Choose your talent</span></h2><ul class="talents">${st.deal[x.me].map(k => `<li>${ic(TALENT[k][0])}<div class="d"><b>${TALENT[k][1]}</b><small>${TALENT[k][2]}</small></div>${doBtn('choose', k, 'Choose')}</li>`).join('')}</ul>`;
  if (a === 'deliver') { const can = G.canBring(st, f); return `<h2 class="sh">${ic('📜')}<span>Requests of the village</span></h2><p class="note">Requests left to bring: ${st.doing.n}</p><ul class="shops job reqs">${st.req.map(q => reqRow(x, q, doBtn('bring', q, 'Bring', can.includes(q)))).join('')}</ul>`; }
  if (a === 'pedlar') return `<h2 class="sh">${ic('🎒')}<span>Buy from the pedlar</span></h2><p class="note">Goods left to buy: ${st.doing.n}</p><ul class="shops job">${G.PEDLAR.map(k => row(GOOD[k][0], GOOD[k][1], `You have ${f.g[k]}`, '',
    `<button type="button" class="btn do" data-do="peddle" data-arg="${k}" ${G.canCarry(f).includes(k) ? '' : 'disabled'}><span>Buy</span>${gd('o', 1)}</button>`)).join('')}</ul>`;
  if (a === 'feast') return feast(x);
  if (a === 'build') { const can = G.canBuy(st, f); return `<h2 class="sh">${ic('🔨')}<span>Build one workshop</span></h2><ul class="shops job">${st.shop.map(b => shopRow(x, b, doBtn('build', b, G.has(f, b) ? 'Yours' : 'Build', can.includes(b)))).join('')}</ul>`; }
  if (a === 'stock') {
    const can = G.canStock(f), gives = { g: 'Gives 1 milk at the end of summer', s: 'Gives 1 coin at the end of spring', k: 'Gives 2 milk at the end of summer', p: 'From 2 pigs, 1 young for each pig in spring' };
    return `<h2 class="sh">${ic('🐄')}<span>Buy animals</span></h2><p class="note">Places taken: ${G.herd(f)} of ${G.room(f)}</p><ul class="shops job">${G.kinds(f).map(k => row(ANIMAL[k][0], ANIMAL[k][1], gives[k], `<span class="eats">Eats ${G.eats(f, k)} hay in winter</span>`,
      `<button type="button" class="btn do" data-do="buy" data-arg="${k}" ${can.includes(k) ? '' : 'disabled'}><span>Buy</span>${gd('o', G.PRICE[k])}</button>`)).join('')}</ul>`;
  }
  return `<h2 class="sh">${ic('🎪')}<span>Sell at the fair</span></h2><ul class="shops job">${G.sells(f).map(([k, p]) => {
    const good = k === 'c' || k === 'r' || k === 'a', [icon, name] = good ? GOOD[k] : ANIMAL[k];
    return row(icon, name, `You have ${good ? f.g[k] : f.an[k]}`, '', `<button type="button" class="btn do" data-do="sell" data-arg="${k}"><span>Sell 1</span>${gd('o', p, '+')}</button>`);
  }).join('')}</ul>`;
}

/** Points of a feast with k different foods on this table. */
const feastPts = (f, k) => G.FEAST[k] + (k > 1 ? (G.has(f, 'table') ? 2 : 0) + (G.has(f, 'cook') ? 2 : 0) : 0);
function feast(x) {
  const f = x.st.f[x.me], on = x.st.doing.on, can = G.dishes(f, on), n = G.needs(f);
  return `<h2 class="sh">${ic('🥧')}<span>Village feast</span></h2><div class="banquet"><p><span>On the table:</span>${on.length ? on.map(k => `<span class="dish">${ic(GOOD[k][0])}<b>${GOOD[k][1]}</b></span>`).join('') : '<span>nothing</span>'}</p>
    <p><span>Points now:</span><b>${feastPts(f, on.length)}</b></p>${can.length ? `<p><span>With one more food:</span><b>${feastPts(f, on.length + 1)}</b></p>` : ''}</div>
    <p class="say ${n.have >= n.food ? 'good' : 'bad'}">Keep food for winter: ${n.have}/${n.food}</p>
    <ul class="shops job">${G.FOODS.map(k => row(GOOD[k][0], GOOD[k][1], `You have ${f.g[k]}`, '', doBtn('serve', k, on.includes(k) ? 'Served' : 'Add 1', can.includes(k)))).join('')}</ul>`;
}

/* ---------- my farm and the others ---------- */
function myFarm(x) {
  const st = x.st, f = st.f[x.me], d = mine(x) && st.doing, spare = stalled(f), t = G.totals(st)[x.me];
  return `${talentTag(f)}${mountain(x, f, { pick: d?.a === 'land', on: sel?.plot ?? -1 })}
    <div class="house"><p>${ic('🏠')}<span>${f.ppl} people, ${f.beds} beds</span></p><p>${ic('🐾')}<span>Animals: ${G.herd(f)} of ${G.room(f)} places</span></p><p class="herd">${herdLine(f)}</p>
    ${spare ? `<p><span>In the big stall:</span><i class="ic">${spare}</i></p>` : ''}<p>${ic('⭐')}<b>${x.points(t.total)} so far</b></p></div>
    <h2 class="sh">${ic('🔨')}<span>My workshops</span></h2>${f.b.length ? `<ul class="shops mine">${f.b.map(b => `<li>${ic(SHOP[b][0])}<div class="d"><b>${SHOP[b][1]}</b><small>${SHOP[b][2]}</small></div></li>`).join('')}</ul>` : '<p class="note">No workshops yet</p>'}`;
}
function farmCard(x, id, t) {
  const f = x.st.f[id];
  return `<section class="farm"><h2>${tag(x, id)}<span class="f">${x.points(t[id].total)}</span></h2>${talentTag(f)}${goodsRow(f, 'small')}${mountain(x, f, { mini: true })}
    <p class="facts"><span>${f.ppl} people, ${f.beds} beds</span>${herdLine(f)}</p>${shopTags(f)}</section>`;
}
function others(x) {
  const st = x.st, ids = st.order.filter(id => id !== x.me), t = G.totals(st);
  return ids.length ? ids.map(id => farmCard(x, id, t)).join('') : '<p class="note">You are farming on your own.</p>';
}

/* ---------- what the last season brought ---------- */
const newsKey = x => `${x.t.g}.${x.st.r}.${x.st.ph}`;
const bit = (label, pieces = '', cls = '') => `<span class="bit ${cls}"><span>${label}</span>${pieces}</span>`;
/** Animals born or gone, one number for each kind; older notes have no pigs. */
const litter = (n, sign) => [...G.KINDS, 'p'].map((g, i) => (n?.[i] ? an(g, n[i], sign) : '')).join('');
function told([k, , a, b, c, d, e, f]) {
  if (k === 'wool') return bit('Wool', gd('o', a, '+'));
  if (k === 'milk') return bit('Milking', (a ? gd('m', a, '+') : '') + (b ? gd('f', b, '+') : ''));
  if (k === 'reap') return bit('Harvest', gd('r', a, '+'));
  if (k === 'pond') return bit('Trout pond', gd('f', a, '+'));
  if (k === 'press') return bit('Cider press', gd('o', a, '+'));
  if (k === 'young') return bit('Born', litter([a, b, c, d], '+'));
  const eaten = Object.entries(a || {}).map(([g, n]) => gd(g, n)).join(''), gone = litter(d, '−');
  return `${bit('Eaten', eaten + (c ? gd('h', c) : ''))}${e ? bit('Burnt', gd('w', e)) : ''}${f ? bit(`No firewood: ${f}`, '', 'bad') : ''}${b ? bit(`Missing meals: ${b}`, '', 'bad') : ''}${gone ? bit('Left the farm:', gone, 'bad') : ''}`;
}
function news(x) {
  const st = x.st; if (!st.news?.length || x.load('news') === newsKey(x)) return '';
  const ids = [...st.order].sort((a, b) => (b === x.me) - (a === x.me)).filter(id => st.news.some(e => e[1] === id));
  const title = st.ph === 'over' || !G.season(st) ? 'Winter is over' : G.season(st) === 1 ? 'End of spring' : 'End of summer';
  return `<section class="news"><div class="nh"><h2>${title}</h2><button type="button" data-do="gotit">OK</button></div><ul>${ids.map(id => `<li><span class="p">${tag(x, id)}</span>${st.news.filter(e => e[1] === id).map(told).join('')}</li>`).join('')}</ul></section>`;
}

/* ---------- the final score ---------- */
function scores(x, sum, won) {
  const ids = x.st.order, worth = k => (x.st.big && GRAND_WORTHS[k]) || WORTHS[k];
  return `<div class="scroll"><table class="final"><thead><tr><th></th>${ids.map(id => `<th class="${won.includes(id) ? 'won' : ''}">${dot(x, id)}<span translate="no">${x.who(id)}</span></th>`).join('')}</tr></thead><tbody>${Object.entries(LINES).filter(([k]) => k in sum[ids[0]]).map(([k, name]) =>
    `<tr class="l-${k}"><th><span>${name}</span>${worth(k) ? `<small>${worth(k)}</small>` : ''}</th>${ids.map(id => `<td class="${won.includes(id) ? 'won' : ''}">${sum[id][k]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function awards(x) {
  const st = x.st, won = G.prizes(st); if (!st.prizes.length) return '';
  return `<h2 class="sh">${ic('🏅')}<span>Village prizes</span></h2><ul class="prizes">${st.prizes.map(p => `<li>${ic(PRIZE[p][0])}<b>${PRIZE[p][1]}</b><span class="lead">${Object.keys(won[p]).length ? Object.entries(won[p]).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${dot(x, id)}<span class="sr" translate="no">${x.who(id)}</span><b class="v">+${n}</b>`).join('') : '<small>Nobody</small>'}</span></li>`).join('')}</ul>`;
}
const winners = (x, won) => (won.length > 1 ? `${names(x, won)} win` : won[0] === x.me ? 'You win!' : `${x.who(won[0])} wins`);

/* ---------- head, body, bar ---------- */
const DOING = { land: 'is working the land', build: 'is building a workshop', stock: 'is buying animals', fair: 'is at the fair', talent: 'is choosing a talent', deliver: 'is bringing a request', pedlar: 'is with the pedlar', feast: 'is at the feast' };
function head(x) {
  sync(x);
  const st = x.st, over = st.ph === 'over', s = over ? 3 : G.season(st);
  const title = over ? winners(x, st.won) : mine(x) ? 'Your turn' : st.doing ? `${x.who(st.turn)} ${DOING[st.doing.a]}` : `${x.who(st.turn)} is playing`;
  return `<div class="title"><h1>${title}</h1><p class="year">Year ${G.year(st)} of ${st.years}</p>${st.big ? '<p class="year grand">Grand farm</p>' : ''}</div>${playing(x) ? '' : '<p class="where">You play from the next game.</p>'}
    <ol class="seasons">${SEASON.map(([icon, name], i) => `<li class="${i === s ? `on s${i}` : ''}" ${i === s ? 'aria-current="step"' : ''}>${ic(icon)}<span>${name}</span></li>`).join('')}</ol>
    ${over ? '' : `<ul class="order${st.big ? ' seven' : ''}">${st.order.map(id => { const n = st.left[id] || 0; return `<li class="${id === st.turn ? 'turn' : ''}">${tag(x, id)}<span class="left" style="--p:${colorOf(x, id)}">${'<i></i>'.repeat(Math.max(0, n))}${sr(`Helpers left: ${n}`)}</span></li>`; }).join('')}</ul>`}`;
}
function body(x) {
  const st = x.st;
  if (st.ph === 'over') { const t = G.totals(st); return `${news(x)}${scores(x, st.sum, st.won)}${awards(x)}<h2 class="sh">${ic('🏔️')}<span>The farms</span></h2>${st.order.map(id => farmCard(x, id, t)).join('')}`; }
  const me = playing(x), job_ = mine(x) && st.doing;
  const page = tab === 'farm' ? myFarm(x) : tab === 'all' ? others(x) : job_ && st.doing.a !== 'land' ? workbench(x) : village(x);
  return `${me ? stock(x) : ''}${news(x)}<div class="tabs">${TABS.filter(t => me || t[0] !== 'farm').map(([k, icon, name]) => `<button type="button" data-do="tab" data-arg="${k}" aria-pressed="${tab === k}">${ic(icon)}<span>${name}</span></button>`).join('')}</div><div class="page">${page}</div>`;
}
const barHead = (icon, name, extra = '') => `<div class="bh">${ic(icon)}<b>${name}</b>${extra}</div>`;
function jobBar(x) {
  const st = x.st, f = st.f[x.me], d = st.doing, done = G.canStop(st) ? x.btn('done', 'Done', 'soft') : '';
  if (d.a === 'talent') return `${barHead('⭐', 'Your talent')}<p class="note">Choose your family's talent. It lasts the whole game.</p>`;
  if (d.a !== 'land') {
    const title = { build: 'Choose a workshop', stock: 'Buy an animal', fair: 'Sell what you like', deliver: 'Bring a request', pedlar: 'Buy goods', feast: 'Bring different foods' }[d.a];
    const more = d.a === 'stock' ? `You can buy ${d.n} more.` : d.a === 'deliver' || d.a === 'pedlar' ? `Left: ${d.n}` : d.a === 'feast' && d.k < 2 && d.k ? 'Bring at least 2 foods.' : '';
    return `${barHead(PLACE[d.a][0], title)}${more ? `<p class="note">${more}</p>` : ''}${done || (d.a === 'feast' && d.k ? '' : '<p class="note">Changed your mind? Tap Undo at the top.</p>')}`;
  }
  const i = sel?.plot, left = `<small>Plots left: ${d.n}</small>`;
  if (!(i >= 0) || !G.wild(f.p[i])) return `${barHead('🪓', 'Tap a wild plot', left)}<p class="note">Grass, trees and rocks can be changed.</p>${done || (tab === 'farm' ? '' : '<button type="button" class="btn" data-do="tab" data-arg="farm">Go to my farm</button>')}`;
  const can = G.shapes(f, i), was = f.p[i];
  const opt = p => {
    const ok = can.includes(p);
    const info = p === G.FIELD ? (ok ? gd('r', G.ryeOf(f, i)) + '<span>when sown</span>' : '<span>No fields up high</span>')
      : p === G.MEADOW ? gd('h', G.hayOf(f, i)) + ' <span>each mowing</span>'
      : p === G.ORCHARD ? (ok ? gd('a', G.applesOf(f, i)) + '<span>each autumn</span>' + gd('o', G.SAPLING, '−') : G.HIGH(i) ? '<span>No orchards up high</span>' : `<span>Needs ${G.SAPLING} coin</span>`)
      : G.RIVER(i) ? '<span>No pastures by the river</span>'
      : `${ok ? `<span>Animals: +${G.HIGH(i) ? 3 : 2}</span>` : `<span>Needs ${G.FENCE} wood</span>`}${G.has(f, 'fence') ? '<span>Free</span>' : gd('w', G.FENCE, '−')}`;
    return `<button type="button" class="shape" data-do="shape" data-arg="${p}" ${ok ? '' : 'disabled'}>${art(p)}<b>${PLOT[p]}</b><span class="chev">${info}</span></button>`;
  };
  const uses = [G.FIELD, G.MEADOW, G.PASTURE, ...(f.big ? [G.ORCHARD] : [])];
  return `${barHead('🪓', PLOT[was], `<button type="button" class="x" data-do="unpick" aria-label="Close">×</button>`)}${was === G.TREES || was === G.ROCKS ? `<p class="gain"><span>Clearing gives</span>${gd(was === G.TREES ? 'w' : 's', 1, '+')}</p>` : ''}<div class="shapes${f.big ? ' quad' : ''}">${uses.map(opt).join('')}</div>`;
}
function selBar(x) {
  const st = x.st, a = sel.a, [icon, name] = PLACE[a], me = playing(x), why = me ? G.barred(st, x.me, a) : G.open(st, a) ? '' : 'closed', turn = mine(x) && !st.doing;
  const g = me && !why ? gets(x, x.me, a) : null;
  const cancel = '<button type="button" class="btn soft cancel" data-do="unpick">Cancel</button>';
  return `${barHead(icon, name)}<p class="rule">${rule(st, a)}</p>
    ${why ? `<p class="say bad">${whyText(st.f[x.me], why)}</p>` : ''}${g ? `<div class="gain">${g.out ? `<span class="lbl">${turn ? 'You get' : 'You would get'}</span>${g.out}` : ''}${g.text.map(t => `<span>${t}</span>`).join('')}</div>` : ''}
    <div class="gobar ${turn && !why ? '' : 'one'}">${turn && !why ? '<button type="button" class="btn" data-do="send">Send a helper here</button>' : ''}${cancel}</div>`;
}
function bar(x) {
  const st = x.st;
  if (st.ph === 'over') return x.boss ? x.btn('begin', 'New game') : `<p>${x.who(x.C.leader(x.s))} can start a new game.</p>`;
  if (mine(x) && st.doing) return jobBar(x);
  if (sel?.a) return selBar(x);
  if (mine(x)) return `<div class="prompt"><p>Tap a place in the village</p><small>Helpers left: ${st.left[x.me]}</small></div>`;
  const last = [...x.t.log].reverse().find(e => e[1] === 'go');
  return `${last ? `<p class="last">${line(x, last.slice(1))}</p>` : ''}${x.boss ? `<button type="button" class="btn soft small" data-do="askskip">Play for ${x.who(st.turn)}</button>` : ''}`;
}

/* ---------- the record ---------- */
const SOLD = { c: GOOD.c, r: GOOD.r, a: GOOD.a, g: ANIMAL.g, s: ANIMAL.s, k: ANIMAL.k, p: ANIMAL.p };
const food = l => l.map(k => `${ic(GOOD[k][0])}${sr(GOOD[k][1])}`).join('');
const bag = (o = {}) => Object.entries(o).map(([k, n]) => gd(k, n, '+')).join('');
function line(x, [k, a, b, c, d, e, f, g]) {
  const who = id => `${nm(x, id)}<span>:</span> `;
  if (k === 'start') return '<b>The farm opens</b>';
  if (k === 'season') return `<b>Year ${Math.floor(a / 3) + 1}</b> · <span>${SEASON[a % 3][1]}</span>`;
  if (k === 'young') return `${who(a)}<span>Born</span> ${litter([b, c, d, e], '+')}`;
  if (k === 'go') return `${who(a)}${ic(PLACE[b][0])} <span>${PLACE[b][1]}</span> ${bag(c)}`;
  if (k === 'plot') return `${who(a)}<span>${PLOT[c]}</span> → <span>${PLOT[d]}</span> · <span>${LEVEL[Math.floor(b / 4)]}</span>`;
  if (k === 'shop') return `${who(a)}<span>Built</span> ${ic(SHOP[b][0])} <span>${SHOP[b][1]}</span>`;
  if (k === 'buy') return `${who(a)}<span>Bought</span> ${an(b, 1)} ${gd('o', c, '−')}`;
  if (k === 'sell') return `${who(a)}<span>Sold</span> ${ic(SOLD[b][0])}${sr(SOLD[b][1])} ${gd('o', c, '+')}`;
  if (k === 'wool') return `${who(a)}<span>Wool</span> ${gd('o', b, '+')}`;
  if (k === 'milk') return `${who(a)}<span>Milking</span> ${b ? gd('m', b, '+') : ''}${c ? gd('f', c, '+') : ''}`;
  if (k === 'reap') return `${who(a)}<span>Harvest</span> ${gd('r', b, '+')}`;
  if (k === 'winter') return `${who(a)}<span>Winter</span>${c ? ` · <span class="bad">Missing meals: ${c}</span>` : ''}${e?.some(n => n) ? ` · <span>Left the farm:</span> ${litter(e, '−')}` : ''}${g ? ` · <span class="bad">No firewood: ${g}</span>` : ''}`;
  if (k === 'talent') return `${who(a)}<span>Talent:</span> ${ic(TALENT[b][0])} <span>${TALENT[b][1]}</span>`;
  if (k === 'bring') return `${who(a)}<span>Request brought</span> <b>${x.points(c)}</b>${d ? ` ${gd('o', d, '+')}` : ''}`;
  if (k === 'trade') return `${who(a)}<span>Bought</span> ${gd(b, 1)} ${gd('o', 1, '−')}`;
  if (k === 'feast') return `${who(a)}<span>Feast</span> ${food(b)} <b>${x.points(c)}</b>`;
  if (k === 'pond') return `${who(a)}<span>Trout pond</span> ${gd('f', b, '+')}`;
  if (k === 'press') return `${who(a)}<span>Cider press</span> ${gd('o', b, '+')}`;
  if (k === 'end') return `${who(a)}<b>${x.points(b.total)}</b>`;
  return '';
}
function why(x, [k, , b, c, d, e, f]) {
  if (k === 'go') return { why: [rule(x.st, b), ...(e ? ['A basket was waiting here.'] : [])] };
  if (k === 'plot') return { cards: `${ic('🪓')}<span>${PLOT[c]}</span> → <span>${PLOT[d]}</span>${c === G.TREES ? gd('w', 1, '+') : c === G.ROCKS ? gd('s', 1, '+') : ''}${d === G.ORCHARD ? gd('o', G.SAPLING, '−') : ''}`, why: d === G.ORCHARD ? 'Trees give 1 wood when cleared, rocks 1 stone. An orchard costs 1 coin.' : 'Trees give 1 wood when cleared, rocks 1 stone. A pasture costs 2 wood.' };
  if (k === 'shop') return { cards: `${ic(SHOP[b][0])}${cost(G.SHOPS[b].cost)}`, why: SHOP[b][2] };
  if (k === 'wool') return { cards: `${an('s', c)}${gd('o', b, '+')}`, why: 'Each sheep gives 1 coin at the end of spring, 2 with a spinning wheel.' };
  if (k === 'milk') return { cards: `${gd('m', b, '+')}${c ? gd('f', c, '+') : ''}`, why: 'At the end of summer each goat gives 1 milk and each cow 2. Beehives add 1 wild food for each meadow.' };
  if (k === 'talent') return { cards: `${ic(TALENT[b][0])} <span>${TALENT[b][1]}</span>`, why: TALENT[b][2] };
  if (k === 'bring') return { cards: `${cost(G.REQUESTS[b][0])} → <b>${x.points(c)}</b>${d ? gd('o', d, '+') : ''}`, why: rule(x.st, 'deliver') };
  if (k === 'trade') return { cards: `${gd(b, 1, '+')}${gd('o', 1, '−')}`, why: rule(x.st, 'pedlar') };
  if (k === 'feast') return { cards: `${food(b)} <b>${x.points(c)}</b>`, why: rule(x.st, 'feast') };
  if (k === 'pond') return { cards: gd('f', b, '+'), why: SHOP.pond[2] };
  if (k === 'press') return { cards: gd('o', b, '+'), why: SHOP.press[2] };
  if (k === 'reap') return { cards: gd('r', b, '+'), why: 'Sown fields are harvested at the end of autumn, then they are empty again.' };
  if (k === 'winter') return { cards: `${Object.entries(b || {}).map(([g, n]) => gd(g, n, '−')).join('')}${d ? gd('h', d, '−') : ''}${f ? gd('w', f, '−') : ''}`, why: x.st?.big ? 'Food is eaten in this order: milk, wild food, apples, rye, cheese (2 food) and coins. Each missing meal takes 2 points off; animals without hay leave. Each missing firewood takes 1 point off.' : 'Food is eaten in this order: milk, wild food, rye, cheese (2 food) and coins. Each missing meal takes 2 points off; animals without hay leave.' };
  if (k === 'young') return { cards: litter([b, c, d, e], '+'), why: x.st?.big ? 'In spring 1 young is born for every two of a kind, while there is room; cows first. From 2 pigs, 1 young for each pig.' : 'In spring 1 young is born for every two of a kind, while there is room; cows first.' };
  if (k === 'end') return { cards: Object.entries(LINES).filter(([l]) => l !== 'total' && b[l]).map(([l, n]) => `<span>${n}</span> <b>${b[l]}</b>`).join(' '), why: 'The points are counted from everything on the farm, plus the village prizes.' };
  return undefined;
}

export default {
  title: 'Malga', emblem: '🐐', unit: 'points', begin: 'Start the farm', about: 'Run a mountain farm through the seasons.',
  how: ['On your turn send one helper to a place in the village. The first to arrive gets the most.', 'Helpers work the land, gather wood and stone, build workshops and buy animals.',
    'Spring, summer and autumn each have places of their own. Sow in spring, mow in summer, sell in autumn.', 'Then winter: feed your people and give your animals hay.', 'After the last winter the farm with the most points wins.'],
  once: ['send', 'shape', 'build', 'buy', 'sell', 'choose', 'bring', 'peddle', 'serve', 'done', 'skip'],
  head, body, bar, line, why,
  note: (x, id) => (x.st?.f[id] ? { text: x.points(G.totals(x.st)[id].total) } : {}),
  board: x => (x.st ? '' : null),
  final(x) {
    const st = x.st; if (!st?.f) return null;
    const sum = st.ph === 'over' ? st.sum : G.totals(st), won = st.ph === 'over' ? st.won : G.best(st), rank = [...st.order].sort((a, b) => sum[b].total - sum[a].total);
    return { won: winners(x, won), table: `${scores(x, sum, won)}${awards(x)}`, share: rank.map((id, i) => `${i + 1}. ${x.whoText(id)} ${sum[id].total}`) };
  },
  hear(x, a, b) {
    if (!b) return;
    if (b.ph === 'over') { if (a?.ph !== 'over') x.sound(b.won.includes(x.me) ? 'win' : 'lose'); return; }
    const count = st => Object.values(st.at).reduce((n, l) => n + l.length, 0);
    if (b.turn === x.me && (a?.turn !== x.me || a.r !== b.r)) x.sound('turn');
    else if (!a || a.r !== b.r) x.sound('deal');
    else if (count(b) > count(a)) x.sound('card');
  },
  tick(x) { if (x.boss && G.gone(x.s)) x.push(G.skip(x.s)); },
  undone() { sel = null; job = null; },
  after(x) {
    if (reveal) { // the chosen tile stays in sight above the bar, which has just grown
      reveal = false; const e = x.$('[data-do=pick][aria-pressed=true]'), bar = x.$('#bar'), top = (x.$('.stock')?.offsetHeight || 0) + 12; if (!e || !bar) return;
      const r = e.getBoundingClientRect(), low = innerHeight - bar.offsetHeight - 8;
      if (r.bottom > low) scrollBy(0, Math.min(r.bottom - low, r.top - top)); else if (r.top < top) scrollBy(0, r.top - top);
    }
    if (!jump) return; jump = false;
    const tabs = x.$('.tabs'); if (!tabs) return;
    scrollTo(0, Math.max(0, tabs.getBoundingClientRect().top + scrollY - (x.$('.stock')?.offsetHeight || 0) - 6));
  },
  act: {
    tab(x, k) { if (!TABS.some(t => t[0] === k)) return; tab = k; const t = x.$('.tabs'), top = x.$('.stock')?.offsetHeight || 0; if (t && t.getBoundingClientRect().top <= top + 8) jump = true; x.draw(); },
    pick(x, a) { if (!G.PLACES[a] || (G.PLACES[a].big && !x.st.big)) return; sel = sel?.a === a ? null : { key: keyOf(x), a }; reveal = !!sel; x.draw(); },
    unpick(x) { sel = null; x.draw(); },
    send(x) { const v = sel?.a && sel.key === keyOf(x) && mine(x) && G.place(x.s, sel.a); if (!v) return; sel = null; x.push(v); },
    plot(x, i) { if (!mine(x) || x.st.doing?.a !== 'land') return; sel = sel?.plot === +i ? null : { key: keyOf(x), plot: +i }; x.draw(); },
    shape(x, p) { const v = sel && sel.key === keyOf(x) && mine(x) && G.step(x.s, sel.plot, +p); if (!v) return; sel = null; x.push(v); },
    build(x, b) { const v = mine(x) && x.st.doing?.a === 'build' && G.step(x.s, b); if (v) x.push(v); },
    buy(x, k) { const v = mine(x) && x.st.doing?.a === 'stock' && G.step(x.s, k); if (v) x.push(v); },
    sell(x, k) { const v = mine(x) && x.st.doing?.a === 'fair' && G.step(x.s, k); if (v) x.push(v); },
    choose(x, k) { const v = mine(x) && x.st.doing?.a === 'talent' && G.step(x.s, k); if (v) x.push(v); },
    bring(x, q) { const v = mine(x) && x.st.doing?.a === 'deliver' && G.step(x.s, +q); if (v) x.push(v); },
    peddle(x, k) { const v = mine(x) && x.st.doing?.a === 'pedlar' && G.step(x.s, k); if (v) x.push(v); },
    serve(x, k) { const v = mine(x) && x.st.doing?.a === 'feast' && G.step(x.s, k); if (v) x.push(v); },
    done(x) { const v = mine(x) && G.stop(x.s); if (!v) return; sel = null; x.push(v); },
    winter(x) { if (playing(x)) winterSheet(x); },
    gotit(x) { x.save('news', newsKey(x)); x.draw(); },
    askskip(x) { x.confirm(`Play for ${x.who(x.st.turn)}?`, x.st.doing?.a === 'talent' ? 'They get the first of their three talents.' : 'Their helper does a day’s work and brings 2 coins. A job already started stops here.', 'skip', 'Play their turn', '', keyOf(x)); },
    skip(x, k) { x.closeSheet(); const v = k === keyOf(x) && G.skip(x.s); if (v) x.push(v); },
  },
};
