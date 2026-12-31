// The screens of Rubamazzo: Scopa's table, plus everybody's pile.
import { it, FILES } from '../table/view.js';
import { cardName } from '../chips/sette.js';
import { cardsView, cards, names } from '../scopa/view.js';
import { top, count } from './game.js';

const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
const pile = (x, id, cls = 'mid') => (top(x.st, id) == null ? `<span class="it ${cls} none"></span>` : it(top(x.st, id), cls));
// Whose pile it is stands on the pile itself: the others' above the table, mine with my cards.
const stack = (x, id) => `<div class="own ${x.G.turn(x.s) === id ? 'turn' : ''}"><span class="pile ${x.st.piles[id].length > 1 ? 'more' : ''}">${pile(x, id, 'sm')}</span><div><small>Pile of</small><b>${x.who(id)}</b><small>${nCards(x.st.piles[id].length)}</small></div></div>`;
const piles = x => `<div class="piles">${x.st.order.filter(id => id !== x.me).map(id => stack(x, id)).join('')}</div><p class="where">On the table</p>`;
const sums = st => st.sum ?? count(st, {}); // a round that ended before the extra points existed has none
const ranked = st => Object.entries(sums(st)).sort(([, a], [, b]) => b.t - a.t || b.n - a.n);
const summary = x => {
  const o = x.t.opts, star = (n, v = '') => (n ? `<b class="pt">${n > 1 ? n : v} ★</b>` : v || '-');
  return `<table class="sum"><thead><tr><th>Player</th><th>Cards</th>${o.seven ? '<th>7</th>' : ''}${o.king ? '<th>King</th>' : ''}<th>Round</th><th>Total</th></tr></thead><tbody>${ranked(x.st).map(([id, r]) => `<tr><td>${x.who(id)}</td><td>${star(r.most, r.n)}</td>${o.seven ? `<td>${star(r.seven)}</td>` : ''}${o.king ? `<td>${star(r.king)}</td>` : ''}<td><b>+${r.t}</b></td><td><b>${x.t.score[id] || 0}</b></td></tr>`).join('')}</tbody></table><p class="note">★ = 1 point · Goal: ${o.goal}</p>`;
};
const base = cardsView({
  game: 'ruba', best: st => st.best,
  way: (x, w) => (w.from ? `<b>Steal from ${x.who(w.from)}</b>${pile(x, w.from, 'sm')}<small>${nCards(x.st.piles[w.from].length)}</small>` : `<b>From the table</b><span>${cards(w.take.map(i => x.st.table[i]), 'sm')}</span>`),
  news: (x, e) => (e.k === 'lay' ? (e.id === x.me ? 'You put down a card' : `${x.who(e.id)} puts down a card`)
    : e.k === 'steal' ? (e.id === x.me ? `You steal from ${x.who(e.from)}: ${nCards(e.n)}!` : e.from === x.me ? `${x.who(e.id)} stole your pile: ${nCards(e.n)}!` : `${x.who(e.id)} robs ${x.who(e.from)}: ${nCards(e.n)}`)
      : e.id === x.me ? `You take ${nCards(e.got.length)}` : `${x.who(e.id)} takes ${nCards(e.got.length)}`),
  extra: piles,
  summary,
  short: x => ranked(x.st).filter(([, r]) => r.t).map(([id, r]) => `<span>${x.who(id)}: +${r.t}</span>`).join(' · '),
  seat(x, id) {
    const n = x.st.piles[id].length, e = x.st.ev; if (!n) return {};
    return { heap: { n, c: top(x.st, id), from: e?.k === 'steal' && e.id === id ? e.from : null, html: `${id === x.me ? 'Your pile' : `<b>${x.who(id)}</b>`}<i>${n}</i>` } };
  },
});
export default {
  ...base,
  title: 'Rubamazzo', emblem: '🫳', about: 'Match a card and steal the pile of another player.',
  how: ['Everyone has three cards, four lie on the table. On your turn play one card.', 'It takes one table card of the same value onto your pile, face up. If there are more, you choose which.', 'If it matches the top card of another pile, you steal the whole pile.', 'If it can take nothing, it stays on the table.',
    'At the end the cards left go to whoever took last. Most cards is worth 1 point.', 'The seven and the king of coins are worth 1 extra point each, unless the leader turns that off.', 'The first to reach the goal and lead alone wins.'],
  files: [...FILES, 'game.js', '../scopa/game.js', '../scopa/view.js', '../scopa/style.css'],
  bar(x) { // on the 3D table my pile lies in front of me
    const own = x.flat && x.st.ph === 'play' && x.st.piles[x.me]?.length;
    return `${own ? `<p class="mypile"><b>Your pile</b><span class="pile ${own > 1 ? 'more' : ''}">${pile(x, x.me, 'sm')}</span><span>${nCards(own)}</span></p>` : ''}${base.bar(x)}`;
  },
  note(x, id) {
    const st = x.st; if (st.hands[id] == null) return { text: 'waiting for the next round' };
    return { turn: x.G.turn(x.s) === id, text: nCards(st.piles[id].length), html: `<span class="show">${pile(x, id, 'sm')}</span>` };
  },
  line(x, [k, a, b, c, d]) {
    return ({
      start: () => `Round ${a}. Dealer: ${x.who(b)}`, lay: () => `${x.who(a)} puts down ${cardName(b)}`, take: () => `${x.who(a)} takes ${nCards(c.length)} with ${cardName(b)}`,
      steal: () => `${x.who(a)} robs ${x.who(c)} (${cardName(b)}): ${nCards(d)}`,
      end: () => `${names(x, b)} ${b.length > 1 ? 'win' : 'wins'} the round · ${nCards(c)}`, win: () => `${names(x, a)} ${a.length > 1 ? 'win' : 'wins'} the game!`,
      pts: () => `<b>Round ${a}</b>${b.map(([id, n]) => `<span class="rl"><span>${x.who(id)}</span> <b>+${n}</b></span>`).join('')}`,
    })[k]?.();
  },
};
