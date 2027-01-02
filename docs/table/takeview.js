// The screens the taking games (Scopa, Rubamazzo) share: `cardsView` is the hand, the table, the choice, the round's end.
import { it, paint, SIGNS, hand, rows, playFor, away, gone, fan } from './view.js';
import { value } from './take.js';

let pick = null; // the card that was tapped when there is more than one thing to do with it
const picked = x => (pick?.rev === x.t.rev && x.G.turn(x.s) === x.me ? pick.i : null);
export const cards = (list, cls = 'mid') => list.map(c => it(c, cls)).join('');
export const nCards = n => `${n} ${n === 1 ? 'card' : 'cards'}`;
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

// The cards worth a point of their own that the last move took: who took them, for everybody to see.
const gems = (cfg, x, e) => (e?.gem ?? []).filter(([, c]) => cfg.gems[c]).map(([id, c]) => [c, `<b class="gem">${id === x.me ? `You take ${cfg.gems[c].the}!` : `${x.who(id)} takes ${cfg.gems[c].the}!`}</b>`]);
const inPack = st => (st.left ? `${nCards(st.left)} left in the pack` : 'Last cards');
// The cards to take lie on the felt, so the hand never covers them.
const onTable = st => `<div class="table">${st.table.length ? cards(st.table, st.table.length > 18 ? 'sm' : st.table.length > 8 ? 'mid' : 'wide') : '<p class="where">The table is empty</p>'}</div>`;
const inPlay = st => st.table.length + Object.values(st.piles).reduce((a, p) => a + p.length, 0); // one more with every move, less after an undo

/** `cfg` brings what differs: way(x, way) → the inside of a choice button, news(x, ev) → a sentence,
    summary(x) → the round's end, short(x) → the same in one line, felt(x) → above the table, extra(x) and below(x) → under the news, seat(x, id) → for the 3D table,
    gems: { card: { the, cry } } → the names of the cards that are announced, in a sentence and as a shout. */
export function cardsView(cfg) {
  return {
    unit: 'points', begin: 'Deal',
    once: ['play', 'finish'], // not 'take': it follows the tap on the card at once, and does nothing without a chosen card
    head: x => { const st = x.st, play = st.ph === 'play'; return `<p class="where"><span>Round ${st.n}</span>${play ? ` · <span>${inPack(st)}</span>` : ''}</p><h1>${prompt(x)}</h1>${play ? `${cfg.felt?.(x) ?? ''}${onTable(st)}` : ''}`; },
    body(x) {
      const st = x.st, e = st.ev;
      const news = e ? `<div class="say ${e.k === 'scopa' || e.k === 'steal' ? 'good' : ''}"><div class="line">${it(e.c, 'sm')}<p>${gems(cfg, x, e).map(g => g[1]).join('')}${cfg.news(x, e)}</p><span class="got">${cards(e.got.slice(0, 6), 'sm')}</span></div></div>` : '';
      if (st.ph === 'over') return gems(cfg, x, e).map(([c, text]) => `<div class="say"><div class="line">${it(c, 'sm')}<p>${text}</p></div></div>`).join('') + cfg.summary(x);
      return `${news}<div class="hide3">${cfg.extra?.(x) ?? ''}${cfg.below?.(x) ?? ''}</div>`;
    },
    bar(x) {
      const st = x.st, id = x.G.turn(x.s);
      if (!id) return `${x.flat ? '' : `<p>${cfg.short(x)}</p>`}${st.win ? (x.boss ? x.btn('finish', 'Final score') : `<p>${x.who(x.C.leader(x.s))} shows the final score.</p>`) : x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`}`;
      const own = st.hands[x.me] != null, mine = own ? x.G.handOf(x.s, x.me) : [], i = picked(x), me = id === x.me;
      const ask = !own ? 'You play from the next round.' : i != null ? 'Which do you take?' : me ? 'Your turn: tap a card' : `${x.who(id)}'s turn`;
      const choice = i == null ? '' : `<div class="ways">${x.G.ways(x.s, i).map((w, k) => `<button type="button" data-do="take" data-arg="${k}">${cfg.way(x, w)}</button>`).join('')}</div>`;
      return `<p>${ask}</p>${choice}${own ? hand(mine, 'play', { on: i == null ? [] : [i], off: () => !me, cls: `hide3 ${me ? '' : 'wait'}` }) : ''}${playFor(x, id)}`;
    },
    hud: x => [prompt(x), x.st.ph === 'over' ? `Round ${x.st.n}` : inPack(x.st)],
    hear(x, a, b) {
      if (!b) return; if (!a || a.n !== b.n) { x.sound('deal'); if (x.G.turn(x.s) === x.me) setTimeout(() => x.sound('turn'), 250); return; }
      if (a.ph === b.ph && JSON.stringify(a.hands) === JSON.stringify(b.hands)) return;
      if (inPlay(b) < inPlay(a)) return x.sound('card'); // undone: nothing to announce again
      const e = b.ev, big = e?.k === 'scopa' ? 'Scopa!' : e?.k === 'steal' ? 'Stolen!' : '', gem = (e?.gem ?? []).filter(([, c]) => cfg.gems[c]);
      if (gem.length) { const id = gem[0][0]; x.V.shout(id, `<b class="cry">${id === x.me ? '' : `<small>${x.who(id)}</small>`}${[big, ...gem.map(([, c]) => cfg.gems[c].cry)].filter(Boolean).map(w => `<em>${x.tr(w)}</em>`).join('')}</b>`); }
      else if (big) x.V.shout(e.id, x.tr(big));
      if (big || gem.length) x.sound(e.k === 'steal' && e.from === x.me ? 'lose' : 'shout');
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

/* ---------- the record: the cards behind a move ---------- */
export const small = list => (list.length > 6 ? fan(list) : list.map(c => it(c, 'sm')).join(''));
/** A card laid down or taking others (Rubamazzo too). */
export function moved([k, , c, got]) {
  if (c == null) return;
  if (k === 'lay') return { cards: it(c, 'sm'), why: 'It takes nothing, so it stays on the table.' };
  if (!got?.length) return;
  return { cards: `${it(c, 'sm')}<i>→</i>${small(got)}`, why: got.length === 1 && value(got[0]) === value(c) ? 'Same value.' : `The values add up: ${got.map(value).join(' + ')} = ${value(c)}.` };
}
