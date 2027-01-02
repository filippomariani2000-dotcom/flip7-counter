// The screens of Gin rummy, inside the shell of the party games.
import { face, cardName, paint as paintCard, SIGNS, SUITS } from '../party/cards.js';
import { RANKS } from '../shared/french.js';
import { playFor, away, gone } from '../table/view.js';
import { handOf, turn, playing, why, arrange, deadwood, bestDiscard, without, place } from './game.js';

const name = c => cardName(c);
const small = (cs, cls = '') => cs.map(c => face(c, `sm ${cls}`)).join('');
/** Cards for the 3D table: the number in the corner, because in a fan only the left edge shows. */
export function paint(c) {
  if (c == null) return paintCard(c);
  const e = document.createElement('canvas'); e.width = 200; e.height = 280; const x = e.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 200, 280); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.strokeStyle = '#8fa3b0'; x.lineWidth = 5; x.strokeRect(2, 2, 196, 276);
  x.fillStyle = [1, 2].includes(c & 3) ? '#d63b2f' : '#102a3a';
  const sign = SUITS[c & 3] + '\uFE0E';
  x.font = '900 92px Nunito,system-ui,sans-serif'; x.fillText(RANKS[c >> 2], 52, 56, 90); x.font = '80px system-ui,sans-serif'; x.fillText(sign, 50, 140);
  x.font = '120px system-ui,sans-serif'; x.fillText(sign, 134, 212); return e;
}

/* ---------- what I am doing with my cards, only on this phone ---------- */
let ui = { key: '', sel: null, before: null, offered: false };
function local(x) {
  const st = x.st, key = `${x.t.g}.${st.n}.${st.tn}.${st.turn}.${st.drawn}`;
  if (ui.key !== key) ui = { key, sel: null, before: ui.before, offered: false };
  return ui;
}
const SORTS = ['meld', 'suit', 'rank'];
const sortOf = x => (SORTS.includes(x.load('sort')) ? x.load('sort') : 'meld');
const bySuit = (a, b) => (a & 3) - (b & 3) || place(a) - place(b);
const byRank = (a, b) => place(a) - place(b) || (a & 3) - (b & 3);
/** My hand in order, each card with a key of its own (with two packs there are doubles) and the meld it is in. */
function mine(x) {
  const u = local(x), st = x.st, hand = handOf(x.s, x.me), my = st.turn === x.me && playing(st);
  const num = {}, keyed = [...hand].sort(byRank).map(c => ({ c, k: `${c}.${(num[c] = (num[c] || 0) + 1)}` }));
  if (my && !st.drawn) ui.before = { n: st.n, keys: keyed.map(e => e.k) };
  // With a chance to knock and nothing chosen, the best card to throw is chosen already.
  if (my && st.drawn && !u.offered) { u.offered = true; const d = bestDiscard(hand, st.took); if (!u.sel && d.dead <= st.lim && deadwood(hand)) u.sel = keyed.find(e => e.c === d.c)?.k || null; }
  if (!keyed.some(e => e.k === u.sel)) u.sel = null;
  const sel = keyed.find(e => e.k === u.sel);
  // The deadwood is that of ten cards: without the chosen one, or without the best one to throw.
  const thrown = hand.length > 10 ? sel?.c ?? bestDiscard(hand, st.took).c : null;
  const rest = thrown == null ? hand : without(hand, thrown);
  const big = hand.length > 10 && !deadwood(hand), a = arrange(big ? hand : rest);
  const out = thrown == null || big ? null : sel?.c === thrown ? sel : keyed.find(e => e.c === thrown);
  const free = keyed.filter(e => e !== out), claim = (c, g) => ({ ...free.splice(free.findIndex(e => e.c === c), 1)[0], g });
  const cards = a.melds.flatMap((m, g) => m.map(c => claim(c, g))).concat(a.loose.map(c => claim(c, -1)));
  if (out) cards.push({ ...out, g: -1 });
  const order = sortOf(x); if (order !== 'meld') cards.sort((p, q) => (order === 'suit' ? bySuit : byRank)(p.c, q.c));
  const old = st.drawn && ui.before?.n === st.n ? ui.before.keys : null;
  return { u, hand, cards, sel, big, dead: big ? 0 : a.dead, fresh: new Set(my && old ? cards.filter(e => !old.includes(e.k)).map(e => e.k) : []) };
}

/* ---------- words ---------- */
const inQueue = (st, id) => (st.queue || []).indexOf(id);
const prompt = x => {
  const st = x.st;
  if (st.ph !== 'over') return st.turn === x.me ? 'Your turn' : `${x.who(st.turn)}'s turn`;
  if (st.win) return st.win.length > 1 ? `${st.win.map(x.who).join(', ')} win the game!` : `${x.who(st.win[0])} wins the game!`;
  return `Hand ${st.n} is over`;
};
const limit = st => (st.lim ? `Knock with ${st.lim} or less` : 'Only gin');
function hint(x, m) {
  const st = x.st;
  if (!st.hands[x.me]) return inQueue(st, x.me) === 0 ? 'You sit down next: the loser leaves you the seat.' : inQueue(st, x.me) > 0 ? 'Wait for your seat at the table.' : 'You play from the next hand.';
  if (st.turn !== x.me) return 'Wait for your turn.';
  if (!st.drawn) return st.ph === 'first' ? 'Take the first card, or pass.' : st.must ? 'Everybody passed: draw from the stock.' : 'Draw from the stock or take the discard.';
  if (m.big) return 'All 11 cards are matched!';
  if (m.sel && m.sel.c === st.took && m.hand.filter(c => c === st.took).length < 2) return 'You just took that card: discard another one';
  return 'Tap a card, then discard it.';
}
const NEWS = { draw: (x, [, id]) => `${x.who(id)} draws from the stock`, take: (x, [, id, c]) => `${x.who(id)} takes ${name(c)}`, discard: (x, [, id, c]) => `${x.who(id)} discards ${name(c)}`, pass: (x, [, id]) => `${x.who(id)} passes` };

/* ---------- the record: the cards behind a move and why it counts ---------- */
const group = (cs, cls = '', gcls = '') => (cs.length ? `<span class="set ${gcls}">${small(cs, cls)}</span>` : '');
const KNOCK = ['knocks', 'has gin', 'has big gin'];
/** Why the points of one comparison are what they are: [sentence, points]. */
function reason(kind, mineD, theirD, p) {
  if (kind === 2) return `31 points for big gin plus ${theirD} of deadwood: ${p} points.`;
  if (kind === 1) return `25 points for gin plus ${theirD} of deadwood: ${p} points.`;
  if (p >= 0) return `Deadwood ${theirD} against ${mineD}: ${p} points.`;
  return `Deadwood ${theirD} against ${mineD}: ${mineD - theirD} points plus 25 for the undercut.`;
}
const WHY = {
  start: (x, [, , , up, lim]) => ({ cards: small([up]), why: ['The first card of the discard pile.', lim > 0 ? `The first card decides: knock with ${lim} or less.` : lim === 0 ? 'The first card decides: an ace means only gin.' : ''] }),
  take: (x, [, , c]) => ({ cards: small([c]), why: 'It was on top of the discard pile and goes into the hand.' }),
  discard: (x, [, , c]) => ({ cards: small([c]) }),
  knock: (x, [, , kind, d, lim, groups]) => groups && ({
    cards: groups.slice(0, -1).map(g => group(g)).join('') + group(groups.at(-1), 'dead', 'out'),
    why: kind === 2 ? 'All 11 cards are matched: big gin.' : kind === 1 ? 'Every card is matched: gin.' : `Deadwood ${d}: at most ${lim} to knock.`,
  }),
  vs: (x, [, , , kind, mineD, theirD, p, groups]) => groups && ({
    cards: groups.slice(0, -2).map(g => group(g)).join('') + group(groups.at(-2), 'lay', 'off') + group(groups.at(-1), 'dead', 'out'),
    why: [reason(kind, mineD, theirD, Math.abs(p)), groups.at(-2).length ? 'The cards with a + were laid off on the melds of the knocker.' : ''],
  }),
  void: (x, [, few]) => ({ why: few ? 'Fewer than two players are left at the table.' : 'Only two cards are left in the stock: no points, the same dealer deals again.' }),
  win: () => ({ why: 'The game goal is reached: the most points win.' }),
};

/* ---------- pieces ---------- */
const sortBtn = x => x.btn('sortby', { meld: 'Sort by suit', suit: 'Sort by rank', rank: 'Sort by melds' }[sortOf(x)], 'soft srt');
const handHtml = (x, m) => `<div class="hand hide3">${m.cards.map((e, i) => `<button type="button" data-do="pick" data-arg="${e.k}" aria-pressed="${m.u.sel === e.k}" class="${e.g < 0 ? 'loose' : `g${e.g % 3}`} ${sortOf(x) === 'meld' && i && e.g !== m.cards[i - 1].g ? 'apart' : ''} ${m.fresh.has(e.k) ? 'fresh' : ''}">${face(e.c)}</button>`).join('')}</div>`;
function actions(x, m) {
  const st = x.st, top = st.pile.at(-1), pile = top == null ? '<span class="pc gap"></span>' : face(top);
  if (!st.drawn) {
    if (st.ph === 'first') return `<div class="two piles">${x.btn('pass', 'Pass', 'soft')}${x.btn('take', `${pile}<span>Take it</span>`, 'sun')}</div>`;
    return `<div class="two piles">${x.btn('draw', `<span class="pc back"></span><span>Stock: ${st.left}</span>`)}${st.must || top == null ? `<button type="button" class="btn sun" disabled>${pile}<span>Discard pile</span></button>` : x.btn('take', `${pile}<span>Discard pile</span>`, 'sun')}</div>`;
  }
  const sel = m.sel?.c, blocked = sel === st.took && m.hand.filter(c => c === sel).length < 2;
  let knock = '';
  if (m.big) knock = x.btn('biggin', 'Big gin!', 'sun');
  else if (m.sel && !blocked && m.dead <= st.lim) knock = x.btn('knock', m.dead ? `Knock with ${m.dead}` : 'Gin!', 'sun');
  const drop = `<button type="button" class="btn" data-do="drop" ${m.sel && !blocked ? '' : 'disabled'}>Discard</button>`;
  return `<div class="${knock ? 'two' : 'one'} acts">${drop}${knock}</div>`;
}
const block = (x, id) => {
  const st = x.st, r = st.res[id];
  const tag = id === st.knocker ? KNOCK[st.kind] : '';
  return `<div class="res-p"><p><b>${x.who(id)}</b> ${tag ? `<em>${tag}</em>` : ''} <span>Deadwood: ${r.d}</span></p><div class="groups">${r.m.map(g => group(g)).join('')}${group(r.o, 'lay', 'off')}${group(r.x, 'dead', 'out')}</div></div>`;
};
function table(x) {
  const st = x.st, ids = [...new Set([...st.order, ...(st.queue || [])])].sort((a, b) => (x.t.score[b] || 0) - (x.t.score[a] || 0));
  return `<p class="note">Game to ${st.goal}</p><table class="sum res"><thead><tr><th>Player</th><th>This hand</th><th>Total</th></tr></thead><tbody>${ids.map(id => `<tr><td>${x.who(id)}</td><td>${st.res?.[id]?.p ? `+${st.res[id].p}` : '0'}</td><td>${x.t.score[id] || 0}</td></tr>`).join('')}</tbody></table>`;
}
function results(x) {
  const st = x.st;
  const next = st.queue?.length ? `<p class="note">Waiting for a seat: ${st.queue.map(x.who).join(', ')}</p>` : '';
  if (st.void) return `<p class="big">No points: the hand is void</p>${table(x)}${next}`;
  const k = st.knocker, got = st.order.filter(id => st.res[id].p);
  const head = st.kind === 2 ? `Big gin! ${x.who(k)}` : st.kind === 1 ? `Gin! ${x.who(k)}` : `${x.who(k)} knocks`;
  const under = st.order.filter(id => id !== k && st.res[id].p);
  return `<p class="big">${head}</p>${under.map(id => `<p class="say">${x.who(id)} undercuts: ${st.res[id].p} points</p>`).join('')}${got.includes(k) ? `<p class="say good">${x.who(k)} scores ${st.res[k].p} points</p>` : ''}${[k, ...st.order.filter(id => id !== k)].map(id => block(x, id)).join('')}${st.order.some(id => st.res[id].o.length) ? '<p class="note">The cards with a + were laid off.</p>' : ''}${table(x)}${next}`;
}

/* ---------- moves ---------- */
function go(x, move, ...args) {
  const no = why(x.s, move, ...args); if (no) return x.toast(no);
  ui.sel = null; x.push(x.G[move](x.s, ...args));
}
function toggle(x, k) { local(x); ui.sel = ui.sel === k ? null : k; x.draw(); }
let three_ = null;
/** Rows of the 3D table: the top discard while playing, the melds of the knocker at the end. */
function spread(st) {
  if (st.ph !== 'over') return [[st.pile.at(-1)]];
  if (st.void) return [];
  const r = st.res[st.knocker], rows = [[]];
  for (const g of [...r.m, ...(r.x.length ? [r.x] : [])]) { let row = rows.at(-1); if (row.length && row.length + g.length > 8) rows.push((row = [])); if (row.length) row.push(undefined); row.push(...g); }
  return rows;
}

export default {
  title: 'Gin rummy', emblem: '🍸', unit: 'points', begin: 'Deal', about: 'Make sets and runs, then knock.',
  how: ['Everyone gets 10 cards. On your turn draw from the stock or take the top discard, then discard one card.',
    'Make sets of 3 or 4 equal cards of different suits, and runs of 3 or more in one suit. The ace is only low: A 2 3.',
    'Cards in no set and no run are deadwood: ace 1, figures 10, the others their number.',
    'When your deadwood is 10 or less you may knock. With no deadwood it is gin.',
    'The others may lay off cards on your melds, unless you have gin. You score the difference. If theirs is not higher, they score it plus 25.',
    'The first to reach the goal ends the game: most points wins.'],
  once: ['draw', 'take', 'pass', 'drop', 'knock', 'biggin', 'finish'],
  head(x) {
    const st = x.st, top = st.pile.at(-1); // the two piles lie on the felt
    const piles = st.ph === 'over' ? '' : `<p class="pileline"><span><span class="pc back"></span><span>Stock: ${st.left}</span></span><span>${top == null ? '<span class="pc gap"></span>' : face(top)}<span>Discard pile</span></span></p>`;
    return `<p class="where"><span>Hand ${st.n}</span> · <span>${limit(st)}</span></p><h1>${prompt(x)}</h1>${piles}`;
  },
  body(x) {
    const st = x.st;
    if (st.ph === 'over') return results(x);
    const e = st.ev && NEWS[st.ev[0]]?.(x, st.ev);
    return `<p class="note news">${e || ''}</p>${st.queue?.length ? `<p class="note">Waiting for a seat: ${st.queue.map(x.who).join(', ')}</p>` : ''}`;
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'over') return st.win ? (x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`) : x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`;
    const boss = playFor(x, turn(x.s));
    if (!st.hands[x.me]) return `<p>${hint(x)}</p>${boss}`;
    const m = mine(x);
    return `<div class="tip"><p><b>Deadwood: ${m.dead}</b><small>${hint(x, m)}</small></p>${sortBtn(x)}</div>${handHtml(x, m)}${st.turn === x.me ? actions(x, m) : boss}`;
  },
  hud(x) { return [prompt(x), `Hand ${x.st.n}`]; },
  note(x, id) {
    const st = x.st, q = inQueue(st, id);
    if (!st.hands[id]) return { text: q === 0 ? 'next to sit down' : q > 0 ? 'waiting for a seat' : 'waiting for the next round' };
    return { turn: turn(x.s) === id, text: st.cnt[id] === 1 ? '1 card' : `${st.cnt[id]} cards` };
  },
  line: (x, [k, a, b, c, d, e, f]) => ({
    start: () => `Hand ${a}, ${x.who(b)} deals`, pass: () => `${x.who(a)} passes`, take: () => `${x.who(a)} takes ${name(b)}`, discard: () => `${x.who(a)} discards ${name(b)}`,
    knock: () => `${x.who(a)} ${KNOCK[b]}`,
    vs: () => (f >= 0 ? `${x.who(a)} scores ${f} points from ${x.who(b)}` : `${x.who(b)} undercuts ${x.who(a)} and scores ${-f} points`),
    void: () => 'No points: the hand is void',
    win: () => (a.length > 1 ? `${a.map(x.who).join(', ')} win the game!` : `${x.who(a[0])} wins the game!`),
  })[k]?.(),
  why: (x, e) => WHY[e[0]]?.(x, e),
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.n !== b.n) x.sound('deal'); else if (JSON.stringify(a.ev) !== JSON.stringify(b.ev)) x.sound('card');
    if (b.ph === 'over' && a && a.ph !== 'over') { if (!b.void) x.sound(b.res[x.me]?.p ? 'win' : 'lose'); } else if (b.ph !== 'over' && b.turn === x.me && (a?.turn !== x.me || a.n !== b.n)) setTimeout(() => x.sound('turn'), 200);
  },
  tick(x) { const d = x.G.abandon(x.s); if (d) x.push(d); else gone(x); },
  undone() { ui.key = ''; },
  act: {
    ...away,
    pick: toggle,
    sortby(x) { x.save('sort', SORTS[(SORTS.indexOf(sortOf(x)) + 1) % SORTS.length]); x.draw(); },
    draw: x => go(x, 'draw'), take: x => go(x, 'take'), pass: x => go(x, 'pass'),
    drop(x) { const { sel } = mine(x); if (sel) go(x, 'discard', sel.c); },
    knock(x) { const { sel } = mine(x); if (sel) go(x, 'knock', sel.c); },
    biggin: x => go(x, 'knock', null),
    finish: x => x.push(x.C.end(x.s)),
  },
  three: {
    people: true, room: () => ({ game: 'gin', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, play = st.ph !== 'over', m = st.hands[x.me] && play ? mine(x) : null; three_ = spread(st);
      return { me: x.me, hand: `${x.t.g}.${st.n}`, live: true, nopack: true, pot: 0, rows: three_,
        won: play || st.void ? null : { key: `${x.t.g}.${st.n}`, by: Object.fromEntries(st.order.filter(id => st.res[id].p).map(id => [id, st.res[id].p])), plain: 1 },
        seats: x.C.seats(x.s).map(p => {
          const has = !!st.hands[p.id], me = p.id === x.me;
          return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: `${x.t.score[p.id] || 0}`, bet: 0, away: !has, turn: turn(x.s) === p.id, state: '',
            cards: !has || !play ? null : me ? (m ? m.cards.map(e => e.c) : null) : Array(st.cnt[p.id]).fill(null), picked: me && m ? m.cards.flatMap((e, i) => (m.u.sel === e.k ? [i] : [])) : [] };
        }) };
    },
    tap(x, hit) {
      const st = x.st; if (!hit || st.ph === 'over') return;
      if (hit.hand != null) { const e = st.hands[x.me] && mine(x).cards[hit.hand]; if (e) toggle(x, e.k); return; }
      if (hit.row === 0 && hit.i === 0 && st.turn === x.me && !st.drawn) go(x, 'take');
    },
  },
};
