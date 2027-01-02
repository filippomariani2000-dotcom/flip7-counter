// The screens of Bestia, inside the shell of the party games.
import { it, paint, SIGNS, hand, rows, playFor, away, gone, stacks, heapTag, scores } from '../table/view.js';
import { turn, handOf, legal, price } from './game.js';
import { open } from '../table/common.js';
const SUITS = ['[cups]', '[coins]', '[swords]', '[clubs]'];
const signed = n => (n < 0 ? '−' + -n : n ? '+' + n : '0'), minus = n => String(n).replace('-', '−');
const chips = n => `${n} ${n === 1 ? 'chip' : 'chips'}`, tricks = n => `${n} ${n === 1 ? 'trick' : 'tricks'}`;
const speaking = st => st.ph === 'knock' || st.ph === 'buy';
const changed = n => (n === 1 ? 'changes 1 card' : `changes ${n} cards`);
/** The cards marked to be changed, for one hand only. */
let marked = { key: '', on: [] };
const marks = x => { const key = `${x.t.g}.${x.st.r}.${x.s.code}`; if (marked.key !== key || x.st.ph !== 'knock') marked = { key, on: [] }; return marked.on; };
const dealt = x => !!x.st.hands[x.me];
const table = st => (st.trick.length ? st.trick : st.last?.t || []);
const done = st => !st.trick.length && st.last;
/** The piles of won tricks, face down. */
const piles = x => x.st.in.map(id => { const n = x.st.took[id] || 0, me = id === x.me; return { at: id, who: x.who(id), me, turn: turn(x.s) === id, n: n * x.st.in.length, text: tricks(n) }; });
/** What is left in the middle. */
const inPot = st => (st.ph === 'over' ? st.res.carry : st.pot - Object.values(st.took).reduce((n, k) => n + k, 0) * Math.floor(st.pot / 3));
const info = x => `Pot: ${chips(inPot(x.st))} · Briscola: ${SUITS[x.st.br]}`;
function prompt(x) {
  const st = x.st, id = turn(x.s);
  if (st.ph === 'over') {
    const r = st.res;
    if (r.alone) return `${x.who(r.alone)} takes the pot`;
    if (!r.played) return 'Everybody passed';
    return r.bestia.length ? (r.bestia.length === 1 ? `${x.who(r.bestia[0])} goes bestia!` : `${r.bestia.length} players go bestia!`) : 'Nobody goes bestia';
  }
  if (id === x.me && st.ph === 'buy') return 'Your turn: buy 3 new cards?';
  if (id === x.me) return st.ph === 'knock' ? (st.forced ? 'Your turn: change or keep' : 'Your turn: knock or pass') : 'Your turn';
  return `${x.who(id)}'s turn`;
}
function middle(x) {
  const st = x.st, t = table(st), size = st.in.length > 12 ? 'sm' : st.in.length > 4 ? 'mid' : '';
  const top = `<figure class="top">${it(st.top, 'mid')}<figcaption>Briscola</figcaption></figure>`;
  const cards = speaking(st) ? '' : t.map(([id, c]) => `<figure class="${done(st) && st.last.w === id ? 'win' : ''}">${it(c, size)}<figcaption>${x.who(id)}</figcaption></figure>`).join('');
  const pot = `<figure class="pot"><b>${inPot(st)}</b><figcaption>Pot</figcaption></figure>`;
  return `<div class="trick hide3">${pot}${top}<div class="played">${cards}</div></div>${done(st) ? `<p class="where took">${st.last.w === x.me ? 'You take the trick' : `${x.who(st.last.w)} takes the trick`}</p>` : ''}`;
}
const net = (st, id) => (st.res.won[id] || 0) - (st.res.pays[id] || 0) - (st.stakes[id] || 0) - (st.paid?.[id] || 0);
function summary(x) {
  const st = x.st, r = st.res, got = open(x.s, st.got) || {};
  const cols = st.order.map(id => ({ id, who: x.who(id) })).sort((a, b) => net(st, b.id) - net(st, a.id));
  const lines = [
    ...(r.played ? [['Tricks taken', c => ({ n: st.out.includes(c.id) ? 'passed' : st.took[c.id] || 0, star: !!st.took[c.id], cards: got[c.id] || [] })]] : []),
    ['Stake paid', c => ({ n: signed(-(st.stakes[c.id] || 0)) })],
    ...(Object.keys(st.paid || {}).length ? [['Paid for new cards', c => ({ n: signed(-(st.paid[c.id] || 0)) })]] : []),
    ['Won from the pot', c => ({ n: signed(r.won[c.id] || 0) })],
    ...(r.bestia.length ? [['Paid as bestia', c => ({ n: signed(-(r.pays[c.id] || 0)), cards: r.bestia.includes(c.id) ? st.played[c.id] : [] })]] : []),
    ['This hand', c => ({ n: signed(net(st, c.id)) }), 'all'],
    ['Chips so far', c => ({ n: minus(x.t.score[c.id] || 0) }), 'all'],
  ];
  return `<p class="big">${r.carry ? `${chips(r.carry)} stay in the pot` : 'The pot is empty'}</p>${scores(cols, lines)}`;
}
const WHY = { ace: 'Lead the ace of briscola.', trump: 'Lead a briscola.', follow: 'Follow the suit.', ruff: 'Play a briscola.', over: 'You must beat the card.' };
const view = {
  title: 'Bestia', emblem: '🐗', unit: 'chips', begin: 'Deal', about: 'Three cards, a briscola and a pot: knock only if you can take a trick.',
  how: ['The first card of the pack is turned up: its suit is briscola. Everyone gets three cards and the dealer puts the stake in the pot.',
    'In turn, knock or pass. Who knocks may change up to 2 cards, paying a third of the stake for each.',
    'Then who passed may buy three new cards for the whole stake and play too.',
    'Who bought last leads the first trick, or else who knocked first. Then whoever takes a trick leads.',
    'Answer the suit of the first card, or else play a briscola, or else anything. Who leads with the ace of briscola in hand must play it.',
    'From high to low: ace, three, king, knight, jack, 7, 6, 5, 4, 2. Each trick wins a third of the pot.',
    'Play and take nothing and you are bestia: you pay as much as the pot, and it goes into the next hand. The leader ends the game from the menu.'],
  once: ['play', 'knock', 'pass', 'buy', 'nobuy'],
  head(x) {
    const st = x.st;
    return `<p class="where">${info(x)}</p><h1>${prompt(x)}</h1>${st.forced && st.ph === 'knock' ? '<p class="role">Everybody must play this hand</p>' : ''}${st.ph === 'over' ? '' : middle(x)}`;
  },
  body(x) {
    const st = x.st;
    if (st.ph === 'over') return summary(x);
    const three = !x.flat && table(st).length ? `<p class="order">On the table: ${table(st).map(p => x.who(p[0])).join(', ')}</p>` : '';
    return `${three}${st.ph === 'play' ? `<div class="hide3">${stacks(piles(x))}</div>` : ''}${dealt(x) ? (st.out.includes(x.me) ? '<p>You passed this hand.</p>' : '') : '<p>You join from the next round.</p>'}`;
  },
  bar(x) {
    const st = x.st, id = turn(x.s);
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`;
    const cards = dealt(x) ? handOf(x.s, x.me) : [], me = id === x.me;
    if (st.ph === 'play') {
      const may = me ? legal(st, cards, x.t.opts) : null;
      const own = cards.length ? `<div class="hide3">${hand(cards, 'play', { off: may ? i => !may.ok.includes(i) : undefined, cls: me ? '' : 'wait' })}</div>` : '';
      return `${own}${me ? (may.ok.length < cards.length ? `<p>${WHY[may.rule]}</p>` : x.flat ? '' : '<p>Tap a card to play it</p>') : playFor(x, id)}`;
    }
    if (st.ph === 'buy') {
      if (!me) return `${cards.length ? `<div class="hide3">${hand(cards, 'mark', { off: () => true, cls: 'wait' })}</div>` : ''}${playFor(x, id)}`;
      const cost = 3 * price(x.t.opts);
      return `<div class="two">${x.btn('nobuy', 'Stay out', 'soft')}${x.btn('buy', cost ? `Buy 3 cards: ${chips(cost)}` : 'Take 3 cards')}</div>`;
    }
    const on = me ? marks(x) : [];
    const own = cards.length ? `<div>${hand(cards, 'mark', { on, off: () => !me || !x.t.opts.change, cls: me ? '' : 'wait' })}</div>` : '';
    if (!me) return `${own}${playFor(x, id)}`;
    const most = x.t.opts.change, each = price(x.t.opts);
    const ask = most ? `<p class="note">${most === 1 ? 'Tap a card to change it' : `Tap up to ${most} cards to change them`}${each ? ` · ${chips(each)} each` : ''}</p>` : '';
    const label = on.length ? (on.length === 1 ? 'Change 1 card and play' : `Change ${on.length} cards and play`) : st.forced ? 'Keep these cards' : 'Knock';
    return `${own}${ask}<div class="two">${st.forced ? '' : x.btn('pass', 'Pass', 'soft')}${x.btn('knock', label)}</div>`;
  },
  hud(x) { return [prompt(x), info(x)]; },
  note(x, id) {
    const st = x.st; if (!st.hands[id]) return { text: 'waiting for the next round' };
    const said = st.out.includes(id) ? 'passed' : speaking(st) ? (st.in.includes(id) ? (st.bought?.[id] ? 'bought 3 cards' : st.swapped[id] ? changed(st.swapped[id]) : 'knocked') : '') : tricks(st.took[id] || 0);
    return { turn: turn(x.s) === id, out: st.out.includes(id), text: [said, x.st.res?.bestia.includes(id) && 'bestia', id === st.dealer && 'deals'].filter(Boolean).join(' · ') };
  },
  // The scores are chips won or lost.
  board(x, ranked) {
    const all = x.C.seats(x.s), v = id => x.t.score[id] || 0, ps = ranked ? [...all].sort((a, b) => v(b.id) - v(a.id)) : all, lead = x.C.leader(x.s);
    return `<h2>Chips won</h2><ul class="list">${ps.map(p => {
      const n = (x.st && this.note(x, p.id)) || {};
      return `<li data-id="${p.id}" class="pl ${p.id === x.me ? 'me' : ''} ${n.turn ? 'turn' : ''} ${n.out ? 'out' : ''}">${ranked ? `<span class="rank">${1 + ps.findIndex(o => v(o.id) === v(p.id))}</span>` : ''}<span class="n">${x.esc(p.name)}${p.id === x.me ? ' (you)' : ''}<small>${[n.text, p.id === lead && 'leader'].filter(Boolean).join(' · ')}</small></span><span class="f">${minus(v(p.id))}</span></li>`;
    }).join('')}</ul>`;
  },
  final(x) {
    const v = id => x.t.score[id] || 0, list = Object.values(x.s.players).filter(p => !p.left || v(p.id)).sort((a, b) => v(b.id) - v(a.id));
    const most = v(list[0]?.id), top = most > 0 ? list.filter(p => v(p.id) === most) : [], names = top.map(p => x.esc(p.name)).join(' and '), left = x.st ? inPot(x.st) : 0;
    const row = p => `<tr class="${top.includes(p) ? 'win' : ''}"><td>${1 + list.findIndex(o => v(o.id) === v(p.id))}</td><td>${x.esc(p.name)}${p.left ? ' (left)' : ''}</td><td>${signed(v(p.id))}</td></tr>`;
    return {
      won: top.length ? `${names} ${top.length > 1 ? 'win' : 'wins'}` : 'Nobody scored',
      table: `<table><thead><tr><th></th><th>Player</th><th>Chips</th></tr></thead><tbody>${list.map(row).join('')}</tbody></table>${left ? `<p class="note">${chips(left)} left in the pot</p>` : ''}`,
      share: list.map((p, i) => `${i + 1}. ${p.name} ${signed(v(p.id))}`),
    };
  },
  why(x, e) {
    const [k, a, b, c, d, f, g] = e;
    if (k === 'knock' && c) return { why: 'Each changed card costs a third of the stake.' };
    if (k === 'buy') return { why: b ? 'Three new cards cost the whole stake.' : 'Who passed may take three new cards.' };
    if (k === 'start') return g == null ? null : { cards: it(g, 'sm'), why: [`Briscola: ${SUITS[Math.floor(g / 10)]}`, 'This card is put aside and is not played.', f ? `Everyone puts ${chips(d)} in the pot.` : `The dealer puts ${chips(d)} in the pot.`] };
    if (k === 'trick' && c) {
      const best = c.find(p => p[0] === a)[1];
      return { cards: c.map(([id, v]) => `<span style="display:inline-flex;flex-direction:column;align-items:center"><small>${x.who(id)}</small>${it(v, 'sm')}</span>`).join(''),
        why: [`Briscola: ${SUITS[b]}`, Math.floor(best / 10) === b ? 'The highest briscola wins.' : 'No briscola: the highest card of the suit led wins.', 'A trick wins a third of the pot.'] };
    }
    if (k === 'bestia') return { cards: c && c.map(v => it(v, 'sm')).join(''), why: ['No trick with these cards.', 'A bestia pays into the next pot.'] };
    if (k === 'alone') return { why: 'Only one player knocked: no tricks are played.' };
    if (k === 'nobody') return { why: 'Nobody knocked: the pot waits for the next hand.' };
    if (k === 'forced') return { why: 'Nobody went bestia in the last hand.' };
  },
  line: (x, [k, a, b, c, d]) => ({
    buy: () => (b ? `${x.who(a)} buys 3 cards: ${signed(-b)}` : `${x.who(a)} takes 3 cards`), nobuy: () => `${x.who(a)} stays out`,
    start: () => `Round ${a}, ${x.who(b)} deals: pot ${chips(c)}`, forced: () => 'Everybody must play this hand', pass: () => `${x.who(a)} passes`,
    knock: () => (b ? `${x.who(a)} knocks and ${changed(b)}${c ? `: ${signed(-c)}` : ''}` : `${x.who(a)} knocks`), trick: () => `${x.who(a)} takes the trick: ${signed(d)}`,
    bestia: () => `<b>${x.who(a)}</b> goes bestia: ${signed(-b)}`, alone: () => `<b>${x.who(a)}</b> takes the pot: ${signed(b)}`, nobody: () => 'Everybody passed', end: () => (a ? `${chips(a)} stay in the pot` : 'The pot is empty'),
  })[k]?.(),
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.r !== b.r) x.sound('deal'); else if (b.trick.length !== a.trick.length || b.last?.w !== a.last?.w) x.sound('card');
    if (b.ph === 'over' && a?.ph !== 'over') { if (b.res.bestia.includes(x.me)) x.sound('lose'); else if (b.res.won[x.me]) x.sound('win'); }
    else if (turn(x.s) === x.me && (a?.turn !== x.me || a.ph !== b.ph || a.r !== b.r)) setTimeout(() => x.sound('turn'), 200);
  },
  tick: x => gone(x),
  act: {
    ...away,
    mark(x, i) {
      if (x.st.ph !== 'knock' || turn(x.s) !== x.me || !x.t.opts.change) return;
      const on = marks(x), at = on.indexOf(+i);
      if (at >= 0) on.splice(at, 1); else { if (on.length >= x.t.opts.change) on.shift(); on.push(+i); }
      x.draw();
    },
    knock(x) { if (x.st.ph === 'knock' && turn(x.s) === x.me) x.push(x.G.decide(x.s, [...marks(x)])); },
    pass(x) { if (x.st.ph === 'knock' && turn(x.s) === x.me) x.push(x.G.decide(x.s, null)); },
    buy(x) { if (x.st.ph === 'buy' && turn(x.s) === x.me) x.push(x.G.buy(x.s, true)); },
    nobuy(x) { if (x.st.ph === 'buy' && turn(x.s) === x.me) x.push(x.G.buy(x.s, false)); },
    play(x, i) {
      if (x.st.ph !== 'play') return; if (turn(x.s) !== x.me) return x.toast(`${x.whoText(turn(x.s))}'s turn`);
      if (!x.push(x.G.play(x.s, +i))) { const may = legal(x.st, handOf(x.s, x.me), x.t.opts); if (WHY[may.rule]) x.toast(WHY[may.rule]); }
    },
  },
  three: {
    people: true, room: () => ({ game: 'bestia', ratio: 1.6, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, t = speaking(st) ? [] : table(st), all = x.C.seats(x.s), seat = [...st.order.map(id => all.find(p => p.id === id)).filter(Boolean), ...all.filter(p => !st.order.includes(p.id))];
      const best = Math.max(...all.map(p => x.t.score[p.id] || 0)), top = all.filter(p => (x.t.score[p.id] || 0) === best), per = t.length > 5 ? Math.ceil(t.length / 2) : 5;
      const heaps = piles(x).filter(p => p.n);
      const played = t.length ? rows(t.map(p => p[1]), per) : [[undefined]], w = done(st) && !speaking(st) ? t.findIndex(p => p[0] === st.last.w) : -1;
      return { me: x.me, hand: `${x.t.g}.${st.r}`, live: true, nopack: true, pot: inPot(st), potLabel: `Pot ${inPot(st)}`, heaps: 'rows', rows: [[st.top], ...played],
        lifted: w < 0 ? [] : [`${1 + Math.floor(w / per)}.${w % per}`],
        won: st.ph === 'over' && st.res.played ? { key: `${x.t.g}.${st.r}`, by: Object.fromEntries(Object.keys(st.res.won).map(id => [id, 1])), plain: 1 } : null,
        seats: seat.map(p => { const h = st.hands[p.id] ? handOf(x.s, p.id) : null; return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: minus(x.t.score[p.id] || 0), bet: 0, away: !h, turn: turn(x.s) === p.id, cool: top.length === 1 && top[0].id === p.id && best > 0, sweat: !!st.res?.bestia.includes(p.id),
          state: !h ? '' : st.out.includes(p.id) ? 'passed' : !speaking(st) ? tricks(st.took[p.id] || 0) : st.in.includes(p.id) ? 'knocked' : '',
          heap: heaps.filter(q => q.at === p.id).map(q => ({ n: q.n, c: null, html: heapTag(q) }))[0], cards: h && st.ph !== 'over' && h.length ? (p.id === x.me ? h : h.map(() => null)) : null }; }) };
    },
    tap(x, hit) { if (hit?.hand == null || turn(x.s) !== x.me) return; const a = x.st.ph === 'play' ? 'play' : x.st.ph === 'knock' ? 'mark' : null; if (a) view.act[a](x, hit.hand); },
  },
};
export default view;
