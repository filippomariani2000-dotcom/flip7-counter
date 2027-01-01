// The screens tressette and maraffone share: the trick, the briscola, signals, declarations, the hand's end.
import { it, paint, SIGNS, hand, rows, playFor, away, gone, stacks, heapTag, scores, fan } from './view.js';
import { canClaim, turn, handOf, sides, fits, honest, signals, SIGNALS, thirds, total } from './tricks.js';

const SUITS = ['[cups]', '[coins]', '[swords]', '[clubs]'], suitOf = c => Math.floor(c / 10);
const SIG = { busso: 'Busso', striscio: 'Striscio', volo: 'Volo' };
const WHY_NOT = { volo: 'Volo: only when you have no more cards of this suit', striscio: 'Striscio: only with a low card of this suit left (king or lower)' };
/** Thirds of a point as points: 7 → 2 ⅓. */
const frac = n => [Math.floor(n / 3) || (n % 3 ? '' : 0), ['', '⅓', '⅔'][n % 3]].filter(v => v !== '').join(' ');
const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
const tricks = n => `${n} ${n === 1 ? 'trick' : 'tricks'}`;
const names = (x, ids) => (ids.length < 2 ? ids.map(x.who).join('') : `${ids.slice(0, -1).map(x.who).join(', ')} and ${x.who(ids.at(-1))}`);
const wins = (x, ids) => `${names(x, ids)} ${ids.length > 1 ? 'win' : 'wins'}`;

const BIG = { cappotto: 'Cappotto', stramazzo: 'Stramazzo', cappottone: 'Cappottone', stramazzone: 'Stramazzone' };
const GOT = { cappotto: 'every trick.', stramazzo: 'all the points; the others less than one.', cappottone: 'every trick, without the partners.', stramazzone: 'all the points without the partners; the others less than one.' };
let chosen = null; // the signal picked before tapping a card; it counts for this turn and this hand only
const key = x => `${x.t.g}.${x.st.r}.${x.st.turn}.${x.st.hands[x.me]}`;
const canSignal = x => !!x.t.opts.signals && signals(x.st) && turn(x.s) === x.me;
const sigNow = x => (chosen?.key === key(x) && canSignal(x) ? chosen.v : null);

/* ---------- declarations ---------- */
/** What a declaration [id, kind, k, points, cards] is called. */
function called(x, [, kind, k, , cards]) {
  if (kind === 'nap') return `Napoletana ${SUITS[k]}`;
  if (kind === 'mar') return 'Maraffa';
  const n = cards.length, what = `${['', '', '', 'three', 'four'][n] || n} ${['aces', '2s', '3s'][k]}`;
  // With one pack, three of a kind say which suit is missing.
  return n === 3 && x.st.order.length <= 5 ? `${what}, without ${SUITS[[0, 1, 2, 3].find(s => !cards.includes(s * 10 + k))]}` : what;
}
const decls = x => (x.st.decl.length ? `<ul class="decls">${x.st.decl.map(d => `<li><span><b>${x.who(d[0])}</b> <span>${called(x, d)}</span> <i>+${d[3]}</i></span>${fan(d[4])}</li>`).join('')}</ul>` : '');

/* ---------- the table ---------- */
/** What the last or current trick looks like: the finished one stays until somebody plays again. */
const table = st => (st.trick.length ? st.trick : st.last?.t || []);
const done = st => !st.trick.length && st.last;
const sigOf = st => (table(st).length ? (st.trick.length ? st.sig : st.last.sig) : null);
const drawn = x => (x.st.drew ? `<div class="drew"><small>Drawn</small><div>${x.st.drew.map(([id, c]) => `<figure>${it(c, 'mid')}<figcaption>${x.who(id)}</figcaption></figure>`).join('')}</div></div>` : '');
function trick(x) {
  const st = x.st, t = table(st), n = st.order.length, size = n > 12 ? 'sm' : n > 4 ? 'mid' : '', sig = sigOf(st);
  const cards = t.map(([id, c], i) => `<figure class="${done(st) && st.last.w === id ? 'win' : ''}">${it(c, size)}<figcaption>${x.who(id)}</figcaption>${!i && sig ? `<b class="sig">${SIG[sig]}</b>` : ''}</figure>`).join('');
  return `<div class="trick hide3"><div class="played">${cards}</div>${drawn(x)}</div>${done(st) && st.ph === 'play' ? `<p class="where took">${st.last.w === x.me ? 'You take the trick' : `${x.who(st.last.w)} takes the trick`}</p>` : ''}`;
}
/** The piles of won tricks, face down: one for each player, or for each team. `at` is who has it before them on the 3D table. */
const piles = x => sides(x.st).map((ids, k) => {
  const took = ids.reduce((n, id) => n + (x.st.took[id] || 0), 0), n = took * x.st.order.length, me = ids.includes(x.me);
  return { at: me ? x.me : ids[0], who: ids.length > 2 ? `Team ${k + 1}` : ids.map(x.who).join(' + '), me, team: ids.length > 1, turn: ids.includes(turn(x.s)), n, text: `${nCards(n)} · ${tricks(took)}` };
});
const mine = x => !!x.st.hands[x.me];
function prompt(x) {
  const st = x.st, id = turn(x.s);
  if (st.ph === 'over') return st.win ? `${wins(x, st.win)} the game!` : st.res.won.length ? `${wins(x, st.res.won)} the hand` : 'A tie in this hand';
  if (st.ph === 'suit') return id === x.me ? 'Choose the briscola' : `${x.who(id)} chooses the briscola`;
  if (!st.trick.length) return id === x.me ? 'Your turn: you lead' : `${x.who(id)} leads`;
  return id === x.me ? 'Your turn' : `${x.who(id)}'s turn`;
}
const left = st => (st.n ? `${nCards(st.n)} left` : st.order.length === 2 ? 'No cards left' : '');
const info = x => [`Hand ${x.st.r}`, left(x.st)].filter(Boolean).join(' · ');
const trump = x => (x.st.br < 0 || x.st.ph === 'over' ? '' : `<p class="trump">Briscola: ${SUITS[x.st.br]}</p>`);

/* ---------- the end of a hand ---------- */
function summary(x) {
  const st = x.st, r = st.res;
  const cols = r.s.map(([ids, n, more, p], k) => ({ ids, who: names(x, ids), n, more, p, won: ids.some(id => r.won.includes(id)), cards: r.c[k] })).sort((a, b) => b.p - a.p);
  const worth = (label, is) => [label, c => { const l = c.cards.filter(v => is(v % 10)); return { n: frac(total(l)), cards: l }; }];
  const banner = st.win ? `<p class="winner">🏆 ${wins(x, st.win)} the game with ${x.t.score[st.win[0]] || 0} points</p>` : '';
  const who = r.claim && x.who(r.claim[0]), said = r.claim ? `<p class="winner cap">${who} called out ${r.claim[1] ? 'rightly' : 'wrongly'}: ${r.claim[2]} points, ${x.t.opts.goal} needed</p>` : '';
  const big = r.big && `<p class="winner cap">${BIG[r.big[0]]}! Worth ${r.big[1]} games</p><p class="note">${names(x, r.big[2])}: ${GOT[r.big[0]]}</p>`;
  const all = said || big ? said || big : r.all ? `<p class="winner cap">Cappotto! ${names(x, r.all)} ${r.all.length > 1 ? 'take' : 'takes'} every trick</p>` : '';
  return `${banner}${all}${scores(cols, [
    worth('Aces, 1 point each', v => v === 0), worth('Twos, ⅓ each', v => v === 1), worth('Threes, ⅓ each', v => v === 2), worth('Figures, ⅓ each', v => v > 6), ['Other cards, no points', c => ({ n: 0, cards: c.cards.filter(v => !thirds(v)) })],
    ...(r.last ? [['Last trick', c => ({ n: c.ids.includes(r.last) ? 1 : 0 })]] : []),
    ...(st.decl.length ? [['Declarations', c => ({ n: c.more, cards: st.decl.filter(d => c.ids.includes(d[0])).flatMap(d => d[4]) })]] : []),
    ['Points of this hand', c => ({ n: c.p, star: c.won }), 'all'], ['Total score', c => ({ n: x.t.score[c.ids[0]] || 0 }), 'all']])}<p class="note">Thirds of a point left over do not count. Goal: ${x.t.opts.goal}</p>`;
}

/* ---------- the record: the cards behind a move and why it counts ---------- */
const column = (who, c) => `<span style="display:inline-flex;flex-direction:column;align-items:center"><small>${who}</small>${it(c, 'sm')}</span>`;
const sideRows = (x, list, cards) => list.map(([ids, , , p], k) => `<span class="ev" style="flex-basis:100%"><b>${names(x, ids)}</b>${fan(cards[k])}<i>= ${p}</i></span>`).join('');
const DECL = { nap: 'Three, two and ace of one suit: 3 points.', set: 'Three or more aces, twos or threes: one point each.', mar: 'Ace, two and three of the briscola: 3 points.' };
function why(x, e) {
  const [k, a, b, c, d, f] = e; // 'end' has the big win in c
  if (k === 'start') return { why: x.st?.mar ? 'Whoever begins names the briscola.' : 'The player after the dealer begins.' };
  if (k === 'decl' && f) return { cards: f.map(v => it(v, 'sm')).join(''), why: DECL[b] };
  if (k === 'call' && b != null) return { cards: `<b class="suitbig">${SUITS[b]}</b>`, why: 'The briscola beats the other suits.' };
  if (k === 'trick' && c) {
    const best = c.find(p => p[0] === a)[1], sum = total(c.map(p => p[1]));
    return { cards: c.map(([id, v]) => column(x.who(id), v)).join(''), why: [b >= 0 && `Briscola: ${SUITS[b]}`, d && `${x.who(c[0][0])}: ${SIG[d]}`,
      suitOf(best) === b ? 'The highest briscola wins.' : 'The highest card of the suit led wins.', sum ? `Points in this trick: ${frac(sum)}` : 'No points in this trick.'] };
  }
  if (k === 'claim' && f) {
    const res = x.st?.res, now = res && JSON.stringify(res.s) === JSON.stringify(f);
    return { cards: now ? sideRows(x, f, res.c) : '', why: [`${c} points, ${d} needed.`, b ? 'The goal is reached: the game is won.' : 'The goal is not reached: the other side wins.'] };
  }
  if (k === 'end' && a) {
    const res = x.st?.res, now = res && JSON.stringify(res.s) === JSON.stringify(a);
    return { cards: now ? sideRows(x, a, res.c) : '', why: [...a.map(([ids, n, more]) => `${names(x, ids)}: ${frac(n)} from cards and last trick, ${more} declared.`), c && `${BIG[c[0]]}: ${names(x, c[2])}`, 'Thirds of a point left over do not count.'] };
  }
}

/** `cfg` brings what differs: game, title, emblem, about, how. */
export function view(cfg) {
  const play = (x, i) => {
    const st = x.st; if (st.ph !== 'play') return;
    const id = turn(x.s); if (id !== x.me) return x.toast(`${x.whoText(id)}'s turn`);
    const cards = handOf(x.s, x.me), sig = sigNow(x);
    if (!fits(st, cards, i)) return x.toast(`You must follow ${SUITS[suitOf(st.trick[0][1])]}`);
    if (sig && !honest(cards, i, sig)) return x.toast(WHY_NOT[sig]);
    chosen = null; x.push(x.G.play(x.s, i, sig));
  };
  return {
    title: cfg.title, emblem: cfg.emblem, about: cfg.about, how: cfg.how, unit: 'points', begin: 'Deal',
    once: ['play', 'suit', 'finish'],
    head(x) {
      const st = x.st;
      return `<p class="where">${info(x)}</p>${trump(x)}<h1>${prompt(x)}</h1>${st.ph === 'play' ? `${trick(x)}<div class="hide3">${decls(x)}</div>` : ''}`;
    },
    body(x) {
      const st = x.st;
      if (st.ph === 'over') return summary(x);
      let flat3 = '';
      if (!x.flat && st.ph === 'play') { // what the 3D table cannot say
        const t = table(st), sig = sigOf(st);
        flat3 = `${t.length ? `<p class="order"><span>On the table</span>: ${t.map(([id], i) => `<span>${x.who(id)}</span>${!i && sig ? ` <b class="sig">${SIG[sig]}</b>` : ''}`).join(', ')}</p>` : ''}${st.drew ? `<p class="order"><span>Drawn</span>: ${st.drew.map(([id, c]) => `<span>${x.who(id)}</span> ${'1234567FCR'[c % 10]}${SUITS[suitOf(c)]}`).join(', ')}</p>` : ''}${decls(x)}`;
      }
      return `${flat3}${st.ph === 'play' ? `<div class="hide3">${stacks(piles(x))}</div>` : ''}${mine(x) ? '' : '<p>You join from the next hand.</p>'}`;
    },
    bar(x) {
      const st = x.st, id = turn(x.s);
      if (st.ph === 'over') return st.win ? (x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`) : x.boss ? x.btn('begin', 'Next hand') : `<p>${x.who(x.C.leader(x.s))} deals the next hand.</p>`;
      const cards = mine(x) ? handOf(x.s, x.me) : [], me = id === x.me, n = cards.length;
      const led = me && st.ph === 'play' && st.trick.length ? suitOf(st.trick[0][1]) : -1, follow = cards.some(c => suitOf(c) === led);
      const own = n ? `<div class="hide3">${hand(cards, 'play', { draw: c => it(c, follow && suitOf(c) !== led ? 'no' : ''), cls: `${n > 10 ? 'seven' : n > 6 ? 'five' : ''} ${st.ph === 'suit' ? 'look' : me ? '' : 'wait'}` })}</div>` : '';
      const sig = sigNow(x), say = canSignal(x) ? `<div class="sigs">${SIGNALS.map(v => `<button type="button" class="btn soft" data-do="sig" data-arg="${v}" aria-pressed="${sig === v}">${SIG[v]}</button>`).join('')}</div>` : '';
      const suits = me && st.ph === 'suit' ? `${st.four === id ? `<p>You have the 4${SUITS[1]}: you begin</p>` : ''}<div class="suits">${SUITS.map((s, k) => x.btn('suit', s, 'soft', k)).join('')}</div>` : '';
      const out = me && canClaim(x.s) ? x.btn('callout', 'We have reached the goal!'.replace('We', st.tm ? 'We' : 'I'), 'soft') : '';
      return `${say}${own}${suits}${out}${me ? (x.flat || st.ph !== 'play' ? '' : '<p>Tap a card to play it</p>') : playFor(x, id)}`;
    },
    hud(x) { const st = x.st, sig = sigOf(st); return [prompt(x), [info(x), st.br >= 0 && `<br>Briscola: ${SUITS[st.br]}`, st.ph === 'play' && sig && `<br>${x.who(table(st)[0][0])}: ${SIG[sig]}`].filter(Boolean).join('')]; },
    note(x, id) {
      const st = x.st; if (!st.hands[id]) return { text: 'waiting for the next hand' };
      const team = st.tm && mine(x) && id !== x.me && (sides(st).find(s => s.includes(x.me)).includes(id) ? 'your partner' : 'other team');
      return { turn: turn(x.s) === id, text: [st.ph === 'suit' ? '' : tricks(st.took[id] || 0), team, id === st.dealer && 'deals'].filter(Boolean).join(' · ') };
    },
    why,
    line: (x, [k, a, b, c, d, f]) => ({
      start: () => `Hand ${a}, ${x.who(b)} deals`, call: () => `${x.who(a)} names the briscola`, trick: () => `${x.who(a)} takes the trick`,
      decl: () => `<span>${x.who(a)} declares</span> <b>${called(x, [a, b, c, d, f])}</b> <b>+${d}</b>`,
      claim: () => `${x.who(a)} called out ${b ? 'rightly' : 'wrongly'}`,
      end: () => `<b>End of the hand</b>${a.map(([ids, , , p]) => `<span class="rl"><span>${names(x, ids)}</span> <b>+${p}</b></span>`).join('')}`,
    })[k]?.(),
    hear(x, a, b) {
      if (!b) return;
      const deal = !a || a.r !== b.r, fresh = b.decl.slice(deal ? 0 : a.decl.length);
      if (deal) x.sound('deal'); else if (b.trick.length !== a.trick.length || b.last?.w !== a.last?.w) x.sound('card');
      // A declaration is shouted; one for each player, the first.
      for (const d of fresh.filter((d, i) => fresh.findIndex(e => e[0] === d[0]) === i)) x.V.shout(d[0], x.tr(d[1] === 'nap' ? 'Napoletana!' : d[1] === 'mar' ? 'Maraffa!' : ['Aces!', 'Twos!', 'Threes!'][d[2]]));
      if (b.ph === 'over' && a?.ph !== 'over') setTimeout(() => x.sound(b.res.won.includes(x.me) ? 'win' : 'lose'), 300);
      else if (fresh.length) x.sound('shout');
      if (b.ph !== 'over' && turn(x.s) === x.me && (deal || a.turn !== x.me || a.ph !== b.ph)) setTimeout(() => x.sound('turn'), 200);
    },
    tick: x => gone(x),
    undone() { chosen = null; },
    act: {
      ...away,
      play: (x, i) => play(x, +i),
      sig(x, v) { chosen = sigNow(x) === v ? null : { key: key(x), v }; x.draw(); },
      suit(x, k) { x.push(x.G.call(x.s, +k)); },
      callout(x) { x.confirm(`Call out at ${x.t.opts.goal} points?`, 'It ends the game. If your points are enough you win, if not the other side wins. Cards still on the table do not count.', 'claim', 'Call out', '', `${x.t.rev}`); },
      claim(x, rev) { x.closeSheet(); if (String(x.t.rev) !== rev) return x.toast('The table has changed: try again'); x.push(x.G.claim(x.s)); },
      finish: x => x.push(x.C.end(x.s)),
    },
    three: {
      people: true, room: () => ({ game: cfg.game, ratio: 1.6, paint, signs: SIGNS }),
      state(x) {
        const st = x.st, t = table(st), all = x.C.seats(x.s), seat = [...st.order.map(id => all.find(p => p.id === id)).filter(Boolean), ...all.filter(p => !st.order.includes(p.id))];
        const best = Math.max(...all.map(p => x.t.score[p.id] || 0)), top = all.filter(p => (x.t.score[p.id] || 0) === best), per = t.length > 5 ? Math.ceil(t.length / 2) : 5;
        const heaps = st.ph === 'suit' ? [] : piles(x).filter(p => p.n), w = done(st) ? t.findIndex(p => p[0] === st.last.w) : -1, sig = sigOf(st);
        return { me: x.me, hand: `${x.t.g}.${st.r}`, live: true, nopack: true, pot: 0, heaps: 'rows', rows: st.ph === 'suit' ? [] : t.length ? rows(t.map(p => p[1]), per) : [[undefined]],
          lifted: w < 0 ? [] : [`${Math.floor(w / per)}.${w % per}`],
          won: st.ph === 'over' ? { key: `${x.t.g}.${st.r}`, by: Object.fromEntries(st.res.won.map(id => [id, 1])), plain: 1 } : null,
          seats: seat.map(p => { const h = st.hands[p.id] ? handOf(x.s, p.id) : null; return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: x.t.score[p.id] || 0, bet: 0, away: !h, turn: turn(x.s) === p.id, cool: top.length === 1 && top[0].id === p.id && best > 0, sweat: false,
            state: h && st.ph === 'play' ? (sig && t[0][0] === p.id ? SIG[sig] : st.took[p.id] ? tricks(st.took[p.id]) : '') : '', heap: heaps.filter(q => q.at === p.id).map(q => ({ n: q.n, c: null, html: heapTag(q) }))[0], cards: h && st.ph !== 'over' ? (p.id === x.me ? h : h.map(() => null)) : null }; }) };
      },
      tap(x, hit) { if (hit?.hand != null) play(x, hit.hand); },
    },
  };
}
