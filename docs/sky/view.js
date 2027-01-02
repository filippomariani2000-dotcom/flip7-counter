// The screens of Sky Marvels: the hand to choose from, one's own city, the two neighbours, the race and the final count.
// Every phrase sits in an element of its own, so that Italian can be swapped in phrase by phrase.
import { seal } from '../table/common.js';
import * as G from './game.js';
import { good, icon, KIND_COLOR, marvel } from './art.js';
import { building } from './buildings.js';

const { CARDS, MARVELS, KINDS, STARS, GOODS } = G;
const L4 = ['t', 'c', 'x', 's'];
const KIND = { work: 'Workshop', trade: 'Market', garden: 'Garden', wind: 'Airship', star: 'Observatory', feast: 'Festival' };
const GROUP = { work: 'Workshops', trade: 'Markets', garden: 'Gardens', wind: 'Airships', star: 'Observatories', feast: 'Festivals' };
const UNIT = { work: 'workshop', trade: 'market', garden: 'garden', wind: 'airship', star: 'observatory', feast: 'festival', part: 'marvel part', kinds: 'kind of building' };
const SOURCE = { garden: ['garden', 'Gardens'], marvel: ['part', 'Marvel'], race: ['race', 'Races'], star: ['star', 'Star chart'], feast: ['feast', 'Festivals'], trade: ['trade', 'Markets'], coin: ['coin', 'Coins'] };
const HELP = ['Workshops first: they make goods every turn', 'Marvel parts can be built in any order', 'Look at what your neighbours sell'];
let sel = null; // { k, i: position in my hand, pay: which way to pay, tip: the advice that was asked for }
let asked = null; // { k, at }: when this phone first saw the open question
let dealt = '', flown = ''; // the hand and the race already animated

/* ---------- small pieces ---------- */
const tint = k => `style="--k:${KIND_COLOR[k]}"`;
const coins = n => (n === 1 ? '1 coin' : `${n} coins`);
const pts = n => (n === 1 ? '1 point' : `${n} points`);
const sailsN = n => (n === 1 ? '1 sail' : `${n} sails`);
const t = (text, cls = '', tag = 'span') => `<${tag} class="${cls}">${text}</${tag}>`;
const goodsIcons = s => [...s].map(good).join('');
/** A player's name, ready for HTML. Computer cities have no player document. */
const name = (x, id) => (G.isBot(id) ? `${G.botName(id)} 🤖` : x.who(id));
/** A building on the sky of an era. */
const view_ = (e, inside, cls = '') => `<span class="sk-view sk-e${e} ${cls}">${inside}</span>`;
const hero = i => view_(CARDS[i].e, building(i), 'sk-hero');
/** What a card or a part gives, in words: a list of whole phrases. */
export function says(f) {
  const out = [];
  if (f.g) {
    if (f.g === 't/c/x/s') out.push('Makes any one good, every turn');
    else if (f.g.includes('/')) { const [a, b] = f.g.split('/'); out.push(`Makes ${GOODS[a]} or ${GOODS[b]}, one of the two, every turn`); }
    else out.push(`Makes ${f.g.length} ${GOODS[f.g[0]]} every turn`);
  }
  if (f.w) out.push(`${sailsN(f.w)} for the race at the end of every era`);
  if (f.s != null) out.push(f.s === 9 ? 'Lights any square you like in your star chart' : `Lights ${STARS[f.s]} in your star chart`, 'Each star is 1 point, each full line 5 more');
  if (f.deal) out.push('Every good you buy costs 1 coin');
  if (f.sell) out.push(`You get ${coins(f.sell)} more for each card you sell`);
  if (f.now) out.push(`You get ${coins(f.now)} now`);
  if (f.per) {
    const { k, p, now, all } = f.per, u = UNIT[k];
    if (p) out.push(all ? `${pts(p)} at the end for every ${u}, yours and your neighbours'` : `${pts(p)} at the end for every ${u} in your city`);
    if (now) out.push(all ? `${coins(now)} now for every ${u}, yours and your neighbours'` : `${coins(now)} now for every ${u} in your city`);
  }
  if (f.p) out.push(`${pts(f.p)} at the end`);
  return out;
}
const words = f => says(f).map(p => t(p, 'sk-say')).join('');
const mini = (s, on = []) => `<span class="sk-mini" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i class="${s === i ? 'lit' : on[i] ? 'have' : ''} ${s === 9 && !on[i] ? 'any' : ''}">${s === i ? '★' : s === 9 && !on[i] ? '?' : on[i] ? '•' : ''}</i>`).join('')}</span>`;
const amount = (name, text, cls = '') => `<span class="sk-fx ${cls}">${icon(name)}${text ? `<b>${text}</b>` : ''}</span>`;
const badge = n => `<span class="sk-badge">${icon('point')}<b>${n}</b></span>`;
/** What a card or a part gives, drawn. `on` is the star chart of the city that looks at it. */
function fx(f, on) {
  const out = [];
  if (f.g) {
    if (f.g === 't/c/x/s') out.push(`<span class="sk-any">${goodsIcons('tcxs')}</span>`);
    else if (f.g.includes('/')) out.push(`<span class="sk-or">${good(f.g[0])}<i>/</i>${good(f.g[2])}</span>`);
    else out.push(`<span class="sk-goods">${goodsIcons(f.g)}</span>`);
  }
  if (f.w) out.push(amount('sail', `+${f.w}`));
  if (f.s != null) out.push(mini(f.s, on));
  if (f.deal) out.push(amount('deal', ''), amount('coin', '1'));
  if (f.sell) out.push(amount('sell', `+${f.sell}`));
  if (f.per) {
    const { k, p, now, all } = f.per;
    out.push(`<span class="sk-per">${all ? icon('left') : ''}<span class="sk-kic" ${k in KIND_COLOR ? tint(k) : 'style="--k:transparent"'}>${icon(k)}</span>${all ? icon('right') : ''}<span class="sk-eq">${p ? badge(p) : amount('coin', `+${now}`)}</span></span>`);
  }
  if (f.now) out.push(amount('coin', `+${f.now}`));
  if (f.p) out.push(badge(f.p));
  return `<span class="sk-eff ${out.length > 1 ? 'two' : ''}">${out.join('')}</span>`;
}
const costIcons = f => `<span class="sk-cost">${f.cost || f.n ? `${f.n ? amount('coin', f.n) : ''}${goodsIcons(f.cost)}` : t('no cost', 'sk-nocost')}</span>`;
const costWords = f => {
  const list = [...new Set(f.cost)].map(g => `<span>${[...f.cost].filter(x => x === g).length} ${GOODS[g]}</span>`);
  if (f.n) list.unshift(t(coins(f.n)));
  return `<p class="sk-costline">${t('Cost:', 'sk-lbl')}${list.length ? list.join('') : t('nothing')}</p>`;
};

/* ---------- what I can do ---------- */
/** The goods my own city cannot make for this cost: one of the best ways to share them out. */
function lacking(cost, c) {
  const { fixed, flex } = G.makes(c);
  let all = [L4.map((g, i) => Math.max(0, [...cost].filter(x => x === g).length - fixed[i]))];
  for (const f of flex) all = all.flatMap(v => { const use = f.filter(i => v[i] > 0); return use.length ? use.map(i => v.map((n, j) => n - (j === i))) : [v]; });
  const size = v => v.reduce((a, b) => a + b, 0), best = all.sort((a, b) => size(a) - size(b))[0];
  return L4.map((g, i) => g.repeat(best[i])).join('');
}
/** How this player stands with a cost: { ways, k: 'free' | 'own' | 'pay' | 'no', html } */
function standing(x, f) {
  const st = x.st, ways = x.G.ways(st, x.me, f), w = ways[0];
  if (w) {
    if (!w.all) { const free = !f.cost && !f.n; return { ways, k: free ? 'free' : 'own', html: `<b class="sk-tick" aria-hidden="true">✓</b>${t(free ? 'free' : 'yours')}` }; }
    return { ways, k: 'pay', html: `${t('pay', 'sk-lbl')}${icon('coin')}<b>${w.all}</b>` };
  }
  const rich = x.G.ways({ ...st, city: { ...st.city, [x.me]: { ...st.city[x.me], n: 999 } } }, x.me, f)[0];
  const lock = '<span class="sk-lock" aria-hidden="true">🔒</span>';
  if (rich) return { ways, k: 'no', html: `${lock}${t('need', 'sk-lbl')}${icon('coin')}<b>${rich.all}</b>` };
  return { ways, k: 'no', html: `${lock}${t('missing', 'sk-lbl')}<span class="sk-miss">${goodsIcons(lacking(f.cost, st.city[x.me]))}</span>` };
}
const priceText = w => (w.all ? coins(w.all) : 'free');
/** One way of paying, in words. */
function wayText(x, w) {
  const [a, b] = x.G.sides(x.st, x.me), bits = [];
  if (w.l && w.r) bits.push(`Buy from ${name(x, a)}: ${w.l} · from ${name(x, b)}: ${w.r}`);
  else if (w.l) bits.push(`Buy from ${name(x, a)}: ${w.l}`);
  else if (w.r) bits.push(`Buy from ${name(x, b)}: ${w.r}`);
  if (w.n) bits.push(`To the bank: ${w.n}`);
  return bits.length ? bits.map(p => t(p)).join('') : t(w.all ? coins(w.all) : 'Free');
}
const playing = x => x.st.order.includes(x.me);
const myHand = x => x.G.hand(x.s, x.me);
const picked = x => (sel && sel.k === x.st.k && sel.i < myHand(x).length ? sel : (sel = null));

/* ---------- the hand ---------- */
function card(x, id, i, mine) {
  const f = CARDS[id], q = standing(x, f), on = picked(x)?.i === i, chosen = mine?.c === id && myHand(x).indexOf(id) === i;
  return `<button type="button" class="sk-card sk-is-${q.k} ${chosen ? 'sk-chosen' : ''}" data-do="pick" data-arg="${i}" aria-pressed="${on}" ${tint(f.k)}>
    <span class="sk-band">${icon(f.k)}${t(KIND[f.k])}</span>${view_(f.e, building(id))}<span class="sk-plate">${fx(f, G.chart(x.st.city[x.me]).on)}</span>
    <span class="sk-name">${t(f.name)}</span><span class="sk-foot">${f.cost || f.n ? costIcons(f) : ''}<span class="sk-state">${q.html}</span></span>${chosen ? t('chosen', 'sk-flag') : on ? '<span class="sk-flag" aria-hidden="true">✓</span>' : ''}</button>`;
}
const handHtml = x => { const mine = x.G.choice(x.s, x.me); return `<div class="sk-hand">${myHand(x).map((id, i) => card(x, id, i, mine)).join('')}</div>`; };
const helpHtml = x => {
  const st = x.st; if (st.e !== 0 || st.i >= HELP.length || x.load('helped') || x.G.choice(x.s, x.me)) return '';
  return `<div class="sk-help">${t(HELP[st.i])}<button type="button" data-do="gotit">Got it</button></div>`;
};

/* ---------- a city ---------- */
const partsBuilt = c => `<span class="sk-dots" aria-hidden="true">${[0, 1, 2].map(p => `<i class="${c.b.includes(p) ? 'on' : ''}">${c.b.includes(p) ? '✓' : ''}</i>`).join('')}</span>`;
function chartHtml(c) {
  const { on, stars, lines, pts: total } = G.chart(c), full = G.LINES.filter(l => l.every(i => on[i]));
  const at = i => [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50];
  return `<div class="sk-chart"><div class="sk-squares">${STARS.map((n, i) => `<div class="${on[i] ? 'on' : ''}"><b aria-hidden="true">${on[i] ? '★' : '☆'}</b>${t(n)}</div>`).join('')}</div>
    <svg viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">${full.map(l => { const [x1, y1] = at(l[0]), [x2, y2] = at(l[2]); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join('')}</svg></div>
    <p class="sk-sum">${t(stars === 1 ? '1 star' : `${stars} stars`)}${t(lines.length === 1 ? '1 full line' : `${lines.length} full lines`)}${t(pts(total), 'sk-strong')}</p>`;
}
function partTiles(x, id) {
  const st = x.st, c = st.city[id], me = id === x.me;
  return `<div class="sk-parts">${MARVELS[c.m].parts.map((f, p) => {
    const done = c.b.includes(p), q = me && !done && st.ph === 'pick' ? standing(x, f) : null;
    return `<button type="button" class="sk-part ${done ? 'sk-done' : q ? `sk-is-${q.k}` : ''}" data-do="partinfo" data-arg="${c.m}.${p}">
      <span class="sk-name">${t(f.name)}</span>${costIcons(f)}${fx(f, G.chart(c).on)}<span class="sk-state">${done ? `<b class="sk-tick" aria-hidden="true">✓</b>${t('built')}` : q ? q.html : t('not built')}</span></button>`;
  }).join('')}</div>`;
}
/** The city in one picture: the marvel, and under it the buildings in the order they were built. */
function isle(x, id) {
  const c = x.st.city[id];
  const lots = c.c.map(i => `<button type="button" class="sk-lot" data-do="card" data-arg="${i}" aria-label="${x.esc(CARDS[i].name)}">${building(i)}</button>`).join('');
  return `<div class="sk-isle sk-e${x.st.e}">${marvel(c.m, c.b, null)}<div class="sk-skyline">${lots || t('No buildings yet', 'sk-empty')}</div></div>`;
}
function counts(c) {
  const list = KINDS.map(k => { const n = c.c.filter(i => CARDS[i].k === k).length; return n ? `<span ${tint(k)} aria-label="${GROUP[k]}"><span class="sk-kic">${icon(k)}</span><b>${n}</b></span>` : ''; }).join('');
  return list ? `<div class="sk-counts">${list}</div>` : '';
}
function goodsStrip(c) {
  const { fixed, flex } = G.makes(c);
  const out = fixed.map((n, i) => (n ? `<span class="sk-g">${good(L4[i])}${n > 1 ? `<b>${n}</b>` : ''}</span>` : '')).join('')
    + flex.map(f => (f.length === 4 ? `<span class="sk-any">${goodsIcons('tcxs')}</span>` : `<span class="sk-or">${good(L4[f[0]])}<i>/</i>${good(L4[f[1]])}</span>`)).join('');
  return out || '<span>–</span>';
}
const goodsLabel = c => { const { fixed, flex } = G.makes(c); return [...fixed.map((n, i) => (n ? `${n} ${GOODS[L4[i]]}` : '')), ...flex.map(f => f.map(i => GOODS[L4[i]]).join(' or '))].filter(Boolean).join(', '); };
function city(x, id) {
  const c = x.st.city[id], m = MARVELS[c.m];
  return `<div class="sk-city"><h3>${t(m.name)}</h3>${isle(x, id)}${counts(c)}${partTiles(x, id)}
    <h3>${t('Star chart')}</h3>${chartHtml(c)}</div>`;
}
const stats = (x, id) => {
  const c = x.st.city[id];
  return `<div class="sk-stats"><span>${icon('coin')}<b>${c.n}</b>${t('coins')}</span><span>${icon('sail')}<b>${G.sails(c)}</b>${t('sails')}</span><span>${icon('star')}<b>${G.chart(c).stars}</b>${t('stars')}</span><span>${icon('point')}<b>${G.points(x.st, id).all}</b>${t('points')}</span></div>`;
};
const citySheet = (x, id) => x.sheet(name(x, id), `${stats(x, id)}<div class="sk-makes" aria-label="${goodsLabel(x.st.city[id])}">${t('Makes every turn')}<span class="sk-gs">${goodsStrip(x.st.city[id])}</span></div>${city(x, id)}`);

/* ---------- last turn and neighbours ---------- */
const toMe = (x, id, v) => { const [left, right] = x.G.sides(x.st, id); return v[0] === 's' ? 0 : (left === x.me ? v[2] : 0) + (right === x.me ? v[3] : 0); };
/** One line above the hand: what my neighbours and I have just done. */
function lastRow(x) {
  const st = x.st; if (!st.last) return '';
  const [a, b] = x.G.sides(st, x.me), ids = playing(x) ? [a, x.me, b].filter(Boolean) : st.order.slice(0, 3);
  const tile = id => {
    const v = st.last[id]; if (!v) return '';
    const c = st.city[id], mine = id === x.me, money = mine ? v[v.length - 1] : toMe(x, id, v);
    const [pic, act, arg] = v[0] === 'b' ? [view_(CARDS[v[1]].e, building(v[1])), 'card', v[1]]
      : v[0] === 'm' ? [view_(st.e, marvel(c.m, c.b, null)), 'partinfo', `${c.m}.${v[1]}`] : [view_(st.e, icon('sell'), 'sk-sold'), 'city', id];
    const got = money ? `<span class="sk-got" aria-label="${mine ? `You got ${coins(money)}` : `${name(x, id)} paid you ${coins(money)}`}"><b>+${money}</b>${icon('coin')}</span>` : '';
    return `<button type="button" class="sk-tile ${mine ? 'me' : ''}" data-do="${act}" data-arg="${arg}">${pic}${got}${t(mine ? 'You' : name(x, id), 'sk-tn')}</button>`;
  };
  return `<div class="sk-lastrow">${ids.map(tile).join('')}<button type="button" class="sk-all-btn" data-do="everybody">${t('Last turn', 'sk-lt')}${t('Everybody', 'sk-ev')}</button></div>`;
}
/** The same for the whole table, in a sheet. */
function lastTurn(x) {
  const st = x.st; if (!st.last) return '';
  const rows = st.order.map(id => {
    const v = st.last[id]; if (!v) return '';
    const [a, item, , , gain] = v[0] === 's' ? ['s', null, 0, 0, v[1]] : v, paid = toMe(x, id, v), c = st.city[id];
    const what = a === 's' ? `<span class="sk-tag sk-sold">${icon('sell')}${t('sold a card')}</span>`
      : a === 'b' ? `<span class="sk-tag" ${tint(CARDS[item].k)}>${icon(CARDS[item].k)}${t(CARDS[item].name)}</span>`
        : `<span class="sk-tag sk-marvel">${icon('part')}${t(MARVELS[c.m].parts[item].name)}</span>`;
    return `<li><b>${name(x, id)}</b>${what}${paid ? t(`${name(x, id)} paid you ${coins(paid)}`, 'sk-paid') : ''}${id === x.me && gain ? t(`You got ${coins(gain)}`, 'sk-paid') : ''}</li>`;
  }).join('');
  return `<div class="sk-last"><ul>${rows}</ul></div>`;
}
function neighbours(x) {
  const [a, b] = x.G.sides(x.st, x.me); if (!a) return '';
  const box = (id, side) => {
    const c = x.st.city[id], sale = G.makes(c, true);
    const goods = sale.fixed.map((n, i) => (n ? `<span class="sk-g">${good(L4[i])}${n > 1 ? `<b>${n}</b>` : ''}</span>` : '')).join('')
      + sale.flex.map(f => (f.length === 4 ? `<span class="sk-any">${goodsIcons('tcxs')}</span>` : `<span class="sk-or">${good(L4[f[0]])}<i>/</i>${good(L4[f[1]])}</span>`)).join('');
    return `<button type="button" class="sk-next" data-do="city" data-arg="${id}">${t(side, 'sk-lbl')}<b>${name(x, id)}</b>
      <span class="sk-row"><span>${icon('coin')}<b>${c.n}</b></span><span>${icon('sail')}<b>${G.sails(c)}</b></span><span>${icon('star')}<b>${G.chart(c).stars}</b></span></span>
      ${t('Goods for sale', 'sk-lbl')}<span class="sk-gs">${goods || '–'}</span><span class="sk-row">${t('Marvel', 'sk-lbl')}${partsBuilt(c)}</span>${t('See the city', 'sk-link')}</button>`;
  };
  return `<h2>${t(b ? 'Neighbours' : 'Neighbour')}</h2><div class="sk-nexts ${b ? '' : 'one'}">${box(a, b ? '← On your left' : 'Your neighbour')}${b ? box(b, 'On your right →') : ''}</div>`;
}

/* ---------- race and end ---------- */
function raceBody(x) {
  const st = x.st, most = Math.max(1, ...st.race.map(q => q[1]));
  return `<ul class="sk-race">${st.race.map(([id, w, at, p]) => `<li class="${id === x.me ? 'me' : ''}"><button type="button" data-do="city" data-arg="${id}">
    <span class="sk-place">${at}</span><span class="sk-who">${name(x, id)}</span>${p ? `<span class="sk-prize">${badge(`+${p}`)}</span>` : t('no prize', 'sk-noprize')}
    <span class="sk-track" style="--at:${w / most}"><span class="sk-sailbar"><i></i></span><span class="sk-ship" aria-hidden="true">${icon('wind')}</span></span><span class="sk-w">${icon('sail')}<b>${w}</b></span></button></li>`).join('')}</ul>
    <p class="note">${t('The better half of the table gets a prize.')}</p>${lastRow(x)}`;
}
/** The marvel of whoever won, large. */
const winners = x => x.st.won.map(id => { const c = x.st.city[id]; return `<figure class="sk-win"><div class="sk-isle sk-e2">${marvel(c.m, c.b, null)}</div><figcaption><b>${name(x, id)}</b>${t(MARVELS[c.m].name)}</figcaption></figure>`; }).join('');
function overBody(x) {
  const st = x.st, rows = x.G.ranking(st);
  const head = G.PARTS.map(k => `<th aria-label="${SOURCE[k][1]}"><span class="sk-kic" ${k in KIND_COLOR ? tint(k) : ''}>${icon(SOURCE[k][0])}</span></th>`).join('');
  return `${winners(x)}<table class="sk-table"><thead><tr><th class="sk-n">${t('Player')}</th>${head}<th>${t('All')}</th></tr></thead><tbody>${rows.map(r => `<tr class="${st.won.includes(r.id) ? 'win' : ''}">
    <th class="sk-n"><button type="button" data-do="city" data-arg="${r.id}">${st.won.includes(r.id) ? '<i aria-hidden="true">★</i>' : ''}<span>${name(x, r.id)}</span></button></th>${G.PARTS.map(k => `<td>${r[k]}</td>`).join('')}<td class="sk-all">${r.all}</td></tr>`).join('')}</tbody></table>
    <ul class="sk-legend">${G.PARTS.map(k => `<li><span class="sk-kic" ${k in KIND_COLOR ? tint(k) : ''}>${icon(SOURCE[k][0])}</span>${t(SOURCE[k][1])}</li>`).join('')}</ul>
    <p class="note">${t('Tap a name to see the city.')}</p>`;
}

/* ---------- advice ---------- */
/** One short reason for the choice the phone would make. */
function reason(x, v) {
  if (v.a === 's') return 'Nothing here is worth the price: take the coins';
  const st = x.st, c = st.city[x.me], m = v.a === 'm', f = m ? MARVELS[c.m].parts[v.p] : CARDS[v.c];
  if (f.s != null) {
    const after = m ? { ...c, b: [...c.b, v.p] } : { ...c, c: [...c.c, v.c] };
    return x.G.chart(after).lines.length > x.G.chart(c).lines.length ? 'Completes a line on your star chart' : 'Brings you closer to a line of stars';
  }
  if (f.w) return st.order.every(o => o === x.me || x.G.sails(st.city[o]) < x.G.sails(c) + f.w) ? 'Puts you ahead in the race' : 'Helps you climb in the race';
  if (m) return 'Your marvel is worth more than these cards now';
  return { work: 'Makes goods you will need in every later turn', trade: f.deal ? 'Makes buying from your neighbours cheaper' : 'Brings coins you can use later', garden: 'Good points for what it costs', feast: 'Scores well with what is on the table' }[f.k];
}
const tipButton = '<button type="button" class="sk-tipbtn" data-do="tip">Tip</button>';

/* ---------- the bar ---------- */
function selectedBar(x) {
  const st = x.st, p = picked(x), id = myHand(x)[p.i], f = CARDS[id], q = standing(x, f), c = st.city[x.me];
  const pay = Math.min(p.pay, Math.max(0, q.ways.length - 1)), w = q.ways[pay];
  const choices = q.ways.length > 1 ? `<div class="sk-ways">${q.ways.slice(0, 3).map((o, i) => `<button type="button" data-do="way" data-arg="${i}" aria-pressed="${i === pay}">${wayText(x, o)}</button>`).join('')}</div>`
    : w && w.all ? `<p class="sk-oneway">${wayText(x, w)}</p>` : '';
  const v = p.tip, to = k => (v?.a === k ? 'sk-tipped' : '');
  const advice = v ? `<p class="sk-tipline"><span aria-hidden="true">💡</span>${v.a === 'm' ? `${t('Use it for the marvel:', 'sk-lbl')}${t(MARVELS[c.m].parts[v.p].name, 'sk-lbl')}` : ''}${t(reason(x, v))}</p>` : '';
  return `<div class="sk-sel" ${tint(f.k)}><div class="sk-title"><span class="sk-kic">${icon(f.k)}</span><b>${t(f.name)}</b>${costIcons(f)}${tipButton}</div>
    ${v ? advice : `<p class="sk-says">${words(f)}</p>`}</div>${choices}
    <div class="sk-acts">
      <button type="button" class="btn ${to('b')}" data-do="build" ${w ? '' : 'disabled'}>${t('Build')}<small>${w ? t(priceText(w)) : t('not possible')}</small></button>
      <button type="button" class="btn sk-alt ${to('m')}" data-do="parts" ${c.b.length < 3 ? '' : 'disabled'}>${t('Use for the marvel')}<small>${t(c.b.length < 3 ? 'choose a part' : 'all built')}</small></button>
      <button type="button" class="btn soft ${to('s')}" data-do="sell">${t('Sell')}<small>${t(`for ${coins(x.G.sellFor(st, x.me))}`)}</small></button>
    </div>`;
}
function chosenBar(x, mine) {
  const st = x.st, late = x.G.late(x.s), what = mine.a === 's' ? `You sell a card for ${coins(x.G.sellFor(st, x.me))}` : mine.a === 'b' ? `You build ${CARDS[mine.c].name}` : `You build a part of your marvel: ${MARVELS[st.city[x.me].m].parts[mine.p].name}`;
  return `<p class="sk-mine"><b aria-hidden="true">✓</b>${t(what)}</p>${late.length ? `<p class="sk-wait">${t(`Waiting for ${late.map(id => name(x, id)).join(', ')}`)}</p>` : `<p class="sk-wait">${t('Everybody has chosen')}</p>`}
    <div class="two">${x.btn('unchoose', 'Change my choice', 'soft')}${x.boss && late.length ? x.btn('forceask', 'Choose for the missing ones', 'soft') : ''}</div>`;
}
function partsSheet(x) {
  const p = picked(x); if (!p) return;
  const st = x.st, c = st.city[x.me], f = CARDS[myHand(x)[p.i]];
  x.sheet('Use for the marvel', `<div class="sk-sheet sk-partlist" data-stale data-k="${st.k}">
    <p class="note">${t('The card is used up, face down. You pay for the part, not for the card.')}</p><p class="sk-used">${t('Card used:', 'sk-lbl')}<b>${t(f.name)}</b></p>
    ${MARVELS[c.m].parts.map((q, i) => {
    const done = c.b.includes(i), ways = done ? [] : x.G.ways(st, x.me, q);
    return `<section class="${done ? 'sk-done' : p.tip?.a === 'm' && p.tip.p === i ? 'sk-tipped' : ''}"><div class="sk-ph">${fx(q, G.chart(c).on)}<div><b>${t(q.name)}</b>${costIcons(q)}${words(q)}</div></div>
      ${done ? `<p class="sk-state"><b class="sk-tick" aria-hidden="true">✓</b>${t('built')}</p>` : ways.length ? `<div class="sk-ways">${ways.slice(0, 3).map(w => `<button type="button" class="sk-go" data-do="part" data-arg="${i}.${w.l}.${w.r}"><b>${t('Build this')}</b>${wayText(x, w)}</button>`).join('')}</div>` : `<p class="sk-state">${standing(x, q).html}</p>`}</section>`;
  }).join('')}</div>`);
}
/** Seconds left to choose, or null when there is no clock (also after an undo, until the question is asked again). */
function clockLeft(x) {
  const st = x.st; if (st?.ph !== 'pick' || !st.clock || x.t.by === null) return null;
  if (asked?.k !== st.k) asked = { k: st.k, at: Date.now() };
  return st.clock - (Date.now() - asked.at) / 1000;
}
/** Written straight into the page: drawing the screen again five times a second would be a waste. */
function paintClock(x) {
  const left = clockLeft(x), e = document.querySelector('.sk-clock'); if (!e) return;
  e.style.visibility = left == null ? 'hidden' : '';
  if (left == null) return;
  e.classList.toggle('late', left <= 10);
  e.querySelector('i').style.width = `${Math.max(0, Math.min(1, left / x.st.clock)) * 100}%`;
  const b = e.querySelector('b'), n = String(Math.max(0, Math.ceil(left))); if (b.textContent !== n) b.textContent = n;
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function banner(e) {
  if (calm()) return;
  document.querySelector('.sk-banner')?.remove();
  const d = document.createElement('div'); d.className = `sk-banner sk-e${e}`; d.setAttribute('role', 'status'); d.innerHTML = `<b>${G.ERAS[e]}</b>`;
  document.body.append(d); setTimeout(() => d.remove(), 1600);
}
const send = (x, v) => { if (x.st.ph !== 'pick' || !playing(x)) return; sel = null; x.say(seal(x.s, v)); };

export default {
  title: 'Sky Marvels', emblem: '🎈', unit: 'points', begin: 'Start', about: 'Draft cards and raise a marvel on a floating island.',
  how: [
    'Everyone chooses one card at the same time, then passes the others to a neighbour.',
    'Build the card, use it for a part of your marvel, or sell it for coins.',
    'Goods you cannot make come from your neighbours: 1 coin for one, 3 for two, 6 for three.',
    'At the end of each of the three eras the city with more sails wins the race.',
    'Gardens, marvels, stars, festivals, races and coins give points. Most points wins.',
  ],
  once: ['build', 'part', 'sell', 'unchoose', 'next', 'force'],

  head(x) {
    const st = x.st, mine = playing(x), chosen = st.ph === 'pick' && mine && x.G.choice(x.s, x.me);
    const title = st.ph === 'pick' ? (!mine ? 'You play from the next game.' : chosen ? 'Waiting for the others' : 'Choose a card') : st.ph === 'race' ? 'The race' : 'Final count';
    const era = st.ph === 'over' ? t('The end') : `${t(G.ERAS[st.e])}${st.ph === 'pick' ? ` · ${t(`choice ${st.i + 1} of ${G.turns(st)}`)}` : ''}`;
    let strip = '', pass = '';
    if (mine && st.ph !== 'over') {
      const c = st.city[x.me];
      strip = `<div class="sk-strip">
        <span aria-label="Your coins">${icon('coin')}<b>${c.n}</b>${t('coins', 'sk-lbl')}</span>
        <span class="sk-sg" aria-label="${goodsLabel(c)}"><span class="sk-gs">${goodsStrip(c)}</span>${t('you make', 'sk-lbl')}</span>
        <span aria-label="Your sails">${icon('sail')}<b>${G.sails(c)}</b>${t('sails', 'sk-lbl')}</span>
        <span aria-label="Your stars">${icon('star')}<b>${G.chart(c).stars}</b>${t('stars', 'sk-lbl')}</span></div>`;
      if (st.ph === 'pick') {
        const to = x.G.passTo(st, x.me);
        pass = st.i === G.turns(st) - 1 ? t('Last choice: the card left over is thrown away', 'sk-pass', 'p')
          : t(st.e === 1 ? `← Your other cards go to ${name(x, to)}` : `Your other cards go to ${name(x, to)} →`, 'sk-pass', 'p');
      }
    }
    const clock = st.ph === 'pick' && st.clock ? '<div class="sk-clock" role="timer" aria-label="Seconds to choose"><span><i></i></span><b></b></div>' : '';
    return `<div class="sk-head"><p class="sk-era">${era}</p><h1>${title}</h1>${clock}${strip}${pass}</div>`;
  },
  body(x) {
    const st = x.st;
    if (st.ph === 'over') return overBody(x);
    if (st.ph === 'race') return raceBody(x);
    if (!playing(x)) return '';
    return `${lastRow(x)}${helpHtml(x)}${handHtml(x)}<h2>${t('Your city')}</h2>${city(x, x.me)}${neighbours(x)}`;
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'race') return x.boss ? x.btn('next', st.e < 2 ? 'Next era' : 'Final count') : `<p>${t(`${name(x, x.C.leader(x.s))} continues when everybody has looked`)}</p>`;
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Play again') : `<p>${t(`${name(x, x.C.leader(x.s))} can start a new game`)}</p>`;
    if (!playing(x)) return x.boss && x.G.late(x.s).length ? x.btn('forceask', 'Choose for the missing ones', 'soft') : '';
    const mine = x.G.choice(x.s, x.me);
    if (mine) return chosenBar(x, mine);
    return picked(x) ? selectedBar(x) : `<div class="sk-hintrow">${t('Tap a card to see what it does', 'sk-hint', 'p')}${tipButton}</div>`;
  },
  /** The table under the screen: everybody at a glance. */
  board(x) {
    const st = x.s.table.st; if (!st) return null; if (st.ph === 'over') return '';
    const all = [...x.C.seats(x.s).map(p => [p.id, x.esc(p.name)]), ...st.order.filter(G.isBot).map(id => [id, name(x, id)])];
    return `<h2>${t('The table')}</h2><ul class="sk-board">${all.map(([id, who]) => {
      const c = st.city[id], label = `<b>${who}</b>${id === x.me ? t('(you)', 'sk-you') : ''}`;
      if (!c) return `<li data-id="${id}"><div class="sk-pl">${label}${t('plays from the next game', 'sk-you')}</div></li>`;
      const done = st.ph === 'pick' && !G.isBot(id) && x.G.choice(x.s, id);
      return `<li data-id="${id}" class="${id === x.me ? 'me' : ''}"><button type="button" class="sk-pl" data-do="city" data-arg="${id}"><span class="sk-nm">${label}</span>
        ${st.ph === 'pick' && !G.isBot(id) ? (done ? t('✓ chosen', 'sk-ok') : t('choosing…', 'sk-no')) : ''}
        <span class="sk-row"><span aria-label="Coins">${icon('coin')}<b>${c.n}</b></span><span aria-label="Sails">${icon('sail')}<b>${G.sails(c)}</b></span><span aria-label="Marvel parts">${icon('part')}<b>${c.b.length}/3</b></span><span aria-label="Points so far">${icon('point')}<b>${G.points(st, id).all}</b></span></span></button></li>`;
    }).join('')}</ul>`;
  },
  /** The shell's ending lists only people: with computer cities this one does it. */
  final(x) {
    const score = x.s.table.score, bots = Object.keys(score).filter(G.isBot); if (!bots.length) return null;
    const v = id => score[id] || 0, people = Object.values(x.s.players).filter(p => !p.left || v(p.id));
    const rows = [...people.map(p => ({ id: p.id, left: p.left, text: p.name })), ...bots.map(id => ({ id, text: `${G.botName(id)} 🤖` }))].sort((a, b) => v(b.id) - v(a.id));
    const most = v(rows[0].id), top = rows.filter(p => v(p.id) === most), place = p => 1 + rows.findIndex(o => v(o.id) === v(p.id));
    return {
      won: `${top.map(p => name(x, p.id)).join(' and ')} ${top.length > 1 ? 'win' : 'wins'}`,
      table: `${x.s.table.st?.ph === 'over' ? winners(x) : ''}<table><thead><tr><th></th><th>Player</th><th>Points</th></tr></thead><tbody>${rows.map(p => `<tr class="${v(p.id) === most ? 'win' : ''}"><td>${place(p)}</td><td>${name(x, p.id)}${p.left ? ' (left)' : ''}</td><td>${v(p.id)}</td></tr>`).join('')}</tbody></table>`,
      share: rows.map((p, i) => `${i + 1}. ${p.text} ${v(p.id)}`),
    };
  },
  note: () => ({}),

  line(x, [k, a, b, ...rest]) {
    if (k === 'start') return 'A new game starts';
    if (k === 'b') return `${name(x, a)} builds ${CARDS[b].name}`;
    if (k === 's') return `${name(x, a)} sells a card`;
    if (k === 'm') return `${name(x, a)} builds a part of the marvel: ${MARVELS[rest[3]].parts[b].name}`;
    if (k === 'race') return `The race of the ${G.ERAS[a]}`;
    if (k === 'over') return `${a.map(id => name(x, id)).join(', ')} ${a.length > 1 ? 'win' : 'wins'} with ${pts(b)}`;
    return '';
  },
  why(x, [k, a, b, l, r, gain, m]) {
    const small = (f, kind) => `<span class="sk-small" ${kind ? tint(kind) : ''}>${kind ? icon(kind) : icon('part')}${fx(f)}${t(f.name)}</span>`;
    const paid = (id, l, r) => {
      let sides = [null, null]; try { sides = x.G.sides(x.st, id); } catch {}
      return [l && sides[0] ? `Paid ${coins(l)} to ${name(x, sides[0])}` : '', r && sides[1] ? `Paid ${coins(r)} to ${name(x, sides[1])}` : ''];
    };
    if (k === 'b') { const f = CARDS[b]; return { cards: small(f, f.k), why: [...paid(a, l, r), f.n ? `Paid ${coins(f.n)} to the bank` : '', ...says(f), gain ? `Got ${coins(gain)}` : ''] }; }
    if (k === 's') return { why: `Got ${coins(b)} for the card` };
    if (k === 'm') { const f = MARVELS[m].parts[b]; return { cards: small(f), why: [...paid(a, l, r), ...says(f), gain ? `Got ${coins(gain)}` : ''] }; }
    if (k === 'race') return { why: b.map(([id, w, at, p]) => `${at}. ${name(x, id)}: ${sailsN(w)}, ${pts(p)}`) };
    if (k === 'over') return { why: 'Points from gardens, marvels, races, stars, festivals, markets and coins.' };
  },
  hear(x, a, b) {
    if (!b) return;
    if (b.ph === 'over') { if (a?.ph !== 'over') x.sound(b.won?.includes(x.me) ? 'win' : 'lose'); return; }
    if (b.ph === 'race') { if (a?.ph !== 'race') x.sound('card'); return; }
    if (a?.ph !== 'pick' && b.i === 0 || a && a.ph === 'pick' && a.e !== b.e) banner(b.e);
    if (a?.ph !== 'pick' || a.e !== b.e) { x.sound('deal'); setTimeout(() => x.sound('turn'), 350); }
    else if (a.i !== b.i) { x.sound('card'); setTimeout(() => x.sound('turn'), 250); }
  },
  after(x) {
    const open = document.querySelector('#dlg[open] [data-k]'); if (open && open.dataset.k !== x.st?.k) x.closeSheet();
    const st = x.st; if (!st) return;
    if (st.e > 0 && !x.load('helped')) x.save('helped', 1); // the first era is behind: no more first-game advice
    paintClock(x);
    // added to the page, not to the drawing, so that the next drawing does not start them again
    const hand = document.querySelector('.sk-hand'), h = st.ph === 'pick' && playing(x) ? `${st.r}.${st.e}.${st.i}.${myHand(x)}` : '';
    if (hand && h && h !== dealt) { dealt = h; hand.classList.add('sk-deal'); }
    const race = document.querySelector('.sk-race'), r = `${st.r}.${st.e}`;
    if (race && r !== flown) { flown = r; race.classList.add('sk-fly'); }
  },
  undone() { sel = null; },
  tick(x) {
    paintClock(x);
    if (!x.boss) return;
    const again = x.G.undone(x.s); if (again) { x.push(again); return; }
    const st = x.st;
    if (st.ph !== 'pick' || !st.order.some(id => x.C.here(x.s, id))) return;
    if (!x.G.late(x.s).length) x.push(x.G.resolve(x.s));
    else if (clockLeft(x) < -1.5 && clockLeft(x) != null) x.push(x.G.resolve(x.s, true)); // a moment of grace for a slow connection
  },
  act: {
    pick(x, i) {
      if (x.st.ph !== 'pick' || !playing(x)) return;
      if (x.G.choice(x.s, x.me)) { const f = CARDS[myHand(x)[+i]]; return x.sheet(f.name, `<div class="sk-sheet" data-stale data-k="${x.st.k}">${hero(myHand(x)[+i])}${fx(f, G.chart(x.st.city[x.me]).on)}${costWords(f)}${words(f)}<p class="note">${t('You have already chosen. Change your choice to play this one.')}</p></div>`); }
      sel = { k: x.st.k, i: +i, pay: 0 }; x.draw();
    },
    tip(x) {
      if (x.st.ph !== 'pick' || !playing(x) || x.G.choice(x.s, x.me)) return;
      const v = x.G.think(x.s, x.me); if (!v) return;
      const pay = v.a === 'b' ? standing(x, CARDS[v.c]).ways.findIndex(w => w.l === v.l && w.r === v.r) : 0;
      sel = { k: x.st.k, i: myHand(x).indexOf(v.c), pay: Math.max(0, pay), tip: v }; x.draw();
    },
    gotit(x) { x.save('helped', 1); x.draw(); },
    everybody(x) { x.sheet('Last turn', lastTurn(x)); },
    way(x, i) { if (picked(x)) { sel.pay = +i; x.draw(); } },
    build(x) {
      const p = picked(x); if (!p) return; const c = myHand(x)[p.i], w = x.G.ways(x.st, x.me, CARDS[c]); const o = w[Math.min(p.pay, w.length - 1)];
      if (o) send(x, { a: 'b', c, l: o.l, r: o.r });
    },
    parts: x => partsSheet(x),
    part(x, arg) { const p = picked(x); if (!p) return; const [i, l, r] = arg.split('.').map(Number); const c = myHand(x)[p.i]; x.closeSheet(); send(x, { a: 'm', c, p: i, l, r }); },
    sell(x) { const p = picked(x); if (p) send(x, { a: 's', c: myHand(x)[p.i] }); },
    unchoose(x) { sel = null; x.say(0); },
    forceask(x) { x.confirm('Choose for the missing ones?', 'The phone makes a sensible choice for them.', 'force', 'Choose for them', '', x.st.k); },
    force(x, k) { x.closeSheet(); if (x.st.k !== k) return x.toast('They have already chosen'); x.push(x.G.resolve(x.s, true)); },
    next(x) { x.push(x.G.next(x.s)); },
    city: (x, id) => citySheet(x, id),
    card(x, i) { const f = CARDS[+i]; x.sheet(f.name, `<div class="sk-sheet" ${tint(f.k)}>${hero(+i)}<p class="sk-kind"><span class="sk-kic">${icon(f.k)}</span>${t(KIND[f.k])}</p>${fx(f)}${words(f)}${costWords(f)}</div>`); },
    partinfo(x, arg) { const [m, p] = arg.split('.').map(Number), f = MARVELS[m].parts[p]; x.sheet(f.name, `<div class="sk-sheet"><p class="sk-kind">${icon('part')}${t(MARVELS[m].name)}</p>${fx(f)}${words(f)}${costWords(f)}</div>`); },
  },
};
