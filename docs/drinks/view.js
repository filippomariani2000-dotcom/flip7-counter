import { lang } from '../shared/lang.js';
import { DRINKS, TYPES } from './drinks.js';
import { PRAISE } from './praise.js';
import { SIZES, add, cleanDrink, edit, events, info, list, madeUp, popular, ranking, remove, settle, stand, totals } from './game.js';
const IT = lang === 'it', SIZE = ['Small', 'Normal', 'Large'], MODES = [['n', 'Drinks'], ['u', 'Alcohol'], ['d', 'By drink']];
const STRONG = [[0, 'No alcohol'], [5, 'Light, like beer'], [12, 'Medium, like wine'], [20, 'Strong, like a cocktail'], [40, 'Very strong, like a spirit']], GLASS = [[40, 'Shot'], [125, 'Wine glass'], [200, 'Glass'], [330, 'Can'], [500, 'Pint']];
const START = ['beer', 'redwine', 'prosecco', 'spritz', 'gintonic', 'water'];
let mode = null, key = '', wide = false, goal = null, words = '', gone = null, sig = '', seen = null, memo = {}, slide = 0;

/* ---------- numbers and names ---------- */
const num = v => { const t = String(v); return IT ? t.replace('.', ',') : t; };
const drinks = n => `${num(n)} ${n === 1 ? 'drink' : 'drinks'}`, unit = u => { const r = Math.round(u * 10) / 10; return `${num(r)} ${r === 1 ? 'unit' : 'units'}`; };
const amount = ml => `${ml < 100 ? Math.round(ml) : Math.round(ml / 10) * 10} ml`;
const name = (x, d) => (d.own ? `<span translate="no">${x.esc(d.n)}</span>` : `<span>${d.n}</span>`), plain = (x, d) => (d.own ? d.n : IT ? d.it : d.n);
const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** The compliment for a drink: the same on every phone, and never twice for the same person before all have come up. */
const praise = (x, id, t) => { const i = Math.max(0, list(x.s, id).findIndex(e => e[0] === t)), p = PRAISE[(hash(id) + i * 37) % PRAISE.length]; return `<span translate="no">${x.esc(IT ? p[1] : p[0])}</span>`; };
const people = x => [...x.C.seats(x.s).map(p => p.id), ...Object.values(x.s.players).filter(p => p.left && list(x.s, p.id).length).map(p => p.id)]; // whoever went home keeps their place
/** Totals and drinks of this moment, worked out once for each change. */
function now(x) { const k = x.t.rev + Object.values(x.s.players).map(p => p.id + p.rev).join(); if (memo.k !== k) { const all = totals(x.s, people(x)); memo = { k, all, pop: popular(x.s, all) }; } return memo; }
const mode_ = x => mode ??= x.load('mode') || 'n', chosen = x => { const { pop } = now(x); return pop.find(o => o.key === key) || pop[0]; };
const order = x => ranking(now(x).all, mode_(x), mode === 'd' ? chosen(x)?.key : '');

/* ---------- adding ---------- */
// The six quick buttons keep their places, so a second tap never lands on another drink.
const spec = d => (d.id ? [d.id] : ['x', d.n, d.ml, d.a]), entry = q => (q[0] === 'x' ? [1, 'x', 1, q[1], q[2], q[3]] : [1, q[0], 1]);
const quick = x => { const q = (x.load('quick') || []).filter(v => Array.isArray(v) && (v[0] === 'x' ? cleanDrink(v[1]) : DRINKS[v[0]])); return [...q, ...START.map(i => [i])].filter((v, i, a) => a.findIndex(o => String(o) === String(v)) === i).slice(0, 6); };
function remember(x, q) { const l = quick(x); if (!l.some(o => String(o) === String(q))) x.save('quick', [q, ...l].slice(0, 6)); }
function drink(x, q) {
  const own = q[0] === 'x' ? { n: q[1], ml: q[2], a: q[3] } : null, v = add(x.s, q[0], 1, own); if (!v) return x.toast('That is a lot of drinks: the list is full');
  remember(x, q); gone = null; if (!x.say(v)) return; x.sound('win'); cheer(x, x.me, v.e.at(-1));
}
let hide = 0;
/** The big compliment on the screen. Mine always shows; the one for somebody else gives way to it. */
function cheer(x, id, e) {
  const mine = id === x.me, d = info(e); let b = document.getElementById('cheer'); if (b && !mine && b.dataset.mine) return;
  b?.remove(); b = document.createElement('div'); b.id = 'cheer'; b.className = mine ? 'mine' : ''; if (mine) b.dataset.mine = 1; b.setAttribute('role', 'status');
  b.innerHTML = `<i aria-hidden="true">${d.i}</i><div>${mine ? '' : `<small translate="no">${x.who(id)}</small>`}<b>${praise(x, id, e[0])}</b></div>`;
  document.body.append(b); clearTimeout(hide); hide = setTimeout(() => b.remove(), mine ? 3400 : 2800);
}
const tile = (x, d, act, arg) => `<button type="button" class="dk" data-do="${act}" data-arg="${x.esc(arg)}"><i aria-hidden="true">${d.i}</i>${name(x, d)}</button>`;
const quicks = x => `<div class="dks">${quick(x).map(q => tile(x, info(entry(q)), 'quick', JSON.stringify(q))).join('')}</div>`;

/* ---------- the list of all drinks ---------- */
const flat = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function found(x) {
  const w = flat(words).split(/\s+/).filter(Boolean), hit = (...t) => { const f = flat(t.join(' ')); return w.every(k => f.includes(k)); };
  const own = madeUp(x.s).filter(d => hit(d.n)), parts = Object.entries(TYPES).filter(([k]) => k !== 'own').map(([k, t]) => [t, Object.entries(DRINKS).filter(([, d]) => d.t === k && hit(d.n, d.it, t.n, t.it))]).filter(p => p[1].length);
  const ownPart = own.length ? `<h3>Added tonight</h3><div class="dks">${own.map(d => tile(x, info([1, 'x', 1, d.n, d.ml, d.a]), 'take', JSON.stringify(['x', d.n, d.ml, d.a]))).join('')}</div>` : '';
  return `${ownPart}${parts.map(([t, l]) => `<h3>${t.n}</h3><div class="dks">${l.map(([id, d]) => tile(x, d, 'take', JSON.stringify([id]))).join('')}</div>`).join('')}${own.length || parts.length ? '' : '<p>Not in the list yet. Add it as your own.</p>'}`;
}
const all = x => { words = ''; x.sheet(goal ? 'Which drink was it?' : 'What are you having?', `<input id="q" type="search" placeholder="Search" aria-label="Search" autocomplete="off" enterkeyhint="search">${x.btn('own', 'Not in the list? Add yours', 'soft')}<div id="found"></div>`, () => x.put(x.$('#found'), found(x))); };
const X = {}; document.addEventListener('input', e => { if (e.target.id === 'q' && X.x) { words = e.target.value; X.x.put(document.getElementById('found'), found(X.x)); } });
function choose(x, q) {
  if (!goal) { x.closeSheet(); return drink(x, q); }
  const v = edit(x.s, goal, { id: q[0], own: { n: q[1], ml: q[2], a: q[3] } }); goal = null; if (v && x.say(v)) { x.toast('Changed'); mine(x); }
}

/* ---------- my drinks ---------- */
const clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), size = e => `${SIZE[e[2]]}, ${amount(info(e).ml)}`;
const mine = x => { goal = null; x.sheet('My drinks', '<div id="mine"></div>', () => { const l = list(x.s); x.put(x.$('#mine'), `${l.length ? `<p class="note">Tap a drink to change or delete it.</p><ul class="list">${[...l].reverse().map(e => { const d = info(e); return `<li><button type="button" class="pl" data-do="one" data-arg="${e[0]}"><i class="ic" aria-hidden="true">${d.i}</i><span class="n">${name(x, d)}<small>${size(e)}</small></span><time>${clock(e[0])}</time></button></li>`; }).join('')}</ul>` : '<p class="note">Nothing yet. Your first drink will be here.</p>'}`); }); };
function one(x, t) {
  const e = list(x.s).find(o => o[0] === t); if (!e) return mine(x); const d = info(e);
  x.sheet(`${d.i} ${name(x, d)}`, `<p class="note">${clock(t)}</p><div class="three">${SIZES.map((k, i) => `<button type="button" data-do="size" data-arg="${t} ${i}" aria-pressed="${e[2] === i}"><b>${SIZE[i]}</b><small>${amount(d.ml / SIZES[e[2]] * k)}</small></button>`).join('')}</div>${x.btn('swap', 'It was another drink', 'soft', t)}${x.btn('del', 'Delete it', 'red', t)}${x.btn('mine', 'Done')}`);
}

/* ---------- rankings ---------- */
const tabs = x => `<div class="seg" role="group">${MODES.map(([k, l]) => `<button type="button" data-do="mode" data-arg="${k}" aria-pressed="${mode_(x) === k}">${l}</button>`).join('')}</div>`;
const nick = (x, id) => `<span translate="no">${x.who(id)}</span>${id === x.me ? ' <em>(you)</em>' : ''}${x.s.players[id]?.left ? ' <em>(left)</em>' : ''}`;
/** Everybody with every kind of drink; the most of each column stands out. */
function table(x, rows, m) {
  const { pop } = now(x), cols = wide ? pop.map(o => ({ i: o.d.i, l: name(x, o.d), of: r => r.by[o.key] || 0 })) : Object.entries(TYPES).filter(([k]) => rows.some(r => r.types[k])).map(([k, t]) => ({ i: t.i, l: `<span>${t.n}</span>`, of: r => r.types[k] || 0 }));
  for (const c of cols) c.max = Math.max(1, ...rows.map(c.of));
  return `<div class="race"><table><thead><tr><th></th><th>Player</th><th>${m === 'u' ? 'Units' : 'Total'}</th>${cols.map(c => `<th><i aria-hidden="true">${c.i}</i>${c.l}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.id === x.me ? 'me' : ''}${r.v && r.place <= 5 ? ' p' + r.place : ''}"><td>${r.v ? r.place : ''}</td><td>${nick(x, r.id)}</td><td>${num(r.v)}</td>${cols.map(c => { const v = c.of(r); return `<td class="${v === c.max ? 'max' : ''}">${v || ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function perDrink(x) {
  const { pop, all } = now(x), at = chosen(x); if (!at) return '<p class="note">Nothing yet. Who starts?</p>';
  return `<ul class="list champs">${pop.map(o => { const on = key === o.key, b = o.best;
    return `<li><button type="button" class="pl" data-do="pick" data-arg="${x.esc(o.key)}" aria-expanded="${on}"><i class="ic" aria-hidden="true">${o.d.i}</i><span class="n">${name(x, o.d)}<small>🏆 <span translate="no">${b.slice(0, 3).map(x.who).join(', ')}</span>${b.length > 3 ? ` +${b.length - 3}` : ''}</small></span><span class="f">${o.max}</span></button>${on ? `<ol>${ranking(all, 'd', o.key).filter(r => r.v).map(r => `<li><b>${r.place}</b><span>${nick(x, r.id)}</span><b>${r.v}</b></li>`).join('')}</ol>` : ''}</li>`; }).join('')}</ul>`;
}
const board = (x, sheet) => {
  if (!x.st) return `<h2>Who is here</h2><ul class="list">${x.C.seats(x.s).map(p => `<li class="pl${p.id === x.me ? ' me' : ''}" data-id="${p.id}"><span class="n">${nick(x, p.id)}</span></li>`).join('')}</ul>`;
  const m = mode_(x); return `${sheet ? '' : '<h2>Ranking</h2>'}${tabs(x)}${m === 'd' ? perDrink(x) : `${table(x, order(x), m)}<button type="button" class="dry" data-do="wide" aria-pressed="${wide}">${wide ? 'Group the drinks' : 'Show every single drink'}</button>`}${m === 'n' ? '<p class="note">Every drink with alcohol counts 1. Water and alcohol-free drinks take off half a drink, never below zero.</p>' : ''}${m === 'u' ? '<p class="note">One unit is 12 g of alcohol: about a small beer, a glass of wine or a shot.</p>' : ''}`;
};
const last3 = x => { const l = events(x.s).slice(-3).reverse(); return l.length ? `<ul class="moves feed">${l.map(([t, id, e]) => `<li><time>${clock(t)}</time><span><b translate="no">${x.who(id)}</b> · ${info(e).i} ${name(x, info(e))}</span></li>`).join('')}</ul>` : ''; };
const place = x => { const r = order(x).find(o => o.id === x.me); return r?.v ? `Place ${r.place}` : ''; };

export default {
  title: 'Drink counter', emblem: '🏆', unit: 'points', begin: 'Start counting', about: 'Everybody counts their drinks. The top five stand on the podium.',
  how: ['Tap your drink whenever you have one. Water and alcohol-free drinks take off half a drink.', 'Everybody sees the ranking: by number of drinks, by alcohol, or for a single drink.', 'A wrong tap? Take it back at once, or change it later under "My drinks".', 'In the 3D view the top five stand on the podium and everybody else cheers from the stands.', 'It runs all evening: close it and open it again whenever you like.'],
  once: ['quick', 'take', 'takeback', 'putback', 'del', 'ownsave'],
  head(x) {
    X.x = x; settle(x.s); const l = list(x.s), r = now(x).all.find(o => o.id === x.me) || { n: 0, u: 0, soft: 0 }, e = l.at(-1);
    return `<div class="tot"><strong>${num(r.n)}</strong><div><b>${r.n === 1 ? 'drink' : 'drinks'}</b>${r.soft ? `<span>${r.soft} alcohol-free</span>` : ''}<span>${unit(r.u)}</span><span>${place(x)}</span></div></div>
      ${gone ? `<button type="button" class="back" data-do="putback">↷ Put back: ${name(x, info(gone))}</button>` : e ? `<button type="button" class="back" data-do="takeback" data-arg="${e[0]}">↶ Take back: ${name(x, info(e))}</button>` : ''}`;
  },
  body: x => { X.x = x; return `${x.flat ? '' : tabs(x)}${quicks(x)}${x.flat ? last3(x) : ''}`; },
  bar: x => `<div class="two">${x.btn('all', 'Another drink')}${x.btn('mine', 'My drinks', 'soft')}</div>`,
  hud(x) { const r = now(x).all.find(o => o.id === x.me) || { n: 0 }, d = mode_(x) === 'd' && chosen(x)?.d; return [drinks(r.n), [place(x), d && `${d.i} ${name(x, d)}`].filter(Boolean).join(' · ')]; },
  board,
  final(x) {
    const m = x.t.opts.rank ? 'u' : 'n', rows = ranking(now(x).all, m), top = rows.filter(r => r.v && r.place === 1), was = wide; wide = false; const t = table(x, rows, m); wide = was;
    return { won: top.length ? `🏆 ${top.map(r => x.who(r.id)).join(' and ')}` : 'Nobody scored', share: rows.filter(r => r.v).map(r => `${r.place}. ${x.whoText(r.id)} ${num(r.v)}`).concat(now(x).pop.length ? ['', `🏆 ${x.tr('Champion of each drink')}`, ...now(x).pop.slice(0, 40).map(o => `${o.d.i} ${plain(x, o.d)}: ${o.best.slice(0, 5).map(x.whoText).join(', ')}${o.best.length > 5 ? ` +${o.best.length - 5}` : ''} (${o.max})`)] : []),
      table: `${t}${now(x).pop.length ? `<h2>Champion of each drink</h2><ul class="moves">${now(x).pop.map(o => `<li><span>${o.d.i} ${name(x, o.d)}<br><b translate="no">${o.best.slice(0, 5).map(x.who).join(', ')}</b></span><b>${o.max}</b></li>`).join('')}</ul>` : ''}` };
  },
  line: (x, [id, e]) => { const d = info(e); return `<b translate="no">${x.who(id)}</b> · ${d.i} ${name(x, d)}`; },
  why: (x, [id, e]) => { const at = list(x.s, id).find(o => String(o) === String(e)); return at ? { why: praise(x, id, at[0]) } : null; },
  after() { const back = () => { for (const e of document.querySelectorAll('.race')) if (e.scrollLeft !== slide) e.scrollLeft = slide; }; back(); setTimeout(back); },
  tick(x) {
    const s = x.s, k = s.table.rev + Object.values(s.players).map(p => p.id + p.rev).join(); if (k === sig) return; sig = k;
    const fresh = [], was = seen; seen = new Map(Object.keys(s.players).map(id => [id, list(s, id).at(-1)?.[0] || 0]));
    if (was) for (const [id, t] of seen) if (id !== x.me && was.has(id) && t > was.get(id)) fresh.push([t, id]); // nobody is cheered for drinks from before I came
    if (fresh.length) { const [t, id] = fresh.sort((a, b) => b[0] - a[0])[0]; cheer(x, id, list(s, id).at(-1)); }
    if (settle(s)) x.draw();
  },
  act: {
    quick: (x, a) => drink(x, JSON.parse(a)), take: (x, a) => choose(x, JSON.parse(a)),
    all(x) { goal = null; all(x); }, mine, one: (x, t) => one(x, +t),
    own(x) {
      const sel = (id, l, on) => `<select id="${id}">${l.map(([v, t]) => `<option value="${v}"${v === on ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
      x.sheet('Your own drink', `<label for="own-n">What is it called?</label><input id="own-n" maxlength="24" autocomplete="off" autocapitalize="sentences"><div class="two rules"><label>How strong?${sel('own-a', STRONG, 12)}</label><label>How big?${sel('own-ml', GLASS, 200)}</label></div><p class="note">Everybody at the table finds it in the list from now on.</p>${x.btn('ownsave', goal ? 'Change it' : 'Add it')}`); x.$('#own-n').value = words;
    },
    ownsave(x) { const n = cleanDrink(x.$('#own-n').value); if (!n) return x.toast('Give it a name first'); choose(x, ['x', n, +x.$('#own-ml').value, +x.$('#own-a').value]); },
    size(x, a) { const [t, i] = a.split(' ').map(Number); if (x.say(edit(x.s, t, { size: i }))) one(x, t); },
    swap(x, t) { goal = +t; all(x); },
    del(x, t) { gone = list(x.s).find(e => e[0] === +t) || null; if (x.say(remove(x.s, +t))) { x.toast('Deleted'); mine(x); } },
    takeback(x, t) { gone = list(x.s).find(e => e[0] === +t) || null; document.getElementById('cheer')?.remove(); if (x.say(remove(x.s, +t))) x.toast('Taken back'); },
    putback(x) { const e = gone; gone = null; if (e) x.say({ e: [...list(x.s), e] }); x.draw(); },
    mode(x, m) { mode = m; x.save('mode', m); x.draw(); }, pick(x, k) { key = key === k ? '' : k; x.draw(); }, wide(x) { wide = !wide; slide = 0; x.draw(); },
  },
  three: {
    people: true, room: async () => ({ module: await import('./podium3d.js') }),
    state(x) {
      const d = mode_(x) === 'd' && chosen(x)?.d;
      return { me: x.me, title: d ? `${d.i} ${plain(x, d)}` : x.tr(mode === 'u' ? 'Alcohol' : 'Drinks'),
        people: stand(order(x)).slice(0, 100).map(r => { const p = x.s.players[r.id], e = r.last && info(r.last); return { id: r.id, name: p.name, look: p.look, v: num(r.v), top: r.top, last: e ? { t: r.last[0], g: e.g, c: e.c, i: e.i } : null }; }) };
    },
  },
};
document.addEventListener('scroll', e => { if (e.target.className === 'race') slide = e.target.scrollLeft; }, true);
