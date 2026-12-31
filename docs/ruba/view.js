// The screens of Rubamazzetto: Scopa's table, plus everybody's pile.
import { it, FILES } from '../table/view.js';
import { cardName } from '../chips/sette.js';
import { cardsView, cards, names } from '../scopa/view.js';
import { top } from './game.js';

const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
const pile = (x, id, cls = 'mid') => (top(x.st, id) == null ? `<span class="it ${cls} none"></span>` : it(top(x.st, id), cls));
const piles = x => `<div class="piles">${x.st.order.map(id => `<div class="${x.G.turn(x.s) === id ? 'turn' : ''}"><span>${id === x.me ? 'You' : x.who(id)}</span>${pile(x, id)}<small>${nCards(x.st.piles[id].length)}</small></div>`).join('')}</div>`;
const ranked = st => [...st.order].sort((a, b) => st.piles[b].length - st.piles[a].length);
const summary = x => `<table class="sum"><thead><tr><th>Player</th><th>Cards</th><th>Rounds won</th></tr></thead><tbody>${ranked(x.st).map(id => `<tr class="${x.st.best.includes(id) ? 'pt' : ''}"><td>${x.who(id)}${x.st.best.includes(id) ? '&nbsp;★' : ''}</td><td>${x.st.piles[id].length}</td><td>${x.t.score[id] || 0}</td></tr>`).join('')}</tbody></table><p class="note">★ = most cards, wins the round · Rounds to win: ${x.t.opts.goal}</p>`;
const base = cardsView({
  game: 'ruba', best: st => st.best,
  way: (x, w) => (w.from ? `<b>Steal from ${x.who(w.from)}</b>${pile(x, w.from, 'sm')}<small>${nCards(x.st.piles[w.from].length)}</small>` : `<b>From the table</b><span>${cards(w.take.map(i => x.st.table[i]), 'sm')}</span>`),
  news: (x, e) => (e.k === 'lay' ? (e.id === x.me ? 'You put down a card' : `${x.who(e.id)} puts down a card`)
    : e.k === 'steal' ? (e.id === x.me ? `You steal from ${x.who(e.from)}: ${nCards(e.n)}!` : e.from === x.me ? `${x.who(e.id)} stole your pile: ${nCards(e.n)}!` : `${x.who(e.id)} robs ${x.who(e.from)}: ${nCards(e.n)}`)
      : e.id === x.me ? `You take ${nCards(e.got.length)}` : `${x.who(e.id)} takes ${nCards(e.got.length)}`),
  below: piles,
  summary,
  short: x => `${names(x, x.st.best)} ${x.st.best.length > 1 ? 'win' : 'wins'} the round`,
  seat(x, id) { const n = x.st.piles[id].length; return { state: n ? nCards(n) : '', open: n ? [top(x.st, id)] : [] }; },
});
export default {
  ...base,
  title: 'Rubamazzetto', emblem: '🫳', about: 'Match a card and steal the pile of another player.',
  how: ['Everyone has three cards, four lie on the table. On your turn play one card.', 'It takes the table cards of the same value onto your pile, face up.', 'If it matches the top card of another pile, you steal the whole pile.', 'If it can take nothing, it stays on the table.',
    'At the end the cards left go to whoever took last. Most cards wins the round. Win enough rounds to win the game.'],
  files: [...FILES, 'game.js', '../scopa/game.js', '../scopa/view.js', '../scopa/style.css'],
  bar(x) { // on the 3D table my own pile has no place, so it is shown with the buttons
    const own = !x.flat && x.st.ph === 'play' && x.st.piles[x.me]?.length;
    return `${own ? `<p class="mypile">Your pile: ${pile(x, x.me, 'sm')} <span>${nCards(own)}</span></p>` : ''}${base.bar(x)}`;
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
    })[k]?.();
  },
};
