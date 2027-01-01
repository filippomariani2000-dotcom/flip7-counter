// The screens of Ripalta, inside the shell of the party games. Every number is read from the data, never written here.
import { playFor, away, gone } from '../table/view.js';
import * as G from './game.js';
import { SEASONS, TIERS, VINES, OLD, WINES, BUILDINGS, WEATHER, MARKETS, ORDERS, GUESTS, PLACES } from './cards.js';

const vine = i => VINES[i] || VINES[OLD[0]], order = i => ORDERS[i] || ORDERS[0], guest = i => GUESTS[i] || GUESTS[0];
const wine = t => WINES[t] || WINES.w, house = b => (Object.hasOwn(BUILDINGS, b) ? BUILDINGS[b] : { name: '?', icon: '·', price: 0, text: '' });
const weather = i => WEATHER[i] || WEATHER[0], market = m => MARKETS[m] || MARKETS.h;
const list = a => (Array.isArray(a) ? a : []);
const signed = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/* ---------- little drawings ---------- */
const svg = (cls, box, body) => `<svg class="${cls}" viewBox="0 0 ${box}" aria-hidden="true">${body}</svg>`;
const TONE = { w: '#d8c34a', r: '#7c2452' };
const grape = c => svg('ic', '24 24', `<path d="M12 7q0-5 5-6" fill="none" stroke="#6b4a2b" stroke-width="2"/><path d="M12 5q-6-5-9 1q5 4 9-1z" fill="#5c8a3a"/>${[[7, 10], [12, 10], [17, 10], [9.5, 14.5], [14.5, 14.5], [12, 19]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3" fill="${TONE[c] || TONE.w}" stroke="#fff" stroke-width=".6"/>`).join('')}`);
const FILL = { w: '#e6cf6a', r: '#8a1f36', a: '#d2802a', p: '#a03f7a' };
const bottle = t => svg('ic', '24 24', `<path d="M10 1h4v5q4 2 4 6v10q0 1-1 1H7q-1 0-1-1V12q0-4 4-6z" fill="${FILL[t] || FILL.w}" stroke="#3a2418" stroke-width="1.2"/><rect x="7.5" y="13" width="9" height="6" fill="#fff8ea"/><rect x="10" y="1" width="4" height="3" fill="#3a2418"/>`);
const PAWN = svg('hd', '12 16', '<circle cx="6" cy="4" r="3.4"/><path d="M1 15q0-8 5-8t5 8z"/>');
const SEA = '<svg class="sea" viewBox="0 0 320 26" preserveAspectRatio="none" aria-hidden="true"><rect width="320" height="26" fill="#3d87a3"/><path d="M0 9q20-7 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V0H0z" fill="#e9d3a4"/><path d="M10 17q12-5 24 0t24 0M150 19q12-5 24 0t24 0M250 15q12-5 24 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/></svg>';

/* ---------- players ---------- */
const HUES = ['#a2543a', '#1f6f8b', '#5f7a1f', '#7a4b8f', '#9a6b00', '#2e4a7d', '#b03060', '#1e7a5a', '#6d4a2b', '#4f5866', '#c0392b', '#00706b', '#8b7d1a', '#4b3f9e', '#d35400', '#0a5fa8', '#8e2f5c', '#2f6b2f', '#7b3f00', '#222f3e'];
const dot = (x, id) => (id === 'cousins' ? '<i class="dot cz">👥</i>' : `<i class="dot" style="background:${HUES[Math.max(0, x.st.ids.indexOf(id)) % HUES.length]}">${x.esc([...x.whoText(id)][0] || '?').toUpperCase()}</i>`);

/* ---------- what I am looking at, only on this phone ---------- */
let ui = { key: '', tab: 'village', who: null, pick: null, go: null }, memo = { key: '' };
function local(x) {
  const key = `${x.t.g}.${x.t.rev}`;
  if (ui.key !== key) ui = { ...ui, key, pick: null };
  return ui;
}
const me = x => x.st.p[x.me];
const mine = x => G.playing(x.st) && x.st.turn === x.me && !!me(x);
/** Why each open place is of no use to me now; the engine clones the table, so once for every change. */
function shuts(x) {
  const key = `${x.t.g}.${x.t.rev}.${x.me}`;
  if (memo.key !== key) memo = { key, no: Object.fromEntries(G.open(x.st).map(k => [k, G.shut(x.s, k)])), moves: null };
  return memo.no;
}
const guestMoves = x => { shuts(x); return (memo.moves ||= G.moves(x.s, 'inn')); };

/* ---------- pieces shown in more than one place ---------- */
const loves = v => (v.loves < 0 ? '' : `<span>♥</span> <span>${TIERS[v.loves]}</span>`);
const tag = (html, cls = '') => `<span class="tg ${cls}">${html}</span>`;
const coins = n => tag(`<b>🪙</b> <span>${n}</span>`);
const vineBody = (v, cost) => `<span class="vtop">${grape(v.c)}${coins(cost)}</span><span class="nm">${v.name}</span><small>Body ${v.body}</small><small class="lv">${loves(v)}</small>`;
const vineCard = (act, arg, v, cost, more = '', opts = {}) => card(act, arg, vineBody(v, cost) + more, { ...opts, cls: `vn ${v.c}` });
const wantRow = (t, q) => `<span class="want">${t === '*' ? '<b>🍾</b>' : bottle(t)}<span>${t === '*' ? 'Any wine' : wine(t).name}</span> <span>${q}+</span></span>`;
const orderBody = (k, ok) => { const o = order(k); return `<span class="nm">${o.name}</span><span class="wants">${o.want.map(w => wantRow(...w)).join('')}</span><span class="rew">${tag(`<b>★</b> ${o.r}`, 'sun')}${tag(`<b>🪙</b> ${o.c}`)}</span><small class="mk">${market(o.m).icon} <span>${market(o.m).name}</span></small>${ok ? tag('✓ You can fill it', 'ok') : ''}`; };
const seasonsOf = g => (g.s.length === SEASONS.length ? ['Any season'] : g.s.map(i => SEASONS[i])).map(n => tag(n)).join('');
const guestBody = g => `<span class="nm"><b>${g.icon}</b> <span>${g.name}</span></span><small>${g.text}</small><span class="pay">${seasonsOf(g)}</span>`;
const crateBody = c => `${grape(vine(c.v).c)}<span class="nm">${vine(c.v).name}</span><span class="q">Quality ${c.q}</span>`;
const older = (p, w) => { const n = G.years(p, w.t) - w.age; return !G.grows(p, w) ? 'At its best' : n === 1 ? 'Gets better for 1 more year' : `Gets better for ${n} more years`; };
const wineBody = (w, extra = '') => `${bottle(w.t)}<span class="nm">${wine(w.t).name}</span><span class="q">Quality ${w.q}</span>${extra}`;
const buildBody = (b, cost) => `<span class="nm"><b>${b.icon}</b> <span>${b.name}</span></span><small>${b.text}</small>${cost == null ? '' : coins(cost)}`;
/** A card to tap. */
const card = (act, arg, html, { on = false, off = false, cls = '' } = {}) => `<button type="button" class="card ${cls} ${off ? 'off' : ''}" data-do="${act}" data-arg="${arg}" aria-pressed="${on}">${html}</button>`;
const grid = (cards, cls = 'g2') => `<div class="${cls}">${cards.join('')}</div>`;
/** The vines on offer to look at: the same one twice is shown once, with ×2. */
const rowVines = st => grid([...new Set(st.row.v)].map(v => { const n = st.row.v.filter(o => o === v).length; return vineCard('info', `v:${v}`, vine(v), vine(v).price, n > 1 ? `<span class="x2">×${n}</span>` : ''); }), 'g3');

/* ---------- weather and resources ---------- */
const effects = (w, p) => [2, 1, 0].map(t => { let d = weather(w).d[t]; if (p && G.has(p, 'cistern')) d = Math.max(0, d); return `<span class="fx ${d > 0 ? 'up' : d < 0 ? 'down' : ''}"><small>${TIERS[t]}</small><b>${signed(d)}</b></span>`; }).join('');
function weatherBar(x) {
  const st = x.st, p = me(x), box = w => `<div class="wx"><p class="wn"><b>${weather(w).icon}</b> <span>${weather(w).name}</span></p><div class="fxs">${effects(w, p)}</div></div>`;
  if (st.sky >= 0) return `<div class="sky one" aria-label="This year’s weather">${box(st.sky)}</div>`;
  return `<div class="sky two-fc" aria-label="One of these two comes in summer">${list(st.fc).map(box).join('<span class="or">or</span>')}</div>`;
}
function resources(x) {
  const p = me(x), cell = (icon, v, label, k) => `<button type="button" data-do="info" data-arg="r:${k}"><b><i>${icon}</i> <span>${v}</span></b><small>${label}</small></button>`;
  return `<div class="res">${cell('★', p.r, 'Renown', 'r')}${cell('🪙', p.c, 'Coins', 'c')}${cell(PAWN, `${p.h}/${p.H}`, 'Hands', 'h')}${cell('🛢️', `${p.wines.length}/${G.room(p)}`, 'Cellar', 'k')}</div>`;
}
const strip = st => `<ol class="strip">${SEASONS.map((n, i) => `<li class="${i === st.season ? 'on' : i < st.season ? 'past' : ''}">${i === st.season ? `<b>${['🌸', '☀️', '🍂', '❄️'][i]}</b>` : ''}<span>${n}</span></li>`).join('')}</ol>`;
const winners = (x, st) => (list(st.win).length > 1 ? `${st.win.map(x.who).join(', ')} win the game!` : `${x.who(list(st.win)[0])} wins the game!`);

/* ---------- the hillside ---------- */
/** The three terraces. plot(i, tier) draws one plot of an open terrace; head(tier) the words beside its name. */
const hill = (p, plot, head = () => '') => `<div class="hill">${[2, 1, 0].map(t => (t > p.open
  ? `<div class="terr shut"><p><i>🔒</i> <b>${TIERS[t]} · closed · opens for ${G.CLEAR[t]}</b></p></div>`
  : `<div class="terr t${t}"><p><b>${TIERS[t]}</b>${head(t)}</p><div class="plots">${[0, 1, 2].map(i => plot(t * 3 + i, t)).join('')}</div></div>`)).join('')}${SEA}</div>`;
const plotBody = (st, p, i) => {
  const k = p.vines[i], v = vine(k), e = k >= 0 && G.ripe(st, p, i);
  if (!e) return '<span class="empty">Empty plot</span>';
  return `${grape(v.c)}<span class="nm">${v.name}</span><small>Body ${v.body}</small>${p.cut[G.tierOf(i)] ? '<span class="q done">Picked</span>' : `<span class="q">Quality ${e.q}</span>`}${e.loves ? '<span class="heart">♥</span>' : ''}`;
};
const terraceHead = (p, t) => `${p.care[t] ? tag(`Tended +${p.care[t]}`, 'ok') : ''}${p.cut[t] ? tag('Harvested') : ''}`;

/* ---------- an estate ---------- */
function estate(x, id) {
  const st = x.st, p = st.p[id], own = id === x.me, empty = t => `<p class="note">${t}</p>`;
  const hand = own ? G.guests(x.s, id) : [], tally = G.tally(p);
  const sec = (title, body) => `<section><h2>${title}</h2>${body}</section>`;
  const LINES = [['renown', '<span>★</span> <span>Renown</span>'], ['routes', 'Markets served'], ['buildings', 'Buildings'], ['slopes', 'All 9 plots planted'], ['reserve', 'Good wines left over'], ['coins', 'Coins left over']];
  return [
    sec(own ? 'My hillside' : 'Hillside', hill(p, i => `<button type="button" class="plot ${p.vines[i] >= 0 ? '' : 'bare'}" data-do="info" data-arg="${p.vines[i] >= 0 ? `v:${p.vines[i]}` : 'r:p'}">${plotBody(st, p, i)}</button>`, t => terraceHead(p, t))),
    sec('Grapes picked', p.crates.length ? grid(p.crates.map(c => card('info', `v:${c.v}`, crateBody(c), { cls: 'sm' })), 'g3') : empty('No crates. Grapes come with the harvest in autumn.')),
    sec('Cellar', p.wines.length ? grid(p.wines.map(w => card('info', `w:${w.t}`, wineBody(w, `<small>${older(p, w)}</small>`), { cls: 'sm' })), 'g3') : empty('No wine yet.')),
    sec(own ? 'My orders' : 'Orders', p.orders.length ? grid(p.orders.map(k => card('info', `o:${k}`, orderBody(k, !!G.fit(k, p.wines))))) : empty('No orders.')),
    own ? sec('Guests in hand', hand.length ? grid(hand.map(g => card('info', `g:${g}`, guestBody(guest(g))))) : empty('No guests.')) : sec('Guests', `<p class="note">Guests in hand: ${p.gn}</p>`),
    sec('Buildings', `${p.b.length ? grid(p.b.map(b => card('info', `b:${b}`, buildBody(house(b))))) : empty('Nothing built yet.')}${x.btn('info', 'See all buildings', 'soft', 'r:b')}`),
    sec('Orders filled', p.done.length ? `<p class="pay">${p.done.map(k => tag(`<b>${market(order(k).m).icon}</b> <span>${order(k).name}</span>`)).join('')}</p>` : empty('None yet.')),
    sec('Points if the game ended now', `<table class="pts">${LINES.map(([k, l]) => `<tr><th>${l}</th><td>${tally[k]}</td></tr>`).join('')}<tr class="tot"><th>Total</th><td>${tally.total}</td></tr></table>`),
  ].join('');
}

/* ---------- the village ---------- */
const TIPS = [
  'Plant vines and put up buildings. Grapes are picked in autumn.',
  'Tend terraces, hold tastings and take orders. The weather is now known.',
  'Harvest first, then make wine or sell grapes. Grapes left over are lost at New Year.',
  'Fill orders with your wines. Unused hands give coins, and wines age at New Year.',
];
function slots(x, k) {
  const st = x.st, at = list(st.at[k]), free = PLACES[k].free, n = free ? 0 : G.places(k, st.ids.length);
  const who = [...(st.cousins === k ? Array(G.places(k, 1)).fill('cousins') : []), ...at], max = Math.max(n, who.length), show = Math.min(max, 12);
  return `<span class="slots">${Array.from({ length: show }, (_, i) => (who[i] ? dot(x, who[i]) : '<i class="dot"></i>')).join('')}${max > show ? `<small>+${max - show}</small>` : ''}${free ? '<small>Never full</small>' : ''}</span>`;
}
function village(x) {
  const st = x.st, p = me(x), my = mine(x), no = my ? shuts(x) : {};
  const places = G.open(st).map(k => {
    const d = PLACES[k], full = !d.free && G.cost(st, k) > 1, off = !my || !!no[k];
    return `<button type="button" class="place ${off ? 'off' : ''} ${my && !no[k] ? 'go' : ''}" data-do="place" data-arg="${k}"><span class="nm"><b>${d.icon}</b> <span>${d.name}</span></span>${my && no[k] ? `<span class="no">${no[k]}</span>` : `<small>${d.text}</small>`}<span class="foot">${slots(x, k)}${full ? tag('2 hands', 'two-h') : ''}</span></button>`;
  });
  const last = [...x.t.log].reverse().find(e => e[1] === 'act' || e[1] === 'pass'), news = last ? line(x, last.slice(1)) : '';
  const lead = my ? 'Tap a place to send a hand there' : !p ? 'You are watching. You play from the next game.' : st.passed.includes(x.me) ? 'You have passed: wait for the next season' : `${x.who(st.turn)} is choosing`;
  return `${news ? `<p class="news">${news}</p>` : ''}<section><h2>${lead}</h2>${grid(places, 'g2 places')}</section>
    <details ${ui.tip ? 'open' : ''}><summary data-do="tip">What happens in this season</summary><p>${TIPS[st.season] || ''}</p></details>
    <section><h2>Vines on offer</h2>${rowVines(st)}</section>
    <section><h2>Orders on offer</h2>${st.row.o.length ? grid(st.row.o.map(k => card('info', `o:${k}`, orderBody(k, p && !!G.fit(k, p.wines))))) : '<p class="note">There are no orders left</p>'}</section>`;
}
function players(x) {
  const st = x.st;
  if (ui.who && st.p[ui.who]) return `${x.btn('whose', '‹ Back to players', 'soft', '')}<h2 class="whose">${dot(x, ui.who)} <span>${x.who(ui.who)}</span></h2>${estate(x, ui.who)}`;
  return `<p class="note">Tap a player to see their estate.</p>${st.order.concat(st.ids.filter(id => !st.order.includes(id))).map(id => {
    const p = st.p[id], f = (l, v, i = '') => `<span class="f"><small>${i}${l}</small><b>${v}</b></span>`;
    return `<button type="button" class="player ${G.playing(st) && st.turn === id ? 'turn' : ''}" data-do="whose" data-arg="${id}"><span class="nm">${dot(x, id)}<span>${x.who(id)}</span>${id === x.me ? tag('You') : ''}${st.turn === id ? tag('Playing now', 'sun') : st.passed.includes(id) ? tag('Passed') : ''}</span><span class="facts">${f('Renown', p.r, '<span>★</span> ')}${f('Coins', p.c)}${f('Hands', `${p.h}/${p.H}`)}${f('Vines', p.vines.filter(v => v >= 0).length)}${f('Wines', `${p.wines.length}/${G.room(p)}`)}${f('Buildings', p.b.length)}${f('Orders filled', p.done.length)}${f('Guests', p.gn)}</span></button>`;
  }).join('')}`;
}

/* ---------- pickers: one for each place ---------- */
const SOLO = ['clear', 'hire', 'jobs', 'feast', 'square'];
/** The action the choice is made for: at the inn it is that of the guest. */
const doing = u => (u.k !== 'inn' ? { k: u.k, m: {} } : u.g == null ? { k: 'inn', m: {} } : { k: guest(u.g).act || guest(u.g).ask || 'none', m: guest(u.g).m || {} });
/** What is chosen, as the engine wants it. */
function args(u) {
  const k = doing(u).k, a = k === 'plant' ? { v: u.v } : k === 'build' ? { b: u.b } : k === 'tend' ? { tier: u.tier } : k === 'harvest' ? { tiers: u.tiers } : k === 'taste' || k === 'wine' ? { w: u.w }
    : k === 'broker' ? { o: u.o } : k === 'sky' ? { sky: u.sky } : k === 'ferment' ? { wines: u.wines.filter((w, i) => !i || w.c.length) } : k === 'market' ? { c: u.c } : k === 'rack' ? { w: u.c } : k === 'deliver' ? { d: u.d } : {};
  return u.k === 'inn' ? { g: u.g, a } : a;
}
const fresh = (k, g = null) => ({ k, g, v: [], at: 0, b: null, tier: null, tiers: [], w: null, o: null, sky: null, c: [], d: [], wines: [{ t: null, c: [] }], cur: 0 });
const valid = (x, u) => G.why(x.s, u.k, args(u));
/** The best crates for one wine of a type, among those no other wine takes. */
const bestCrates = (p, t, taken) => p.crates.map((c, i) => i).filter(i => !taken.includes(i) && (wine(t).from === '*' || vine(p.crates[i].v).c === wine(t).from)).sort((a, b) => p.crates[b].q - p.crates[a].q).slice(0, wine(t).max);
/** The type that gives the best wine from what is left, with its crates. */
function bestWine(p, taken) {
  let best = { t: null, c: [] }, top = 0;
  for (const t of Object.keys(WINES)) {
    if (wine(t).needs && !G.has(p, wine(t).needs)) continue;
    const c = bestCrates(p, t, taken), q = c.length >= wine(t).min ? G.blend(p, c.map(i => p.crates[i])) : 0;
    if (q > top) { top = q; best = { t, c }; }
  }
  return best;
}
/** The two orders worth the most that the cellar can fill together. */
function bestOrders(p) {
  const d = [];
  for (const i of [...p.orders.keys()].sort((a, b) => order(p.orders[b]).r - order(p.orders[a]).r)) {
    const taken = d.flatMap(e => e.w), w = d.length < 2 && G.fit(p.orders[i], p.wines.map((v, j) => (taken.includes(j) ? { t: '', q: -1 } : v)));
    if (w) d.push({ o: i, w });
  }
  return d;
}
/** What can be chosen already: the only thing possible, or the best one. */
function preselect(x, u) {
  const { k, m } = doing(u), st = x.st, p = me(x), only = (key, all) => { const ok = all.filter(v => !G.why(x.s, u.k, args({ ...u, [key]: v }))); if (ok.length === 1) u[key] = ok[0]; };
  if (k === 'inn') { const gs = [...new Set(guestMoves(x).map(a => a.g))]; if (gs.length === 1) { u.g = gs[0]; preselect(x, u); } return u; }
  if (k === 'plant') { const ok = [...st.row.v.keys()].filter(i => p.c >= Math.max(0, vine(st.row.v[i]).price - (m.off || 0))); if (ok.length === 1) u.v = [{ row: ok[0], plot: null }]; }
  if (k === 'build') only('b', Object.keys(BUILDINGS));
  if (k === 'tend') only('tier', [0, 1, 2]);
  if (k === 'harvest' && !m.all) {
    const sum = t => [0, 1, 2].reduce((n, i) => n + (G.ripe(st, p, t * 3 + i)?.q || 0), 0);
    u.tiers = [0, 1, 2].filter(t => !p.cut[t] && sum(t)).sort((a, b) => sum(b) - sum(a)).slice(0, 2);
  }
  if (k === 'taste' || k === 'wine') only('w', p.wines.map((_, i) => i));
  if (k === 'broker') only('o', st.row.o.map((_, i) => i));
  if (k === 'deliver') u.d = bestOrders(p);
  if (k === 'ferment') u.wines = [bestWine(p, [])];
  return u;
}
const step = t => `<h3>${t}</h3>`;
function terraces(x, u, harvest) {
  const st = x.st, p = me(x), { m } = doing(u);
  return grid([2, 1, 0].filter(t => t <= p.open).map(t => {
    const at = [0, 1, 2].map(i => t * 3 + i).filter(i => p.vines[i] >= 0), all = harvest && m.all;
    const off = !at.length || (harvest ? !!p.cut[t] : !!G.why(x.s, u.k, args({ ...u, tier: t })));
    const rows = at.map(i => {
      const e = G.ripe(st, p, i), v = vine(p.vines[i]);
      if (harvest) return `<span class="crate">${grape(v.c)}<span>${v.name}</span><b>Quality ${e.q}</b></span>`;
      const after = G.ripe(st, { ...p, care: p.care.map((c, j) => (j === t || G.has(p, 'hives') ? Math.min(G.MAXCARE, c + 1 + (m.plus || 0)) : c)) }, i);
      return `<span class="crate">${grape(v.c)}<span>${v.name}</span><b>Quality ${e.q} → ${after.q}</b></span>`;
    }).join('');
    const why = !at.length ? 'No vines here' : harvest && p.cut[t] ? 'Already harvested' : off ? 'Nothing more to tend here' : '';
    const on = !off && (harvest ? all || u.tiers.includes(t) : u.tier === t);
    return card('set', `${harvest ? 'pickt' : 'tier'}:${t}`, `<span class="nm">${TIERS[t]}</span>${p.care[t] ? `<small>Tended +${p.care[t]}</small>` : ''}${why ? `<span class="no">${why}</span>` : rows}`, { on, off, cls: 'tc' });
  }), 'g1');
}
function nursery(x, u, m) {
  const st = x.st, p = me(x), off = m.off || 0, cur = u.v[u.at];
  const price = i => vine(st.row.v[i]).price, others = u.v.filter((_, i) => i !== (u.v.length > 1 ? u.at : -1)).reduce((n, e) => n + price(e.row), 0);
  const cards = st.row.v.map((v, i) => {
    const n = u.v.findIndex(e => e.row === i), no = n < 0 && p.c < Math.max(0, price(i) + others - off);
    return vineCard('set', `row:${i}`, vine(v), price(i), n >= 0 ? `<span class="x2">${n + 1}</span>` : '', { on: n >= 0, off: no });
  });
  const plot = i => {
    const here = u.v.findIndex(e => e.plot === i), other = here >= 0 && here !== u.at, old = p.vines[i];
    const v = here >= 0 ? st.row.v[u.v[here].row] : cur ? st.row.v[cur.row] : null;
    if (v == null) return `<span class="plot ${old < 0 ? 'bare' : ''}">${plotBody(st, p, i)}</span>`;
    const q = G.ripe(st, { ...p, vines: p.vines.map((k, j) => (j === i ? v : k)) }, i);
    const what = here >= 0 ? `${grape(vine(v).c)}<span class="nm">${vine(v).name}</span><span class="x2">${here + 1}</span>` : old < 0 ? '<span class="empty">Empty plot</span>' : `${grape(vine(old).c)}<span class="nm">${vine(old).name}</span><small>Replaces it</small>`;
    return `<button type="button" class="plot ${old < 0 && here < 0 ? 'bare' : ''} ${other ? 'taken' : ''}" data-do="set" data-arg="plot:${i}" aria-pressed="${here >= 0}">${what}<span class="q">Quality ${q.q}</span>${q.loves ? '<span class="heart">♥</span>' : ''}</button>`;
  };
  const hint = !cur ? 'Choose a vine first.' : cur.plot == null ? 'Tap a plot for this vine.' : u.v.length < 2 ? 'You can tap a second vine.' : '♥ The vine loves this terrace: 1 quality more.';
  return `${step('Choose 1 or 2 vines')}${grid(cards, 'g3')}${off ? `<p class="note">Coins off the total: ${off}</p>` : ''}<div id="next"><p class="hint">${hint}</p>${hill(p, plot)}</div>`;
}
function picker(x) {
  const u = ui.pick, st = x.st, p = me(x), { k, m } = doing(u), d = PLACES[u.k], g = u.g != null && guest(u.g);
  const head = `<div class="phead"><h2><b>${d.icon}</b> <span>${d.name}</span></h2>${g ? '' : `<p>${d.text}</p>`}</div>${g ? `<div class="card on-guest">${guestBody(g)}</div>${x.btn('set', 'Choose another guest', 'soft other', 'g:')}` : ''}`;
  const wines = (pick, on, off, note) => (p.wines.length ? grid(p.wines.map((w, i) => card(pick, pick === 'set' ? `w:${i}` : i, wineBody(w, note(w, i)), { on: on(i), off: off(w, i), cls: 'sm' })), 'g3') : '<p class="note">You have no wine yet</p>');
  let body = '';
  if (k === 'inn') {
    const ok = new Set(guestMoves(x).map(a => a.g)), hand = G.guests(x.s, x.me);
    body = `${step('Choose a guest')}${grid(hand.map(h => card('set', `g:${h}`, `${guestBody(guest(h))}${ok.has(h) ? '' : `<span class="no">${guest(h).s.includes(st.season) ? 'Nothing this guest can do now' : 'This guest does not come in this season'}</span>`}`, { off: !ok.has(h) })), 'g1')}`;
  } else if (k === 'plant') {
    body = nursery(x, u, m);
  } else if (k === 'build') {
    body = grid(Object.entries(BUILDINGS).map(([id, b]) => { const c = G.price(id, m.off), own = G.has(p, id); return card('set', `b:${id}`, `${buildBody(b, own ? null : c)}${own ? tag('You have it', 'ok') : p.c < c ? '<span class="no">You do not have enough coins</span>' : ''}`, { on: u.b === id, off: own || p.c < c }); }), 'g1');
  } else if (k === 'tend') body = `${step('Choose a terrace')}${terraces(x, u, false)}`;
  else if (k === 'harvest') body = `${step(m.all ? 'All your terraces are picked' : 'Choose up to 2 terraces')}${terraces(x, u, true)}`;
  else if (k === 'taste') body = `${step('Choose a wine')}${wines('set', i => u.w === i, w => !!w.seen, w => (w.seen ? '<span class="no">Already tasted</span>' : `${tag(`Coins +${G.tasting(p, w.q)}`, 'sun')}`))}<p class="note">The wine stays in your cellar.</p>`;
  else if (k === 'broker') body = `${step('Choose an order')}<p class="note">Orders held: ${p.orders.length} of ${G.MAXORDERS}</p>${grid(st.row.o.map((o, i) => card('set', `o:${i}`, orderBody(o, !!G.fit(o, p.wines)), { on: u.o === i, off: p.orders.length >= G.MAXORDERS })))}`;
  else if (k === 'sky') body = `${step('Which forecast comes true?')}${grid(st.fc.map(w => card('set', `sky:${w}`, `<span class="nm"><b>${weather(w).icon}</b> <span>${weather(w).name}</span></span><span class="fxs">${effects(w, p)}</span>`, { on: u.sky === w })))}`;
  else if (k === 'wine') {
    const sell = g.name === 'Night smuggler';
    body = `${step('Choose a wine')}${wines('set', i => u.w === i, w => !sell && w.q >= G.MAXQ, w => tag(sell ? `Coins +${w.q + 3}` : `Quality → ${Math.min(G.MAXQ, w.q + 2)}`, 'sun'))}`;
  } else if (k === 'market') body = `${step('Choose up to 3 crates')}${grid(p.crates.map((c, i) => card('toggle', i, `${crateBody(c)}${tag(`Coins +${G.grapePrice(c.q) + (m.plus || 0)}`, 'sun')}`, { on: u.c.includes(i), cls: 'sm' })), 'g3')}`;
  else if (k === 'rack') body = `${step('Choose up to 2 wines')}${wines('toggle', i => u.c.includes(i), w => !G.grows(p, w), w => (!G.grows(p, w) ? '<span class="no">Cannot age any more</span>' : tag(`Quality → ${w.q + 1}`, 'sun')))}`;
  else if (k === 'ferment') body = winery(x, u, m);
  else if (k === 'deliver') body = pier(x, u);
  else body = soloText(x, u, k, g);
  return head + body;
}
function soloText(x, u, k, g) {
  const p = me(x);
  const t = g ? '' : { clear: p.open >= 2 ? '' : `You open the ${TIERS[p.open + 1]} terrace: 3 new plots.`, hire: 'The new hand works from next year on.', jobs: 'A small job in the village, for a few coins.', feast: 'Coins for renown.', square: 'Guests come with their own help. Play them at the Inn.' }[k];
  return `${t ? `<p>${t}</p>` : ''}${k === 'clear' ? hill(p, i => `<span class="plot ${p.vines[i] < 0 ? 'bare' : ''}">${plotBody(x.st, p, i)}</span>`) : ''}`;
}
function winery(x, u, m) {
  const p = me(x), free = G.room(p) - p.wines.length;
  const one = (w, i) => {
    const cs = w.c.map(j => p.crates[j]).filter(Boolean), q = cs.length ? G.blend(p, cs, m.plus) : null, on = i === u.cur;
    if (!on) return `<button type="button" class="card wn-done" data-do="set" data-arg="cur:${i}"><span class="nm">${i ? 'Second wine' : 'First wine'}</span><span>${w.t ? wine(w.t).name : 'Choose a type'}</span>${q ? `<span class="q">Quality ${q}</span>` : ''}<small>Tap to change</small></button>`;
    const types = Object.entries(WINES).map(([t, d]) => { const locked = d.needs && !G.has(p, d.needs); return card('wtype', t, `<span class="tn">${bottle(t)}<span class="nm">${d.name}</span></span>${locked ? `<small>Needs: ${house(d.needs).name}</small>` : `<small>${d.from === 'w' ? 'White grapes' : d.from === 'r' ? 'Red grapes' : 'Any grapes'}</small><small>${d.min > 1 ? `${d.min} or ${d.max} crates` : `${d.min} to ${d.max} crates`}</small>`}`, { on: w.t === t, off: !!locked, cls: 'sm' }); });
    const crates = p.crates.map((c, j) => { const other = u.wines.some((o, n) => n !== i && o.c.includes(j)), wrong = w.t && wine(w.t).from !== '*' && vine(c.v).c !== wine(w.t).from; return card('crate', j, `${crateBody(c)}${other ? tag('In the other wine') : wrong ? '<span class="no">Wrong color</span>' : ''}`, { on: w.c.includes(j), off: other || wrong, cls: 'sm' }); });
    return `<div class="making">${u.wines.length > 1 ? step(i ? 'Second wine' : 'First wine') : ''}${step('1. Type of wine')}${grid(types, 'g2 types')}${step('2. Crates that go in')}${p.crates.length ? grid(crates, 'g3') : '<p class="note">You have no grapes: harvest first</p>'}<p class="result">${q ? `This wine: quality ${q}` : 'Tap crates to see the quality'}</p><p class="note">The best crate counts, plus 1 for each other crate.</p>${i ? x.btn('second', 'Remove the second wine', 'soft', 'no') : ''}</div>`;
  };
  return `${u.wines.map(one).join('')}${u.wines.length < 2 && free > 1 && u.wines[0].c.length && u.wines[0].c.length < p.crates.length ? x.btn('second', 'Add a second wine', 'soft', 'yes') : ''}<p class="note">Places in the cellar: ${free}</p>`;
}
function pier(x, u) {
  const p = me(x);
  const cards = p.orders.map((k, i) => {
    const j = u.d.findIndex(d => d.o === i), on = j >= 0, taken = u.d.filter((_, n) => n !== j).flatMap(d => d.w), free = p.wines.map((w, n) => (taken.includes(n) ? { t: '', q: -1 } : w));
    const alone = !!G.fit(k, p.wines), fits = on || (u.d.length < 2 ? !!G.fit(k, free) : alone);
    const slots = on ? order(k).want.map(([t, q], n) => `<div class="fill">${wantRow(t, q)}<div class="chips2">${p.wines.map((w, h) => ((t === '*' || w.t === t) && w.q >= q ? `<button type="button" data-do="swap" data-arg="${j}.${n}.${h}" aria-pressed="${u.d[j].w[n] === h}" ${taken.includes(h) ? 'disabled' : ''}>${bottle(w.t)}<span>Quality ${w.q}</span></button>` : '')).join('')}</div></div>`).join('') : '';
    const note = on ? tag('✓ Chosen', 'ok') : fits ? '' : `<span class="no">${alone ? 'Its wines are in the other order' : 'Your wines do not fill it'}</span>`;
    return `<div class="ord">${card('order', i, `${orderBody(k)}${note}`, { on, off: !fits })}${slots}</div>`;
  });
  return `${step('Choose up to 2 orders')}${G.has(p, 'cart') ? '<p class="note">Mule and cart: every order gives 1 coin and 1 renown more.</p>' : ''}${grid(cards, 'g1')}${p.orders.length ? '' : '<p class="note">You have no orders</p>'}<p class="note">Each quality above what is asked gives 1 coin more.</p>`;
}

/* ---------- what a move will give ---------- */
/** The move tried on a copy of the table: the entry it would write in the record. */
function trial(x, k, a) {
  const t = G.play({ ...x.s }, k, a);
  return t && [...t.log].reverse().find(e => e[1] === 'act')?.slice(1);
}
/** Coins and renown a move gives, from its entry. */
function gains(k, d) {
  if (k === 'plant') return [-d[1], 0]; if (k === 'clear') return [-d[1], 1]; if (k === 'build') return [-d[1], d[0] === 'chapel' ? 5 : 0]; if (k === 'hire') return [-d[0], 0];
  if (k === 'jobs') return [d[0], 0]; if (k === 'taste') return [d[2], d[3]]; if (k === 'broker') return [d[1], 0]; if (k === 'market') return [d[1], 0]; if (k === 'feast') return [-d[0], d[1]];
  if (k === 'deliver') return list(d[0]).reduce(([c, r], o) => [c + o[3], r + o[2]], [0, 0]); if (k === 'inn') return [d[2], d[3]]; return [0, 0];
}
function what(x, k, d) {
  const p = me(x);
  if (k === 'plant') return list(d[0]).map(([v, plot]) => `${vine(v).name} on the ${TIERS[G.tierOf(plot)]}: quality ${G.ripe(x.st, { ...p, vines: p.vines.map((o, i) => (i === plot ? v : o)) }, plot).q}`).join(' · ');
  if (k === 'clear') return `The ${TIERS[d[0]]} terrace opens`;
  if (k === 'build') return `You build: ${house(d[0]).name}`;
  if (k === 'hire') return 'One more hand from next year';
  if (k === 'jobs') return 'You do odd jobs';
  if (k === 'feast') return 'You pay for the feast';
  if (k === 'tend') return `Quality +${d[1]} on: ${d[0].map(t => TIERS[t]).join(', ')}`;
  if (k === 'taste') return `You pour: ${wine(d[0]).name}, quality ${d[1]}`;
  if (k === 'broker') return `You take: ${order(d[0]).name}`;
  if (k === 'square') return `New guests: ${d[0]}`;
  if (k === 'harvest') return `Crates: ${d[1].length} · quality ${d[1].map(c => c[1]).join(', ')}`;
  if (k === 'ferment') return list(d[0]).map(([t, q]) => `${wine(t).name}: quality ${q}`).join(' · ');
  if (k === 'market') return `Crates sold: ${d[0].length}`;
  if (k === 'deliver') return list(d[0]).map(o => `Order filled: ${order(o[0]).name}`).join(' · ');
  if (k === 'rack') return list(d[0]).map(([t, q]) => `${wine(t).name}: quality ${q}`).join(' · ');
  if (k === 'inn') { const g = guest(d[0]); return g.act ? what(x, g.act, d[1]) : g.name === 'Cooper' ? `${wine(d[1][0][0]).name}: quality ${d[1][0][1]}` : g.name === 'Night smuggler' ? `You sell: ${wine(d[1][0][0]).name}` : g.name === 'Old fisherwoman' ? `This weather will come: ${weather(d[1][0]).name}` : g.text; }
  return '';
}
const NEXT = { inn: 'Choose a guest', plant: 'Choose a vine', build: 'Choose a building', tend: 'Choose a terrace', harvest: 'Choose the terraces', taste: 'Choose a wine', wine: 'Choose a wine', broker: 'Choose an order', sky: 'Choose a forecast', ferment: 'Choose the type and the crates', market: 'Choose the crates', rack: 'Choose the wines', deliver: 'Choose an order' };
function preview(x) {
  const u = ui.pick, no = valid(x, u), e = !no && trial(x, u.k, args(u));
  let text, sub;
  if (e) {
    const [c, r] = gains(u.k, e[4]);
    text = what(x, u.k, e[4]); sub = `${r ? `<span>★</span> <span>Renown ${signed(r)}</span> <span>·</span> ` : ''}<span>${[c ? `Coins ${signed(c)}` : '', `Hands −${e[3]}`].filter(Boolean).join(' · ')}</span>`;
  } else {
    const k = doing(u).k, plot = k === 'plant' && u.v.some(v => v.plot == null);
    text = plot ? 'Now choose a plot' : no === 'Choose first' ? NEXT[k] || no : no;
  }
  return `<div class="pv ${e ? '' : 'wait'}"><p>${text || ''}</p>${sub ? `<small>${sub}</small>` : ''}</div><div class="two">${x.btn('unpick', 'Back', 'soft')}<button type="button" class="btn" data-do="confirm" ${e ? '' : 'disabled'}>Confirm</button></div>`;
}

/* ---------- the record: what happened and why it counts ---------- */
const SAYS = {
  plant: (w, d) => `${w} plants ${list(d[0]).map(e => vine(e[0]).name).join(' and ')}`, clear: (w, d) => `${w} opens the ${TIERS[d[0]]} terrace`, build: (w, d) => `${w} builds: ${house(d[0]).name}`, hire: w => `${w} hires one more hand`,
  jobs: w => `${w} does odd jobs`, tend: w => `${w} tends the vineyard`, taste: w => `${w} holds a tasting`, broker: (w, d) => `${w} takes the order: ${order(d[0]).name}`, square: w => `${w} meets guests in the square`,
  harvest: w => `${w} harvests grapes`, ferment: w => `${w} makes wine`, market: w => `${w} sells grapes`, feast: w => `${w} pays for the village feast`, deliver: w => `${w} delivers wine`,
  rack: w => `${w} works in the cellar`, inn: (w, d) => `${w} welcomes a guest: ${guest(d[0]).name}`,
};
const line = (x, [k, a, b, c, d]) => ({
  start: () => 'The game begins', sky: () => `Summer weather: ${weather(a).name}`, season: () => `${SEASONS[b]} of year ${a} begins`, year: () => `Year ${a} begins`,
  rest: () => `${x.who(a)} did not use every hand`, spoil: () => `${x.who(a)} loses unsold grapes`, age: () => `The wines of ${x.who(a)} get older`,
  win: () => winners(x, { win: a }), pass: () => `${x.who(a)} passes the season`, act: () => SAYS[b]?.(x.who(a), d),
})[k]?.() || '';
const chip = (icon, text) => `<span class="mini">${icon}<span>${text}</span></span>`;
const vchip = (v, q) => chip(grape(vine(v).c), q == null ? vine(v).name : `<span>${vine(v).name}</span> ${q}`);
const wchip = (t, q) => chip(bottle(t), `<span>${wine(t).name}</span> ${q}`);
const moved = (c, r) => [r ? `Renown ${signed(r)}` : '', c ? `Coins ${signed(c)}` : ''].filter(Boolean).join(' · ');
function reason(k, d) {
  const money = moved(...gains(k, d));
  switch (k) {
    case 'plant': return { cards: list(d[0]).map(e => vchip(e[0])).join(''), why: [...list(d[0]).map(([v, plot, old]) => [`${vine(v).name} on the ${TIERS[G.tierOf(plot)]}`, vine(v).loves === G.tierOf(plot) ? 'loves the terrace +1' : '', old >= 0 ? `replaces ${vine(old).name}` : ''].filter(Boolean).join(' · ')), money] };
    case 'clear': return { why: ['3 more plots to plant.', money] };
    case 'build': return { cards: chip(house(d[0]).icon, house(d[0]).name), why: [house(d[0]).text, money] };
    case 'hire': return { why: ['The new hand works from next year on.', money] };
    case 'jobs': case 'feast': return { why: money };
    case 'tend': return { why: list(d[0]).map(t => `${TIERS[t]}: quality +${d[1]}`) };
    case 'taste': return { cards: wchip(d[0], d[1]), why: ['The better the wine, the more visitors pay.', money] };
    case 'broker': return { cards: order(d[0]).want.map(([t, q]) => chip(t === '*' ? '🍾' : bottle(t), `<span>${t === '*' ? 'Any wine' : wine(t).name}</span> ${q}+`)).join(''), why: money };
    case 'square': return { why: `New guests: ${d[0]}` };
    case 'harvest': return { cards: list(d[1]).map(c => vchip(c[0], c[1])).join(''), why: list(d[1]).map(([v, q, body, love, care, sky]) => [`${vine(v).name}: quality ${q}`, `body ${body}`, love ? `loves the terrace +${love}` : '', care ? `tended +${care}` : '', sky ? `weather ${signed(sky)}` : ''].filter(Boolean).join(' · ')) };
    case 'ferment': return { cards: list(d[0]).map(([t, q]) => wchip(t, q)).join(''), why: list(d[0]).map(([t, q, cs]) => [`${wine(t).name}: quality ${q}`, `best crate ${Math.max(...cs.map(c => c[1]))}`, cs.length > 1 ? `other crates +${cs.length - 1}` : '', d[1] ? `great press +${d[1]}` : '', d[2] ? `guest +${d[2]}` : ''].filter(Boolean).join(' · ')) };
    case 'market': return { cards: list(d[0]).map(c => vchip(c[0], c[1])).join(''), why: ['Better grapes sell for more.', money] };
    case 'deliver': return { cards: list(d[0]).flatMap(o => list(o[1]).map(w => wchip(w[0], w[1]))).join(''), why: list(d[0]).map(([k, , r, c, extra, cart]) => [`${order(k).name}: Renown +${r}`, `Coins +${c}`, extra ? `extra quality +${extra}` : '', cart ? 'mule and cart included' : ''].filter(Boolean).join(' · ')) };
    case 'rack': return { cards: list(d[0]).map(([t, q]) => wchip(t, q)).join(''), why: 'Each of these wines ages a year: quality +1.' };
    case 'inn': {
      const g = guest(d[0]), in_ = g.act ? reason(g.act, d[1]) : g.ask === 'wine' ? { cards: list(d[1]).map(([t, q]) => wchip(t, q)).join('') } : g.ask === 'sky' ? { why: weather(list(d[1])[0]).name } : g.name === 'Old cellarman' ? { cards: list(d[1]).map(([t, q]) => wchip(t, q)).join('') } : {};
      return { cards: `${chip(g.icon, g.name)}${in_.cards || ''}`, why: [g.text, ...[in_.why || []].flat().filter(t => g.act && !/^(Coins|Renown) /.test(t)), moved(d[2], d[3])] };
    }
    default: return {};
  }
}
const WHY = {
  start: (x, [, , fc]) => ({ why: `Forecast: ${weather(list(fc)[0]).name} or ${weather(list(fc)[1]).name}` }),
  year: (x, [, , fc]) => ({ why: `Forecast: ${weather(list(fc)[0]).name} or ${weather(list(fc)[1]).name}` }),
  sky: (x, [, w]) => ({ why: [2, 1, 0].map(t => `${TIERS[t]} ${signed(weather(w).d[t])}`).join(' · ') }),
  rest: (x, [, , n]) => ({ why: ['Each hand not used gives 1 coin at New Year.', `Coins +${n}`] }),
  spoil: (x, [, , n]) => ({ why: [`Crates lost: ${n}`, 'Grapes do not keep: make wine or sell them before New Year.'] }),
  age: (x, [, , ws]) => ({ cards: list(ws).map(([t, q]) => wchip(t, q)).join(''), why: 'A year in the cellar: quality +1.' }),
  win: () => ({ why: 'Most points at the end. A tie goes to whoever has more coins.' }),
  pass: (x, [, , coin]) => ({ why: coin ? 'The first to pass gets 1 coin and starts the next season.' : '' }),
  act: (x, [, , k, n, d]) => { const r = reason(k, d); return { ...r, why: [n > 1 ? 'The place was full: 2 hands.' : '', ...[r.why || []].flat()] }; },
};

/* ---------- explaining a card ---------- */
const HELP = {
  c: ['Coins', 'You pay for vines, terraces and buildings with coins. Some are worth points at the end.'],
  r: ['Renown', 'Renown is the points of the game. Most comes from filling orders.'],
  h: ['Hands left', 'Each move sends one hand to a place, two when the place is full. All your hands come back at New Year.'],
  k: ['Cellar', 'Wines kept, and how many fit.'],
  p: ['Empty plot', 'Plant a vine here at the Nursery, in spring.'],
};
function info(x, arg) {
  const [t, v] = String(arg).split(':'), show = (title, body) => x.sheet(title, `<div class="rp">${body}</div>`);
  if (t === 'v') { const d = vine(+v); return show(d.name, `<div class="card vn ${d.c}">${vineBody(d, d.price)}</div><p>${d.c === 'w' ? 'White grapes' : 'Red grapes'}</p><p>Grape quality: the body, +1 on the terrace it loves, plus tending and weather.</p>`); }
  if (t === 'o') { const o = order(+v); return show(o.name, `<div class="card">${orderBody(+v)}</div><p>Each wine must be at least this quality. Every extra quality gives 1 coin more.</p><p>Serving different markets gives renown at the end.</p>`); }
  if (t === 'g') { const g = guest(+v); return show(g.name, `<div class="card">${guestBody(g)}</div><p>Play a guest at the Inn, with one hand.</p>`); }
  if (t === 'b') { const b = house(v); return show(b.name, `<p>${b.text}</p><p>Each building is worth 1 renown at the end.</p>`); }
  if (t === 'w') { const w = wine(v); return show(w.name, `<p>${w.from === 'w' ? 'Made from white grapes' : w.from === 'r' ? 'Made from red grapes' : 'Made from grapes of any color'}</p><p>Crates in one wine: ${w.min} to ${w.max}</p><p>Gets better in the cellar for ${w.years} ${w.years === 1 ? "year" : "years"}</p>${w.needs ? `<p>Needs: ${house(w.needs).name}</p>` : ''}`); }
  if (v === 'b') { const p = me(x); return show('Buildings', grid(Object.entries(BUILDINGS).map(([id, b]) => `<div class="card">${buildBody(b, b.price)}${p && G.has(p, id) ? tag('You have it', 'ok') : ''}</div>`), 'g1')); }
  const h = HELP[v]; if (h) show(h[0], `<p>${h[1]}</p>`);
}

/* ---------- the end ---------- */
const ENDS = [['renown', '<span>★</span> <span>Renown</span>'], ['routes', 'Markets served'], ['buildings', 'Buildings'], ['slopes', 'All 9 plots planted'], ['reserve', 'Good wines left over'], ['coins', 'Coins left over'], ['total', 'Total']];
const ranked = st => [...st.ids].sort((a, b) => st.sum[b].total - st.sum[a].total || st.p[b].c - st.p[a].c);
function sums(x) {
  const st = x.st, ids = ranked(st), out = [];
  for (let i = 0; i < ids.length; i += 3) {
    const g = ids.slice(i, i + 3);
    out.push(`<table class="end"><thead><tr>${g.map(id => `<th>${dot(x, id)}<span>${x.who(id)}</span></th>`).join('')}</tr></thead>${ENDS.map(([k, l]) => `<tbody class="${k}"><tr><th colspan="${g.length}">${l}</th></tr><tr>${g.map(id => `<td>${st.sum[id][k]}</td>`).join('')}</tr></tbody>`).join('')}</table>`);
  }
  return out.join('');
}
function medal(x) {
  const st = x.st; if (st.ids.length !== 1) return '';
  const n = G.medal(st), marks = G.MEDALS[st.years] || [];
  return `<p class="say medal"><b>${['🍇', '🥉', '🥈', '🥇'][n]}</b> <span>${['No medal this time', 'Bronze medal', 'Silver medal', 'Gold medal'][n]}</span></p><p class="note">${marks.map((v, i) => `${['Bronze', 'Silver', 'Gold'][i]} ${v}`).join(' · ')}</p>`;
}

/* ---------- moves ---------- */
const pick = (x, f) => { const u = local(x).pick; if (u && mine(x)) { f(u); x.draw(); } };
function passNow(x) { x.closeSheet(); if (mine(x)) x.push(G.pass(x.s)); }

export default {
  title: 'Ripalta', emblem: '🍇', unit: 'points', begin: 'Start', about: 'Grow grapes on the hillside, make wine and fill orders.',
  how: ['A year has four seasons. On your turn send one hand to a place of the village, or pass the season.',
    'Spring: plant vines and build. Summer: tend the vines, hold tastings, take orders.',
    'Autumn: harvest the grapes and make wine. Winter: deliver your wines to fill orders.',
    'A full place can still be used, with two hands.',
    'Grapes are lost at New Year, wines stay in the cellar and get better.',
    'Guests help you: play them at the Inn.',
    'After the last year, most renown wins, with bonuses for markets, buildings and more.'],
  once: ['confirm', 'pass', 'passyes', 'finish', 'autoplay', 'actfor'],
  head(x) {
    const st = x.st, over = st.ph === 'over', p = me(x), u = local(x);
    if (over) return `<h1>${winners(x, st)}</h1>`;
    const pick = mine(x) && u.pick, sky = !pick || ['plant', 'tend', 'harvest'].includes(doing(pick).k);
    return `${pick ? '' : strip(st)}<div class="hline"><h1 class="${st.turn === x.me ? 'mine' : ''}">${st.turn === x.me ? 'Your turn' : `${x.who(st.turn)}'s turn`}</h1><p class="year">Year ${st.y} of ${st.years}</p></div>${p ? resources(x) : ''}${sky ? weatherBar(x) : ''}`;
  },
  body(x) {
    const st = x.st, u = local(x);
    if (st.ph === 'over') return `<div class="rp">${medal(x)}${sums(x)}</div>`;
    if (u.pick && !mine(x)) u.pick = null;
    const p = me(x), tab = !p && u.tab === 'estate' ? 'village' : u.tab;
    return `<div class="rp">${u.pick ? picker(x) : tab === 'estate' ? estate(x, x.me) : tab === 'players' ? players(x) : village(x)}</div>`;
  },
  bar(x) {
    const st = x.st, u = local(x);
    if (st.ph === 'over') return x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`;
    if (u.pick) return preview(x);
    const tab = (k, l) => `<button type="button" data-do="tab" data-arg="${k}" aria-pressed="${u.tab === k}">${l}</button>`;
    const boss = playFor(x, G.turn(x.s));
    return `<nav class="tabs">${tab('village', 'Village')}${me(x) ? tab('estate', 'My estate') : ''}${tab('players', 'Players')}${mine(x) ? '<button type="button" class="pass" data-do="pass">Pass the season</button>' : ''}</nav>${boss}`;
  },
  after(x) {
    const id = ui.go; if (!id) return; ui.go = null;
    const e = document.getElementById(id); if (!e) return;
    const r = e.getBoundingClientRect(), hidden = r.bottom - (innerHeight - (document.getElementById('bar')?.offsetHeight || 0));
    if (id !== 'next') scrollTo(0, Math.max(0, r.top + scrollY - 8)); else if (hidden > 0) scrollBy(0, Math.min(hidden, r.top - 8)); // only as much as it takes
  },
  board: x => (x.st ? '' : null), // the players and the sums are drawn here, not twice
  final(x) {
    const st = x.st; if (st?.ph !== 'over' || !st.sum) return null;
    const ids = ranked(st);
    return { won: winners(x, st), table: `<table><thead><tr><th></th><th>Player</th><th>Points</th></tr></thead><tbody>${ids.map((id, i) => `<tr class="${st.win.includes(id) ? 'win' : ''}"><td>${i + 1}</td><td>${x.who(id)}</td><td>${st.sum[id].total}</td></tr>`).join('')}</tbody></table>`, share: ids.map((id, i) => `${i + 1}. ${x.whoText(id)} ${st.sum[id].total}`) };
  },
  line, why: (x, e) => WHY[e[0]]?.(x, e),
  hear(x, a, b) {
    if (!b) return;
    if (!a) return x.sound('deal');
    if (b.ph === 'over') { if (a.ph !== 'over') x.sound(b.win.includes(x.me) ? 'win' : 'lose'); return; }
    if (a.tn !== b.tn) { const k = b.ev?.[1]; x.sound(k === 'harvest' || k === 'ferment' ? 'deal' : k === 'pass' ? 'card' : 'chips'); }
    if (b.turn === x.me && (a.turn !== x.me || a.season !== b.season)) setTimeout(() => x.sound('turn'), 200);
  },
  tick(x) { gone(x); },
  undone() { ui.key = ''; },
  act: {
    ...away,
    tab(x, k) { local(x).tab = k; ui.who = null; ui.go = 'body'; x.draw(); },
    whose(x, id) { local(x).who = id || null; ui.go = 'body'; x.draw(); },
    tip(x) { ui.tip = !ui.tip; x.draw(); },
    info,
    place(x, k) {
      if (!mine(x) || shuts(x)[k]) { const d = PLACES[k], no = mine(x) ? shuts(x)[k] : 'It is not your turn'; return x.sheet(d.name, `<p>${d.text}</p><p class="say">${no}</p>`); }
      local(x).pick = preselect(x, fresh(k)); ui.go = 'body'; x.draw();
    },
    set(x, arg) {
      pick(x, u => {
        const [key, v] = arg.split(':'), n = +v;
        if (key === 'g') { Object.assign(u, preselect(x, fresh('inn', v === '' ? null : n))); if (v === '') u.g = null; ui.go = 'body'; }
        else if (key === 'row') { // tap a vine to take it, tap it again to put it back
          const i = u.v.findIndex(e => e.row === n);
          if (i >= 0) { u.v.splice(i, 1); u.at = 0; return; }
          if (u.v.length < 2) u.at = u.v.push({ row: n, plot: null }) - 1; else u.v[u.at] = { row: n, plot: u.v[u.at].plot }; // a third one takes the place of the last
          ui.go = 'next';
        } else if (key === 'plot') {
          const other = u.v.findIndex(e => e.plot === n);
          if (other >= 0 && other !== u.at) u.at = other; // tapping the other vine takes it up again
          else if (u.v[u.at]) { u.v[u.at].plot = n; const left = u.v.findIndex(e => e.plot == null); if (left >= 0) u.at = left; }
        } else if (key === 'pickt') { if (!doing(u).m.all) u.tiers = u.tiers.includes(n) ? u.tiers.filter(t => t !== n) : [...u.tiers, n].slice(-2); }
        else u[key] = key === 'b' ? v : n;
      });
    },
    toggle(x, i) { pick(x, u => { const n = +i, max = doing(u).k === 'market' ? 3 : 2; if (u.c.includes(n)) u.c = u.c.filter(v => v !== n); else if (u.c.length < max) u.c.push(n); else x.toast('Too many chosen'); }); },
    wtype(x, t) {
      pick(x, u => { const w = u.wines[u.cur], p = me(x); if (wine(t).needs && !G.has(p, wine(t).needs)) return x.toast(`Needs: ${house(wine(t).needs).name}`); w.t = t; w.c = bestCrates(p, t, u.wines.flatMap(o => (o === w ? [] : o.c))); });
    },
    crate(x, i) {
      pick(x, u => {
        const n = +i, w = u.wines[u.cur], p = me(x), c = vine(p.crates[n].v).c;
        if (w.c.includes(n)) { w.c = w.c.filter(v => v !== n); return; }
        if (u.wines.some(o => o.c.includes(n))) return x.toast('A crate goes into one wine only');
        w.t ||= c;
        if (wine(w.t).from !== '*' && wine(w.t).from !== c) return x.toast('These grapes have the wrong color');
        if (w.c.length >= wine(w.t).max) return x.toast('Too many chosen');
        w.c.push(n);
      });
    },
    second(x, v) { pick(x, u => { if (v === 'yes') { u.wines[1] = bestWine(me(x), u.wines[0].c); u.cur = 1; } else { u.wines.length = 1; u.cur = 0; } }); },
    order(x, i) {
      pick(x, u => {
        const n = +i, p = me(x);
        if (u.d.some(d => d.o === n)) { u.d = u.d.filter(d => d.o !== n); return; }
        if (u.d.length >= 2) u.d.shift();
        const taken = u.d.flatMap(d => d.w), w = G.fit(p.orders[n], p.wines.map((v, j) => (taken.includes(j) ? { t: '', q: -1 } : v)));
        if (w) u.d.push({ o: n, w }); else if (G.fit(p.orders[n], p.wines)) u.d = [{ o: n, w: G.fit(p.orders[n], p.wines) }]; else x.toast('Your wines do not fill it');
      });
    },
    swap(x, arg) {
      pick(x, u => { const [j, n, h] = arg.split('.').map(Number), w = u.d[j]?.w; if (!w) return; const other = w.indexOf(h); if (other >= 0) w[other] = w[n]; w[n] = h; });
    },
    unpick(x) { local(x).pick = null; ui.go = 'body'; x.draw(); },
    confirm(x) {
      const u = local(x).pick; if (!u || !mine(x)) return;
      const no = valid(x, u); if (no) return x.toast(no);
      const doc = G.play(x.s, u.k, args(u)); ui.pick = null; ui.tab = 'village'; ui.go = 'top'; x.push(doc);
    },
    pass(x) {
      if (!mine(x)) return;
      const st = x.st, p = me(x);
      if (!p.h || Object.values(shuts(x)).every(v => v)) return passNow(x);
      x.confirm('Pass the season?', `<span class="para">You play no more until the next season.</span><span class="para">${st.season === 3 ? 'This is winter: each hand not used gives 1 coin.' : 'Your unused hands stay for the later seasons.'}</span>${!list(st.gave).length && st.ids.length > 1 ? '<span class="para">You are the first to pass: you get 1 coin and start the next season.</span>' : ''}`, 'passyes', 'Pass the season');
    },
    passyes: passNow,
    finish: x => x.push(x.C.end(x.s)),
  },
};
