// The screens of Secret code: making a code, cracking one, how far the others are, the result, and the board in 3D.
import { open } from '../table/common.js';
import * as G from './game.js';
import { board3d } from './board3d.js';

/** Every color also has its own number, for those who cannot tell them apart. */
export const COLORS = ['Red', 'Yellow', 'Green', 'Blue', 'Pink', 'Light blue', 'Orange', 'Purple'];
export const HEX = ['#d42a36', '#ffc928', '#1f9150', '#2360d2', '#f79ac8', '#4fd0e6', '#ff8a24', '#6a34a8'], DARK = [1, 4, 5, 6]; // these carry a dark number
const guesses = n => `${n} ${n === 1 ? 'guess' : 'guesses'}`;
let draft = null, look = null, known = null;

/* ---------- the row being filled on this phone ---------- */
const rowKey = (x, b) => `${x.t.g}.${x.st.k}.${x.st.ph === 'make' ? 'm' : b.list.length}`;
function row(x, b) {
  const key = rowKey(x, b), { n, c } = x.st;
  if (draft?.key !== key) { const old = x.load('row'); draft = old?.key === key && old.pegs?.length === n && old.pegs.every(p => p === null || (Number.isInteger(p) && p >= 0 && p < c)) ? old : { key, pegs: Array(n).fill(null), sel: 0 }; }
  return draft;
}
const keep = x => { x.save('row', draft); x.draw(); };
const free = (pegs, from) => { for (let k = 0; k < pegs.length; k++) { const i = (from + k) % pegs.length; if (pegs[i] === null) return i; } return -1; };
/** The row that can be changed now: the code I am making or my next guess; null while I only wait. */
function mine(x) {
  const st = x.st; if (!st.order.includes(x.me)) return null;
  if (st.ph === 'make') return G.ready(x.s, x.me) ? null : row(x);
  if (st.ph !== 'crack') return null;
  const b = G.boards(x.s).by[x.me]; return b.done ? null : row(x, b);
}
function choose(x, i) { const r = mine(x); if (!r || !(i >= 0 && i < x.st.n)) return; r.pegs[i] = null; r.sel = i; keep(x); }

/* ---------- pieces ---------- */
const peg = (c, cls = '') => (c === null ? `<i class="peg none ${cls}"></i>` : `<i class="peg c${c} ${cls}">${c + 1}</i>`);
const pegs = (l, cls) => `<span class="pegs" role="img" aria-label="${l.map(c => c + 1).join(' ')}">${l.map(c => peg(c, cls)).join('')}</span>`;
/** The small pegs of an answer: black for the right place, white for the wrong place. */
const answer = ([b, w], n) => `<span class="ans" role="img" aria-label="${b} right place, ${w} wrong place">${Array.from({ length: n }, (_, i) => `<i class="${i < b ? 'b' : i < b + w ? 'w' : ''}"></i>`).join('')}</span>`;
const LEGEND = '<p class="legend"><i class="b"></i><span>right place</span><i class="w"></i><span>wrong place</span></p>';
const slots = (r, sel) => `<span class="slots">${r.pegs.map((c, i) => `<button type="button" data-do="slot" data-arg="${i}" aria-pressed="${i === sel}" aria-label="${c === null ? `Slot ${i + 1}, empty` : `Slot ${i + 1}, ${COLORS[c]}`}">${peg(c)}</button>`).join('')}</span>`;
const selected = r => (r.pegs[r.sel] === null ? r.sel : free(r.pegs, 0));
function board(x, b, r, limit) {
  const { n } = x.st, rows = b.list.map((g, i) => `<li><small>${i + 1}</small>${pegs(g)}${answer(b.marks[i], n)}</li>`);
  if (r) rows.push(`<li class="now"><small>${b.list.length + 1}</small>${slots(r, selected(r))}</li>`);
  if (!b.done) for (let i = rows.length; i < limit; i++) rows.push(`<li class="later"><small>${i + 1}</small><span class="pegs">${peg(null).repeat(n)}</span></li>`);
  return `<ol class="code-b ${x.st.tries > 10 ? 'long' : ''}">${rows.join('')}</ol>`;
}
const palette = (x, r) => `<div class="pal" style="--c:${x.st.c}">${HEX.slice(0, x.st.c).map((_, c) => `<button type="button" class="peg c${c}" data-do="color" data-arg="${c}" aria-label="${COLORS[c]}" ${!x.st.rep && r.pegs.includes(c) ? 'disabled' : ''}>${c + 1}</button>`).join('')}</div>`;
/** The best answer of a board: most black pegs, then most white ones. */
const top = b => b.marks.reduce((a, m) => (m[0] > a[0] || (m[0] === a[0] && m[1] > a[1]) ? m : a), [0, 0]);
const state = b => (b.hit ? `cracked in ${guesses(b.hit)}` : b.done ? 'not cracked' : guesses(b.list.length));

/* ---------- whose board is in front ---------- */
const canWatch = (x, all) => x.st.ph === 'over' || (x.st.ph === 'crack' && (!all.by[x.me] || all.by[x.me].done));
function viewed(x, all) {
  if (canWatch(x, all) && look?.key === `${x.t.g}.${x.st.r}` && x.st.order.includes(look.id)) return look.id;
  return x.st.order.includes(x.me) ? x.me : x.st.order[0];
}
/** The others, with counts only; once I have finished, a tap shows a whole board. */
function strip(x, all) {
  const watch = canWatch(x, all), on = viewed(x, all), ids = x.st.order.filter(id => watch || id !== x.me);
  return `<div class="strip ${watch ? 'watch' : ''}">${ids.map(id => {
    const b = all.by[id], [k, w] = top(b), gone = !x.C.here(x.s, id) && !b.done, text = `<b>${x.who(id)}</b><small>${gone ? 'left' : b.hit ? guesses(b.hit) : state(b)}</small>${b.hit ? '<small aria-hidden="true">✓</small>' : ''}${b.list.length && !b.hit && x.st.ph === 'crack' ? `<small class="bst" role="img" aria-label="Best answer: ${k} right place, ${w} wrong place">${k}<i class="b"></i> ${w}<i class="w"></i></small>` : ''}`;
    return watch ? `<button type="button" data-do="watch" data-arg="${id}" aria-pressed="${on === id}" class="${b.hit ? 'hit' : ''}">${text}</button>` : `<div class="${b.hit ? 'hit' : ''}">${text}</div>`;
  }).join('')}</div>`;
}

/* ---------- words ---------- */
const list = (x, ids) => { const l = ids.map(x.who); return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]; };
function title(x, all) {
  const st = x.st, me = st.order.includes(x.me);
  if (st.ph === 'make') return !me ? 'The codes are being made' : G.ready(x.s, x.me) ? 'Waiting for the others' : `Make a code for ${x.who(G.makes(st, x.me))}`;
  if (st.ph === 'over') return !st.won.length ? 'Nobody cracked it' : st.won.length > 1 ? `${list(x, st.won)} win the round` : st.won[0] === x.me ? 'You win the round!' : `${x.who(st.won[0])} wins the round`;
  const b = all.by[x.me]; return !b ? 'The others are cracking' : b.hit ? `Cracked in ${guesses(b.hit)}!` : b.done ? 'Not cracked' : 'Crack the code';
}
function hint(x, all) {
  const st = x.st;
  if (!st.order.includes(x.me)) return st.ph === 'over' ? '' : 'You play from the next round.';
  if (st.ph === 'make') return G.ready(x.s, x.me) ? '' : 'Tap the colors to fill the row';
  if (st.ph === 'over') return '';
  const b = all.by[x.me], more = all.limit - b.list.length, late = G.late(x.s);
  if (b.done) return late.length > 3 ? `Still guessing: ${late.length}` : late.length ? `Still guessing: ${late.map(x.who).join(', ')}` : '';
  if (all.best) return more === 1 ? `Somebody cracked it in ${all.best}: this is your last guess` : `Somebody cracked it in ${all.best}: ${more} guesses left`;
  return st.who ? 'The same code for everybody' : st.made[x.me] ? `Made by ${x.who(st.made[x.me])}` : 'Made by the phone';
}
function results(x, all) {
  const st = x.st;
  return `<div class="hide3 res"><table class="sum"><thead><tr><th>Player</th><th>Guesses</th><th>Round</th><th>Points</th></tr></thead><tbody>${st.order.map(id => `<tr class="${st.won.includes(id) ? 'won' : ''}"><td>${x.who(id)}</td><td>${all.by[id].hit || '–'}</td><td>${st.won.includes(id) ? '+1' : '0'}</td><td>${x.t.score[id] || 0}</td></tr>`).join('')}</tbody></table>
    <div class="all">${st.order.map(id => { const b = all.by[id]; return `<div class="${st.won.includes(id) ? 'won' : ''}"><p><b>${x.who(id)}</b></p><p class="was"><small>Code</small>${b.code ? pegs(b.code) : ''}</p><ol>${b.list.map((g, i) => `<li>${pegs(g)}${answer(b.marks[i], st.n)}</li>`).join('')}</ol><small>${b.hit ? `Cracked in ${guesses(b.hit)}` : 'Not cracked'}</small></div>`; }).join('')}</div></div>`;
}

export default {
  title: 'Secret code', emblem: '🔐', unit: 'points', begin: 'Start', about: 'Crack the secret code in the fewest guesses.',
  how: ['Everyone makes a secret code of colored pegs for the next player, or the phone makes one for all.', 'All crack at the same time, each on their own phone: fill the row, then tap Check.',
    'A black peg means a right color in the right place, a white peg a right color in the wrong place. They do not say which one.', 'The fewest guesses win 1 point. With a tie each gets 1 point.'],
  once: ['check', 'ready', 'unready', 'force', 'askfinish', 'finish'],
  head(x) { const all = G.boards(x.s), h = hint(x, all); return `<h1>${title(x, all)}</h1>${h ? `<p class="where">${h}</p>` : ''}`; },
  body(x) {
    const st = x.st, all = G.boards(x.s), r = mine(x);
    if (st.ph === 'make') {
      if (!st.order.includes(x.me)) return '';
      const sent = r ? null : G.unpack(open(x.s, x.mine()), st);
      return `<div class="making">${r ? slots(r, selected(r)) : pegs(sent, 'big')}</div>${st.rep ? '' : '<p class="note">Every color only once.</p>'}`;
    }
    if (st.ph === 'over') return `${x.flat ? '' : strip(x, all)}${results(x, all)}`;
    const id = viewed(x, all), b = all.by[id], watch = canWatch(x, all);
    return `<div class="${watch ? '' : 'hide3'}">${strip(x, all)}</div><div class="hide3">${LEGEND}${board(x, b, r, all.limit)}</div>`;
  },
  bar(x) {
    const st = x.st, r = mine(x), full = r && !r.pegs.includes(null);
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} starts the next round.</p>`;
    if (st.ph === 'make') {
      if (r) return `${palette(x, r)}<div class="two">${x.btn('random', 'Random', 'soft')}<button type="button" class="btn" data-do="ready" ${full ? '' : 'disabled'}>Ready</button></div>`;
      const all = st.order.filter(id => x.C.here(x.s, id)), late = G.late(x.s);
      return `<p>Ready: ${all.length - late.length} of ${all.length}</p>${x.boss && late.length ? x.btn('force', 'Start without the others') : ''}${st.order.includes(x.me) ? x.btn('unready', 'Change my code', 'soft') : ''}`;
    }
    if (r) return `${x.flat ? '' : LEGEND}${palette(x, r)}<button type="button" class="btn" data-do="check" ${full ? '' : 'disabled'}>Check</button>`;
    return x.boss ? x.btn('askfinish', 'End the round', 'soft') : '';
  },
  hud(x) { const all = G.boards(x.s); return [title(x, all), hint(x, all)]; },
  note(x, id) {
    const st = x.st; if (!st.order.includes(id)) return { text: 'waiting for the next round' };
    if (st.ph === 'make') return { text: G.ready(x.s, id) ? 'ready' : 'making a code' };
    return { text: state(G.boards(x.s).by[id]) };
  },
  line: (x, [k, id, , , hit]) => (k === 'start' ? 'New round' : k === 'res' ? `<b>${x.who(id)}</b>: <span>${hit ? `cracked in ${guesses(hit)}` : 'not cracked'}</span>` : ''),
  why(x, [k, , code, all, hit, best, ties]) {
    if (k !== 'res' || !code) return undefined;
    const read = v => [...String(v)].map(d => d - 1), c = read(code);
    return { cards: `<span class="rec-c"><span class="was"><small>Code</small>${pegs(c)}</span>${all.map(v => `<span>${pegs(read(v))}${answer(G.marks(c, read(v)), c.length)}</span>`).join('')}</span>`,
      why: !hit ? `Not cracked after ${guesses(all.length)}: no point.` : hit > best ? `Cracked in ${guesses(hit)}, but the fewest was ${best}: no point.` : ties > 1 ? `Cracked in ${guesses(hit)}, the fewest, like others: 1 point each.` : `Cracked in ${guesses(hit)}, the fewest: 1 point.` };
  },
  hear(x, a, b) {
    if (!b || a?.ph === b.ph) return;
    if (b.ph === 'make' || b.ph === 'crack') x.sound('deal'); else x.sound(b.won.includes(x.me) ? 'win' : 'lose');
  },
  after(x) { // guesses are not in the table document, so news of them is noticed here
    const st = x.st; if (st?.ph !== 'crack') { known = null; return; }
    const { by } = G.boards(x.s), hits = st.order.filter(id => by[id].hit), was = known; known = { k: st.k, hits };
    if (was?.k === st.k) for (const id of hits) if (!was.hits.includes(id)) { x.sound(id === x.me ? 'win' : 'shout'); if (id !== x.me && !x.flat) x.V.shout(id, x.tr('Cracked!')); }
  },
  undone() { look = null; },
  tick(x) {
    if (!x.boss || !['make', 'crack'].includes(x.st.ph) || G.late(x.s).length) return;
    x.push(x.st.ph === 'make' ? G.crack(x.s) : G.finish(x.s));
  },
  act: {
    color(x, a) { const r = mine(x), c = +a; if (!r || (!x.st.rep && r.pegs.includes(c))) return; const i = selected(r); if (i < 0) return x.toast('Tap a peg to take it out'); r.pegs[i] = c; r.sel = Math.max(0, free(r.pegs, i)); keep(x); },
    slot(x, i) { choose(x, +i); },
    random(x) { const r = mine(x); if (!r || x.st.ph !== 'make') return; r.pegs = G.randomCode(x.st); keep(x); },
    ready(x) { const r = mine(x), v = r && G.make(x.s, r.pegs); if (v) x.say(v); },
    unready(x) { const v = x.st.ph === 'make' && G.unpack(open(x.s, x.mine()), x.st); if (!v) return; draft = { key: rowKey(x), pegs: v, sel: 0 }; x.save('row', draft); x.say(0); },
    force(x) { x.push(G.crack(x.s, true)); },
    check(x) { const r = mine(x), v = r && x.st.ph === 'crack' && G.guess(x.s, r.pegs); if (!v) return; x.sound('card'); x.say(v); },
    watch(x, id) { look = { key: `${x.t.g}.${x.st.r}`, id }; x.draw(); },
    askfinish(x) { x.confirm('End the round now?', 'Whoever is still guessing stops here. The codes are opened, and this cannot be undone.', 'finish', 'End the round', '', x.st.k); },
    finish(x, k) { x.closeSheet(); if (x.st.k === k) x.push(G.finish(x.s, true)); },
  },
  three: {
    people: true, when: x => x.st.ph !== 'make',
    room: () => ({ game: 'code', ratio: 1.4, paint: () => document.createElement('canvas'), prop: board3d({ colors: HEX, dark: DARK }), signs: [0, 1, 2, 3].map(i => q => { [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], j) => { q.fillStyle = HEX[(i + j) % 6]; q.beginPath(); q.arc(a * 56 - 28, b * 56 - 28, 22, 0, 7); q.fill(); }); }) }),
    state(x) {
      const st = x.st, all = G.boards(x.s), id = viewed(x, all), b = all.by[id], over = st.ph === 'over', r = mine(x);
      return { me: x.me, hand: `${x.t.g}.${st.r}`, live: true, nopack: true, pot: 0, rows: [],
        won: over ? { key: `${x.t.g}.${st.r}`, by: Object.fromEntries(st.won.map(w => [w, 1])), plain: 1 } : null,
        prop: { key: `${x.t.g}.${st.r}.${id}`, n: st.n, tries: st.tries, limit: over ? Math.max(b.list.length, all.limit) : all.limit, list: b.list, marks: b.marks, now: r ? { pegs: r.pegs, sel: selected(r) } : null, code: over ? b.code : null },
        seats: x.C.seats(x.s).map(p => { const o = all.by[p.id]; return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, bet: 0, cards: null, away: !o, label: o ? guesses(o.list.length) : 'waiting', state: o?.hit ? '<span class="up">cracked!</span>' : '' }; }) };
    },
    tap(x, hit) { if (hit?.slot != null && x.st.ph === 'crack') choose(x, hit.slot); },
  },
};
