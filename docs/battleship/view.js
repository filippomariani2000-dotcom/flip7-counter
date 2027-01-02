// The screens of Battleship: placing the fleet, the enemy sea to fire at, one's own sea below, and the sea in 3D.
import { playFor, away, gone } from '../table/view.js';
import { onFit } from '../table/board.js';
import { seal, open } from '../table/common.js';
import * as G from './game.js';

const SUNK = ['Sunk: carrier', 'Sunk: battleship', 'Sunk: cruiser', 'Sunk: submarine', 'Sunk: destroyer'];
const RES = (res, kind) => (res === 2 ? SUNK[kind] : res ? 'Hit!' : 'Miss');
let draft = null, pick = null, look = null, drag = null, ctx = null;

onFit('.sea.plan, .sea.enemy', (e, px) => e.style.setProperty('--fit', `${px}px`));

/* ---------- placing ---------- */
const planKey = x => `${x.t.g}.${x.st.k}`;
/** The fleet on this phone's screen: the one already sent, else the draft, random at first. */
function plan(x) {
  const st = x.st, key = planKey(x), sent = x.G.ready(x.s, x.me) ? open(x.s, x.mine()) : null;
  if (sent && G.valid(sent, st.n, st.gap)) return sent;
  if (draft?.key !== key) { const old = x.load('fleet'); draft = old?.key === key && G.valid(old.f, st.n, st.gap) ? old : { key, f: G.randomFleet(st.n, st.gap) }; x.save('fleet', draft); }
  return draft.f;
}
function setPlan(x, f) { draft = { key: planKey(x), f }; x.save('fleet', draft); x.draw(); }
/** What each cell of the board being arranged shows. */
function planCells(n, fleet, moved = -1, code = 0, bad = false) {
  const len = G.sizes(n), out = Array(n * n).fill('');
  fleet.forEach((c, i) => {
    const at = i === moved ? code : c, up = at % 2, cells = G.cellsOf(at, len[i], n) || [];
    cells.forEach((cell, k) => { out[cell] = `ship ${up ? 'up' : 'across'} ${k === 0 ? 'bow' : ''} ${k === len[i] - 1 ? 'stern' : ''} ${i === moved ? (bad ? 'bad' : 'move') : ''}`; });
  });
  return out;
}
/** Turns ship i about the tapped cell, or as near to there as it fits. */
export function turned(fleet, i, cell, n, gap) {
  const len = G.sizes(n)[i], code = fleet[i], up = code % 2, c = code >> 1, k = Math.max(0, up ? Math.floor(cell / n) - Math.floor(c / n) : cell - c);
  const px = cell % n, py = Math.floor(cell / n), want = up ? { x: px - k, y: py } : { x: px, y: py - k }, turn = 1 - up;
  let best = null, far = 1e9;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const next = (y * n + x) * 2 + turn, d = Math.abs(x - want.x) + Math.abs(y - want.y) + (x + y * n) / 1e4;
    if (d < far && G.fits(fleet, i, next, n, gap)) { far = d; best = next; }
  }
  return best != null && len ? best : null;
}
function paintPlan(cells) { document.querySelectorAll('#plan [data-p]').forEach(e => { e.className = `c ${cells[+e.dataset.p]}`; }); }
function moveDrag(e) {
  const x = ctx, el = document.elementFromPoint(e.clientX, e.clientY)?.closest('#plan [data-p]'); if (!el) return;
  const { n, gap } = x.st, cell = +el.dataset.p; if (cell === drag.cell && !drag.moved) return;
  drag.moved = true;
  const len = G.sizes(n)[drag.i], up = drag.code % 2, along = up ? Math.floor(cell / n) : cell % n, start = Math.max(0, Math.min(n - len, along - drag.off));
  drag.to = (up ? start * n + cell % n : Math.floor(cell / n) * n + start) * 2 + up;
  drag.ok = G.fits(drag.fleet, drag.i, drag.to, n, gap);
  paintPlan(planCells(n, drag.fleet, drag.i, drag.to, !drag.ok));
}
function endDrag(e) {
  const d = drag, x = ctx; if (!d || e.pointerId !== d.id) return; drag = null;
  if (x.st?.ph !== 'place' || x.G.ready(x.s, x.me)) return;
  const { n, gap } = x.st, f = [...d.fleet];
  if (e.type === 'pointerup' && !d.moved) { const next = turned(f, d.i, d.cell, n, gap); if (next == null) x.toast('No room to turn it'); else f[d.i] = next; }
  else if (e.type === 'pointerup' && d.ok) f[d.i] = d.to;
  paintPlan(planCells(n, f)); setPlan(x, f);
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest?.('#plan [data-p]'), x = ctx; if (!el || !x || drag || x.st?.ph !== 'place' || x.G.ready(x.s, x.me)) return;
    const { n } = x.st, fleet = [...plan(x)], cell = +el.dataset.p, len = G.sizes(n), i = fleet.findIndex((c, j) => G.cellsOf(c, len[j], n).includes(cell)); if (i < 0) return;
    e.preventDefault(); drag = { id: e.pointerId, i, cell, fleet, code: fleet[i], off: G.cellsOf(fleet[i], len[i], n).indexOf(cell), moved: false, ok: false, to: fleet[i] };
  });
  document.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) moveDrag(e); });
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);
}

/* ---------- seas ---------- */
/** A grid with letters and numbers; `cell(c)` gives [class, attributes]. With `tag` 'button' the cells can be tapped. */
function grid(n, cell, cls = '', tag = 'span', id = '') {
  let h = `<div class="sea ${cls}" ${id ? `id="${id}"` : ''} style="--n:${n}"><i></i>${Array.from({ length: n }, (_, i) => `<i>${'ABCDEFGHIJ'[i]}</i>`).join('')}`;
  for (let y = 0; y < n; y++) {
    h += `<i>${y + 1}</i>`;
    for (let i = 0; i < n; i++) { const c = y * n + i, [k, a = ''] = cell(c); h += `<${tag} ${tag === 'button' ? 'type="button"' : ''} class="c ${k}" ${a}></${tag}>`; }
  }
  return h + '</div>';
}
/** How one cell of a sea looks in the battle; `show` uncovers the ships still afloat. */
function lookOf(x, id, show) {
  const st = x.st, v = G.sea(x.s, st, id), at = {};
  for (const q of v.ships) q.cells.forEach((c, k) => { at[c] = { q, k }; });
  return c => {
    const h = at[c], shot = G.fired(st.shots[id], c), last = st.last?.at === id && st.last.c === c ? 'last' : '';
    const ship = h && (show || h.q.sunk) ? `ship ${h.q.code % 2 ? 'up' : 'across'} ${h.k === 0 ? 'bow' : ''} ${h.k === h.q.len - 1 ? 'stern' : ''}` : '';
    return `${ship} ${shot ? (h ? 'hit' : 'miss') : ''} ${h?.q.sunk ? 'sunk' : ''} ${last}`;
  };
}
/** Whose sea is in front of this player. */
function viewed(x) {
  const st = x.st, key = `${x.t.g}.${st.r}.${st.shot}`, others = st.order.filter(id => id !== x.me), alive = others.filter(id => G.live(x.s, st, id));
  if (look?.key === key && others.includes(look.id) && (st.turn !== x.me || alive.includes(look.id))) return look.id;
  if (st.turn === x.me && st.ph === 'battle') return G.target(x.s, st, x.me);
  if (st.last && st.last.at !== x.me) return st.last.at;
  if (st.order.includes(x.me)) return G.target(x.s, st, x.me);
  return alive[0] || others[0];
}
const pickKey = x => `${x.t.g}.${x.st.r}.${x.st.shot}.${viewed(x)}`;
const marked = x => (x.st.turn === x.me && pick?.key === pickKey(x) && !G.fired(x.st.shots[viewed(x)], pick.c) ? pick.c : null);
const ships = (x, id) => `<div class="fleet">${G.sea(x.s, x.st, id).ships.map(q => `<span class="sil ${q.sunk ? 'sunk' : ''}"><b>${'<i></i>'.repeat(q.len)}</b><small>${G.SHIPS[q.kind]}</small></span>`).join('')}</div>`;
function news(x) {
  const l = x.st.last; if (!l) return '';
  const many = x.st.order.length > 2, who = l.by === x.me ? (many ? `You fired at ${G.cellName(l.c, x.st.n)} in ${x.who(l.at)}'s sea` : `You fired at ${G.cellName(l.c, x.st.n)}`)
    : many ? (l.at === x.me ? `${x.who(l.by)} fired at ${G.cellName(l.c, x.st.n)} in your sea` : `${x.who(l.by)} fired at ${G.cellName(l.c, x.st.n)} in ${x.who(l.at)}'s sea`) : `${x.who(l.by)} fired at ${G.cellName(l.c, x.st.n)}`;
  return `<p class="shot r${l.res}"><b>${RES(l.res, l.kind)}</b> <span>${who}</span></p>`;
}
const title = x => {
  const st = x.st;
  if (st.ph === 'place') return !st.order.includes(x.me) ? 'The fleets are getting ready' : x.G.ready(x.s, x.me) ? 'Waiting for the others' : 'Place your ships';
  if (st.ph === 'over') return !st.won ? 'Nobody is left' : st.won === x.me ? 'You win the round!' : `${x.who(st.won)} wins the round`;
  return st.turn === x.me ? 'Your turn' : `${x.who(st.turn)}'s turn`;
};
function hint(x) {
  const st = x.st;
  if (!st.order.includes(x.me)) return 'You play from the next round.';
  if (!G.live(x.s, st, x.me)) return 'Your fleet is sunk. Watch the battle.';
  if (st.turn !== x.me) return '';
  return st.order.filter(id => id !== x.me && G.live(x.s, st, id)).length > 1 ? 'Choose whose sea, then a cell' : 'Tap a cell, then fire';
}
function seaPicker(x) {
  const st = x.st, others = st.order.filter(id => id !== x.me); if (others.length < 2) return '';
  return x.names('sea', others, { on: viewed(x), off: id => st.turn === x.me && !G.live(x.s, st, id), note: id => (G.live(x.s, st, id) ? '' : 'out') });
}
function results(x) {
  const st = x.st;
  return `<div class="all">${st.order.map(id => { const [n, h] = st.stat[id] || [0, 0]; return `<div class="${st.won === id ? 'won' : ''}"><p><b>${x.who(id)}</b> <span>${st.won === id ? '+1 point' : st.gone.includes(id) ? 'left' : 'sunk'}</span></p>${grid(st.n, c => [lookOf(x, id, true)(c)], 'tiny')}<small>Hits: ${h} of ${n}</small></div>`; }).join('')}</div>`;
}

export default {
  title: 'Battleship', emblem: '🚢', unit: 'points', begin: 'Start', about: 'Find and sink the hidden fleets.',
  how: ['Everyone places a fleet on their own phone: drag a ship to move it, tap it to turn it.', 'In turn, choose a cell of another sea and fire. The phones say hit, miss or sunk.',
    'With more players you choose whose sea to fire at. Who loses every ship is out.', 'The last fleet afloat wins the round and gets 1 point.'],
  once: ['fire', 'ready', 'unready', 'force'],
  head(x) {
    const st = x.st;
    if (st.ph === 'place') return `<h1>${title(x)}</h1>${st.order.includes(x.me) ? (x.G.ready(x.s, x.me) ? '' : '<p class="where">Drag to move, tap to turn</p>') : '<p class="where">You play from the next round.</p>'}`;
    if (st.ph === 'over') return `<h1>${title(x)}</h1>`;
    return `<h1>${title(x)}</h1>${news(x)}${hint(x) ? `<p class="where">${hint(x)}</p>` : ''}`;
  },
  body(x) {
    const st = x.st;
    if (st.ph === 'place') {
      if (!st.order.includes(x.me)) return '';
      const cells = planCells(st.n, plan(x));
      return grid(st.n, c => [cells[c], `data-p="${c}" aria-label="${G.cellName(c, st.n)}"`], `plan ${x.G.ready(x.s, x.me) ? 'set' : ''}`, 'button', 'plan');
    }
    if (st.ph === 'over') return results(x);
    const id = viewed(x), mine = st.order.includes(x.me), aim = marked(x), my = st.turn === x.me, cell = lookOf(x, id, false);
    const enemy = grid(st.n, c => { const k = cell(c), done = G.fired(st.shots[id], c); return [`${k} ${aim === c ? 'mark' : ''}`, `data-do="aim" data-arg="${c}" aria-label="${G.cellName(c, st.n)}" ${!my || done ? 'disabled' : ''}`]; }, 'enemy', 'button');
    const own = mine ? grid(st.n, c => [lookOf(x, x.me, true)(c)], 'own') : '';
    return `${seaPicker(x)}<div class="hide3"><p class="where seaname">${x.who(id)}'s sea</p>${enemy}</div>${ships(x, id)}${mine ? `<div class="hide3"><p class="where seaname">Your fleet</p>${own}</div>` : ''}`;
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'place') {
      if (!st.order.includes(x.me)) return x.boss ? x.btn('force', 'Start the battle') : '';
      if (!x.G.ready(x.s, x.me)) return `<div class="two">${x.btn('shuffle', 'Shuffle', 'soft')}${x.btn('ready', 'Ready')}</div>`;
      const late = G.late(x.s);
      return `<p>Ready: ${st.order.filter(id => x.C.here(x.s, id)).length - late.length} of ${st.order.filter(id => x.C.here(x.s, id)).length}</p>${x.boss && late.length ? x.btn('force', 'Start without the others') : ''}${x.btn('unready', 'Change my ships', 'soft')}`;
    }
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} starts the next round.</p>`;
    if (st.turn === x.me) { const c = marked(x); return `<button type="button" class="btn fire" data-do="fire" ${c == null ? 'disabled' : ''}>${c == null ? 'Choose a cell' : `Fire at ${G.cellName(c, st.n)}`}</button>`; }
    return playFor(x, st.turn);
  },
  hud(x) { const l = x.st.last; return [title(x), x.st.ph !== 'battle' ? '' : l ? `${G.cellName(l.c, x.st.n)} · ${RES(l.res, l.kind)}` : hint(x)]; },
  note(x, id) {
    const st = x.st; if (!st.order.includes(id)) return { text: 'waiting for the next round' };
    if (st.ph === 'place') return { text: x.G.ready(x.s, id) ? 'ready' : 'placing ships' };
    const v = G.sea(x.s, st, id), out = st.gone.includes(id) || v.down;
    return { turn: st.ph === 'battle' && st.turn === id, out, text: out ? 'out' : `Ships: ${v.ships.filter(q => !q.sunk).length} of ${v.ships.length}` };
  },
  line: (x, [k, id, at, cell, res, kind]) => ({ start: () => 'New battle', shot: () => `${x.who(id)} fired at ${cell} in ${x.who(at)}'s sea · ${RES(res, kind)}`, round: () => `${x.who(id)} wins the round`, gone: () => `${x.who(id)} has left: the fleet is out` })[k]?.(),
  why: (x, [k, , gone]) => (k === 'round' ? { why: gone === 0 ? 'Every ship of the others is sunk: 1 point.' : 'The last fleet afloat gets 1 point.' } : undefined),
  hear(x, a, b) {
    if (!b) return;
    if (b.ph === 'place' && a?.ph !== 'place') return x.sound('deal');
    const l = b.last, news_ = l && a?.shot !== b.shot && b.shot > (a?.shot || 0);
    if (news_) { x.sound(l.res ? (l.at === x.me ? 'lose' : 'shout') : 'card'); if (l.res === 2) x.V.shout(l.at, x.tr(SUNK[l.kind])); }
    if (b.ph === 'over' && a?.ph === 'battle') x.sound(b.won === x.me ? 'win' : 'lose');
    else if (b.ph === 'battle' && b.turn === x.me && (a?.turn !== x.me || a?.ph !== 'battle')) setTimeout(() => x.sound('turn'), 250);
  },
  after(x) { ctx = x; },
  undone() { pick = null; },
  tick(x) {
    ctx = x; if (!x.boss) return;
    const st = x.st;
    if (st.ph === 'place' && !G.late(x.s).length && st.order.filter(id => x.C.here(x.s, id)).length >= G.MIN) x.push(x.G.battle(x.s));
    else if (x.G.goners(x.s).length) x.push(x.G.sweep(x.s));
    else gone(x);
  },
  act: {
    ...away,
    shuffle(x) { setPlan(x, G.randomFleet(x.st.n, x.st.gap)); },
    ready(x) { if (x.st.ph === 'place') x.say(seal(x.s, plan(x))); },
    unready(x) { if (x.st.ph !== 'place') return; draft = { key: planKey(x), f: plan(x) }; x.save('fleet', draft); x.say(0); },
    force(x) { x.push(x.G.battle(x.s, true)); },
    sea(x, id) { look = { key: `${x.t.g}.${x.st.r}.${x.st.shot}`, id }; x.draw(); },
    aim(x, c) { if (x.st.turn !== x.me) return; pick = { c: +c, key: pickKey(x) }; x.draw(); },
    fire(x) { const c = marked(x); if (c == null) return; const at = viewed(x); pick = null; x.push(x.G.fire(x.s, c, at)); },
  },
  three: {
    room: async () => ({ module: await import('./sea3d.js'), paint: () => document.createElement('canvas') }),
    when: x => x.st.ph !== 'place',
    state(x) {
      const st = x.st, over = st.ph === 'over', mine = st.order.includes(x.me), id = viewed(x);
      const board = (who, show, title) => {
        const v = G.sea(x.s, st, who), bits = st.shots[who], all = Array.from({ length: st.n * st.n }, (_, c) => c).filter(c => G.fired(bits, c)), full = new Set(v.ships.flatMap(q => q.cells));
        return { id: who, title, ships: v.ships.filter(q => show || q.sunk).map(q => ({ code: q.code, len: q.len, kind: q.kind, sunk: q.sunk })), hits: all.filter(c => full.has(c)), misses: all.filter(c => !full.has(c)) };
      };
      return { key: `${x.t.g}.${st.r}`, n: st.n, enemy: board(id, over, `${x.whoText(id)}'s sea`), own: mine ? board(x.me, true, 'Your fleet') : null,
        mark: marked(x), focus: !over && mine && st.turn !== x.me && G.live(x.s, st, x.me) ? 'own' : 'enemy',
        shot: st.last ? { k: st.shot, at: st.last.at, c: st.last.c, res: st.last.res } : { k: 0 } };
    },
    tap(x, hit) { if (hit?.cell != null && x.st.ph === 'battle' && x.st.turn === x.me && !G.fired(x.st.shots[viewed(x)], hit.cell)) { pick = { c: hit.cell, key: pickKey(x) }; x.draw(); } },
  },
};
