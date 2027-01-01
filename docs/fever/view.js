// The screens of Fever Isles: the map with its villages, the recipes above it and the moves below.
import { playFor, away } from '../table/view.js';
import * as G from './game.js';

const AIL = [['Hiccups', '#1769d1'], ['Giggles', '#c95a00'], ['Snoozes', '#8a2bc2']];
const ROLE = [['Granny', 'Each Heal cures 2 people.', '👵'], ['Herbalist', 'Each Gather gives 2 ingredients.', '🧺'], ['Skipper', 'The first 2 steps of each turn are free.', '⛵'], ['Porter', 'Carries 7, and can put them on the shelf from next to a kitchen.', '🎒'],
  ['Lighthouse keeper', 'Once a turn, moves one forecast to another village.', '🔦'], ['Band player', 'At the end of the turn, cures 1 person where they are for free.', '🎺'], ['Carpenter', 'Can add a fifth bed to a village.', '🔨'], ['Twins', '6 actions each turn instead of 5.', '👯']];
const CARD = [['Village feast', 'Cures 1 person in each of the four fullest villages.', '🎉'], ['Fair wind', 'Takes whoever has the turn to any village.', '🪁'], ['Clear sky', 'Nobody new falls ill at the end of this turn.', '☀️'], ['Market day', 'Puts 2 equal ingredients of your choice on the shelf.', '🛒'],
  ['Long day', '3 more actions this turn.', '⏰'], ['Fresh sheets', 'Cures everybody in one village.', '🛏️']];
const PAWN = ['#c81e3a', '#00695c', '#4a2fbd', '#7a4a00', '#a3157c', '#1d4ed8', '#3f6212', '#30343b'];
let A = G.MAPS[0], V = A.villages; // the map of this game, set by head() before anything else is drawn
const name = v => V[v].name, herbs = b => b.map((n, h) => G.HERBS[h].repeat(n)).join('');
let sel = null, fresh = { key: '', at: 0 };

/* ---------- drawings ---------- */
/** The sign of an ailment: circle, triangle or square, so nobody has to rely on the color. */
const shape = (a, x, y, r, more = '') => (a === 0 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${AIL[0][1]}" ${more}/>` : a === 1 ? `<path d="M${x} ${y - r}L${x + r} ${y + r * 0.85}H${x - r}z" fill="${AIL[1][1]}" ${more}/>` : `<rect x="${x - r * 0.9}" y="${y - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" fill="${AIL[2][1]}" ${more}/>`);
const sign = a => `<svg class="ail" viewBox="0 0 20 20" aria-hidden="true">${shape(a, 10, 10, 9)}</svg>`;
const ail = a => `${sign(a)} <span>${AIL[a][0]}</span>`;
const pawnColor = (st, id) => PAWN[st.order.indexOf(id) % PAWN.length];
const line = ([a, b], cls) => `<path class="${cls}" d="M${V[a].x} ${V[a].y}L${V[b].x} ${V[b].y}"/>`;
const sea = () => `${A.hull.map((h, i) => { const d = `M${h.map(v => `${V[v].x} ${V[v].y}`).join('L')}z`; return `<path d="${d}" fill="${AIL[i][1]}" stroke="${AIL[i][1]}" stroke-width="${A.big ? 60 : 66}" stroke-linejoin="round" opacity=".45"/><path d="${d}" fill="#eef3d8" stroke="#eef3d8" stroke-width="${A.big ? 52 : 58}" stroke-linejoin="round"/>`; }).join('')}${A.boats.map(e => line(e, 'boat')).join('')}${A.roads.map(e => line(e, 'road')).join('')}`;
function house(x, v) {
  const st = x.st, { x: cx, y: cy, herb, isle } = V[v], sick = st.sick[v].flatMap((n, a) => Array(n).fill(a)), room = G.beds(st, v), more = G.coming(st, v), over = G.ill(st, v) + more > room, mine = st.at[x.me] === v;
  const lit = fresh.on && (st.ev.ill.some(f => f[0] === v) || st.ev.spill.includes(v)), at = [[-7, -4], [7, -4], [-7, 8], [7, 8], [0, -14]];
  const win = Array.from({ length: room }, (_, i) => { const [dx, dy] = at[i], a = sick[i]; return `<rect x="${cx + dx - 5.5}" y="${cy + dy - 5}" width="11" height="10" rx="2" fill="${a == null ? '#dfe5ea' : '#fff'}"/>${a == null ? '' : shape(a, cx + dx, cy + dy, 4.2)}`; }).join('');
  const here = st.order.filter(id => st.at[id] === v && x.C.here(x.s, id)).sort((a, b) => (b === st.turn) - (a === st.turn) || (b === x.me) - (a === x.me)), shown = here.length > 4 ? here.slice(0, 3) : here;
  const pawns = shown.map((id, i) => `<g class="${id === st.turn ? 'now' : ''}"><circle cx="${cx + 19 + i * 13}" cy="${cy - 17}" r="8.5" fill="${pawnColor(st, id)}"/><text x="${cx + 19 + i * 13}" y="${cy - 13}" class="ini">${x.who(id).replace(/&#\d+;/g, '').slice(0, 1).toUpperCase() || '•'}</text></g>`).reverse().join('') + (here.length > 4 ? `<text x="${cx + 64}" y="${cy - 12}" class="nm">+${here.length - 3}</text>` : '');
  return `<g class="v ${sel === v ? 'sel' : ''} ${over ? 'over' : ''} ${lit ? 'lit' : ''} ${mine ? 'mine' : ''}" data-do="spot" data-arg="${v}" role="button" aria-label="${name(v)}" ${A.big ? `transform="translate(${cx} ${cy}) scale(.88) translate(${-cx} ${-cy})"` : ''}><circle class="ring" cx="${cx}" cy="${cy - 1}" r="27"/>
    <path class="home" d="M${cx - 16} ${cy + 15}V${cy - 9}L${cx} ${cy - 23}L${cx + 16} ${cy - 9}V${cy + 15}z" stroke="${AIL[isle][1]}"/>${win}<text x="${cx}" y="${cy + 27}" class="nm">${name(v)}</text>
    <text x="${cx - 23}" y="${cy + 13}" class="em">${G.HERBS[herb]}</text>${st.kit.includes(v) ? `<text x="${cx + 23}" y="${cy + 13}" class="em">🍲</text>` : ''}
    ${more ? `<g class="soon"><rect x="${cx - 33}" y="${cy - 25}" width="21" height="16" rx="8"/><text x="${cx - 22.5}" y="${cy - 13}">+${more}</text></g>` : ''}${pawns}</g>`;
}
const map = x => `<svg class="isles ${A.big ? 'big' : ''}" viewBox="0 ${A.big ? 8 : 0} 390 ${A.high - (A.big ? 16 : 0)}" role="group" aria-label="Map of the isles">${sea()}${V.map((_, v) => v).sort((a, b) => V[a].y - V[b].y).map(v => house(x, v)).join('')}</svg>`;
const recipes = x => `<div class="recipes">${[0, 1, 2].map(a => {
  const st = x.st, lack = G.lacks(st, a);
  return `<div class="${st.done[a] ? 'done' : G.brewable(st, a) ? 'ready' : ''}"><b>${ail(a)}</b>${st.done[a] ? `<small>${st.done[a] === 2 ? 'Gone for good' : 'Remedy found'}</small>` : A.big ? `<span class="need tot">${st.rec[a].map((n, h) => `<i class="${lack[h] ? '' : 'has'}">${G.HERBS[h]}<small>${n - lack[h]}/${n}</small></i>`).join('')}</span>` : `<span class="need">${st.rec[a].map((n, h) => Array.from({ length: n }, (_, i) => `<i class="${i < n - lack[h] ? 'has' : ''}">${G.HERBS[h]}</i>`).join('')).join('')}</span>`}</div>`;
}).join('')}</div>`;
const gauges = st => `<div class="gauges"><div class="alarm ${st.alarm >= G.ALARMS - 2 ? 'hot' : ''}"><small>Alarm</small><span role="img" aria-label="Alarm ${st.alarm} of ${G.ALARMS}">${Array.from({ length: G.ALARMS }, (_, i) => `<i class="${i < st.alarm ? 'on' : ''}"></i>`).join('')}</span></div>
  <div class="days"><small>Turn ${st.t} of ${st.max}</small><span>${Array.from({ length: st.max }, (_, i) => `<i class="${i + 1 < st.t ? 'past' : i + 1 === st.t ? 'now' : ''} ${G.surge(st, i + 1) ? 'big' : ''}"></i>`).join('')}</span></div></div>`;

/* ---------- words ---------- */
const title = x => { const st = x.st; return st.ph === 'over' ? (st.won ? 'The isles are saved!' : 'The fever won') : st.turn === x.me ? 'Your turn' : `${x.who(st.turn)}'s turn`; };
const END = { cured: 'All three remedies are ready.', alarm: 'The alarm reached 6: too many villages overflowed.', time: 'The calendar ran out before the third remedy.' };
const steps = n => (n === 0 ? 'free' : n === 1 ? '1 action' : `${n} actions`);
function about(x, v) {
  const st = x.st, soon = G.coming(st, v);
  return `<p class="spot"><b>${name(v)}</b><span>${st.sick[v].map((n, a) => (n ? `${sign(a).repeat(n)}` : '')).join('') || '<small>Nobody is ill</small>'}</span><small>${G.beds(st, v) - G.ill(st, v) === 1 ? '1 bed free' : `${G.beds(st, v) - G.ill(st, v)} beds free`}</small>${soon ? `<small class="red">+${soon} tonight</small>` : ''}</p>`;
}
function night(x) {
  const e = x.st.ev; if (!e || x.st.ph === 'over') return '';
  const list = e.ill.map(([v, n]) => `<span>${sign(V[v].isle)} ${name(v)}${n > 1 ? ` +${n}` : ''}</span>`).join(' ');
  return `<p class="night"><small>Last night</small> ${list || '<span>Nobody new fell ill</span>'}${e.spill.length ? ` <b class="red">Overflow</b> <span>${e.spill.map(name).join(', ')}</span>` : ''}</p>`;
}
const actions = x => {
  const st = x.st, id = st.turn, v = st.at[id], b = (k, label, arg = '', cls = '') => x.btn(k, label, `mv ${cls}`, arg), can = (...a) => x.G.can(x.s, ...a), out = [];
  for (const a of [0, 1, 2]) if (can('brew', a)) out.push(b('brew', `🍲 Brew ${sign(a)}`, a, 'sun'));
  for (const a of [0, 1, 2]) if (can('heal', a)) out.push(b('heal', `Heal ${sign(a)}`, a));
  if (can('gather')) out.push(b('gather', `Gather ${G.HERBS[V[v].herb]}`));
  if (can('deliver')) out.push(b('deliver', 'To the shelf'));
  if (can('bed')) out.push(b('bed', '🔨 Add a bed'));
  if (can('kitchen')) out.push(b('kitchen', '🍲 Kitchen (2)', '', 'soft'));
  return out.join('');
};
const roleCard = x => { const r = x.st.role[x.me]; return r == null ? '<p class="note">You join at the end of this turn.</p>' : `<div class="role"><b>${ROLE[r][2]}</b><p><strong>${ROLE[r][0]}</strong><small>${ROLE[r][1]}</small></p></div>`; };
const shelf = st => `<div class="shelf"><b>Shelf</b>${G.HERBS.map((h, i) => `<span class="${st.shelf[i] ? '' : 'none'}">${h} <b>${st.shelf[i]}</b></span>`).join('')}</div>`;

export default {
  title: 'Fever Isles', emblem: '🏝️', unit: 'points', begin: 'Start', about: 'Three funny ailments are spreading over the isles. Find the three remedies together before it is too late.',
  how: ['Everybody plays on the same side: you all win or all lose.', 'On your turn you have 5 actions: walk, heal, gather ingredients, put them on the shelf, brew a remedy.', 'The numbers next to the houses show who falls ill at the end of the turn; red means the village will overflow. A village has 4 beds: when it overflows, the illness reaches every village nearby and the alarm goes up.',
    'Brew all three remedies to win. You lose at the sixth alarm, or when the calendar ends.'],
  once: ['go', 'heal', 'gather', 'deliver', 'brew', 'kitchen', 'bed', 'turnaway', 'endturn', 'usecard'],
  head(x) { const st = x.st; A = G.mapOf(st); V = A.villages; return `<h1>${title(x)}</h1>${st.ph === 'over' ? `<p class="where">${END[st.why]}</p>` : ''}${gauges(st)}`; },
  body(x) {
    const st = x.st, key = `${x.t.g}.${st.n}.${st.ev?.t}`;
    if (fresh.key !== key) fresh = { key, at: Date.now() }; fresh.on = !!st.ev && Date.now() - fresh.at < 2500;
    return `${recipes(x)}<div class="sea">${map(x)}</div>${night(x)}${shelf(st)}${st.ph === 'play' ? roleCard(x) : ''}
      ${st.ph === 'play' ? `<div class="helps"><h2>Help cards</h2>${st.help.length ? `<div>${st.help.map(k => `<button type="button" data-do="card" data-arg="${k}"><b>${CARD[k][2]}</b><span>${CARD[k][0]}</span></button>`).join('')}</div>` : '<p class="note">None left. Every remedy brings a new one.</p>'}</div>` : ''}`;
  },
  bar(x) {
    const st = x.st; if (st.ph === 'over') return x.boss ? x.btn('begin', 'Play again') : `<p>${x.who(x.C.leader(x.s))} starts the next game.</p>`;
    if (st.turn !== x.me) return `${sel == null ? '' : about(x, sel)}${playFor(x, st.turn)}`;
    const v = st.at[x.me], far = sel != null && sel !== v, c = far ? G.cost(st, sel) : 0, bag = st.bag[x.me], left = st.act + (st.free ? 1 : 0);
    return `<div class="me"><span class="acts" role="img" aria-label="${st.act} actions left">${Array.from({ length: Math.max(st.act, st.role[x.me] === 7 ? 6 : 5) }, (_, i) => `<i class="${i < st.act ? 'on' : ''}"></i>`).join('')}</span><span class="bag">🎒 ${herbs(bag)} <small>${G.sum(bag)}/${G.carry(st, x.me)}</small></span></div>
      ${about(x, far ? sel : v)}<div class="moves3">${far ? `<button type="button" class="btn mv wide" data-do="go" data-arg="${sel}" ${c > st.act ? 'disabled' : ''}>${c > st.act ? `Too far: ${steps(c)}` : `Go to ${name(sel)} (${steps(c)})`}</button>${x.G.can(x.s, 'turnaway', sel) ? x.btn('turnaway', '🔦 Move the forecast', 'mv wide', sel) : ''}` : `${actions(x)}${x.G.can(x.s, 'turnaway', v) ? x.btn('turnaway', '🔦 Move the forecast', 'mv', v) : ''}`}${x.btn('endturn', 'End turn', `mv ${left ? 'soft' : 'sun'}`)}</div>`;
  },
  board(x) {
    const st = x.st, lead = x.C.leader(x.s);
    if (!st) return `<h2>Players</h2><ul class="list">${x.C.seats(x.s).map(p => `<li class="pl ${p.id === x.me ? 'me' : ''}" data-id="${p.id}"><span class="n">${x.who(p.id)}${p.id === lead ? '<small>leader</small>' : ''}</span></li>`).join('')}</ul>`;
    return `<h2>Players</h2><ul class="list">${x.C.seats(x.s).map(p => {
      const r = st.role[p.id]; if (r == null) return `<li class="pl" data-id="${p.id}"><span class="n">${x.who(p.id)}<small>joins soon</small></span></li>`;
      return `<li class="pl ${p.id === x.me ? 'me' : ''} ${st.ph === 'play' && st.turn === p.id ? 'turn' : ''}" data-id="${p.id}"><i class="dot" style="background:${pawnColor(st, p.id)}"></i><span class="n">${x.who(p.id)}${p.id === x.me ? ' (you)' : ''}${p.id === lead ? '<small>leader</small>' : ''}<small>${ROLE[r][2]} <span>${ROLE[r][0]}</span></small><small>${ROLE[r][1]}</small></span><span class="has"><small>${name(st.at[p.id])}</small>${herbs(st.bag[p.id])}</span></li>`;
    }).join('')}</ul>`;
  },
  final(x) {
    const st = x.st, w = st?.wins || 0, n = (st?.n || 0) - (st?.ph === 'play' ? 1 : 0);
    return { won: w ? 'You saved the isles together' : 'The isles still need you', table: `<table><tbody><tr><td></td><td>Games won</td><td>${w}</td></tr><tr><td></td><td>Games played</td><td>${n}</td></tr></tbody></table>`, share: [`${x.tr('Games won')}: ${w} / ${n}`] };
  },
  line: (x, [k, id, a, b, c]) => ({
    start: () => 'A new game starts', go: () => `${x.who(id)} goes to ${name(a)}`, heal: () => `${x.who(id)} cures ${c} in ${name(a)}`, gather: () => `${x.who(id)} gathers in ${name(a)}`, deliver: () => `${x.who(id)} fills the shelf`, brew: () => `${x.who(id)} brews a remedy`,
    kitchen: () => `${x.who(id)} opens a kitchen in ${name(a)}`, bed: () => `${x.who(id)} adds a bed in ${name(a)}`, turnaway: () => `${x.who(id)} moves a forecast from ${name(a)} to ${name(b)}`, help: () => `${x.who(id)} plays a help card`,
    night: () => 'The night passes', joins: () => `${x.who(id)} joins the game`, won: () => 'Everybody wins', lost: () => 'Everybody loses' })[k]?.(),
  why: (x, [k, id, a, b, c]) => ({
    heal: () => ({ cards: ail(b) }), gather: () => ({ cards: G.HERBS[b].repeat(c) }), deliver: () => ({ cards: herbs(a) }), brew: () => ({ cards: `${ail(a)} ${herbs(b)}`, why: 'All its ingredients were on the shelf. From now on one Heal cures everybody with it in a village.' }),
    help: () => ({ cards: `${CARD[a][2]} <span>${CARD[a][0]}</span>`, why: CARD[a][1] }), won: () => ({ why: END[id] }), lost: () => ({ why: END[id] }), joins: () => ({ cards: `${ROLE[a][2]} <span>${ROLE[a][0]}</span>` }),
    night: () => ({ cards: id.map(([v, n]) => `<span>${sign(V[v].isle)} ${name(v)} +${n}</span>`).join(' '), why: [id.length ? '' : 'Nobody new fell ill', a.length ? `Overflow: ${a.map(name).join(', ')}` : '', a.length ? 'No bed was free: each village nearby gets one and the alarm goes up.' : '', b >= 0 ? `The band cured one in ${name(b)}` : ''] }),
  })[k]?.(),
  hear(x, a, b) {
    if (!b) return; if (b.n !== a?.n) return x.sound('deal');
    if (b.ph === 'over' && a.ph !== 'over') return x.sound(b.won ? 'win' : 'lose');
    if (b.done.filter(Boolean).length > a.done.filter(Boolean).length) { x.sound('win'); x.toast('Remedy found'); }
    else if (b.alarm > a.alarm) { x.sound('lose'); x.toast(`Overflow: ${b.ev.spill.map(name).join(', ')}`); }
    else x.sound('card');
    if (b.turn !== a.turn) { sel = null; if (b.turn === x.me) setTimeout(() => x.sound('turn'), 250); }
  },
  undone() { sel = null; },
  tick(x) { if (x.boss && x.st.ph === 'play' && !x.C.here(x.s, x.st.turn)) x.push(x.G.skip(x.s)); },
  act: {
    ...away,
    spot(x, v) { sel = sel === +v ? null : +v; x.draw(); },
    go(x, v) { sel = null; x.push(x.G.move(x.s, 'go', +v)); },
    ...Object.fromEntries(['heal', 'brew'].map(k => [k, (x, a) => x.push(x.G.move(x.s, k, +a))])),
    ...Object.fromEntries(['gather', 'deliver', 'kitchen', 'bed'].map(k => [k, x => x.push(x.G.move(x.s, k))])),
    turnaway(x, v) { x.push(x.G.move(x.s, 'turnaway', +v)); },
    endturn(x) { sel = null; x.push(x.G.move(x.s, 'end')); },
    card(x, k) {
      k = +k; const st = x.st, what = G.HELP[k], my = st.turn === x.me, place = what === 'wind' || what === 'sheets', use = (label, arg = '') => x.btn('usecard', label, '', `${k}.${arg}`);
      const how = !my ? '<p class="note">Only whoever has the turn can use it. Talk about it together.</p>' : what === 'market' ? `<div class="two">${G.HERBS.map((h, i) => use(`${h}${h}`, i)).join('')}</div>`
        : place ? (sel != null && x.G.can(x.s, 'help', k, sel) ? use(what === 'wind' ? `Go to ${name(sel)}` : `Cure ${name(sel)}`, sel) : '<p class="note">First tap the village on the map, then this card.</p>') : x.G.can(x.s, 'help', k) ? use('Use it') : '<p class="note">It would do nothing now.</p>';
      x.sheet(`${CARD[k][2]} <span>${CARD[k][0]}</span>`, `<div data-stale class="stack"><p>${CARD[k][1]}</p>${my ? '<p class="note">It costs no action.</p>' : ''}${how}</div>`);
    },
    usecard(x, a) { const [k, arg] = a.split('.'); x.closeSheet(); sel = null; if (!x.push(x.G.move(x.s, 'help', +k, arg === '' ? undefined : +arg))) x.toast('It would do nothing now.'); },
  },
};
