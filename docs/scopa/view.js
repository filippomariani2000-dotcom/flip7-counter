// The screens of Scopa.
import { it, stacks, heapTag, scores, fan } from '../table/view.js';
import { cardsView, cards, names, nCards, small, moved } from '../table/takeview.js';
import { suit, COINS } from '../table/common.js';
import * as G from './game.js';

/* ---------- the record: the cards behind a move and why it counts ---------- */
const points = n => (n === 1 ? '1 point' : `${n} points`);
/** The end of a round: a row of cards and a sentence for every point. */
function counted(x, sides, data) {
  if (!data) return;
  const why = [], cards = data.map(([n, d, sb, rb, pr, sc, won, prim = [], coins = [], up = []], k) => {
    const who = names(x, sides[k][0]), say = (text, p = 1) => why.push(`${who}: ${text}, ${points(p)}.`), show = [];
    if (won & 1) say(`most cards (${n})`);
    if (won & 2) { say(`most [coins] (${d})`); show.push(fan(coins)); }
    if (sb) { say(sb > 1 ? `settebello ×${sb}` : 'settebello', sb); show.push(small(Array(sb).fill(G.SETTEBELLO))); }
    if (rb) { say(rb > 1 ? `re bello ×${rb}` : 're bello', rb); show.push(small(Array(rb).fill(G.KING))); }
    if (won & 4) { say(`best primiera (${pr})`); show.push(`${small(prim)}<i>= ${pr}</i>`); }
    if (sc) { say(scope(sc), sc); show.push(small(up)); }
    return sides[k][1] ? `<span class="ev" style="flex-basis:100%"><b>${who}</b>${show.filter(Boolean).join('<i>+</i>')}<i>+${sides[k][1]}</i></span>` : '';
  }).join('');
  const nobody = bit => !data.some(r => r[6] & bit);
  if (nobody(1)) why.push('Same number of cards: nobody takes that point.');
  if (nobody(2)) why.push('Same number of [coins]: nobody takes that point.');
  if (nobody(4)) why.push(data.some(r => r[4]) ? 'Same primiera: nobody takes that point.' : 'Nobody has a card of every suit: no primiera point.');
  return { cards, why };
}
function why(x, e) {
  const [k, , b, c] = e;
  if (k === 'lay' || k === 'take') return moved(e);
  if (k === 'scopa' && b != null && c) return { cards: `${it(b, 'sm')}<i>→</i>${small(c)}`, why: 'No cards are left on the table: 1 point.' };
  if (k === 'end') return counted(x, b, c);
}

/* ---------- Scopa ---------- */
const partner = (st, id) => st.order.filter(p => p !== id && st.side[p] === st.side[id]);
const two = st => st.piles.length === 2 && st.order.length > 2;
const best = st => { const t = Math.max(...st.sum.map(r => r.t)); return st.sum.filter(r => r.t === t && t > 0).flatMap(r => r.ids); };
const scope = n => `${n} ${n === 1 ? 'scopa' : 'scope'}`;
/** The pile of side k, face down; every scopa has its card sticking out, face up. A team has one pile. */
function pileOf(x, k) {
  const st = x.st, ids = st.order.filter(id => st.side[id] === k), n = st.piles[k].length, sc = st.scope[k], up = st.up?.[k] || [];
  return { who: ids.length > 2 ? `Team ${k + 1}` : names(x, ids), me: ids.includes(x.me), team: ids.length > 1, turn: ids.includes(x.G.turn(x.s)), n, under: [...Array(Math.max(0, sc - up.length)).fill(null), ...up], text: `${nCards(n)}${sc ? ` · ${scope(sc)}` : ''}` };
}
/** Who has the pile of side k before them on the 3D table: me for mine, else the first of the team. */
const keeper = (st, k, me) => (st.side[me] === k ? me : st.order.find(id => st.side[id] === k));
/** The round's points, with the cards behind each. */
function summary(x) {
  const st = x.st, cols = st.sum.map((r, k) => ({ ...r, who: names(x, r.ids), cards: st.piles[k], up: st.up?.[k] || [] }));
  const most = (k, cards) => r => ({ n: r[k] || '-', star: r.won.includes(k), cards: cards(r.cards) }), one = (k, c) => r => ({ n: r[k] || '-', star: r[k], cards: Array(r[k] || 0).fill(c) });
  return `${scores(cols, [['Cards', most('n', l => l)], ['[coins]', most('d', l => l.filter(c => suit(c) === COINS))], ...(x.t.opts.seven ?? 1 ? [['Settebello', one('sb', G.SETTEBELLO)]] : []), ...(x.t.opts.king ? [['Re bello', one('rb', G.KING)]] : []),
    ['Primiera', most('pr', G.primiera)], ['Scope', r => ({ n: r.sc || '-', star: r.sc, cards: r.up })], ['This round', r => ({ n: `+${r.t}` }), 'all'], ['Total', r => ({ n: x.t.score[r.ids[0]] || 0 }), 'all']])}<p class="note">★ = 1 point · Goal: ${x.t.opts.goal}</p>`;
}
const base = cardsView({
  game: 'scopa', best,
  gems: { [G.SETTEBELLO]: { the: 'the settebello', cry: 'Settebello!' }, [G.KING]: { the: 'the re bello', cry: 'Re bello!' } },
  way: (x, w) => cards(w.take.map(i => x.st.table[i])),
  news: (x, e) => (e.k === 'lay' ? (e.id === x.me ? 'You put down a card' : `${x.who(e.id)} puts down a card`)
    : e.k === 'scopa' ? (e.id === x.me ? 'Scopa! You sweep the table' : `Scopa! ${x.who(e.id)} sweeps the table`)
      : e.id === x.me ? `You take ${nCards(e.got.length)}` : `${x.who(e.id)} takes ${nCards(e.got.length)}`),
  extra: x => (two(x.st) && x.st.hands[x.me] != null ? `<p class="where">Your partner: ${names(x, partner(x.st, x.me))}</p>` : '') + stacks(x.st.piles.map((_, k) => pileOf(x, k))) + '<p class="where">On the table</p>',
  summary,
  short: x => x.st.sum.filter(r => r.t).map(r => `<span>${names(x, r.ids)}: +${r.t}</span>`).join(' · ') || 'Nobody scores',
  seat(x, id) {
    const st = x.st, k = st.side[id], p = keeper(st, k, x.me) === id && st.piles[k].length ? pileOf(x, k) : null;
    return { state: two(st) ? `Team ${k + 1}` : '', heap: p && { n: p.n, c: null, under: p.under, html: heapTag(p, p.under.length ? ` 🧹 ${p.under.length}` : '') } };
  },
});
export default {
  ...base,
  title: 'Scopa', emblem: '🧹', about: 'Take cards from the table and sweep it clean.',
  how: ['Everyone has three cards, four lie on the table. On your turn play one card.', 'It takes a table card of the same value. If there is none, it takes cards that add up to it. If it can take nothing, it stays on the table.',
    'Take every card on the table and you make a scopa: one point. Not with the very last card. The card stays face up, sticking out of the pile, so everybody can count.', 'At the end of the round one point each for: most cards, most [coins], the 7[coins] (settebello) and the R[coins] (re bello), unless the leader turns them off, and the best primiera. A tie gives nobody the point.',
    'Primiera: your best card in each suit, you need all four. 7 counts 21, 6 counts 18, ace 16, 5 counts 15, 4 counts 14, 3 counts 13, 2 counts 12, figures 10.', 'The first to reach the goal and lead alone wins.'],
  note(x, id) {
    const st = x.st; if (st.hands[id] == null) return { text: 'waiting for the next round' };
    const k = st.side[id];
    return { turn: x.G.turn(x.s) === id, text: [two(st) && (id !== x.me && st.side[x.me] === k ? 'your partner' : `Team ${k + 1}`), nCards(st.piles[k].length), st.scope[k] && scope(st.scope[k])].filter(Boolean).join(' · ') };
  },
  line(x, [k, a, b, c]) {
    return ({
      start: () => `Round ${a}. Dealer: ${x.who(b)}`, lay: () => `${x.who(a)} puts down a card`, take: () => `${x.who(a)} takes ${nCards(c.length)}`, scopa: () => `${x.who(a)}: scopa`,
      end: () => `<b>Round ${a}</b>${c ? '' : b.map(([ids, n]) => `<span class="rl"><span>${names(x, ids)}</span> <b>+${n}</b></span>`).join('')}`, win: () => `${names(x, a)} ${a.length > 1 ? 'win' : 'wins'} the game!`,
    })[k]?.();
  },
  why,
};
