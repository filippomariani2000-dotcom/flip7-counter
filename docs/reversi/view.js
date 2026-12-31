// The screen of Reversi: the board, both colours with their discs, and the board on the 3D table.
import { playFor, away, scores } from '../table/view.js';
import { board, disc, sidesBar, noteOf, tick, seats3 } from '../table/board.js';
import { board3d } from '../table/board3d.js';
import { sideOf, mover } from '../table/duel.js';
import * as G from './game.js';

const COLOURS = ['Black', 'White'];
const WHY_NOT = { taken: 'That square is taken', apart: 'Put your disc next to a disc of the other colour', open: 'No disc would turn: close a line with one of your discs' };
const discs = n => `${n} ${n === 1 ? 'disc' : 'discs'}`;
/** "34 discs to 30", the winner's number first. */
const total = (won, b, w) => (won < 0 ? `${b} discs each` : `${Math.max(b, w)} discs to ${Math.min(b, w)}`);
const mySide = x => sideOf(x.st, x.me);
const myTurn = x => mover(x.s) === x.me && !x.t.ended;
const names = (x, k) => x.st.sides[k].map(id => x.who(id)).join(', ');

function title(x) {
  const st = x.st;
  if (st.ph === 'over') return st.won < 0 ? 'A draw' : st.won === mySide(x) ? 'You win the round!' : `${COLOURS[st.won]} wins the round`;
  return myTurn(x) ? 'Your turn' : `${x.who(mover(x.s))}'s turn`;
}
function hint(x) {
  const st = x.st, k = mySide(x);
  if (st.ph === 'over') return '';
  if (myTurn(x)) return `You play ${COLOURS[k]}`;
  if (k >= 0) return `${COLOURS[st.side]} moves`;
  const q = (st.queue || []).indexOf(x.me);
  return q === 0 ? 'You play next.' : q > 0 ? 'Wait for your turn to play.' : 'You play from the next round.';
}
/** Somebody had no move and was skipped. */
function skipped(x) {
  const st = x.st, out = st.skip, next = mover(x.s); if (st.ph !== 'play' || !out || !next) return '';
  const team = st.sides[st.side].length > 1;
  const text = out === x.me ? `You cannot move: ${x.who(next)} plays again` : next === x.me ? `${x.who(out)} cannot move: you play again`
    : team ? `${x.who(out)} cannot move: ${COLOURS[st.side]} plays again` : `${x.who(out)} cannot move: ${x.who(next)} plays again`;
  return `<p class="say">${text}</p>`;
}
const results = x => scores([0, 1].map(k => ({ k, who: `${disc(k)} ${COLOURS[k]}<small>${names(x, k)}</small>` })), [
  ['Discs', c => ({ n: G.count(x.st.cells, c.k) })],
  ['Points', c => ({ n: c.k === x.st.won ? '+1' : '0', star: c.k === x.st.won })],
]);
function flat(x) {
  const st = x.st, mine = myTurn(x), may = mine && st.hints ? G.moves(st.cells, st.n, st.side) : [], turned = new Set(st.turned);
  return board(st.n, i => {
    const c = st.cells[i], last = st.last === i;
    return [`${last ? 'last' : ''} ${may.includes(i) ? 'to' : ''}`, c === '.' ? '' : disc(+c, false, turned.has(i) ? 'turned' : ''), !mine];
  }, { flip: mySide(x) === 1, cls: st.ph === 'over' ? 'end' : '', name: i => `Row ${Math.floor(i / st.n) + 1}, column ${i % st.n + 1}` });
}

function paint() {
  const c = document.createElement('canvas'); c.width = 200; c.height = 280; const g = c.getContext('2d'); g.fillStyle = '#15803d'; g.fillRect(0, 0, 200, 280);
  return c;
}
const spot = (g, colour, x, y, r) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#17171c'; g.stroke(); };
const SIGNS = [
  g => spot(g, '#17171c', 0, 0, 42), g => spot(g, '#fffdf5', 0, 0, 42),
  g => { [[-24, -24, 1], [24, -24, 0], [-24, 24, 0], [24, 24, 1]].forEach(([x, y, k]) => spot(g, k ? '#fffdf5' : '#17171c', x, y, 21)); },
  g => { spot(g, '#fffdf5', 0, 0, 42); g.fillStyle = '#17171c'; g.beginPath(); g.arc(0, 0, 42, Math.PI / 2, Math.PI * 1.5); g.fill(); },
];

const view = {
  title: 'Reversi', emblem: '⚪', unit: 'points', begin: 'Start', about: 'Trap the discs of the other colour and turn them yours.',
  how: ['Black starts. Put a disc so that discs of the other colour are trapped in a line between it and one of yours.', 'All the trapped discs turn to your colour.',
    'If you cannot move you are skipped. When nobody can move, most discs wins 1 point.', 'With more than two players: two teams, or the winner stays on.'],
  once: ['cell'],
  head(x) { return `<h1>${title(x)}</h1>${hint(x) ? `<p class="where">${hint(x)}</p>` : ''}`; },
  body(x) {
    const st = x.st, bar = sidesBar(x, k => discs(G.count(st.cells, k)));
    // at the end the table takes the place of the two boxes, which stay for the 3D view
    return st.ph === 'over' ? `<div class="hide3">${results(x)}</div><div class="only3">${bar}</div>${flat(x)}` : `${skipped(x)}${bar}${flat(x)}`;
  },
  bar(x) {
    if (x.st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} starts the next round.</p>`;
    return myTurn(x) ? '' : playFor(x, mover(x.s));
  },
  hud(x) { return [title(x), x.st.ph === 'over' ? total(x.st.won, G.count(x.st.cells, 0), G.count(x.st.cells, 1)) : hint(x)]; },
  note: noteOf,
  line(x, [k, a, b, c]) {
    if (k === 'start') return 'New game';
    if (k === 'move') return `${x.who(a)} played ${b} and turned ${discs(c)}`;
    if (k === 'pass') return `${x.who(a)} cannot move: ${x.who(b)} plays again`;
    if (k === 'round') return a < 0 ? 'The round is a draw' : `${COLOURS[a]} wins the round`;
    if (k === 'left') return `${COLOURS[a]} has left the table`;
  },
  why(x, [k, a, b, c]) {
    if (k === 'round') return { why: [total(a, b, c), a < 0 ? 'A draw: no points.' : 'Most discs wins: 1 point.'] };
    if (k === 'left') return { why: 'The other colour wins the round: 1 point.' };
  },
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.r !== b.r) return x.sound('deal');
    if (b.ph === 'over' && a.ph === 'play') return x.sound(b.won === mySide(x) ? 'win' : 'lose');
    if (a.cells === b.cells) return;
    x.sound(b.skip && b.skip !== a.skip ? 'shout' : 'card');
    if (mover(x.s) === x.me) setTimeout(() => x.sound('turn'), 350);
  },
  tick,
  act: {
    ...away,
    cell(x, i) {
      const st = x.st; if (st.ph !== 'play' || !myTurn(x)) return;
      const no = G.whyNot(st.cells, st.n, +i, st.side); if (no) return x.toast(WHY_NOT[no]);
      x.push(x.G.move(x.s, +i));
    },
  },
  three: {
    people: true,
    room: () => ({ game: 'reversi', ratio: 1.4, paint, signs: SIGNS, prop: board3d({ light: '#1f8a4c', dark: '#1b7d44', rim: '#1d1d22', pieces: ['#17171c', '#f7f4ea'], turning: true }) }),
    state(x) {
      const st = x.st, marks = {};
      if (myTurn(x) && st.hints) for (const c of G.moves(st.cells, st.n, st.side)) marks[c] = 'to';
      if (st.last != null) marks[st.last] = 'last';
      const num = st.cells.length - st.cells.split('.').length + 1;
      return { ...seats3(x), prop: { key: `${x.t.g}.${st.r}`, n: st.n, flip: mySide(x) === 1, cells: [...st.cells].map(c => (c === '.' ? null : { s: +c })), marks,
        move: { k: num - 4, path: st.last == null ? [] : [st.last], taken: st.turned } } };
    },
    tap(x, hit) { if (hit?.cell != null) view.act.cell(x, hit.cell); },
  },
};
export default view;
