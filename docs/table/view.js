// Pieces of screen the table games share: a hand to tap, playing for somebody who is away, rows for the 3D table.
import { html as it, paint, SIGNS } from '../shared/italian.js';
export { it, paint, SIGNS };
/** Files to fetch again on an update; a game adds its own as '../<game>/<file>'. */
export const FILES = ['../table/common.js', '../table/view.js', '../table/style.css', '../chips/carte.js', '../chips/sette.js', `../table/it/${globalThis.document?.documentElement?.dataset?.game}.js`];
/** Cards as buttons. `on` are the chosen positions, off(i) greys one out, draw(card, cls) makes the picture. */
export const hand = (cards, act, { on = [], off = () => false, draw = it, cls = '' } = {}) => `<div class="deck ${cards.length > 7 ? 'many' : ''} ${cls}">${cards.map((c, i) => `<button type="button" data-do="${act}" data-arg="${i}" aria-pressed="${on.includes(i)}" ${off(i) ? 'disabled' : ''}>${draw(c)}</button>`).join('')}</div>`;
/** Cut a list into rows for the 3D table. */
export const rows = (cards, per = 6) => { const n = Math.ceil(cards.length / per), out = []; for (let i = 0; i < n; i++) out.push(cards.slice(i * per, (i + 1) * per)); return out; };
/** The leader's button to play for whoever has the turn; needs `...away` in the actions of the game. */
export const playFor = (x, id) => (x.boss && id && id !== x.me ? x.btn('actfor', `Play for ${x.who(id)}`, 'soft') : '');
export const away = {
  actfor(x) { const id = x.G.turn(x.s); if (id) x.confirm(`Play for ${x.who(id)}?`, 'The phone makes a simple move for them.', 'autoplay', 'Play', '', `${x.t.rev}`); },
  autoplay(x, rev) { x.closeSheet(); if (String(x.t.rev) !== rev) return x.toast('They have already played'); x.push(x.G.auto(x.s)); },
};
/** For `tick`: the leader's phone plays for those who have left the table. */
let tried = null, since = 0;
export function gone(x) {
  if (!x.boss) return; const id = x.G.turn(x.s); if (!id || x.C.here(x.s, id)) { tried = null; return; }
  if (tried !== x.t.rev) { tried = x.t.rev; since = Date.now(); } else if (Date.now() - since > 700) { tried = null; x.push(x.G.auto(x.s)); }
}
/** Whose pile is whose: a row of piles, each { who (html), me, team, turn, card (html of the top card), n, under: [cards sticking out sideways], text }. */
export const stackOf = p => `<span class="pile ${p.n > 1 ? 'more' : ''}">${(p.under || []).map((c, i, l) => `<span class="side" style="top:${(l.length > 1 ? i / (l.length - 1) * Math.min(24, 9 * (l.length - 1)) : 9).toFixed(1)}px">${it(c, 'sm')}</span>`).join('')}${p.n ? p.card ?? it(null, 'sm') : '<span class="it sm none"></span>'}</span>`;
export const stacks = list => `<div class="piles">${list.map(p => `<div class="own ${p.turn ? 'turn' : ''} ${p.me ? 'me' : ''} ${p.under?.length ? 'wide' : ''}">${stackOf(p)}<div>${p.me ? `<b>${p.team ? 'Your team' : 'Your pile'}</b>` : `<small>Pile of</small><b>${p.who}</b>`}<small>${p.text}</small></div></div>`).join('')}</div>`;
/** The label of a pile on the 3D table. */
export const heapTag = (p, more = '') => `${p.me ? (p.team ? 'Your team' : 'Your pile') : `<b>${p.who}</b>`}<i>${p.n}</i>${more}`;
/** Cards laid over each other, with only their corner showing. */
export const fan = cards => (cards.length ? `<span class="fan">${[...cards].sort((a, b) => Math.floor(a / 10) - Math.floor(b / 10) || b % 10 - a % 10).map(c => it(c, 'sm')).join('')}</span>` : '');
/** The end of a round: a column for each player or team, a row for each thing that scores, with the cards behind it.
    cols = [{ who, ... }], lines = [[label, col => ({ n, star, cards })]]: n is shown, star marks a point won. Three columns side by side fit a phone. */
export function scores(cols, lines) {
  const out = [];
  for (let i = 0; i < cols.length; i += 3) {
    const g = cols.slice(i, i + 3), cell = r => `<td>${r.star ? `<b class="pt">${r.n} ★</b>` : `<span>${r.n}</span>`}${fan(r.cards || [])}</td>`;
    out.push(`<table class="scores"><thead><tr>${g.map(c => `<th>${c.who}</th>`).join('')}</tr></thead>${lines.map(([label, f, cls = '']) => `<tbody class="${cls}"><tr><th colspan="${g.length}">${label}</th></tr><tr>${g.map(c => cell(f(c))).join('')}</tr></tbody>`).join('')}</table>`);
  }
  return out.join('');
}
