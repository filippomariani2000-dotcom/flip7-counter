// The screens of Memory, inside the shell of the party games.
import { playFor, away, gone, it, paint as italian, stacks, heapTag } from '../table/view.js';
import { onFit } from '../table/board.js';
import { PICTURES, turn, found, pairsOf, winners } from './game.js';

const INK = ['#d63b2f', '#1e8a50', '#6b3fa0', '#c26a00', '#0b6f7c', '#b3196b', '#2b4fbf', '#6b4423'];
const ink = (st, id) => INK[st.order.indexOf(id) % INK.length];
const italianCard = v => v >= 300;
const emoji = v => PICTURES[Math.floor(v / 100)]?.[v % 100] || '?';
const face = v => (italianCard(v) ? it(v - 300) : `<span class="pic">${emoji(v)}</span>`);
const initial = (x, id) => x.esc([...x.whoText(id)][0].toUpperCase());
const pairs = n => (n === 1 ? '1 pair' : `${n} pairs`);
/** The pairs somebody has found, the last one on top. */
const pileOf = (x, id) => {
  const n = pairsOf(x.st, id), v = x.st.got.filter(g => x.st.order[g[3]] === id).at(-1)?.[2];
  return { who: x.who(id), me: id === x.me, turn: turn(x.s) === id, n: n * 2, v, card: v == null ? '' : `<span class="mini">${face(v)}</span>`, text: pairs(n) };
};
/** Columns of the flat grid: Italian cards are tall, so more of them fit side by side. */
const columns = (size, tall) => (size <= 24 ? 4 : tall && size > 36 ? 8 : 6);
/** The flat grid takes the room it has. Sideways and on wide screens it may take more columns, if the cards get bigger. */
onFit('.mem', (e, H) => {
  const size = e.childElementCount, tall = e.classList.contains('tall'), W = e.clientWidth, g = 5, base = columns(size, tall);
  const at = cols => { const rows = Math.ceil(size / cols), w = (W - (cols - 1) * g) / cols, h = (H - (rows - 1) * g) / rows, cw = Math.floor(Math.min(w, h * (tall ? 0.625 : 1.15))); return { cols, rows, cw, ch: Math.floor(tall ? cw * 1.6 : Math.min(h, cw * 1.3)) }; };
  const area = n => n.cw * n.ch * (size % n.cols ? 1 : 1.12); // full rows look better
  let best = at(base);
  if (innerWidth > innerHeight) for (let c = base + 1; c <= 13; c++) { const n = at(c); if (area(n) > area(best) * 1.05) best = n; }
  for (const [k, v] of [['--cols', best.cols], ['--rows', best.rows], ['--cw', `${best.cw}px`], ['--ch', `${best.ch}px`]]) e.style.setProperty(k, v);
}, { bar: 20, min: 200 });
/** Columns on the 3D table, so that the grid is about as wide as it is deep. */
const wide = size => (size === 16 ? 4 : 6);
const shown = st => Object.fromEntries(st.up);

function grid(x) {
  const st = x.st, up = shown(st), got = found(st), mine = turn(x.s) === x.me;
  const tall = italianCard(st.up[0]?.[1] ?? st.got[0]?.[2] ?? x.t.opts.set * 100), cols = columns(st.size, tall), rows = Math.ceil(st.size / cols);
  return `<div class="mem hide3 ${tall ? 'tall' : ''} ${x.boss && !mine && st.ph === 'play' ? 'barred' : ''}" style="--cols:${cols};--rows:${rows}">${Array.from({ length: st.size }, (_, i) => {
    if (got[i]) { const [v, id] = got[i]; return `<span class="mc got" style="--ink:${ink(st, id)}">${face(v)}<b>${initial(x, id)}</b></span>`; }
    const v = up[i];
    return v == null ? `<button type="button" class="mc down" data-do="turnup" data-arg="${i}" aria-label="Card ${i + 1}" ${mine ? '' : 'disabled'}></button>`
      : `<button type="button" class="mc up ${st.last === i ? 'turning' : ''}" data-do="turnup" data-arg="${i}" ${mine && st.up.length === 2 ? '' : 'disabled'}>${face(v)}</button>`;
  }).join('')}</div>`;
}
function summary(x) {
  const st = x.st, ids = [...st.order].sort((a, b) => pairsOf(st, b) - pairsOf(st, a));
  return `<table><thead><tr><th></th><th>Player</th><th>This round</th><th>Total</th></tr></thead><tbody>${ids.map((id, i) => `<tr class="${winners(st).includes(id) ? 'win' : ''}"><td>${1 + ids.findIndex(o => pairsOf(st, o) === pairsOf(st, id))}</td><td>${x.who(id)}</td><td>${pairsOf(st, id)}</td><td>${x.t.score[id] || 0}</td></tr>`).join('')}</tbody></table>`;
}
const winText = x => { const w = winners(x.st); return w.length === 1 ? (w[0] === x.me ? 'You win the round!' : `${x.who(w[0])} wins the round`) : `${w.map(x.who).join(' and ')} tie the round`; };
const prompt = x => { const id = turn(x.s); return x.st.ph === 'over' ? winText(x) : id === x.me ? 'Your turn' : `${x.who(id)}'s turn`; };

/* the record: a pair is shown, a miss never is (that would help remembering) */
const little = v => (italianCard(v) ? it(v - 300, 'sm') : `<span style="font-size:30px">${emoji(v)}</span>`);
function why(x, [k, , b, c]) {
  if (k === 'pair' && b != null) return { cards: little(b) + little(b), why: c ? 'Two equal cards: 1 point.' : 'Two equal cards: 1 point and another turn.' };
  if (k === 'over' && c) return { why: [...c].sort((p, q) => q[1] - p[1]).map(([id, n]) => `${x.who(id)}: ${pairs(n)}.`) };
}
export default {
  title: 'Memory', emblem: '🧠', unit: 'points', begin: 'Deal', about: 'Find the pairs, the same cards on every phone.',
  how: ['The cards lie face down, the same on every phone.', 'On your turn, turn two cards. A pair scores 1 point and you go on.', 'No pair: the turn passes. The two cards stay visible until the next player turns a card, so remember them.', 'When all pairs are found, whoever has the most wins the round. Points add up over the rounds.'],
  head(x) {
    const st = x.st, left = st.size / 2 - st.got.length;
    return `<p class="now">${prompt(x)}</p><p class="where">${st.ph === 'over' ? `Round ${st.n} is over` : left === 1 ? '1 pair left' : `${left} pairs left`}</p>`;
  },
  body(x) { return `${x.st.ph === 'over' ? summary(x) : ''}${grid(x)}<div class="hide3 keep">${stacks([...x.st.order].sort((a, b) => (b === x.me) - (a === x.me)).map(id => pileOf(x, id)))}</div>${x.st.order.includes(x.me) ? '' : '<p>You play from the next round.</p>'}`; },
  bar(x) {
    const st = x.st, id = turn(x.s);
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} starts the next round.</p>`;
    if (id === x.me) return x.flat ? '' : '<p>Your turn: tap a card</p>';
    return `${x.flat ? '' : `<p>${x.who(id)}'s turn</p>`}${playFor(x, id)}`;
  },
  hud(x) { const st = x.st, left = st.size / 2 - st.got.length; return [prompt(x), left === 1 ? '1 pair left' : `${left} pairs left`]; },
  note(x, id) {
    const st = x.st; if (!st.order.includes(id)) return { text: 'waiting for the next round' };
    return { turn: turn(x.s) === id, text: pairs(pairsOf(st, id)), html: `<span class="dot" style="background:${ink(st, id)}">${initial(x, id)}</span>` };
  },
  why,
  line: (x, [k, a, b]) => ({
    start: () => `Round ${a}`, pair: () => `${x.who(a)} finds a pair`, miss: () => `${x.who(a)} finds no pair`,
    over: () => `${a.map(x.who).join(' and ')}: most pairs, ${b}`,
  })[k]?.(),
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.deck !== b.deck) x.sound('deal');
    else if (b.ph === 'over' && a.ph === 'play') x.sound(winners(b).includes(x.me) ? 'win' : 'card');
    else if (b.got.length > a.got.length) x.sound('chips');
    else if (b.last !== a.last || b.up.length !== a.up.length) x.sound('card');
    if (b.ph === 'play' && turn(x.s) === x.me && (!a || a.turn !== b.turn || a.deck !== b.deck)) setTimeout(() => x.sound('turn'), 200);
  },
  tick: gone,
  act: { ...away, turnup: (x, i) => x.push(x.G.flip(x.s, +i)) },
  three: {
    people: true, when: x => x.st.size <= 36, // more cards than this are too small to tap on a phone
    room: () => ({ game: 'memory', ratio: 1.25, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, id = turn(x.s), up = shown(st), got = found(st), per = wide(st.size);
      const cards = Array.from({ length: st.size }, (_, i) => (got[i] ? undefined : up[i] ?? null));
      return { me: x.me, hand: `${x.t.g}.${st.n}`, live: true, pot: 0, nopack: true, heaps: 'rim',
        rows: Array.from({ length: Math.ceil(st.size / per) }, (_, r) => cards.slice(r * per, (r + 1) * per)),
        won: st.ph === 'over' ? { key: `${x.t.g}.${st.n}`, by: Object.fromEntries(winners(st).map(w => [w, 1])), plain: 1 } : null,
        seats: x.C.seats(x.s).map(p => ({ id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: x.points(x.t.score[p.id] || 0), bet: 0, away: !st.order.includes(p.id), turn: id === p.id,
          state: st.order.includes(p.id) && pairsOf(st, p.id) ? `<span class="up">${pairs(pairsOf(st, p.id))}</span>` : '', cards: null,
          heap: st.order.includes(p.id) && pairsOf(st, p.id) ? { n: pairsOf(st, p.id) * 2, c: pileOf(x, p.id).v, html: heapTag(pileOf(x, p.id)) } : null })) };
    },
    tap(x, hit) { if (hit?.row != null && x.st.ph === 'play' && turn(x.s) === x.me) x.push(x.G.flip(x.s, hit.row * wide(x.st.size) + hit.i)); },
  },
};

/** A card for the 3D table: the picture large on white with a coloured border. */
function paint(v) {
  const e = document.createElement('canvas'); e.width = 200; e.height = 250; const c = e.getContext('2d');
  c.fillStyle = v == null ? '#0878b5' : '#fff'; c.fillRect(0, 0, 200, 250);
  c.strokeStyle = v == null ? '#fff' : '#ffb000'; c.lineWidth = 14; c.strokeRect(9, 9, 182, 232);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (v == null) { c.fillStyle = '#fff'; c.font = '900 130px Nunito,system-ui,sans-serif'; c.fillText('?', 100, 132); }
  else if (italianCard(v)) c.drawImage(italian(v - 300), 27, 9, 145, 232);
  else { c.font = '140px system-ui,sans-serif'; c.fillText(emoji(v), 100, 134); }
  return e;
}
const SIGNS = ['🐶', '🍓', '🚀', '🌻'].map(t => c => { c.font = '110px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 6); });
