// The screens of Rubamazzo: Scopa's table, plus everybody's pile.
import { it, FILES, stacks, stackOf, heapTag, scores } from '../table/view.js';
import { cardsView, cards, names, moved } from '../scopa/view.js';
import { top, count, SEVEN, KING } from './game.js';

const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
const pile = (x, id, cls = 'mid') => (top(x.st, id) == null ? `<span class="it ${cls} none"></span>` : it(top(x.st, id), cls));
// The others' piles are above the table, mine is with my cards.
const own = (x, id) => ({ who: x.who(id), me: id === x.me, turn: x.G.turn(x.s) === id, n: x.st.piles[id].length, card: pile(x, id, 'sm'), text: nCards(x.st.piles[id].length) });
const piles = x => `${stacks(x.st.order.filter(id => id !== x.me).map(id => own(x, id)))}<p class="where">On the table</p>`;
const sums = st => st.sum ?? count(st, {}); // a round that ended before the extra points existed has none
const ranked = st => Object.entries(sums(st)).sort(([, a], [, b]) => b.t - a.t || b.n - a.n);
const summary = x => {
  const o = x.t.opts, cols = ranked(x.st).map(([id, r]) => ({ id, who: x.who(id), ...r })), one = (k, c) => r => ({ n: r[k] || '-', star: r[k], cards: Array(r[k]).fill(c) });
  return `${scores(cols, [['Cards', r => ({ n: r.n, star: r.most, cards: x.st.piles[r.id] })], ...(o.seven ? [['Seven of [coins]', one('seven', SEVEN)]] : []), ...(o.king ? [['King of [coins]', one('king', KING)]] : []),
    ['This round', r => ({ n: `+${r.t}` }), 'all'], ['Total', r => ({ n: x.t.score[r.id] || 0 }), 'all']])}<p class="note">★ = 1 point · Goal: ${o.goal}</p>`;
};
/* the record: the cards behind a move and why it counts */
const points = n => (n === 1 ? '1 point' : `${n} points`);
function why(x, e) {
  const [k, , b, c, , top] = e;
  if (k === 'lay' || k === 'take') return moved(e);
  if (k === 'steal' && top != null) return { cards: `${it(b, 'sm')}<i>→</i>${it(top, 'sm')}`, why: 'The top card of the pile has the same value: the whole pile is stolen.' };
  if (k !== 'pts' || !c) return;
  const why = [], cards = c.map(([n, most, seven, king], i) => {
    const [id, t] = b[i], who = x.who(id), say = (text, p = 1) => why.push(`${who}: ${text}, ${points(p)}.`);
    if (most) say(`most cards (${n})`);
    if (seven) say(seven > 1 ? `seven of [coins] ×${seven}` : 'seven of [coins]', seven);
    if (king) say(king > 1 ? `king of [coins] ×${king}` : 'king of [coins]', king);
    const bonus = [...Array(seven).fill(SEVEN), ...Array(king).fill(KING)].map(v => it(v, 'sm')).join('');
    return `<span class="ev" style="flex-basis:100%"><b>${who}</b>${bonus}<i>+${t}</i></span>`;
  }).join('');
  return { cards, why };
}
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
    return { heap: { n, c: top(x.st, id), from: e?.k === 'steal' && e.id === id ? e.from : null, html: heapTag(own(x, id)) } };
  },
});
export default {
  ...base,
  title: 'Rubamazzo', emblem: '🫳', about: 'Match a card and steal the pile of another player.',
  how: ['Everyone has three cards, four lie on the table. On your turn play one card.', 'It takes one table card of the same value onto your pile, face up. If there are more, you choose which.', 'If it matches the top card of another pile, you steal the whole pile.', 'If it can take nothing, it stays on the table.',
    'At the end the cards left go to whoever took last. Most cards is worth 1 point.', 'The seven and the king of [coins] are worth 1 extra point each, unless the leader turns that off.', 'The first to reach the goal and lead alone wins.'],
  files: [...FILES, 'game.js', '../scopa/game.js', '../scopa/view.js', '../scopa/style.css'],
  bar(x) { // on the 3D table my pile lies in front of me
    const n = x.flat && x.st.ph === 'play' && x.st.piles[x.me]?.length;
    return `${n ? `<p class="mypile"><b>Your pile</b>${stackOf(own(x, x.me))}<span>${nCards(n)}</span></p>` : ''}${base.bar(x)}`;
  },
  note(x, id) {
    const st = x.st; if (st.hands[id] == null) return { text: 'waiting for the next round' };
    return { turn: x.G.turn(x.s) === id, text: nCards(st.piles[id].length), html: `<span class="show">${pile(x, id, 'sm')}</span>` };
  },
  why,
  line(x, [k, a, b, c, d]) {
    return ({
      start: () => `Round ${a}. Dealer: ${x.who(b)}`, lay: () => `${x.who(a)} puts down a card`, take: () => `${x.who(a)} takes ${nCards(c.length)}`,
      steal: () => `${x.who(a)} robs ${x.who(c)}: ${nCards(d)}`,
      end: () => `${names(x, b)} ${b.length > 1 ? 'win' : 'wins'} the round · ${nCards(c)}`, win: () => `${names(x, a)} ${a.length > 1 ? 'win' : 'wins'} the game!`,
      pts: () => `<b>Round ${a}</b>${b.map(([id, n]) => `<span class="rl"><span>${x.who(id)}</span> <b>+${n}</b></span>`).join('')}`,
    })[k]?.();
  },
};
