// Pieces of screen the table games share: a hand to tap, playing for somebody who is away, rows for the 3D table.
import { html as it, paint, SIGNS } from '../chips/carte.js';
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
