// The screens of Lagoon Mystery: the island, asking and answering, the cards seen, the notebook and the accusation.
import { playFor, away, gone } from '../table/view.js';
import { open } from '../table/common.js';
import { pic, island, SPOTS, DSPOTS, paths, stepAt, die } from './art.js';
import * as G from './game.js';

const INK = ['#e4572e', '#2f6fdb', '#f2b632', '#8a3fb0', '#1f9d61', '#d6407f', '#16a3b8', '#7a5230', '#55606b'];
const KINDS = ['Suspects', 'Objects', 'Places'];
/** How the evening began, one for each round, and why each suspect would have done it. */
const OPENINGS = ['The band stopped in the middle of a waltz. Ottavio Lumi never heard the last note.', 'Ottavio Lumi had promised a firework nobody would forget. It never took off.', 'Twelve strokes from the bell tower, then the dark. Somebody had been counting them.', 'The fog came in with the tide, and with it a cry. Nobody has left the island since.'];
const MOTIVES = ['Ottavio had promised her the last act, then gave it to a rocket.', 'Ottavio knew what was really in the doctor\'s bottles.', 'His fireworks cracked her finest glass, every single year.', 'Ottavio wanted a bridge where the ferry has always worked.', 'He had won her salt store at cards, and was coming for the keys.', 'He told the whole market how old that fish was.', 'Ottavio had cut the strings of his best puppet, for a joke.'];
let tab = 'map', stood = null, sel = { key: '', c: [] }, acc = [null, null, null], was = '';

/* ---------- small pieces ---------- */
const me = x => G.teamOf(x.st, x.me);
const team = (x, j) => (x.st.teams[j].length ? x.st.teams[j].map(id => x.who(id)).join(' + ') : 'The caretaker');
const disc = (x, j, cls = '') => `<i class="disc ${cls}" style="--c:${INK[j % INK.length]}" title="${team(x, j)}">${x.st.teams[j].length ? x.esc([...x.whoText(x.st.teams[j][0])].slice(0, 2).join('')) : '🔑'}</i>`;
const mini = c => `<span class="mini">${pic(c)}<b>${G.CARDS[c]}</b></span>`;
/** The little figure of a team on the map. */
const pawn = (x, j, now) => `<span class="pawn ${now ? 'now' : ''}" data-j="${j}">${disc(x, j)}<svg viewBox="0 0 24 11" aria-hidden="true"><path d="M1 9Q4 3 7 5Q12-3 17 5q3-2 6 4q-11-4-22 0z" fill="#15191d" stroke="#e3b23c" stroke-width="1.200"/></svg></span>`;
const card = (c, more = '', tag = 'div', attr = '', cls = '') => `<${tag} class="kard k${G.kindOf(c)} ${cls}" ${attr}>${pic(c)}<b>${G.CARDS[c]}</b>${G.kindOf(c) === 0 ? `<small>${G.TRADES[c]}</small>` : ''}${more}</${tag}>`;
const my = x => x.st.ph !== 'over' && G.turn(x.s) === x.me;
const answering = x => x.st.ph === 'show' && x.st.q.by === me(x);

/* ---------- the notebook: what is certain, and the marks of this player ---------- */
const bookKey = x => `${x.t.g}.${x.st.r}.${x.s.code}`;
const marks = x => { const b = x.load('book'); return b?.key === bookKey(x) ? b.m : {}; };
function book(x) {
  const has = G.facts(x.s, x.st, me(x), x.st.notes), m = marks(x);
  return { has, v: has.map((r, c) => r.map((f, j) => f || m[`${c}.${j}`] || 0)) };
}
/** Who holds this card according to the notebook: a team, or -1. */
const holder = (v, c) => v[c].indexOf(1);
const isOpen = (x, c) => !!x.st.open?.includes(c);
const sureOf = (x, v, k) => G.found(v, k, x.st.open);
const shutOut = (x, v, c) => holder(v, c) >= 0 || isOpen(x, c);
function picker(x, kind, chosen, act, v) {
  return `<div class="pick">${G.of(kind).map(c => { const j = holder(v, c), own = j >= 0 && j === me(x);
    return card(c, isOpen(x, c) ? '<em>open</em>' : j < 0 ? '' : `<em>${own ? 'yours' : disc(x, j)}</em>`, 'button', `type="button" data-do="${act}" data-arg="${c}" aria-pressed="${chosen === c}"`, shutOut(x, v, c) ? 'held' : ''); }).join('')}</div>`;
}
function notebook(x) {
  const { has, v } = book(x), n = x.st.teams.length, sure = [0, 1, 2].map(k => sureOf(x, v, k));
  const cell = (c, j) => { const f = has[c][j], a = v[c][j]; return `<td><button type="button" class="${f ? 'sure' : ''} ${a === 1 ? 'yes' : a === -1 ? 'no' : a ? 'may' : ''}" data-do="mark" data-arg="${c}.${j}" aria-label="${G.CARDS[c]}">${a === 1 ? '✓' : a === -1 ? '×' : a ? '?' : ''}</button></td>`; };
  return `<table class="book" style="--n:${n}"><colgroup><col>${x.st.teams.map(() => `<col style="width:${Math.min(44, Math.floor(230 / n))}px">`).join('')}</colgroup>${KINDS.map((k, i) => `<tbody><tr><th>${k} <small>${sure[i] != null ? 'found!' : `${G.of(i).filter(c => !shutOut(x, v, c)).length} left`}</small></th>${x.st.teams.map((_, j) => `<th>${disc(x, j, j === me(x) ? 'mine' : '')}</th>`).join('')}</tr>${G.of(i).map(c => `<tr class="${shutOut(x, v, c) ? 'held' : sure[i] === c ? 'hot' : ''}"><th>${pic(c)}<span>${G.CARDS[c]}</span></th>${v[c].map((_, j) => cell(c, j)).join('')}</tr>`).join('')}</tbody>`).join('')}</table>
    <p class="note">Tap a cell to change it: × does not have it, ✓ has it, ? maybe. Only you see this.</p>${x.st.asks.length ? `<h2>All the questions</h2><div class="asks">${[...x.st.asks].reverse().map(a => talk(x, a)).join('')}</div>` : ''}`;
}

/* ---------- a question and its answers ---------- */
function talk(x, a, wait = false, big = false) {
  const [i, c0, c1, c2, by, sealed] = a, n = x.st.teams.length, none = [], mine = me(x);
  for (let k = 1; k < n && (i + k) % n !== by; k++) none.push((i + k) % n);
  const seen = sealed && mine >= 0 && (mine === i || mine === by) ? open(x.s, sealed) : null;
  return `<div class="talk"><p>${disc(x, i)}<b>${mine === i ? 'You asked about' : `${team(x, i)} asked about`}</b></p><div class="three">${[c0, c1, c2].map(c => `<div class="${seen === c ? 'seen' : ''}">${pic(c)}<b>${G.CARDS[c]}</b></div>`).join('')}</div>
    <ul>${none.map(j => `<li>${disc(x, j)}<span>${j === mine ? 'You have nothing' : `${team(x, j)} has nothing`}</span></li>`).join('')}${by < 0 ? '<li><b>Nobody has any of them!</b></li>' : `<li class="by">${disc(x, by)}<b>${wait ? (by === mine ? 'You have to show a card' : `${team(x, by)} is choosing a card`) : by === mine ? 'You showed a card' : mine === i ? `${team(x, by)} showed you` : `${team(x, by)} showed a card`}</b>${seen != null && !big ? mini(seen) : ''}</li>`}</ul>${seen != null && big ? `<div class="reveal">${card(seen)}<p>So it is not the solution.</p></div>` : ''}</div>`;
}
const latest = x => { const q = x.st.q; return x.st.ph === 'show' ? talk(x, [q.i, ...q.c, q.by, 0], true) : x.st.asks.length ? talk(x, x.st.asks.at(-1), false, x.st.ph === 'done' && !!x.st.q && x.st.turn === me(x)) : ''; };

/** The wrong accusations so far: everybody heard them. */
const charges = x => x.st.acc.map(([i, ...c]) => `<div class="talk"><p>${disc(x, i)}<b>${team(x, i)} accused and was wrong</b></p><div class="three">${c.map(k => `<div>${pic(k)}<b>${G.CARDS[k]}</b></div>`).join('')}</div></div>`).reverse().join('');

/* ---------- the island ---------- */
/** Places that somebody is known to hold are crossed out on the map too. */
const crossed = x => { const v = me(x) >= 0 ? book(x).v : null; return p => (v && shutOut(x, v, 14 + p) ? 'known' : ''); };
const diced = x => x.st.walk === G.DICE;
const total = st => st.roll[0] + st.roll[1];
/** The island with paths and steps, for playing with dice. */
function trail(x) {
  const st = x.st, i = st.turn, can = my(x) && st.ph === 'go' && !G.last(x.s), way = can ? G.ahead(st, i) : {}, n = can && st.roll ? total(st) : 0, at = st.pos[i], boats = can ? G.reach(st, i).boat : [], own = me(x) >= 0 ? st.pos[me(x)] : -1;
  const lit = (e, k) => { // the step where the roll ends, on each way that falls short
    if (!n) return false; const [a, b] = G.BRIDGES[e];
    if (Array.isArray(at)) return at[0] === a && at[1] === b || at[0] === b && at[1] === a ? [at[2] + n, at[2] - n].includes(at[0] === a ? k : G.STEPS[e] - k) : false;
    return at === a ? k === n : at === b ? G.STEPS[e] - k === n : false;
  };
  const teams = st.teams.map((_, j) => j).filter(j => st.teams[j].length), out = {}, known = crossed(x);
  for (const j of teams) if (Array.isArray(st.pos[j])) { const [a, b, k] = st.pos[j], e = G.BRIDGES.findIndex(q => q.includes(a) && q.includes(b)), s = G.BRIDGES[e][0] === a ? k : G.STEPS[e] - k; (out[`${e}.${s}`] ||= []).push(j); }
  return `<div class="isle dice">${paths(G.BRIDGES, G.STEPS, typeof own === 'number' ? own : -1, lit)}${G.PLACES.map((name, p) => {
    const d = way[p], tap = n && d, boat = boats.includes(p);
    return `<button type="button" class="spot ${tap ? (d <= n ? 'foot' : 'toward') : boat ? 'boat' : ''} ${known(p)}" style="left:${DSPOTS[p][0]}%;top:${DSPOTS[p][1]}%" ${tap || boat ? '' : 'disabled'} data-do="${boat ? 'sail' : 'go'}" data-arg="${p}">${pic(14 + p)}<b>${name}</b>${d ? `<em class="far">${d}</em>` : ''}<span class="pawns">${teams.filter(j => st.pos[j] === p).map(j => pawn(x, j, j === i)).join('')}</span></button>`; }).join('')}${Object.entries(out).map(([k, l]) => { const [e, s] = k.split('.').map(Number), [l_, t] = stepAt(e, s, G.STEPS[e], G.BRIDGES); return `<span class="walker" style="left:${l_}%;top:${t}%">${l.map(j => pawn(x, j, j === i)).join('')}</span>`; }).join('')}</div>`;
}
const diceKey = x => (x.st.roll ? `<p class="legend"><span><i class="k-foot"></i>you arrive</span><span><i class="k-toward"></i>you stop on the way</span></p>` : `<p class="legend"><span><i class="far">7</i>steps to get there</span><span>⛵ Boat tickets: ${x.st.boats[me(x)]}</span></p>`);
/** In words, where team i is. */
const spotOf = (x, i) => { const at = x.st.pos[i]; return Array.isArray(at) ? 'On the way' : G.PLACES[at]; };
function map(x) {
  if (diced(x)) return trail(x);
  const known = crossed(x);
  const st = x.st, can = my(x) && st.ph === 'go' && !G.last(x.s), i = st.turn, r = can ? G.reach(st, i) : { walk: [], boat: [] }, here = me(x) >= 0 ? st.pos[me(x)] : -1;
  return `<div class="isle">${island(G.BRIDGES, here, r.walk)}${G.PLACES.map((name, p) => {
    const foot = r.walk.includes(p), boat = r.boat.includes(p), on = st.teams.map((_, j) => j).filter(j => st.teams[j].length && st.pos[j] === p);
    return `<button type="button" class="spot ${foot ? 'foot' : boat ? 'boat' : ''} ${known(p)}" style="left:${SPOTS[p][0]}%;top:${SPOTS[p][1]}%" ${foot || boat ? '' : 'disabled'} data-do="go" data-arg="${p}">${pic(14 + p)}<b>${name}</b>${boat ? '<em>⛵</em>' : ''}<span class="pawns">${on.map(j => pawn(x, j, j === i)).join('')}</span></button>`; }).join('')}</div>`;
}
const tickets = x => { if (diced(x)) return diceKey(x); const n = x.st.boats[me(x)]; return `<p class="legend"><span><i class="k-foot"></i>on foot</span><span><i class="k-boat"></i>by boat</span><span>⛵ Boat tickets: ${n}</span></p>`; };
function asking(x) {
  const { v } = book(x), at = 14 + x.st.pos[x.st.turn];
  return `<div class="ask"><div class="place">${pic(at)}<p><small>You are at</small><b>${G.CARDS[at]}</b></p></div><h2>Who?</h2>${picker(x, 0, pickd(x)[0], 'who', v)}<h2>With what?</h2>${picker(x, 1, pickd(x)[1], 'what', v)}${x.btn('pass', 'End turn without asking', 'soft')}</div>`;
}
const pickKey = x => `${x.t.g}.${x.st.r}.${x.st.t}`;
const pickd = x => (sel.key === pickKey(x) ? sel.c : []);
const choose = (x, k, c) => { const now = [...pickd(x)]; now[k] = +c; sel = { key: pickKey(x), c: now }; x.draw(); };
function cards(x) {
  const mine = me(x), seen = x.st.asks.filter(a => a[0] === mine && a[4] >= 0).map(a => [open(x.s, a[5]), a[4]]).filter((a, i, l) => l.findIndex(b => b[0] === a[0]) === i);
  const open_ = x.st.open?.length ? `<h2>Open cards</h2><p class="note">Everybody sees them. They are not the solution.</p><div class="hand">${x.st.open.map(c => card(c)).join('')}</div>` : '';
  return `<h2>Your cards</h2><p class="note">They are not the solution.</p><div class="hand">${G.hand(x.s, x.st, mine).map(c => card(c)).join('')}</div>${open_}${seen.length ? `<h2>Shown to you</h2><div class="hand">${seen.map(([c, j]) => card(c, `<em>${disc(x, j)}</em>`)).join('')}</div>` : ''}`;
}
const shownPick = x => { const l = G.choices(x.s, x.st); return l.length === 1 ? l[0] : sel.key === pickKey(x) && l.includes(sel.c[2]) ? sel.c[2] : null; };
const answer = x => `<h2>Choose the card to show</h2><p class="note">Only ${team(x, x.st.q.i)} will see it.</p><div class="hand">${G.choices(x.s, x.st).map(c => card(c, '', 'button', `type="button" data-do="pickshow" data-arg="${c}" aria-pressed="${shownPick(x) === c}"`)).join('')}</div>`;
function solved(x) {
  const st = x.st, sol = G.truth(x.s, st);
  return `<div class="hand sol">${sol.map(c => card(c)).join('')}</div><p class="motive">${MOTIVES[sol[0]]}</p>${st.acc.map(([i, ...c]) => `<div class="talk"><p>${disc(x, i)}<b>${team(x, i)} accused</b></p><div class="three">${c.map((k, j) => `<div class="${k === sol[j] ? 'right' : 'wrong'}">${pic(k)}<b>${G.CARDS[k]}</b></div>`).join('')}</div></div>`).join('')}
    <h2>Who had what</h2><div class="asks">${st.teams.map((_, j) => `<div class="talk"><p>${disc(x, j)}<b>${team(x, j)}</b></p><div class="row">${G.hand(x.s, st, j).map(mini).join('')}</div></div>`).join('')}</div>`;
}
/** At the start of a round each phone tells the story once and shows its cards. */
function opening(x) {
  const st = x.st; if (!st || st.ph !== 'go' || st.t || me(x) < 0 || !x.seated() || x.load('told') === bookKey(x) || x.$('#dlg').open) return;
  x.save('told', bookKey(x));
  x.sheet('Midnight on Bruma', `<p class="story">${OPENINGS[(st.r - 1) % OPENINGS.length]}</p><p>Who did it, with what and where?</p><h2>Your cards</h2><p class="note">They are not the solution: cross them out.</p><div class="hand deal">${G.hand(x.s, st, me(x)).map(c => card(c)).join('')}</div>${st.open?.length ? `<h2>Open cards</h2><p class="note">Everybody sees them. They are not the solution.</p><div class="hand deal">${st.open.map(c => card(c)).join('')}</div>` : ''}${x.btn('close', 'Investigate')}`);
}
/** Pawns walk from where they stood to where they are now. */
function walk(x) {
  const isle = x.$('.isle'); if (!isle || isle === stood?.isle) return;
  const box = isle.getBoundingClientRect(), key = bookKey(x), now = {}, old = stood?.key === key && stood.w === box.width ? stood.at : {};
  for (const e of isle.querySelectorAll('.pawn')) { const r = e.getBoundingClientRect(), j = e.dataset.j, a = [r.left - box.left, r.top - box.top], b = old[j]; now[j] = a;
    if (b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 30 && !matchMedia('(prefers-reduced-motion:reduce)').matches) { const dx = b[0] - a[0], dy = b[1] - a[1]; e.style.zIndex = 5; e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx / 2}px,${dy / 2 - 14}px) scale(1.250)` }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' }); } }
  stood = { isle, key, w: box.width, at: now };
}
const tabs = () => `<div class="tabs">${[['map', 'Map'], ['cards', 'Cards'], ['book', 'Notebook']].map(([k, l]) => `<button type="button" data-do="tab" data-arg="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>`;
function title(x) {
  const st = x.st, id = G.turn(x.s);
  if (st.ph === 'over') return st.won == null ? 'The culprit got away' : st.won === me(x) ? 'You solved it!' : `${team(x, st.won)} solved it!`;
  if (st.ph === 'show') return id === x.me ? `${team(x, st.q.i)} asks you` : `${x.who(id)} is choosing a card`;
  if (id !== x.me) return `${x.who(id)}'s turn`;
  return G.last(x.s) && st.ph === 'go' ? 'Last chance: accuse!' : { go: diced(x) && !st.roll ? 'Roll the dice' : 'Where do you go?', ask: 'Ask a question', done: 'What now?' }[st.ph];
}
function hint(x) {
  const st = x.st, i = me(x); if (st.ph === 'over') return '';
  if (i < 0) return 'You play from the next round.';
  if (answering(x) && !my(x)) return 'Somebody in your team is answering.';
  if (my(x)) return st.ph === 'go' ? (G.last(x.s) ? 'Nobody else is looking any more.' : diced(x) ? (st.roll ? '' : st.boats[i] ? 'Or tap a place to go by boat' : 'No boat ticket left') : '') : st.ph === 'ask' ? 'Choose a suspect and an object' : st.ph === 'done' ? (Array.isArray(st.pos[i]) ? 'You are on the way: no question this turn' : 'Accuse only if you are sure') : '';
  return st.out.includes(i) ? 'You are out, but you still show your cards.' : (st.skip?.[i] && st.turn !== i) ? 'You miss your next turn.' : st.ph === 'go' ? 'Choosing a place' : st.ph === 'ask' ? `Preparing a question at` : '';
}

export default {
  title: 'Lagoon Mystery', emblem: '🎭', unit: 'points', begin: 'Start the investigation', about: 'Carnival night on the island of Bruma. The lights go out, and when they come back Ottavio Lumi is dead. Who did it, with what and where?',
  how: ['One suspect, one object and one place are hidden. The other cards are dealt in secret: a card you see is not the solution.', 'On your turn move to another place: cross a bridge, or use a boat ticket to go anywhere. With dice you roll and walk that many steps.',
    'Ask about a suspect and an object in the place where you are. The first player who has one of the three cards shows it to you alone.', 'The notebook keeps track of who has what.', 'When you are sure, accuse. If you are right you win the round and get 1 point. If you are wrong you are out.'],
  once: ['go', 'roll', 'sail', 'askit', 'showit', 'pass', 'accusego'],
  head(x) {
    const h = hint(x), st = x.st;
    return `<h1>${title(x)}</h1>${st.roll && ['go', 'ask', 'done'].includes(st.ph) ? `<p class="rolled">${st.roll.map(die).join('')}<b>${total(st)}</b></p>` : ''}${h ? `<p class="where">${h}</p>` : ''}${st.ph === 'ask' && !my(x) && h.startsWith('Preparing') ? `<p class="where">${spotOf(x, st.turn)}</p>` : ''}`;
  },
  body(x) {
    const st = x.st, i = me(x); if (st.ph === 'over') return solved(x);
    if (i < 0) return map(x) + latest(x) + charges(x);
    const now = `${x.t.g}.${st.r}.${st.t}.${st.ph}`; if (now !== was) { if (my(x) && st.ph !== 'done' || (st.ph === 'done' && st.turn === i)) tab = 'map'; was = now; }
    const first = my(x) && st.ph === 'go';
    return tabs() + (tab === 'cards' ? cards(x) : tab === 'book' ? notebook(x) : my(x) && st.ph === 'show' ? latest(x) + answer(x) : my(x) && st.ph === 'ask' ? asking(x) : (first ? tickets(x) + map(x) + latest(x) : latest(x) + map(x)) + charges(x));
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'Next round') : `<p>${x.who(x.C.leader(x.s))} starts the next round.</p>`;
    if (!my(x)) return playFor(x, G.turn(x.s));
    if (st.ph === 'show') return tab === 'map' ? `<button type="button" class="btn" data-do="showit" ${shownPick(x) == null ? 'disabled' : ''}>Show</button>` : x.btn('tab', 'Choose the card to show', '', 'map');
    if (st.ph === 'go') return G.last(x.s) ? x.btn('accuse', 'Accuse', 'red') : tab === 'map' && diced(x) && !st.roll ? `<div class="two">${x.btn('accuse', 'Accuse', 'soft')}${x.btn('roll', 'Roll the dice')}</div>` : tab === 'map' ? `<div class="lead"><p>${diced(x) ? 'Tap the place you walk to' : 'Tap a place on the map'}</p>${x.btn('accuse', 'Accuse', 'soft')}</div>` : x.btn('tab', diced(x) && !st.roll ? 'Back to the dice' : 'Choose a place', '', 'map');
    if (st.ph === 'done') return `<div class="two">${x.btn('accuse', 'Accuse', 'red')}${x.btn('pass', 'End turn')}</div>`;
    const ok = pickd(x)[0] != null && pickd(x)[1] != null;
    return tab !== 'map' ? x.btn('tab', 'Back to the question', '', 'map') : `<div class="two">${x.btn('accuse', 'Accuse', 'soft')}<button type="button" class="btn" data-do="askit" ${ok ? '' : 'disabled'}>Ask</button></div>`;
  },
  hud: x => [title(x), ''],
  note(x, id) {
    const st = x.st, i = G.teamOf(st, id); if (i < 0) return { text: 'waiting for the next round' };
    return { turn: G.turn(x.s) === id, out: st.out.includes(i), html: disc(x, i), text: st.ph === 'over' ? '' : st.out.includes(i) ? 'out' : st.skip?.[i] ? 'misses a turn' : `${spotOf(x, i)}</small><small>Boat tickets: ${st.boats[i]}` };
  },
  line: (x, [k, id, c, a]) => ({ start: () => 'A new mystery', ask: () => `${x.who(id)} asks a question`, accuse: () => (a ? `${x.who(id)} accuses and is right` : `${x.who(id)} accuses and is wrong`), over: () => (id ? `${x.who(id)} wins the round` : 'The culprit got away') })[k]?.(),
  why(x, [k, id, c, a]) {
    const list = l => `<span class="row">${l.map(mini).join('')}</span>`;
    if (k === 'ask') return { cards: list(c), why: a === 0 ? 'Nobody else has any of these cards.' : a === 1 ? 'The caretaker showed a card.' : `${x.who(a)} showed a card.` };
    if (k === 'accuse') return { cards: list(c), why: a ? 'All three are right: 1 point.' : x.st?.wrong ? 'At least one of the three is wrong.' : 'At least one of the three is wrong: out of the round.' };
    if (k === 'over') return { cards: list(c), why: id ? 'This was the solution.' : 'Everybody was wrong. This was the solution.' };
  },
  hear(x, a, b) {
    if (!b) return; if (!a || a.r !== b.r) return x.sound('deal');
    if (b.ph === 'over' && a.ph !== 'over') return x.sound(b.won === me(x) ? 'win' : 'lose');
    if (b.acc.length > a.acc.length) { x.sound('lose'); if (b.acc.at(-1)[0] !== me(x)) x.toast(x.tr(`${x.whoText(b.teams[b.acc.at(-1)[0]][0])} accused and was wrong`)); }
    if (b.roll && !a.roll) x.sound('chips');
    if (b.t === a.t && b.ph !== a.ph) x.sound('card');
    if (my(x) && (b.t !== a.t || b.ph === 'show' && a.ph !== 'show')) setTimeout(() => x.sound('turn'), 200);
  },
  after(x) { opening(x); walk(x); },
  undone() { sel = { key: '', c: [] }; },
  tick(x) { gone(x); },
  act: {
    ...away,
    tab(x, k) { tab = k; x.draw(); },
    go(x, p) { x.closeSheet(); x.push(G.go(x.s, +p)); scrollTo(0, 0); },
    sail: (x, p) => x.confirm('Go by boat?', 'You use your boat ticket instead of rolling the dice.', 'go', 'Go by boat', '', p),
    roll(x) { x.push(G.roll(x.s)); },
    who: (x, c) => choose(x, 0, c), what: (x, c) => choose(x, 1, c),
    askit(x) { const [a, b] = pickd(x); if (x.push(G.ask(x.s, a, b))) scrollTo(0, 0); },
    pickshow: (x, c) => choose(x, 2, c),
    showit(x) { if (x.push(G.show(x.s, shownPick(x)))) { x.toast('Shown'); scrollTo(0, 0); } },
    pass(x) { x.push(G.pass(x.s)); scrollTo(0, 0); },
    mark(x, a) {
      const [c, j] = a.split('.').map(Number), { has } = book(x); if (has[c][j]) return x.toast('This is certain');
      const m = { ...marks(x) }, next = { 0: -1, '-1': 1, 1: 2, 2: 0 }[m[a] || 0]; if (next) m[a] = next; else delete m[a];
      x.save('book', { key: bookKey(x), m }); x.draw();
    },
    accuse(x) {
      const { v } = book(x); acc = [0, 1, 2].map(k => sureOf(x, v, k));
      x.sheet('Accuse', `<p class="note">${x.st.wrong ? 'If even one of the three is wrong, you miss your next turn.' : 'If even one of the three is wrong, you are out of this round.'}</p><div id="acc" data-stale></div>`, () => {
        if (!my(x)) return x.put(x.$('#acc'), '<p>It is no longer your turn.</p>'); const { v } = book(x);
        x.put(x.$('#acc'), `${KINDS.map((t, k) => `<h2>${t}</h2>${picker(x, k, acc[k], 'pickacc', v)}`).join('')}<button type="button" class="btn red" data-do="accusego" ${acc.every(c => c != null) ? '' : 'disabled'}>Accuse these three</button>`);
      });
    },
    pickacc(x, c) { acc[G.kindOf(+c)] = +c; x.draw(); },
    accusego(x) { x.closeSheet(); if (x.push(G.accuse(x.s, ...acc))) scrollTo(0, 0); },
  },
};
