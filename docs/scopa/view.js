// The screens of Scopa. `cardsView` is the part Rubamazzo uses too: the hand, the table, the choice, the round's end.
import { it, paint, SIGNS, FILES, hand, rows, playFor, away, gone, stacks, heapTag, scores, fan } from '../table/view.js';
import { suit, COINS } from '../table/common.js';
import * as G from './game.js';

let pick = null; // the card that was tapped when there is more than one thing to do with it
const picked = x => (pick?.rev === x.t.rev && x.G.turn(x.s) === x.me ? pick.i : null);
export const cards = (list, cls = 'mid') => list.map(c => it(c, cls)).join('');
const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
export const names = (x, ids) => ids.map(x.who).join(' + ');
const prompt = x => {
  const id = x.G.turn(x.s); if (id) return id === x.me ? 'Your turn' : `${x.who(id)}'s turn`;
  return x.st.win ? (x.st.win.includes(x.me) ? 'You win the game!' : `${names(x, x.st.win)} ${x.st.win.length > 1 ? 'win' : 'wins'} the game!`) : `Round ${x.st.n} is over`;
};
function tap(x, i) {
  if (x.G.turn(x.s) !== x.me) return;
  if (x.G.ways(x.s, i).length > 1) { pick = picked(x) === i ? null : { rev: x.t.rev, i }; x.sound('card'); x.draw(); }
  else x.push(x.G.play(x.s, i));
}

/** `cfg` brings what differs: way(x, way) → the inside of a choice button, news(x, ev) → a sentence,
    summary(x) → the round's end, short(x) → the same in one line, extra(x) and below(x) → around the table, seat(x, id) → for the 3D table. */
export function cardsView(cfg) {
  return {
    unit: 'points', begin: 'Deal',
    once: ['play', 'finish'], // not 'take': it follows the tap on the card at once, and does nothing without a chosen card
    head: x => `<p class="where">Round ${x.st.n}</p><h1>${prompt(x)}</h1>`,
    body(x) {
      const st = x.st, e = st.ev;
      const news = e ? `<div class="say ${e.k === 'scopa' || e.k === 'steal' ? 'good' : ''}"><div class="line">${it(e.c, 'sm')}<p>${cfg.news(x, e)}</p><span class="got">${cards(e.got.slice(0, 6), 'sm')}</span></div></div>` : '';
      if (st.ph === 'over') return cfg.summary(x);
      return `${news}<div class="hide3">${cfg.extra?.(x) ?? ''}<div class="table">${st.table.length ? cards(st.table, st.table.length > 18 ? 'sm' : st.table.length > 8 ? 'mid' : 'wide') : '<p class="where">The table is empty</p>'}</div>
        <p class="where">${st.left ? `${nCards(st.left)} left in the pack` : 'Last cards'}</p>${cfg.below?.(x) ?? ''}</div>`;
    },
    bar(x) {
      const st = x.st, id = x.G.turn(x.s);
      if (!id) return `${x.flat ? '' : `<p>${cfg.short(x)}</p>`}${st.win ? (x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`) : x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`}`;
      const own = st.hands[x.me] != null, mine = own ? x.G.handOf(x.s, x.me) : [], i = picked(x), me = id === x.me;
      const ask = !own ? 'You play from the next round.' : i != null ? 'Which do you take?' : me ? 'Your turn: tap a card' : `${x.who(id)}'s turn`;
      const choice = i == null ? '' : `<div class="ways">${x.G.ways(x.s, i).map((w, k) => `<button type="button" data-do="take" data-arg="${k}">${cfg.way(x, w)}</button>`).join('')}</div>`;
      return `<p>${ask}</p>${choice}${own ? hand(mine, 'play', { on: i == null ? [] : [i], off: () => !me, cls: `hide3 ${me ? '' : 'wait'}` }) : ''}${playFor(x, id)}`;
    },
    hud: x => [prompt(x), x.st.ph === 'over' ? `Round ${x.st.n}` : x.st.left ? `${nCards(x.st.left)} left in the pack` : 'Last cards'],
    hear(x, a, b) {
      if (!b) return; if (!a || a.n !== b.n) { x.sound('deal'); if (x.G.turn(x.s) === x.me) setTimeout(() => x.sound('turn'), 250); return; }
      if (a.ph === b.ph && JSON.stringify(a.hands) === JSON.stringify(b.hands)) return;
      const e = b.ev;
      if (e?.k === 'scopa') { x.V.shout(e.id, x.tr('Scopa!')); x.sound('shout'); }
      else if (e?.k === 'steal') { x.V.shout(e.id, x.tr('Stolen!')); x.sound(e.from === x.me ? 'lose' : 'shout'); }
      else x.sound(b.left < a.left ? 'deal' : 'card');
      if (b.ph === 'over') setTimeout(() => x.sound(cfg.best(b).includes(x.me) ? 'win' : 'lose'), 300);
      else if (x.G.turn(x.s) === x.me && a.order[a.i] !== x.me) setTimeout(() => x.sound('turn'), 250);
    },
    tick: gone,
    undone() { pick = null; },
    act: {
      ...away,
      play: (x, i) => tap(x, +i),
      take(x, k) { const i = picked(x); if (i != null) { pick = null; x.push(x.G.play(x.s, i, +k)); } },
      finish: x => x.push(x.C.end(x.s)),
    },
    three: {
      people: true, room: () => ({ game: cfg.game, ratio: 1.6, paint, signs: SIGNS }),
      state(x) {
        const st = x.st, id = x.G.turn(x.s), i = picked(x), best = st.ph === 'over' ? cfg.best(st) : [];
        return { me: x.me, hand: `${x.t.g}.${st.n}`, live: true, pot: 0, nopack: true, heaps: 'rows', rows: rows(st.table, Math.max(5, Math.ceil(st.table.length / 4))),
          won: st.ph === 'over' ? { key: `${x.t.g}.${st.n}`, by: Object.fromEntries(best.map(p => [p, 1])), plain: 1 } : null,
          seats: x.C.seats(x.s).map(p => {
            const playing = st.hands[p.id] != null, list = playing ? x.G.handOf(x.s, p.id) : [], s = playing ? cfg.seat(x, p.id) : {};
            return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, bet: 0, label: x.points(x.t.score[p.id] || 0), away: !playing, turn: id === p.id, cool: false, sweat: false, state: s.state || '',
              cards: !playing ? null : p.id === x.me ? list : [...list.map(() => null), ...(s.open ?? [])], picked: p.id === x.me && i != null ? [i] : [], heap: s.heap };
          }) };
      },
      tap(x, hit) {
        if (hit?.hand != null) return tap(x, hit.hand);
        const i = picked(x); if (!hit || i == null) return;
        // A tap on a table card, or on somebody's pile, chooses it, when only one choice holds it.
        const at = hit.row * Math.max(5, Math.ceil(x.st.table.length / 4)) + hit.i, found = x.G.ways(x.s, i).map((w, k) => ((hit.heap != null ? w.from === hit.heap : w.take?.includes(at)) ? k : -1)).filter(k => k >= 0);
        if (found.length === 1) { pick = null; x.push(x.G.play(x.s, i, found[0])); }
      },
    },
  };
}

/* ---------- the record: the cards behind a move and why it counts ---------- */
const small = list => (list.length > 6 ? fan(list) : list.map(c => it(c, 'sm')).join(''));
/** A card laid down or taking others (Rubamazzo too). */
export function moved([k, , c, got]) {
  if (c == null) return;
  if (k === 'lay') return { cards: it(c, 'sm'), why: 'It takes nothing, so it stays on the table.' };
  if (!got?.length) return;
  return { cards: `${it(c, 'sm')}<i>→</i>${small(got)}`, why: got.length === 1 && G.value(got[0]) === G.value(c) ? 'Same value.' : `The values add up: ${got.map(G.value).join(' + ')} = ${G.value(c)}.` };
}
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
  return `${scores(cols, [['Cards', most('n', l => l)], ['[coins]', most('d', l => l.filter(c => suit(c) === COINS))], ['Settebello', one('sb', G.SETTEBELLO)], ...(x.t.opts.king ? [['Re bello', one('rb', G.KING)]] : []),
    ['Primiera', most('pr', G.primiera)], ['Scope', r => ({ n: r.sc || '-', star: r.sc, cards: r.up })], ['This round', r => ({ n: `+${r.t}` }), 'all'], ['Total', r => ({ n: x.t.score[r.ids[0]] || 0 }), 'all']])}<p class="note">★ = 1 point · Goal: ${x.t.opts.goal}</p>`;
}
const base = cardsView({
  game: 'scopa', best,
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
    'Take every card on the table and you make a scopa: one point. Not with the very last card. The card stays face up, sticking out of the pile, so everybody can count.', 'At the end of the round one point each for: most cards, most [coins], the seven of [coins] (settebello), the king of [coins] (re bello, unless the leader turns it off) and the best primiera. A tie gives nobody the point.',
    'Primiera: your best card in each suit, you need all four. 7 counts 21, 6 counts 18, ace 16, 5 counts 15, 4 counts 14, 3 counts 13, 2 counts 12, figures 10.', 'The first to reach the goal and lead alone wins.'],
  files: [...FILES, 'style.css'],
  note(x, id) {
    const st = x.st; if (st.hands[id] == null) return { text: 'waiting for the next round' };
    const k = st.side[id];
    return { turn: x.G.turn(x.s) === id, text: [two(st) && (id !== x.me && st.side[x.me] === k ? 'your partner' : `Team ${k + 1}`), nCards(st.piles[k].length), st.scope[k] && scope(st.scope[k])].filter(Boolean).join(' · ') };
  },
  line(x, [k, a, b, c]) {
    return ({
      start: () => `Round ${a}. Dealer: ${x.who(b)}`, lay: () => `${x.who(a)} puts down a card`, take: () => `${x.who(a)} takes ${nCards(c.length)}`, scopa: () => `${x.who(a)}: scopa`,
      end: () => `<b>Round ${a}</b>${b.map(([ids, n]) => `<span class="rl"><span>${names(x, ids)}</span> <b>+${n}</b></span>`).join('')}`, win: () => `${names(x, a)} ${a.length > 1 ? 'win' : 'wins'} the game!`,
    })[k]?.();
  },
  why,
};
