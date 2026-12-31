// The screens of briscola, inside the shell of the party games.
import { FILES, it, paint, SIGNS, hand, rows, playFor, away, gone, stacks, heapTag, scores, fan } from '../table/view.js';
import { turn, handOf, sides, ORDER, points } from './game.js';
import { open } from '../table/common.js';
const SUITS = ['[cups]', '[coins]', '[swords]', '[clubs]'], RANKS = ['Ace', '3', 'King', 'Knight', 'Jack', '7', '6', '5', '4', '2'];
const signed = n => (n < 0 ? '−' + -n : '+' + n), total = x => String(x).replace('-', '−');
const names = (x, ids) => (ids.length < 2 ? ids.map(x.who).join('') : `${ids.slice(0, -1).map(x.who).join(', ')} and ${x.who(ids.at(-1))}`);
const tricks = n => `${n} ${n === 1 ? 'trick' : 'tricks'}`;
const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
/** The piles of won tricks, face down: one for each player, or for each team. `at` is who has it before them on the 3D table. */
const piles = x => {
  const st = x.st, all = st.call ? st.order.map(id => [id]) : sides(st);
  return all.map((ids, k) => {
    const took = ids.reduce((n, id) => n + (st.took[id] || 0), 0), me = ids.includes(x.me);
    return { at: me ? x.me : ids[0], who: ids.length > 2 ? `Team ${k + 1}` : ids.map(x.who).join(' + '), me, team: ids.length > 1, turn: ids.includes(turn(x.s)), n: took * st.order.length, text: `${nCards(took * st.order.length)} · ${tricks(took)}` };
  });
};
const mine = x => !!x.st.hands[x.me];
const mate = x => open(x.s, x.st.mate);
/** What the last or current trick looks like: the finished one stays until somebody plays again. */
const table = st => (st.trick.length ? st.trick : st.last?.t || []);
const done = st => !st.trick.length && st.last;
const named = c => `${RANKS[ORDER.indexOf(c % 10)]} ${SUITS[Math.floor(c / 10)]}`;
// Names stay apart from the words around them, so each can be put into Italian by itself.
const caller = x => `<b>${x.who(x.st.caller)}</b> called <b>${named(x.st.called)}</b>`;
const bidText = st => (st.bid.pos < 0 ? 'Nobody has called yet' : st.bid.need > 61 ? `${st.bid.need} points needed` : `Called: ${RANKS[st.bid.pos]}`);
function prompt(x) {
  const st = x.st, id = turn(x.s);
  if (st.ph === 'over') {
    const r = st.res; if (r.passed) return 'Everybody passed';
    if (st.win) return `${names(x, st.win)} ${st.win.length > 1 ? 'win' : 'wins'} the game!`;
    if (st.call) return r.made ? "The caller's side wins" : "The caller's side loses";
    return r.won.length ? `${names(x, r.won)} ${r.won.length > 1 ? 'win' : 'wins'} the round` : 'A tie, nobody scores';
  }
  if (id === x.me) return st.ph === 'bid' ? 'Your turn: call or pass' : st.ph === 'suit' ? 'Choose the suit' : 'Your turn';
  return st.ph === 'suit' ? `${x.who(id)} chooses the suit` : `${x.who(id)}'s turn`;
}
function info(x) { // one line about the briscola
  const st = x.st;
  if (st.ph === 'bid' || st.ph === 'suit') return bidText(st);
  if (st.br < 0) return `Round ${st.r}`;
  return [`Briscola: ${SUITS[st.br]}`, st.call ? `${st.bid.need} points needed` : st.n ? `${st.n} cards left` : 'No cards left'].join(' · ');
}
function partner(x) { // who plays with whom in a call game
  const st = x.st; if (!st.call || !st.caller || st.ph === 'suit' || st.ph === 'bid') return '';
  const c = `<p class="where">${caller(x)}</p>`;
  if (st.ph === 'over') return '';
  if (st.shown) return c + `<p class="role">${st.shown === st.caller ? `${x.who(st.caller)} plays alone` : st.shown === x.me ? 'You are the partner' : `Partner: <b>${x.who(st.shown)}</b>`}</p>`;
  return c + (mate(x) === x.me ? `<p class="role">${st.caller === x.me ? 'You hold that card: you play alone' : 'You are the partner'}</p>` : '');
}
function trick(x) {
  const st = x.st, t = table(st), n = st.order.length, size = n > 12 ? 'sm' : n > 4 ? 'mid' : '';
  const top = st.top != null && st.n ? `<figure class="top">${it(st.top, 'mid')}<figcaption>Briscola</figcaption></figure>` : '';
  const cards = t.map(([id, c]) => `<figure class="${done(st) && st.last.w === id ? 'win' : ''}">${it(c, size)}<figcaption>${x.who(id)}</figcaption></figure>`).join('');
  return `<div class="trick hide3">${top}<div class="played">${cards}</div></div>${done(st) ? `<p class="where took">${st.last.w === x.me ? 'You take the trick' : `${x.who(st.last.w)} takes the trick`}</p>` : ''}`;
}
function summary(x) {
  const st = x.st, r = st.res; if (r.passed) return '<p class="big">No cards were played.</p>';
  const cols = r.s.map(([ids, p], k) => ({ who: names(x, ids), p, won: ids.some(id => r.won.includes(id)), cards: r.c?.[k] || [], d: ids.map(id => r.d[id] || 0).every(d => !d) ? '0' : [...new Set(ids.map(id => signed(r.d[id] || 0)))].join(' / ') })).sort((a, b) => b.p - a.p);
  const worth = (label, k) => [label, c => { const l = c.cards.filter(v => v % 10 === ORDER[k]); return { n: l.reduce((n, v) => n + points(v), 0), cards: l }; }];
  const cards = r.c ? [worth('Aces, 11 points each', 0), worth('Threes, 10 points each', 1), worth('Kings, 4 points each', 2), worth('Knights, 3 points each', 3), worth('Jacks, 2 points each', 4), ['Other cards, no points', c => ({ n: 0, cards: c.cards.filter(v => !points(v)) })]] : [];
  return `${st.call ? `<p>${caller(x)}</p><p>${st.shown === st.caller ? `${x.who(st.caller)} played alone` : `Partner: <b>${x.who(st.shown)}</b>`} · ${st.bid.need} points needed</p>` : ''}${scores(cols, [['Card points', c => ({ n: c.p, star: c.won }), 'all'], ...cards, ['Score', c => ({ n: c.d }), 'all']])}`;
}
function bids(x) {
  const b = x.st.bid;
  if (b.pos === ORDER.length - 1) return `<div class="two">${b.need < 120 ? x.btn('bid', `+1: ${b.need + 1} points`, '', `n${b.need + 1}`) : ''}${b.need < 116 ? x.btn('bid', `+5: ${b.need + 5} points`, '', `n${b.need + 5}`) : ''}</div>${x.btn('bid', 'Pass', 'soft', 'pass')}`;
  return `<div class="ranks">${RANKS.map((r, k) => (k > b.pos ? x.btn('bid', r, 'soft', `r${k}`) : '')).join('')}</div>${x.btn('bid', 'Pass', 'dark', 'pass')}`;
}
const suits = x => `<div class="ranks four">${SUITS.map((n, k) => x.btn('suit', n, '', k)).join('')}</div>`;
/* ---------- the record: the cards behind a move and why it counts ---------- */
const column = (who, c) => `<span style="display:inline-flex;flex-direction:column;align-items:center"><small>${who}</small>${it(c, 'sm')}</span>`;
const sideRows = (x, list) => list.map(([ids, n, cards]) => `<span class="ev" style="flex-basis:100%"><b>${names(x, ids)}</b>${fan(cards)}<i>= ${n}</i></span>`).join('');
function why(x, e) {
  const [k, a, b, c, d, f] = e;
  if (k === 'passed') return { why: 'Nobody wants to call: no cards are played.' };
  if (k === 'trick' && c) {
    const best = c.find(p => p[0] === a)[1], worth = c.map(p => points(p[1])).filter(Boolean), sum = worth.reduce((n, v) => n + v, 0);
    return { cards: c.map(([id, v]) => column(x.who(id), v)).join(''), why: [`Briscola: ${SUITS[b]}`,
      Math.floor(best / 10) === b ? 'The highest briscola wins.' : 'No briscola: the highest card of the suit led wins.',
      !sum ? 'No points in this trick.' : worth.length > 1 ? `Points taken: ${worth.join(' + ')} = ${sum}.` : `Points taken: ${sum}.`] };
  }
  if (k === 'call' && b != null) return { cards: it(b, 'sm'), why: [`Briscola: ${SUITS[Math.floor(b / 10)]}`, 'Whoever holds this card is the secret partner.'] };
  if ((k === 'won' || k === 'tie') && c) return { cards: sideRows(x, c), why: [...c.map(([ids, n]) => `${names(x, ids)}: ${n} points.`),
    k === 'won' ? 'The most points win the round.' : 'The best sides are equal: nobody scores.'] };
  if (k === 'made' || k === 'failed') {
    const alone = a === b, score = k === 'made' ? (alone ? 'Call made alone: +4 for the caller, −1 for each of the others.' : 'Call made: +2 for the caller, +1 for the partner, −1 for each of the others.')
      : alone ? 'Call failed alone: −4 for the caller, +1 for each of the others.' : 'Call failed: −2 for the caller, −1 for the partner, +1 for each of the others.';
    return { cards: f && sideRows(x, f), why: [...(f || []).map(([ids, n], i) => (i ? `${names(x, ids)}: ${n} points.` : `${names(x, ids)}: ${n} points, at least ${d} needed.`)), score] };
  }
}
export default {
  title: 'Briscola', emblem: '🃏', unit: 'points', begin: 'Deal', about: 'Trumps and tricks, alone, in pairs or with a secret partner.',
  how: ['Everyone has three cards and one more is turned up: its suit is briscola.', 'Play any card. The highest briscola takes the trick, or without one the highest card of the suit led. Then everybody draws a card, the winner first.', 'From high to low: ace (11 points), three (10), king (4), knight (3), jack (2), then 7, 6, 5, 4, 2 (no points).', 'Most card points win the round: there are 120 in a pack. With 4, 6 or more even players two teams sit alternately.',
    'Five players, secret partner: eight cards each. Call lower and lower cards or pass; after the 2 you can raise the points needed. The last one left names the suit: whoever holds that card is the secret partner.', 'With a secret partner the rounds give points (the caller 2, the partner 1, the others lose 1, or the other way round) and the leader ends the game from the menu.'],
  files: [...FILES, '../briscola/style.css'],
  once: ['play', 'bid', 'suit', 'finish'],
  head(x) {
    const st = x.st;
    return `<p class="where">${info(x)}</p><h1>${prompt(x)}</h1>${partner(x)}${st.ph === 'over' || st.ph === 'bid' || st.ph === 'suit' ? '' : trick(x)}`;
  },
  body(x) {
    const st = x.st;
    if (st.ph === 'over') return summary(x);
    const three = !x.flat && st.ph === 'play' && table(st).length ? `<p class="order">On the table: ${table(st).map(p => x.who(p[0])).join(', ')}</p>` : '';
    return `${three}${st.ph === 'play' ? `<div class="hide3">${stacks(piles(x))}</div>` : ''}${mine(x) ? '' : '<p>You join from the next round.</p>'}`;
  },
  bar(x) {
    const st = x.st, id = turn(x.s);
    if (st.ph === 'over') return st.win ? (x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`) : x.boss ? x.btn('begin', st.res.passed ? 'Deal again' : 'Next round') : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`;
    const cards = mine(x) ? handOf(x.s, x.me) : [], me = id === x.me;
    const own = cards.length ? `<div class="hide3">${hand(cards, 'play', { cls: st.ph === 'play' ? `${cards.length > 3 ? 'grid' : ''} ${me ? '' : 'wait'}` : 'line' })}</div>` : '';
    return `${own}${me ? (st.ph === 'bid' ? bids(x) : st.ph === 'suit' ? `<p>${RANKS[st.bid.pos]}: which suit?</p>${suits(x)}` : x.flat ? '' : '<p>Tap a card to play it</p>') : playFor(x, id)}`;
  },
  hud(x) { return [prompt(x), info(x)]; },
  note(x, id) {
    const st = x.st; if (!st.hands[id]) return { text: 'waiting for the next round' };
    const team = st.tm && mine(x) && id !== x.me && (sides(st).find(s => s.includes(x.me)).includes(id) ? 'your partner' : 'other team');
    const role = st.call && st.caller === id && st.ph !== 'bid' ? 'caller' : st.call && st.shown === id ? 'partner' : st.ph === 'bid' && st.bid.out.includes(id) ? 'passed' : '';
    return { turn: turn(x.s) === id, text: [st.ph === 'bid' || st.ph === 'suit' ? '' : tricks(st.took[id] || 0), role, team, id === st.dealer && 'deals'].filter(Boolean).join(' · ') };
  },
  why,
  line: (x, [k, a, b, c, d]) => ({
    start: () => `Round ${a}, ${x.who(b)} deals`, trick: () => `${x.who(a)} takes the trick`, pass: () => `${x.who(a)} passes`, bid: () => (c > 61 ? `${x.who(a)} calls ${c} points` : `${x.who(a)} calls: ${RANKS[b]}`), passed: () => 'Everybody passed',
    call: () => `<b>${x.who(a)}</b> called a card`, made: () => `<b>${x.who(a)}</b> · call made · ${c} points`, failed: () => `<b>${x.who(a)}</b> · call failed · ${c} points`, won: () => `${names(x, a)} ${a.length > 1 ? 'win' : 'wins'} the round with ${b} points`, tie: () => `A tie at ${b} points, nobody scores`,
  })[k]?.(),
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.r !== b.r) x.sound('deal'); else if (b.trick.length !== a.trick.length || b.last?.w !== a.last?.w) x.sound('card');
    if (b.ph === 'over' && a?.ph !== 'over') { if (!b.res.passed) x.sound(b.res.won.includes(x.me) ? 'win' : 'lose'); }
    else if (turn(x.s) === x.me && (a?.turn !== x.me || a.ph !== b.ph || a.r !== b.r)) setTimeout(() => x.sound('turn'), 200);
  },
  tick: x => gone(x),
  act: {
    ...away,
    play(x, i) { if (x.st.ph === 'play' && turn(x.s) === x.me) x.push(x.G.play(x.s, +i)); else if (x.st.ph === 'play') x.toast(`${x.whoText(turn(x.s))}'s turn`); },
    bid(x, v) { x.push(x.G.bid(x.s, v)); },
    suit(x, k) { x.push(x.G.call(x.s, +k)); },
    finish: x => x.push(x.C.end(x.s)),
  },
  three: {
    people: true, room: () => ({ game: 'briscola', ratio: 1.6, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, t = table(st), all = x.C.seats(x.s), seat = [...st.order.map(id => all.find(p => p.id === id)).filter(Boolean), ...all.filter(p => !st.order.includes(p.id))];
      const best = Math.max(...all.map(p => x.t.score[p.id] || 0)), top = all.filter(p => (x.t.score[p.id] || 0) === best), per = t.length > 5 ? Math.ceil(t.length / 2) : 5;
      const heaps = st.ph === 'play' || st.ph === 'over' ? piles(x).filter(p => p.n) : [];
      const played = t.length ? rows(t.map(p => p[1]), per) : [[undefined]], w = done(st) && st.ph !== 'bid' ? t.findIndex(p => p[0] === st.last.w) : -1;
      return { me: x.me, hand: `${x.t.g}.${st.r}`, live: true, nopack: true, pot: 0, heaps: 'rows', rows: st.ph === 'bid' || st.ph === 'suit' ? [] : [[st.top != null && st.n ? st.top : undefined], ...played],
        lifted: w < 0 ? [] : [`${1 + Math.floor(w / per)}.${w % per}`],
        won: st.ph === 'over' && !st.res.passed ? { key: `${x.t.g}.${st.r}`, by: Object.fromEntries(st.res.won.map(id => [id, 1])), plain: 1 } : null,
        seats: seat.map(p => { const h = st.hands[p.id] ? handOf(x.s, p.id) : null; return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: total(x.t.score[p.id] || 0), bet: 0, away: !h, turn: turn(x.s) === p.id, cool: top.length === 1 && top[0].id === p.id && best > 0, sweat: false,
          state: h && st.ph === 'play' && st.took[p.id] ? tricks(st.took[p.id]) : '', heap: heaps.filter(q => q.at === p.id).map(q => ({ n: q.n, c: null, html: heapTag(q) }))[0], cards: h && st.ph !== 'over' ? (p.id === x.me ? h : h.map(() => null)) : null }; }) };
    },
    tap(x, hit) { if (hit?.hand != null && x.st.ph === 'play' && turn(x.s) === x.me) x.push(x.G.play(x.s, hit.hand)); },
  },
};
