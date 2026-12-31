import { face, suit, paint, SIGNS, cardName } from '../party/cards.js';
import { ROWS, PYRAMID, rowOf, busAsk, turn } from './game.js';
const ASK = ['Red or black?', 'Higher or lower?', 'Inside or outside?', 'Which suit?'];
const buttons = (x, q) => (q === 0 ? `<div class="two">${x.btn('guess', '♥ ♦ Red', 'red', 'r')}${x.btn('guess', '♠ ♣ Black', 'dark', 'b')}</div>`
  : q === 1 ? `<div class="two">${x.btn('guess', '▲ Higher', '', 'h')}${x.btn('guess', '▼ Lower', '', 'l')}</div>`
    : q === 2 ? `<div class="two">${x.btn('guess', '→ ← Inside', '', 'i')}${x.btn('guess', '← → Outside', '', 'o')}</div>`
      : `<div class="four">${[0, 1, 2, 3].map(h => x.btn('guess', suit(h), '', h)).join('')}</div>`);
let hold = 0; // when the buttons change their meaning, a second quick tap does not count
const moment = x => { const st = x.st; return `${turn(x.s)}.${st?.q}.${st?.tries}.${st?.row?.length}`; };
const asked = st => (st.ph === 'guess' ? st.q : busAsk(st.row.length));
const before = (st, id) => (st.ph === 'guess' ? st.hands[id] : st.row);
function result(x) {
  const l = x.st.last; if (!l) return '';
  if (l.gives) {
    const g = Object.entries(l.gives);
    return `<div class="say ${g.length ? 'good' : ''}"><div class="line">${face(l.c)}<p>${g.length ? g.map(([id, n]) => (id === x.me ? `You give out ${x.sips(n)}!` : `${x.who(id)} gives out ${x.sips(n)}`)).join('<br>') : 'Nobody has this card'}</p></div></div>`;
  }
  const me = l.id === x.me, bus = x.st.ph !== 'guess' && x.st.tries > 1 || x.st.ph === 'over';
  return `<div class="say ${l.ok ? 'good' : 'bad'}"><div class="line">${face(l.c, 'deal')}<p>${l.ok ? (bus || (x.st.ph === 'bus' && x.st.row.length) ? 'Right!' : me ? `Right! Give out ${x.sips(l.n)}` : `${x.who(l.id)} is right and gives out ${x.sips(l.n)}`) : me ? `Wrong! Drink ${x.sips(l.n)}` : `${x.who(l.id)} is wrong and drinks ${x.sips(l.n)}`}</p></div></div>`;
}
const label = c => cardName(c).slice(0, -1), SUIT = ['spades', 'hearts', 'diamonds', 'clubs'];
/** Why a guess was right or wrong: q is the question, g the answer, b the cards before. */
function reason(q, g, b, c) {
  const n = label(c), r = c >> 2;
  if (q === 0) return `Said ${g === 'r' ? 'red' : 'black'}: the card is ${[1, 2].includes(c & 3) ? 'red' : 'black'}.`;
  if (q === 3) return `Said ${SUIT[g]}: the card is ${SUIT[c & 3]}.`;
  if (b.slice(0, q).some((y, i) => i < 2 && y >> 2 === r)) return 'The same number is always wrong.';
  if (q === 1) return `Said ${g === 'h' ? 'higher' : 'lower'}: the ${n} is ${r > b[0] >> 2 ? 'higher' : 'lower'} than the ${label(b[0])}.`;
  const [lo, hi] = [b[0], b[1]].sort((a, z) => (a >> 2) - (z >> 2));
  return `Said ${g === 'i' ? 'inside' : 'outside'}: the ${n} is ${r > lo >> 2 && r < hi >> 2 ? 'inside' : 'outside'} ${label(lo)} and ${label(hi)}.`;
}
/** The cards behind one line of the record, and why. Lines of an older version may lack them. */
function why(x, [k, , n, c, q, g, b]) {
  const pic = l => l.map(y => face(y, 'sm')).join('');
  if (['right', 'wrong', 'bus'].includes(k)) {
    const has = Array.isArray(b);
    return { cards: has && b.length ? `${pic(b)}<i>→</i>${pic([c])}` : pic([c]), why: has ? [reason(q, g, b, c), k === 'bus' ? 'A mistake on the bus costs 1 sip and starts again.' : `Card ${q + 1} is worth ${x.sips(n)}.`] : [] };
  }
  if (k === 'gives' && Array.isArray(q)) return { cards: `${pic([c])}<i>→</i>${pic(q)}`, why: `Matching cards: ${q.length} × row ${g} = ${x.sips(n)}.` };
  // rider: id, with the pyramid, how many, how many share it, their cards
  if (k === 'rider' && c != null) return { cards: Array.isArray(g) ? pic(g) : '', why: [n ? `Most cards left: ${c}.` : `Most sips drunk: ${c}.`, q > 1 ? 'Chosen by chance among equals.' : ''] };
  if (k === 'off' && Array.isArray(c)) return { cards: pic(c), why: 'All the stops guessed in a row.' };
  if (k === 'mercy') return { why: 'The leader ended the ride early.' };
}
const pyramid = st => { let i = 0; const rows = ROWS.map((n, r) => `<div>${Array.from({ length: n }, () => { const c = st.pyr[i++]; return c == null ? '<span class="pc back"></span>' : face(c, i === st.pyr.length ? 'new' : ''); }).join('')}<small>${r + 1}</small></div>`); return `<div class="pyr">${rows.reverse().join('')}</div>`; };
function road(x) { // the bus: the stops still to go are empty
  const st = x.st, n = x.t.opts.stops, bad = !st.row.length && st.bad, row = bad || st.row;
  return `<div class="cards">${Array.from({ length: n }, (_, i) => (row[i] == null ? '<span class="pc gap"></span>' : face(row[i], bad ? (i === bad.length - 1 ? 'miss' : 'off') : 'deal'))).join('')}</div>`;
}
export default {
  title: 'Ride the Bus', emblem: '🚌', unit: 'sips', begin: 'Deal', about: 'Guess the cards, give out sips, and do not end up on the bus.',
  how: ['Everyone guesses four cards: red or black, higher or lower than the first, inside or outside the first two, and the suit.', 'Right: give out sips. Wrong: drink them. The first card is worth 1, the fourth 4. The same number again is always wrong.', 'Then the pyramid: who holds the card that is turned over gives out sips, more in the higher rows, and gets rid of it.', 'Whoever has the most cards left rides the bus: guess them all in a row, or drink a sip and start again.'],
  once: ['guess', 'flip'],
  head(x) {
    const st = x.st, id = turn(x.s);
    if (st.ph === 'guess') return `<p class="where">Card ${st.q + 1} of 4</p><h1>${ASK[st.q]}</h1><p class="where">${id === x.me ? 'Your turn' : `${x.who(id)}'s turn`}</p><div class="cards">${st.hands[id].map(c => face(c)).join('')}<span class="pc back"></span></div>`;
    if (st.ph === 'pyramid') return `<p class="where">The pyramid</p>${pyramid(st)}`;
    return `<p class="where">${st.ph === 'over' ? 'The bus has arrived' : `Try ${st.tries}`}</p><h1>${st.rider === x.me ? 'You ride the bus' : `${x.who(st.rider)} rides the bus`}</h1>${road(x)}${st.ph === 'bus' ? `<p class="where">${ASK[asked(st)]}</p>` : ''}`;
  },
  body(x) {
    const st = x.st, own = st.hands[x.me];
    return `${result(x)}${st.ph === 'over' ? `<p class="big">${st.let ? `${x.who(st.rider)} may get off the bus` : `${x.who(st.rider)} got off the bus after ${st.tries} ${st.tries === 1 ? 'try' : 'tries'}`}</p>` : ''}${!own ? '<p>You join from the next round.</p>' : ['guess', 'pyramid'].includes(st.ph) && own.length ? `<div class="hide3"><p class="where">Your cards</p><div class="cards">${own.map(c => face(c)).join('')}</div></div>` : ''}${st.ph === 'bus' && st.tries === 1 && !st.row.length ? `<p class="hide3">${x.t.opts.pyramid ? 'Most cards left' : 'Most sips drunk'}${st.tied > 1 ? ', chosen by chance among equals' : ''}.</p>` : ''}`;
  },
  bar(x) {
    const st = x.st, id = turn(x.s);
    if (id === x.me) return `<p>${x.flat ? 'Your turn' : ASK[asked(st)]}</p>${buttons(x, asked(st))}${x.boss && st.tries > 4 ? x.btn('mercy', 'Get off the bus', 'soft') : ''}`;
    if (id) return `${x.flat ? '' : `<p>${x.who(id)}: ${ASK[asked(st)].toLowerCase()}</p>`}${x.boss ? x.btn('actfor', `Play for ${x.who(id)}`, 'soft') : ''}`;
    if (!x.boss) return '';
    if (st.ph === 'pyramid') return st.pyr.length < PYRAMID ? x.btn('flip', `Turn a card, worth ${x.sips(rowOf(st.pyr.length))}`) : x.btn('board', 'Who rides the bus?');
    return x.btn('next', 'Next round');
  },
  hud(x) { const st = x.st, id = turn(x.s); return [st.ph === 'guess' ? ASK[st.q] : st.ph === 'pyramid' ? 'The pyramid' : x.who(st.rider), st.ph === 'guess' ? (id === x.me ? 'Your turn' : `${x.who(id)}'s turn`) : st.ph === 'pyramid' ? `Card ${Math.min(PYRAMID, st.pyr.length)} of ${PYRAMID}` : `Try ${st.tries}`]; },
  note(x, id) { const st = x.st, h = st.hands[id]; return { turn: turn(x.s) === id, text: !h ? 'waiting for the next round' : st.rider === id ? 'on the bus' : '', html: h && ['guess', 'pyramid'].includes(st.ph) ? `<span class="show">${h.map(c => face(c, 'sm')).join('')}</span>` : '' }; },
  line: (x, [k, id, n, c]) => ({ start: () => 'New round', right: () => `${x.who(id)} is right and gives out ${x.sips(n)} (${cardName(c)})`, wrong: () => `${x.who(id)} is wrong and drinks ${x.sips(n)} (${cardName(c)})`, gives: () => `${x.who(id)} gives out ${x.sips(n)} (${cardName(c)})`, rider: () => `${x.who(id)} rides the bus`, bus: () => `${x.who(id)} is wrong and drinks ${x.sips(n)} (${cardName(c)})`, off: () => `${x.who(id)} got off the bus after ${n} ${n === 1 ? 'try' : 'tries'}`, mercy: () => `${x.who(id)} may get off the bus` })[k]?.(),
  why,
  hear(x, a, b) {
    if (!b) return; if (a && a.ph !== b.ph) hold = Date.now() + (b.ph === 'over' ? 900 : 350); else if (b.pyr?.length === PYRAMID) hold = Date.now() + 350;
    if (!a || a.order !== b.order && a.ph === 'over') x.sound('deal'); else x.sound(b.last?.ok === 0 && b.last.id === x.me ? 'lose' : 'card');
    if (b.ph === 'over' && a?.ph === 'bus') x.sound('win'); else if (turn(x.s) === x.me && (a?.order?.[a.i] !== x.me || a.ph !== b.ph) && b.ph !== 'over') setTimeout(() => x.sound('turn'), 200);
  },
  act: {
    guess(x, g) { if (Date.now() < hold) return; x.closeSheet(); x.push(x.G.guess(x.s, g)); }, flip: x => x.push(x.G.flip(x.s)), board(x) { if (Date.now() >= hold) x.push(x.G.board(x.s)); }, next(x) { if (Date.now() >= hold) x.push(x.G.start(x.s)); },
    skip(x) { x.closeSheet(); x.push(x.G.skip(x.s)); }, mercy(x) { x.closeSheet(); x.push(x.G.mercy(x.s)); },
    actfor(x) { const id = turn(x.s), at = moment(x); if (id) x.sheet(`Play for ${x.who(id)}`, `<div data-stale></div><p>${ASK[asked(x.st)]}</p><div class="cards">${before(x.st, id).map(c => face(c)).join('')}</div>${buttons(x, asked(x.st))}${x.st.ph === 'guess' ? x.btn('skip', 'Skip this card', 'soft') : x.btn('mercy', 'Let them off the bus', 'soft')}`, () => { if (moment(x) !== at) x.closeSheet(); }); }, // they played after all
  },
  three: {
    people: true, room: () => ({ game: 'bus', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, id = turn(x.s), l = st.last, bus = ['bus', 'over'].includes(st.ph);
      return { me: x.me, hand: `${x.t.g}.${st.order.join('')}${bus}`, live: true, pot: 0, board: st.ph === 'pyramid' ? st.pyr.slice(-5) : bus ? (st.row.length ? st.row : st.bad || []) : [],
        won: st.ph === 'over' ? { key: 'over' + st.tries + x.t.g, by: { [st.rider]: 1 }, plain: 1 } : null,
        seats: x.C.seats(x.s).map(p => ({ id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: x.sips(x.t.score[p.id] || 0), bet: 0, away: !st.hands[p.id], turn: id === p.id, cool: false, sweat: bus && p.id === st.rider && st.ph === 'bus',
          state: l?.gives ? (l.gives[p.id] ? `<span class="up">gives out ${l.gives[p.id]}</span>` : '') : l?.id === p.id ? (l.ok ? (bus ? '' : `<span class="up">gives out ${l.n}</span>`) : `drinks ${l.n}`) : '', cards: bus ? null : st.hands[p.id] || null })) };
    },
  },
};
