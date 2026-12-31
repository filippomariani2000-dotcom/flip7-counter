// A square board with round pieces, flat; and what the board games say about their players. The 3D board is in board3d.js.
import { gone } from './view.js';
import { mover, sideOf, empty } from './duel.js';
/** The board as buttons. cell(i) = [classes, inside, disabled]; i = y * n + x with row 0 at the top. `flip` turns it round for side 1. */
export function board(n, cell, { flip = false, cls = '', act = 'cell', name = i => i } = {}) {
  const l = Array.from({ length: n * n }, (_, i) => (flip ? n * n - 1 - i : i));
  return `<div class="bd ${cls}" style="--n:${n}">${l.map(i => { const [k, inner = '', off = false] = cell(i); return `<button type="button" data-do="${act}" data-arg="${i}" class="${(Math.floor(i / n) + i % n) % 2 ? 'odd' : 'even'} ${k}" aria-label="${name(i)}" ${off ? 'disabled' : ''}>${inner}</button>`; }).join('')}</div>`;
}
/** A piece: side 0 is white or black as the game's CSS says (--p0, --p1). */
export const disc = (side, king = false, cls = '') => `<i class="pcs p${side} ${king ? 'king' : ''} ${cls}"></i>`;
/** The names of a side, for a sentence. */
export const team = (x, side) => x.st.sides[side].map(id => x.who(id)).join(', ');
/** Both sides with their pieces and a number each: count(side) is html. */
export const sidesBar = (x, count) => `<div class="sides">${[0, 1].map(k => `<div class="${x.st.ph === 'play' && x.st.side === k ? 'turn' : ''} ${x.st.ph === 'over' && x.st.won === k ? 'won' : ''}">${disc(k)}<span><b>${team(x, k)}</b><small>${count(k)}</small></span></div>`).join('')}</div>`;
/** For `note`: who has the turn, who waits. */
export function noteOf(x, id) {
  const st = x.st, k = sideOf(st, id), q = (st.queue || []).indexOf(id);
  return { turn: mover(x.s) === id, html: k < 0 ? '' : disc(k), text: k >= 0 ? '' : q === 0 ? 'plays next' : 'waiting' };
}
/** For `tick`. */
export function tick(x) { if (!x.boss) return; if (empty(x.s) >= 0) x.push(x.G.sweep(x.s)); else gone(x); }
/** The people around the 3D table. */
export const seats3 = (x, state = () => '') => {
  const st = x.st, over = st.ph === 'over';
  return { me: x.me, hand: `${x.t.g}.${st.r}`, live: true, nopack: true, pot: 0, won: over ? { key: `${x.t.g}.${st.r}`, by: Object.fromEntries((st.sides[st.won] || []).map(id => [id, 1])), plain: 1 } : null,
    seats: x.C.seats(x.s).map(p => { const k = sideOf(st, p.id); return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, bet: 0, label: `${k >= 0 ? disc(k) : ''} ${x.t.score[p.id] || 0}`, turn: mover(x.s) === p.id, away: k < 0, ko: over && st.stay && st.won >= 0 && k === 1 - st.won ? 'OUT' : '', state: k < 0 ? 'waiting' : state(p.id, k), cards: null }; }) };
};
