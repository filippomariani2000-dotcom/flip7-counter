// The screens of Scala 40, inside the shell of the party games.
import { face, cardName, paint as paintCard, SIGNS, SUITS } from '../party/cards.js';
import { RANKS } from '../shared/french.js';
import { playFor, away, gone } from '../table/view.js';
import { JOKER, OPENING, meld, total, exchange, read, handOf, turn, why } from './game.js';

const card = (c, cls = '') => (c === JOKER ? `<span class="pc joker ${cls}" aria-label="Jolly">★<span>Jolly</span></span>` : face(c, cls));
const name = c => (c === JOKER ? '★' : cardName(c));
/** Cards for the 3D table: the number in the corner, because in a fan of 14 only the left edge shows. */
export function paint(c) {
  if (c == null) return paintCard(c);
  const e = document.createElement('canvas'); e.width = 200; e.height = 280; const x = e.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 200, 280); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.strokeStyle = '#8fa3b0'; x.lineWidth = 5; x.strokeRect(2, 2, 196, 276);
  x.fillStyle = c === JOKER ? '#6b3fa0' : [1, 2].includes(c & 3) ? '#d63b2f' : '#102a3a';
  const sign = c === JOKER ? '★' : SUITS[c & 3] + '\uFE0E';
  x.font = '900 92px Nunito,system-ui,sans-serif'; x.fillText(c === JOKER ? 'J' : RANKS[c >> 2], 52, 56, 90); x.font = '80px system-ui,sans-serif'; x.fillText(sign, 50, 140);
  x.font = '120px system-ui,sans-serif'; x.fillText(sign, 134, 212); return e;
}

/* ---------- what I am doing with my cards, only on this phone ---------- */
let ui = { key: '', sel: new Set(), prep: [], take: false, before: null };
function local(x) {
  const st = x.st, key = `${x.t.g}.${st.n}.${st.tn}.${st.turn}`;
  if (ui.key !== key) ui = { key, sel: new Set(), prep: [], take: false, before: null };
  if (st.drawn || st.turn !== x.me || st.opened[x.me]) ui.take = false;
  return ui;
}
const bySuit = (a, b) => (a === JOKER) - (b === JOKER) || (a & 3) - (b & 3) || a - b;
const byRank = (a, b) => (a === JOKER) - (b === JOKER) || a - b;
/** My cards in order, each with a key of its own: there are two of everything. */
function cards(x) {
  const u = local(x), st = x.st; if (!st.hands[x.me]) return [];
  const hand = handOf(x.s, x.me).sort(x.load('sort') === 'rank' ? byRank : bySuit);
  if (u.take) { const top = st.pile.at(-1), i = hand.lastIndexOf(top); if (i < 0) hand.push(top); else hand.splice(i + 1, 0, top); hand.sort(x.load('sort') === 'rank' ? byRank : bySuit); }
  const n = {}; return hand.map(c => ({ c, k: `${c}.${(n[c] = (n[c] || 0) + 1)}` }));
}
/** The hand, the chosen cards and the melds set aside, with what no longer exists thrown out. */
function mine(x) {
  const all = cards(x), u = local(x), at = Object.fromEntries(all.map(e => [e.k, e.c]));
  u.prep = u.prep.filter(m => m.every(k => k in at));
  const aside = new Set(u.prep.flat()), hand = all.filter(e => !aside.has(e.k));
  for (const k of u.sel) if (!hand.some(e => e.k === k)) u.sel.delete(k);
  if (x.st.turn === x.me && !x.st.drawn && !u.take) u.before = all.map(e => e.k);
  return { u, hand, at, sel: [...u.sel].map(k => at[k]), prep: u.prep.map(m => m.map(k => at[k])), fresh: new Set(x.st.drawn && u.before ? all.filter(e => !u.before.includes(e.k)).map(e => e.k) : []) };
}

/* ---------- words ---------- */
const out = (x, id) => (x.t.score[id] || 0) > (x.st.goal);
const prompt = x => (x.st.ph === 'over' ? (x.st.win ? `${x.who(x.st.win[0])} wins the game!` : `Round ${x.st.n} is over`) : turn(x.s) === x.me ? 'Your turn' : `${x.who(turn(x.s))}'s turn`);
function hint(x, m) {
  const st = x.st;
  if (!st.hands[x.me]) return out(x, x.me) ? 'You are out: watch the rest of the game.' : 'You play from the next round.';
  if (st.turn !== x.me) return 'Wait for your turn.';
  if (m.u.take) return 'Open with the discard card, or put it back.';
  if (!st.drawn) return 'Draw from the stock or take the discard.';
  if (st.jk) return 'Use the jolly now.';
  if (m.sel.length > 1 && !meld(m.sel)) return 'These cards do not make a set or a run';
  if (!st.opened[x.me]) return m.prep.length || m.sel.length > 1 ? 'Collect melds worth 40 points.' : 'Select a meld, or one card to discard.';
  return m.sel.length ? 'Tap a meld on the table to add to it.' : 'Select a meld, or one card to discard.';
}
const NEWS = { draw: (x, [, id]) => `${x.who(id)} draws from the stock`, take: (x, [, id, c]) => `${x.who(id)} takes ${name(c)}`, discard: (x, [, id, c]) => `${x.who(id)} discards ${name(c)}`, open: (x, [, id, n]) => `${x.who(id)} opens with ${n} points`,
  lay: (x, [, id]) => `${x.who(id)} lays down a meld`, add: (x, [, id]) => `${x.who(id)} adds to a meld`, swap: (x, [, id]) => `${x.who(id)} takes a jolly` };

/* ---------- the record: the cards behind a move and why it counts ---------- */
const small = cs => cs.map(c => card(c, 'sm')).join('');
const WHY = {
  take: (x, [, , c]) => ({ cards: small([c]), why: 'It was on top of the discard pile and goes into the hand.' }),
  open(x, [, , n, used, sizes]) {
    let at = 0;
    const cards = sizes ? sizes.map(k => { const g = used.slice(at, at += k), m = meld(g); return `${small(m?.order || g)}<i>= ${m?.points}</i>`; }).join('<i>+</i>') : small(used || []);
    return { cards, why: `${n} points, at least ${OPENING} are needed to open.` };
  },
  lay: (x, [, , cs]) => cs && ({ cards: small(cs), why: `${read(cs).kind === 'run' ? 'A run' : 'A set'} worth ${read(cs).points} points: cards on the table are not counted at the end.` }),
  add: (x, [, , cs]) => ({ cards: small(cs), why: 'Cards added to a meld are not counted at the end.' }),
  swap: (x, [, , c]) => ({ cards: `${small([c])}<i>⇄</i>${small([JOKER])}`, why: 'The jolly taken must be used again in the same turn.' }),
  shuffle: () => ({ why: 'The stock was empty.' }),
  close: () => ({ why: 'The last card was discarded: the round is over.' }),
  worn: () => ({ why: 'The stock ran out too many times: the round is over.' }),
  hands: (x, [, list]) => ({
    cards: list.map(([id, n, ...cs]) => `<span class="ev" style="flex-basis:100%"><b>${x.who(id)}</b>${small(cs.sort(bySuit))}<i>= ${n}</i></span>`).join(''),
    why: ['Jolly 25, ace 11, figures 10, the other cards their number.', 'With no cards left you pay 0. The others pay every card in hand, even if they never opened.'],
  }),
  out: (x, [, , goal, n]) => goal && { why: `${n} points, over the limit of ${goal}: out of the game.` },
  win: () => ({ why: 'The last one still in wins the game.' }),
};

/* ---------- pieces ---------- */
const sortBtn = x => x.btn('sortby', x.load('sort') === 'rank' ? 'Sort by suit' : 'Sort by rank', 'soft srt');
const handHtml = m => `<div class="scards hide3">${m.hand.map(e => `<button type="button" data-do="pick" data-arg="${e.k}" aria-pressed="${m.u.sel.has(e.k)}" class="${m.fresh.has(e.k) ? 'fresh' : ''}">${card(e.c)}</button>`).join('')}</div>`;
const meldHtml = (cs, act, arg) => `<button type="button" class="meld" data-do="${act}" data-arg="${arg}">${cs.map(c => card(c, 'sm')).join('')}</button>`;
function prepared(m) {
  if (!m.prep.length) return '';
  return `<div class="prep"><p><span>Set aside:</span> <b>${total(m.prep)} of ${OPENING}</b></p><div class="melds">${m.prep.map((cs, i) => meldHtml(meld(cs).order, 'back_', i)).join('')}</div></div>`;
}
function actions(x, m) {
  const st = x.st, me = x.me, opened = st.opened[me], v = m.sel.length > 2 ? meld(m.sel) : null;
  if (!st.drawn && !m.u.take) {
    const top = st.pile.at(-1);
    return `<div class="two piles">${x.btn('draw', `<span class="pc back"></span><span>Stock</span>`)}${x.btn('pile', `${top == null ? '<span class="pc gap"></span>' : card(top)}<span>Discard pile</span>`, 'sun')}</div>`;
  }
  let main = '';
  if (opened) main = v ? x.btn('lay', `Lay down · ${v.points} points`) : '';
  else {
    const sum = total(m.prep) + (v ? v.points : 0);
    if (sum >= OPENING && (v || !m.sel.length)) main = x.btn('openup', `Open with ${sum} points`, 'sun');
    else if (v) main = x.btn('aside', `Set aside · ${sum} of ${OPENING}`);
  }
  const drop = m.sel.length === 1 && st.drawn ? x.btn('drop', 'Discard') : '';
  const undo_ = m.u.take ? x.btn('putback', 'Put it back', 'soft') : '';
  return main + drop + undo_;
}
function results(x) {
  const st = x.st, ids = [...st.order].sort((a, b) => (x.t.score[a] || 0) - (x.t.score[b] || 0));
  return `<p class="big">${st.closer ? `${x.who(st.closer)} closes` : 'Nobody could close: everybody counts their cards'}</p><table class="sum res"><thead><tr><th>Player</th><th>Round</th><th>Total</th></tr></thead><tbody>${ids.map(id => `<tr class="${out(x, id) ? 'gone' : ''}"><td>${x.who(id)}${out(x, id) ? ' <em>out</em>' : ''}${st.shown[id] ? `<span class="left">${[...st.shown[id]].sort(bySuit).map(c => card(c, 'sm')).join('')}</span>` : ''}</td><td>${st.res[id] ? `+${st.res[id]}` : '0'}</td><td>${x.t.score[id] || 0}</td></tr>`).join('')}</tbody></table>`;
}
/** On the felt: the stock, the discard pile and the melds. */
function felt(x) {
  const st = x.st, top = st.pile.at(-1);
  return `<div class="ontable"><p class="pileline"><span><span class="pc back"></span><span>Stock: ${st.left}</span></span><span>${top == null ? '<span class="pc gap"></span>' : card(top)}<span>Discard pile</span></span></p>${st.table.length ? `<div class="melds">${st.table.map((m, i) => meldHtml(m, 'tomeld', i)).join('')}</div>` : '<p class="empty">No melds on the table yet.</p>'}</div>`;
}
/** Rows of the 3D table: the top discard first, then the melds with a gap between them. */
function spread(st) {
  const rows = [[st.pile.at(-1), undefined]], what = [['pile']];
  st.table.forEach((m, k) => {
    let y = rows.length - 1; if (rows[y].length && rows[y].length + m.length > 9) { rows.push([]); what.push([]); y++; }
    rows[y].push(...m, undefined); what[y].push(...m.map(() => k), undefined);
  });
  return { rows: rows.map(r => (r.at(-1) === undefined && r.length > 1 ? r.slice(0, -1) : r)), what };
}
let three_ = null;

/* ---------- moves ---------- */
/** Make a move, or say why not. */
function go(x, move, ...args) {
  const no = why(x.s, move, ...args); if (no) return x.toast(no);
  ui.sel.clear(); x.push(x.G[move](x.s, ...args));
}
function toggle(x, k) { local(x); if (!ui.sel.delete(k)) ui.sel.add(k); x.draw(); }
function toMeld(x, i) {
  x.closeSheet();
  const st = x.st; if (st.ph !== 'play') return;
  if (st.turn !== x.me) return x.toast('It is not your turn');
  if (!st.opened[x.me]) return x.toast('Open first with 40 points');
  if (!st.drawn) return x.toast('Draw a card first');
  const { sel } = mine(x); if (!sel.length) return x.toast('Select a card first');
  if (sel.length > 1) return go(x, 'add', i, sel);
  const c = sel[0], swaps = !!exchange(st.table[i], c), canSwap = swaps && !why(x.s, 'swap', i, c), canAdd = !why(x.s, 'add', i, sel);
  if (canSwap && canAdd) return x.sheet('What do you want to do?', `<div data-stale></div>${x.btn('swapit', 'Take the jolly', 'sun', `${i}`)}${x.btn('addit', 'Add to the meld', '', `${i}`)}`);
  if (canAdd) go(x, 'add', i, sel); else if (swaps) go(x, 'swap', i, c); else go(x, 'add', i, sel);
}

function takePile(x) {
  const st = x.st; if (st.turn !== x.me || st.drawn) return;
  if (st.pile.length && !st.opened[x.me]) { local(x).before = cards(x).map(e => e.k); ui.take = true; x.toast('You may take it only to open in this turn'); return x.draw(); }
  go(x, 'take');
}

export default {
  title: 'Scala 40', emblem: '🪜', unit: 'points', low: true, begin: 'Deal', about: 'Italian rummy: open with 40 points and get rid of your cards.',
  how: ['Everyone gets 13 cards. On your turn draw from the stock or take the top discard, lay melds if you like, then discard one card.',
    'Melds are sets of 3 or 4 equal cards of different suits, or runs of 3 or more in one suit. The ace goes low (A 2 3) or high (Q K A), never round the corner.',
    'To open, lay melds worth at least 40 points in one turn. Figures count 10, the ace 11 (1 before a 2). Before opening you may take the discard only to open with it at once.',
    'A jolly stands for any card, one per meld. After opening, add cards to any meld, or give the card a jolly stands for and use the jolly at once.',
    'You close by discarding your last card, but not in the first round. The others add the points left in their hand: jolly 25, ace 11, figures 10.',
    'Whoever goes over the limit is out. The last one left wins.'],
  once: ['draw', 'drop', 'lay', 'openup', 'finish', 'pile', 'tomeld'],
  head(x) { const st = x.st; return `<p class="where">Round ${st.n} · Out over ${st.goal} points</p><h1>${prompt(x)}</h1>${st.ph === 'over' ? '' : felt(x)}`; },
  body(x) {
    const st = x.st;
    if (st.ph === 'over') return results(x);
    const e = st.ev && NEWS[st.ev[0]]?.(x, st.ev);
    return `<p class="note news">${e || ''}</p>`; // always there, so that the columns of a wide screen stay put
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'over') return st.win ? (x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`) : x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`;
    const boss = playFor(x, turn(x.s));
    if (!st.hands[x.me]) return `<p>${hint(x)}</p>${boss}`;
    const m = mine(x);
    return `<div class="tip"><p>${hint(x, m)}</p>${sortBtn(x)}</div>${prepared(m)}${handHtml(m)}${st.turn === x.me ? actions(x, m) : boss}`;
  },
  hud(x) { return [prompt(x), `Round ${x.st.n}`]; },
  note(x, id) {
    const st = x.st; if (!st.hands[id]) return { text: out(x, id) ? 'out' : 'waiting for the next round', out: out(x, id) };
    return { turn: turn(x.s) === id, out: out(x, id), text: [st.cnt[id] === 1 ? '1 card' : `${st.cnt[id]} cards`, st.opened[id] && 'has opened', out(x, id) && 'out'].filter(Boolean).join(' · ') };
  },
  line: (x, [k, a, b, c]) => ({
    start: () => `Round ${a}, ${x.who(b)} deals`, shuffle: () => 'The discards become the new stock', take: () => `${x.who(a)} takes ${name(b)}`, discard: () => `${x.who(a)} discards ${name(b)}`,
    open: () => `${x.who(a)} opens with ${b} points`, lay: () => `${x.who(a)} lays down a meld`, add: () => `${x.who(a)} adds to a meld`, hands: () => 'Cards left in hand', swap: () => `${x.who(a)} takes a jolly with ${name(b)}`,
    worn: () => 'Nobody could close: everybody counts their cards', close: () => `${x.who(a)} closes`, out: () => `${x.who(a)} is out`, win: () => `${x.who(a)} wins the game!`,
  })[k]?.(),
  why: (x, e) => WHY[e[0]]?.(x, e),
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.n !== b.n) x.sound('deal'); else if (JSON.stringify(a.ev) !== JSON.stringify(b.ev)) x.sound('card');
    if (b.ph === 'over' && a?.ph === 'play') x.sound(b.closer === x.me ? 'win' : 'lose'); else if (b.ph === 'play' && b.turn === x.me && (a?.turn !== x.me || a.n !== b.n)) setTimeout(() => x.sound('turn'), 200);
  },
  tick: x => gone(x),
  undone() { ui.key = ''; },
  act: {
    ...away,
    pick: toggle,
    sortby(x) { x.save('sort', x.load('sort') === 'rank' ? 'suit' : 'rank'); x.draw(); },
    draw: x => go(x, 'draw'),
    pile: takePile,
    putback(x) { ui.take = false; ui.sel.clear(); ui.prep = []; x.draw(); },
    aside(x) { const m = mine(x); if (!meld(m.sel)) return; ui.prep.push([...ui.sel]); ui.sel.clear(); x.draw(); },
    back_(x, i) { local(x).prep.splice(+i, 1); x.draw(); },
    openup(x) { const m = mine(x), melds = [...m.prep, ...(meld(m.sel) ? [m.sel] : [])]; go(x, 'open', melds, m.u.take ? 1 : 0); },
    lay(x) { go(x, 'lay', mine(x).sel); },
    drop(x) { const { sel } = mine(x); if (sel.length === 1) go(x, 'discard', sel[0]); },
    tomeld: (x, i) => toMeld(x, +i),
    swapit(x, i) { x.closeSheet(); const { sel } = mine(x); if (sel.length === 1) go(x, 'swap', +i, sel[0]); },
    addit(x, i) { x.closeSheet(); go(x, 'add', +i, mine(x).sel); },
    finish: x => x.push(x.C.end(x.s)),
  },
  three: {
    people: true, room: () => ({ game: 'scala', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, m = st.hands[x.me] && st.ph === 'play' ? mine(x) : null, play = st.ph === 'play'; three_ = play ? spread(st) : null;
      return { me: x.me, hand: `${x.t.g}.${st.n}`, live: true, nopack: true, pot: 0, rows: three_ ? three_.rows : [],
        won: play ? null : { key: `${x.t.g}.${st.n}`, by: st.closer ? { [st.closer]: 1 } : {}, plain: 1 },
        seats: x.C.seats(x.s).map(p => {
          const has = !!st.hands[p.id], mineSeat = p.id === x.me;
          return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: `${x.t.score[p.id] || 0}`, bet: 0, away: !has, ko: out(x, p.id) ? 'OUT' : '', turn: turn(x.s) === p.id,
            state: has && st.opened[p.id] ? '<span class="up">has opened</span>' : '',
            cards: !has || !play ? null : mineSeat ? (m ? m.hand.map(e => e.c) : null) : Array(st.cnt[p.id]).fill(null), picked: mineSeat && m ? m.hand.flatMap((e, i) => (m.u.sel.has(e.k) ? [i] : [])) : [] };
        }) };
    },
    tap(x, hit) {
      if (!hit || x.st.ph !== 'play') return;
      if (hit.hand != null) { const e = x.st.hands[x.me] && mine(x).hand[hit.hand]; if (e) toggle(x, e.k); return; }
      const what = three_?.what[hit.row]?.[hit.i];
      if (hit.row === 0 && hit.i === 0) { if (x.st.turn === x.me && !x.st.drawn) takePile(x); } else if (what != null) toMeld(x, what);
    },
  },
};
