// The screens of Checkers: the board (tap a piece, then where it goes), the draw offer, the result, and the board in 3D.
import { playFor, away, scores } from '../table/view.js';
import { board, disc, sidesBar, noteOf, tick, seats3, team } from '../table/board.js';
import { sideOf } from '../table/duel.js';
import { board3d } from '../table/board3d.js';
import * as G from './game.js';

const COLOR = ['White', 'Red'];
const WHY = ['', 'Take the most pieces', 'Capture with a king', 'Take the most kings', 'Take the one that meets a king first'];
let sel = null; // the piece chosen on this phone, with the jumps already tapped: { key, path }

const key = x => `${x.t.g}.${x.st.r}.${x.st.ply}`;
const mine = x => x.st.ph === 'play' && x.G.turn(x.s) === x.me;
const rulesNow = x => G.legal(x.st.b, x.st.side, x.st.rules);
const starts = (m, path) => path.every((c, i) => m.path[i] === c);
/** The chosen piece and its jumps so far; a piece that is the only one able to move is chosen already. */
function chosen(x, L) {
  if (!mine(x)) return null;
  if (sel?.key === key(x) && L.moves.some(m => starts(m, sel.path))) return sel.path;
  const from = new Set(L.moves.map(m => m.path[0])); return from.size === 1 ? [...from] : null;
}
/** The classes of the marked cells. */
function marks(x, L) {
  const st = x.st, out = {}, add = (c, k) => { (out[c] ||= new Set()).add(k); };
  for (const c of st.last?.path || []) add(c, 'last');
  if (mine(x)) {
    const path = chosen(x, L);
    for (const m of L.moves) add(m.path[0], 'may');
    if (path) {
      for (const c of path) add(c, 'sel');
      for (const m of L.moves.filter(q => starts(q, path))) { add(m.path[path.length], 'to'); add(m.path[m.path.length - 1], 'to'); }
    }
  }
  return out;
}
/** The squares that pieces stand on, as the 3D board and the flat one show them. */
const cellsNow = st => [...st.b].map(p => (p === '.' ? null : { s: G.sideOfPiece(p), k: G.isKing(p) }));
function tap(x, c) {
  if (!mine(x)) return;
  const st = x.st, L = rulesNow(x), path = chosen(x, L), movable = L.moves.some(m => m.path[0] === c);
  const go = m => { sel = null; x.push(x.G.move(x.s, m.path)); }, pick = p => { sel = p && { key: key(x), path: p }; x.draw(); };
  if (path) {
    const all = L.moves.filter(m => starts(m, path)), next = all.filter(m => m.path[path.length] === c), ends = all.filter(m => m.path.length > path.length && m.path[m.path.length - 1] === c);
    const through = next.some(m => m.path.length > path.length + 1); // a jump on the way elsewhere comes first
    if (!through && ends.length && ends.every(m => String(m.path) === String(ends[0].path))) return go(ends[0]);
    if (next.length) return pick([...path, c]);
    if (ends.length) return x.toast('Two ways to get there: tap one jump at a time');
    if (path.length > 1 && c === path[0]) return pick(null);
  }
  if (movable) return pick([c]);
  if (G.sideOfPiece(st.b[c]) === st.side) {
    const drop = Math.max(0, ...L.all.filter(m => m.path[0] === c).map(m => m.drop));
    return x.toast(drop ? WHY[drop] : L.capture ? 'You must capture with another piece' : 'This piece cannot move');
  }
  // a capture that the rules of priority forbid
  const drop = path ? Math.max(0, ...L.all.filter(m => m.path[0] === path[0] && m.path.includes(c)).map(m => m.drop)) : 0;
  if (drop) x.toast(WHY[drop]);
}
function flat(x) {
  const st = x.st, L = st.ph === 'play' ? rulesNow(x) : null, m = L ? marks(x, L) : marks(x, { moves: [] }), n = st.n, cells = cellsNow(st);
  const path = L ? chosen(x, L) : null, gone = new Set(path && path.length > 1 ? L.moves.find(q => starts(q, path))?.taken.slice(0, path.length - 1) : []);
  return `<div translate="no">${board(n, c => [[...(m[c] || [])].join(' ') + (gone.has(c) ? ' gone' : ''), cells[c] ? disc(cells[c].s, cells[c].k) : '', !mine(x)],
    { flip: sideOf(st, x.me) === 1, cls: st.rules ? 'int' : 'ita', name: c => G.cellName(c, n) })}</div>`;
}
const title = x => {
  const st = x.st;
  if (st.ph === 'over') return st.won < 0 ? 'Draw' : st.sides[st.won].includes(x.me) ? 'You win the round!' : `${COLOR[st.won]} wins the round`;
  const id = x.G.turn(x.s); return id === x.me ? 'Your turn' : id ? `${x.who(id)}'s turn` : 'Nobody can play';
};
/** Why the round ended. `won` is the winning side or -1. */
function reason(won, why, rules) {
  const loser = COLOR[1 - won];
  if (why === 'rep') return 'Draw: the same position came three times';
  if (why === 'quiet') return rules ? 'Draw: 25 moves each with no capture and no man moved' : 'Draw: 40 moves each with no capture and no man moved';
  if (why === 'agreed') return 'Draw agreed';
  return why === 'pieces' ? `${loser} has no pieces left` : why === 'blocked' ? `${loser} cannot move` : why === 'gave' ? `${loser} gave up` : `${loser} left the table`;
}
function must(x) {
  if (!mine(x)) return '';
  const L = rulesNow(x); return L.capture ? `You must capture${L.why ? ` · ${WHY[L.why]}` : ''}` : '';
}
function colorLine(x) {
  const st = x.st, k = sideOf(st, x.me);
  if (mine(x)) return `${disc(st.side)}<span>You play ${COLOR[st.side]}</span>`;
  return `${disc(st.side)}<span>${k === st.side ? `${COLOR[st.side]} to move · your team` : k < 0 ? `${COLOR[st.side]} to move · you are waiting` : `${COLOR[st.side]} to move`}</span>`;
}
function result(x) {
  const st = x.st;
  return `<div class="result">${scores([0, 1].map(k => ({ k, who: `${disc(k)} ${team(x, k)}` })), [
    ['Pieces left', c => ({ n: G.pieces(st.b, c.k) })], ['Kings', c => ({ n: G.kings(st.b, c.k) })],
    ['This round', c => ({ n: st.won === c.k ? '+1' : '0', star: st.won === c.k })],
    ['Points', c => ({ n: Math.max(0, ...st.sides[c.k].map(id => x.t.score[id] || 0)) }), 'all'],
  ])}</div>`;
}
const count = (x, k) => { const n = G.pieces(x.st.b, k); return n === 1 ? '1 piece' : `${n} pieces`; };

/* ---------- 3D: the wall pictures ---------- */
const man = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.strokeStyle = '#2a1008'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.stroke(); };
const crown = ctx => { ctx.fillStyle = '#e0a100'; ctx.beginPath(); ctx.moveTo(-36, 24); ctx.lineTo(-44, -24); ctx.lineTo(-18, -2); ctx.lineTo(0, -34); ctx.lineTo(18, -2); ctx.lineTo(44, -24); ctx.lineTo(36, 24); ctx.fill(); };
const signs = [
  ctx => { man(ctx, -24, 16, '#f7eed6'); man(ctx, 22, -16, '#6e1327'); },
  crown,
  ctx => { for (let i = 0; i < 16; i++) { ctx.fillStyle = (i + Math.floor(i / 4)) % 2 ? '#a9774b' : '#f1e0bb'; ctx.fillRect(-48 + (i % 4) * 24, -48 + Math.floor(i / 4) * 24, 24, 24); } },
  ctx => { man(ctx, 0, 18, '#6e1327'); man(ctx, 0, 4, '#f7eed6'); },
];

export default {
  title: 'Checkers', emblem: '⛀', unit: 'points', begin: 'Start', about: 'Italian checkers or the international game on 10x10.',
  how: ['Tap a piece with a ring, then the square with a dot.', 'Capturing is compulsory. After several jumps, tap the last square or each jump in turn.',
    'A piece that reaches the far side becomes a king.', 'Who has no pieces or cannot move loses. Winning gives 1 point.'],
  once: ['offer', 'accept', 'askgive', 'give'],
  head(x) {
    const st = x.st;
    if (st.ph === 'over') return `<h1>${title(x)}</h1><p class="where">${reason(st.won, st.why, st.rules)}</p>`;
    return `<h1>${title(x)}</h1><p class="who">${colorLine(x)}</p>${must(x) ? `<p class="must">${must(x)}</p>` : ''}`;
  },
  body(x) {
    const st = x.st;
    return st.ph === 'over' ? `${result(x)}${flat(x)}` : `${sidesBar(x, k => count(x, k))}${flat(x)}`;
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} starts the next round.</p>`;
    if (!mine(x)) return playFor(x, x.G.turn(x.s));
    const asked = st.offer === 1 - st.side, sent = st.offer === st.side;
    return `${asked ? `<p class="note">${COLOR[st.offer]} offers a draw</p>` : sent ? '<p class="note">Draw offered: now make your move</p>' : ''}<div class="pair">${asked ? x.btn('accept', 'Accept the draw', 'sun') : `<button type="button" class="btn soft" data-do="offer" ${sent ? 'disabled' : ''}>Offer a draw</button>`}${x.btn('askgive', 'Give up', 'soft')}</div>`;
  },
  hud(x) {
    const st = x.st;
    return [title(x), st.ph === 'over' ? reason(st.won, st.why, st.rules) : must(x) || `${COLOR[st.side]} to move`];
  },
  note: noteOf,
  line: (x, [k, a, b, c, d, e]) => ({
    start: () => 'New round', move: () => `${x.who(a)} moved ${c}${d ? ` · ${d} taken` : ''}${e ? ' · new king' : ''}`,
    offer: () => `${x.who(a)} offers a draw`, gave: () => `${x.who(a)} gave up`, left: () => `${COLOR[a]} left the table`,
    end: () => (a < 0 ? 'The round is a draw' : `${COLOR[a]} wins the round`),
  })[k]?.(),
  why: (x, [k, won, why]) => (k === 'end' ? { why: won < 0 ? reason(won, why, x.st?.rules) : `${reason(won, why, x.st?.rules)}: 1 point to ${COLOR[won]}.` } : k === 'left' ? { why: 'The other side gets 1 point.' } : undefined),
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.r !== b.r) return x.sound('deal');
    if (b.ply > a.ply) x.sound(b.last?.taken.length ? 'shout' : 'card');
    if (b.ph === 'over' && a.ph === 'play') x.sound(b.won < 0 ? 'card' : b.sides[b.won].includes(x.me) ? 'win' : 'lose');
    else if (b.ph === 'play' && b.ply !== a.ply && x.G.turn(x.s) === x.me) setTimeout(() => x.sound('turn'), 250);
  },
  undone() { sel = null; },
  tick,
  act: {
    ...away,
    cell(x, c) { tap(x, +c); },
    offer(x) { x.push(x.G.offer(x.s)); },
    accept(x) { x.push(x.G.accept(x.s)); },
    askgive(x) { x.confirm('Give up?', 'The other side wins the round.', 'give', 'Give up', 'red', `${x.st.r}.${x.st.ply}`); },
    give(x, at) { x.closeSheet(); if (`${x.st.r}.${x.st.ply}` === at) x.push(x.G.giveUp(x.s)); },
  },
  three: {
    people: true,
    room: () => ({ game: 'dama', ratio: 1.4, paint: () => document.createElement('canvas'), signs, prop: board3d({ light: '#f1e0bb', dark: '#a9774b', pieces: ['#f7eed6', '#6e1327'] }) }),
    state(x) {
      const st = x.st, L = st.ph === 'play' ? rulesNow(x) : { moves: [] }, m = marks(x, L);
      const top = set => ['sel', 'to', 'may', 'last'].find(k => set.has(k));
      return { ...seats3(x), prop: { key: `${x.t.g}.${st.r}`, n: st.n, flip: sideOf(st, x.me) === 1, swap: !st.rules, cells: cellsNow(st),
        marks: Object.fromEntries(Object.entries(m).map(([c, set]) => [c, top(set)])), move: { k: st.ply, path: st.last?.path, taken: st.last?.taken } } };
    },
    tap(x, hit) { if (hit?.cell != null) tap(x, hit.cell); },
  },
};
