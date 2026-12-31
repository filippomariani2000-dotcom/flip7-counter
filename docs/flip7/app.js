import { tr, langButton } from '../shared/lang.js';
import * as G from './game.js';
import { badge, count as many, more } from '../shared/players.js';
import * as H from '../shared/hop.js';
import { rulebook } from '../shared/rules.js';
import RULES from './rules.js';

const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('f7.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('f7.' + k) : localStorage.setItem('f7.' + k, JSON.stringify(v)); } catch {} },
};
const PALETTE = ['#ff8468', '#ffe16b', '#52cfb6', '#82c6ff', '#ff9fcb', '#b9a0ff', '#a9dc62', '#ffae5e'];
const HUES = ['#d8cfe6', '#ffd23f', '#ff9a4d', '#ff7f9f', '#6fc3ff', '#5fd3a5', '#c39bff', '#ff8468', '#a9dc62', '#ffb35c', '#ff9fcb', '#66d0dc', '#b8b0ff', '#ff6f61'];
const VERSIONS = ['Original', 'With a Vengeance', 'Vengeance, Brutal Mode'];
const signed = n => (n < 0 ? '−' + -n : '+' + n), plain = n => String(n).replace('-', '−');
const modName = m => m.replace('x2', '×2').replace('/2', '÷2').replace('-', '−');
const rid = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
const DEV = store.get('dev') || rid(); store.set('dev', DEV);
const framed = (() => { try { return self !== top || /claude/.test(location.hostname); } catch { return true; } })();

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  undo: svg('<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3" transform="translate(0 -2)"/>'),
  menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  table: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/>'),
  close: svg('<path d="M5 5l14 14M19 5 5 19"/>'),
  invite: svg('<circle cx="9" cy="8" r="4"/><path d="M2 20c0-4 3-6 7-6 2 0 3.500.5 4.700 1.400M19 13v8M15 17h8"/>'),
  pen: svg('<path d="M4 20l1-5L16 4l4 4L9 19z"/>'),
  crown: '<svg class="crown" viewBox="0 0 22 16" role="img" aria-label="Leader"><path d="M1 2l5 5 5-7 5 7 5-5-2 14H3z"/></svg>',
};

let game = null, net = null, links = 0, focus = null, view = 'home', undo = [], join = null, draft = null, crowned = '';

/* ---------- state changes ---------- */
const persist = () => game && store.set(game.mode, game);
function stamp(d) { d.rev = (d.rev || 0) + 1; d.by = DEV; }
function commit(d) {               // d: a player or the room, already changed
  stamp(d); persist(); net?.publish(d.id === 'room' ? { ...d } : d); draw();
}
function mkPlayer(name, at) {
  return { id: rid(), rev: 0, by: DEV, g: game.room.g, name: G.cleanName(name) || 'Player', at, del: 0, rounds: {} };
}
// Colours follow the order of arrival, so two people joining at once never share one.
function colorOf(p) {
  const all = Object.values(game.players).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  return PALETTE[all.indexOf(p) % 8];
}
function edit(p, fn, r = game.room.round) {
  if (p.g !== game.room.g) { p.g = game.room.g; p.rounds = {}; }
  const e = structuredClone(p.rounds[r] || G.emptyEntry());
  undo.push({ id: p.id, g: p.g, r, was: p.rounds[r] || null, round: game.room.round }); if (undo.length > 60) undo.shift();
  fn(e); p.rounds[r] = e; commit(p);
}
function undoLast(id) {
  const i = undo.findLastIndex(u => (!id || u.id === id) && u.g === game.room.g && (game.mode === 'solo' || u.r === game.room.round));
  if (i < 0) return;
  const [u] = undo.splice(i, 1), p = game.players[u.id]; if (!p) return;
  if (u.was) p.rounds[u.r] = u.was; else delete p.rounds[u.r];
  if (game.mode === 'solo') game.room.round = u.round;
  commit(p);
}
const canUndo = id => undo.some(u => (!id || u.id === id) && u.g === game.room.g && (game.mode === 'solo' || u.r === game.room.round));
function verPick(v) {
  return `<fieldset class="ver"><legend>Version</legend><div>${VERSIONS.slice(0, 2).map((n, i) => `<label><input type="radio" name="ver" value="${i}" ${(v > 0) === (i > 0) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
    <label class="brutal"><input type="checkbox" name="brutal" ${v === G.BRUTAL ? 'checked' : ''}><span><b>Brutal Mode</b> Scores can go below zero</span></label></fieldset>`;
}
function verRead(root) {
  const x = root.querySelector('[name=ver]:checked'); if (!x) return null;
  const v = +x.value && root.querySelector('[name=brutal]').checked ? G.BRUTAL : +x.value; store.set('ver', v); return v;
}
const verLast = () => store.get('ver') || G.ORIGINAL;
function newGame(v) { if (v != null) game.room.v = v; game.room.g++; game.room.round = 1; undo = []; commit(game.room); }

/* ---------- small UI helpers ---------- */
let tt;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
let sheetDraw = null;
function sheet(html, { cls = '', live = null, color = '' } = {}) {
  sheetDraw = live; dlg.className = cls; dlg.style.setProperty('--c', color || '#fff');
  dlg.innerHTML = `<div>${html}</div>`; if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
let grab = null;
dlg.addEventListener('touchstart', e => { grab = e.touches.length === 1 && dlg.scrollTop <= 0 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 } : null; }, { passive: true });
dlg.addEventListener('touchmove', e => {
  if (!grab) return;
  const dy = e.touches[0].clientY - grab.y, dx = Math.abs(e.touches[0].clientX - grab.x);
  if (!grab.d && (dy < 8 || dx > dy)) { if (dx > 10 || dy < -8) grab = null; return; }
  grab.d = Math.max(1, dy); dlg.style.transform = `translateY(${grab.d}px)`;
}, { passive: true });
for (const t of ['touchend', 'touchcancel']) dlg.addEventListener(t, () => { const d = grab?.d || 0; grab = null; dlg.style.transform = ''; if (d > 90) dlg.close(); });
const closeSheet = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { sheetDraw = null; });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const head = t => `<div class="head"><h2>${t}</h2><button class="ico" data-do="close" aria-label="Close">${I.close}</button></div>`;
const btn = (act, label, cls = '', arg = '') => `<button class="btn ${cls}" data-do="${act}" data-arg="${esc(arg)}">${label}</button>`;
function ask(title, text, act, label, arg = '', cls = 'bust') {
  sheet(`${head(title)}<p>${text}</p>${btn(act, label, cls, arg)}${btn('close', 'Cancel', 'alt')}`);
}
// Replace a region only when it really changed, so a tap is never lost to a redraw.
const last = new WeakMap();
function put(el, html) { if (el && last.get(el) !== html) { last.set(el, html); el.innerHTML = html; } }

const calm = matchMedia('(prefers-reduced-motion:reduce)');
/** Counts a number up or down to its new value and gives it a small bounce. */
function roll(el, from, to) {
  if (!el || from === to || calm.matches) return;
  const t0 = performance.now(), run = el._run = {};
  el.textContent = plain(from);
  const step = t => {
    if (el._run !== run) return;
    const k = Math.min(1, Math.max(0, (t - t0) / 320)); el.textContent = plain(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.28)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
}
function confetti() {
  if (calm.matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  box.innerHTML = Array.from({ length: 44 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${PALETTE[i % 8]};--x:${Math.random() * 160 - 80}px;--s:${Math.random() * 900 - 450}deg;animation-delay:${Math.random() * .5}s"></i>`).join('');
  (dlg.open ? dlg : document.body).append(box); setTimeout(() => box.remove(), 3200);
}

let lock = null;
async function awake() {
  if (!['solo', 'live'].includes(view) || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
  try { lock = await navigator.wakeLock.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', awake);

/* ---------- screens ---------- */
let queued = 0;
function draw() { if (!queued) queued = requestAnimationFrame(() => { queued = 0; render(); }); }
function go(v) {
  view = v; try { ['solo', 'live'].includes(v) ? sessionStorage.setItem('f7.open', v) : sessionStorage.removeItem('f7.open'); } catch {}
  app.innerHTML = ''; closeSheet(); render(); awake(); app.querySelector('.page')?.scrollTo(0, 0); }

function render() {
  const fierce = !!game && ['solo', 'live'].includes(view) && G.version(game) > 0;
  document.body.classList.toggle('vengeance', fierce); $('meta[name=theme-color]').content = fierce ? '#8a1033' : '#ffc62b';
  ({ choose, home, setup, create, join: joinPage, solo, live })[view]();
  sheetDraw?.();
  crownWinner();
}

// The start screen of the site: Flip 7 here, every other game in its own folder.
function choose() {
  if (app.firstChild) return;
  const party = [['bus', '🚌', 'Ride the Bus', 'Guess cards, give out sips'], ['horses', '🏇', 'Horse race', 'Bet sips on an ace'], ['likely', '👉', 'Most likely to', 'Vote, the chosen one drinks'], ['impostor', '🕵️', 'Impostor', 'One does not know the word'], ['werewolf', '🐺', 'Werewolf', 'Secret roles and votes'], ['forehead', '🤔', 'Word on your forehead', 'Friends give you clues']];
  const italian = [['scopa', '🧹', 'Scopa', 'Sweep the table, first to 11'], ['briscola', '🃏', 'Briscola', 'Trumps, pairs or a secret partner'], ['scala', '🪜', 'Scala 40', 'Rummy, open with 40 points'], ['ruba', '🫳', 'Rubamazzo', 'Steal the pile of the others']], more = [['battleship', '🚢', 'Battleship', 'Find and sink the hidden fleet'], ['dice', '🎲', "Liar's dice", 'Bid, bluff and call the liar'], ['memory', '🧠', 'Memory', 'Find the pairs together']];
  const tiles = l => l.map(([id, icon, name, text]) => `<a class="mode ${id}" href="${id}/"><i aria-hidden="true">${icon}</i><b>${name}</b>${text}${many(id)}</a>`).join('');
  app.innerHTML = `<div class="page"><div class="choose"><h1>Choose a game</h1><h2>Cards and chips</h2><div class="games">
    <button class="mode" data-do="home"><svg viewBox="22 3 46 64" aria-hidden="true"><rect x="22" y="3" width="46" height="64" rx="8" fill="#fff8e6"/><text x="45" y="52" text-anchor="middle" font-family="Lilita,sans-serif" font-size="46" fill="#27163f">7</text></svg><b>Flip 7 counter</b>Keep the score of your card game${many('flip7')}</button>
    <a class="mode flip" href="flip/"><svg viewBox="8 0 74 70" aria-hidden="true"><rect x="12" y="8" width="38" height="56" rx="7" fill="#6fc3ff" stroke="#fff8e6" stroke-width="4" transform="rotate(-9 31 36)"/><rect x="38" y="6" width="38" height="56" rx="7" fill="#ff8468" stroke="#fff8e6" stroke-width="4" transform="rotate(7 57 34)"/><text x="57" y="47" text-anchor="middle" font-family="Lilita,sans-serif" font-size="36" fill="#27163f" transform="rotate(7 57 34)">7</text></svg><b>Flip 7 virtual</b>Original or Vengeance, cards on the phones${many('flip')}</a>
    <a class="mode felt" href="chips/"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d63b2f"/><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4.710 4.710"/><circle cx="12" cy="12" r="6" fill="#fff"/><circle cx="12" cy="12" r="4.500" fill="#d63b2f"/></svg><b>Poker chips</b>Real cards, or 7 e ½ with virtual cards${many('chips')}</a>
    <a class="mode poker" href="poker/"><svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2C14 12 2 18 2 28c0 9 11 12 16 6-1 6-3 8-5 10h14c-2-2-4-4-5-10 5 6 16 3 16-6C38 18 26 12 20 2z" fill="#fff"/></svg><b>Poker</b>Texas Hold'em, with real or virtual cards${many('poker')}</a></div><h2>Italian cards and rummy</h2><div class="games">${tiles(italian)}</div><h2>Table games</h2><div class="games">${tiles(more)}</div><h2>Party games</h2><div class="games">
    ${party.map(([id, icon, name, text]) => `<a class="mode ${id}" href="${id}/"><i aria-hidden="true">${icon}</i><b>${name}</b>${text}${many(id)}</a>`).join('')}</div>
    <a class="btn alt" href="tally/index.html">Running tally</a>${langButton('alt')}</div></div>`;
}

function home() {
  const s = store.get('solo'), l = store.get('live');
  const fan = [[2, 1], [5, 4], [7, 7], [9, 8], [12, 6]].map(([n, h], i) => `<g transform="rotate(${(i - 2) * 15} 200 420) translate(140 ${i === 2 ? 26 : 44})">
    <rect x="5" y="8" width="120" height="172" rx="16" fill="#27163f" opacity=".28"/><rect width="120" height="172" rx="16" fill="#fff8e6" stroke="#27163f" stroke-width="5"/>
    <rect x="11" y="11" width="98" height="150" rx="9" fill="${HUES[h]}"/><path d="M11 118 109 62v90a9 9 0 0 1-9 9H20a9 9 0 0 1-9-9z" fill="#27163f" opacity=".1"/>
    <text x="60" y="114" text-anchor="middle" font-family="Lilita,sans-serif" font-size="${n > 9 ? 74 : 92}" fill="#27163f">${n}</text></g>`).join('');
  app.innerHTML = `<div class="page"><div>
    <div class="hero"><svg viewBox="-60 10 520 300" aria-hidden="true">${fan}</svg></div>
    <h1>Flip 7 score counter</h1>
    ${badge('flip7')}
    ${l ? btn('resume', `Back to live game ${esc(l.code)}`, 'alt', 'live') : ''}
    ${s ? btn('resume', `Back to round ${s.room.round} on this phone`, 'alt', 'solo') : ''}
    <button class="mode" data-do="setup"><b>One phone</b>Type each player's total after the round</button>
    <button class="mode two" data-do="create"><b>Everyone's phone</b>Tap your cards, scores update live</button>
    <a class="mode flip" href="flip/"><b>Virtual cards</b>No cards needed: the phones deal, in 2D or 3D</a>
    <button class="link" data-do="joinpage">Join with a code</button>
    ${framed ? '' : '<button class="link" data-do="choose">Other games</button>'}
  </div></div>`;
}

const SEATS = 24; // on one phone
function setup() {
  if (app.firstChild) return;
  draft ??= (store.get('names') || ['', '', '']).slice(0, SEATS);
  app.innerHTML = `<div class="page"><form id="f" data-form="solo" autocomplete="off"><div class="row"><h1 class="grow">Who's playing?</h1><button type="button" class="ico" data-do="home" aria-label="Back">${I.close}</button></div>
    ${verPick(verLast())}<div id="seats" style="display:grid;gap:8px"></div>
    <button type="button" class="btn alt" id="add" data-do="addseat">Add player</button><div class="grow"></div>
    <button class="btn">Start game</button></form></div>`;
  app.querySelector('.page>form').style.cssText = 'max-width:440px;min-height:100%;margin:auto;display:flex;flex-direction:column;gap:14px';
  seatRows();
}
function seatRows() {
  $('#seats').innerHTML = draft.map((n, i) => `<div class="seat" style="--c:${PALETTE[i % 8]}"><span class="dot">${i + 1}</span>
    <input type="text" id="n${i}" data-seat="${i}" maxlength="14" value="${esc(n)}" placeholder="Player ${i + 1}" aria-label="Name of player ${i + 1}" enterkeyhint="next" autocapitalize="words">
    ${draft.length > 2 ? `<button type="button" class="x" data-do="delseat" data-arg="${i}" aria-label="Remove player ${i + 1}">×</button>` : '<i></i>'}</div>`).join('');
  $('#add').hidden = draft.length >= SEATS; $('#add').style.display = draft.length >= SEATS ? 'none' : '';
}

const formPage = (title, body, form) => `<div class="page"><div><div class="row"><h1 class="grow">${title}</h1><button class="ico" data-do="home" aria-label="Back">${I.close}</button></div>
  <form data-form="${form}" autocomplete="off" style="display:grid;gap:14px">${body}</form></div></div>`;
const previewNote = () => framed ? `<p class="note"><b>This is the preview.</b> Phones can't connect to each other here. That works once the app is on its own web address. You can still try the cards by adding players on this phone.</p>` : '';

function create() {
  if (app.firstChild) return;
  app.innerHTML = formPage('Start a live game', `<label for="me">Your name</label><input type="text" id="me" maxlength="14" autocapitalize="words" value="${esc(store.get('me') || '')}" placeholder="Name" required>${verPick(verLast())}
    <p class="note">Next you get a QR code. Friends scan it with their camera and they're in, with nothing to install.</p>${previewNote()}<button class="btn">Create game</button>`, 'create');
}

function joinPage() {
  if (!app.firstChild) app.innerHTML = formPage(join ? 'Join the game' : 'Join with a code', join
    ? `<div id="found"></div><label for="me">Your name</label><input type="text" id="me" maxlength="14" autocapitalize="words" value="${esc(store.get('me') || '')}" placeholder="Name" required>
       <button class="btn" id="joinb">Join</button><button type="button" class="link" data-do="watch" id="watchb">Just show the scoreboard</button>`
    : `<label for="code">Game code</label><input type="text" id="code" class="code" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="9" placeholder="ABC234" required>${previewNote()}<button class="btn">Find game</button>`, join ? 'join' : 'code');
  if (!join) return;
  const ok = game?.room.rev > 0; $('#joinb').disabled = $('#watchb').disabled = !ok;
  put($('#found'), !ok
    ? `<p>${join.moved ? `Waiting for the leader to start ${H.NAMES.flip7}…` : join.slow ? `No answer from game <b>${esc(game.code)}</b> yet. Check the code, and keep the app open on the phone that started it.` : `Looking for game <b>${esc(game.code)}</b>…`}</p>${join.moved && join.slow ? `<p>Is nobody starting it?</p>${btn('starthere', 'Start it on this phone', 'alt')}` : ''}`
    : G.seats(game).length ? `<p>Game <b>${esc(game.code)}</b>, ${VERSIONS[G.version(game)]}. Already in? Tap your name.</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${G.seats(game).map(p =>
      `<button type="button" class="btn" style="width:auto;min-height:46px;background:${colorOf(p)};color:var(--ink)" data-do="iam" data-arg="${p.id}">${esc(p.name)}</button>`).join('')}</div>` : `<p>Game <b>${esc(game.code)}</b> found, ${VERSIONS[G.version(game)]}.</p>`);
}

const leaders = f => { const m = Math.max(1, ...G.seats(game).map(f)); return p => f(p) === m; };

function solo() {
  if (!app.firstChild) {
    app.innerHTML = `<div class="game"><div class="bar"><h2></h2><button class="ico" id="un" data-do="undo" aria-label="Undo last score">${I.undo}</button><button class="ico" data-do="history" aria-label="All rounds">${I.table}</button><button class="ico" data-do="menu" aria-label="Menu">${I.menu}</button></div><div class="tiles"></div></div>`;
    ro.observe($('.tiles'));
  }
  const ps = G.seats(game), top = leaders(p => G.total(game, p)), left = ps.filter(p => !G.entryOf(game, p)).length;
  put($('.bar h2'), `Round ${game.room.round}${left && left < ps.length ? `, ${left} to go` : ''}`);
  $('#un').disabled = !canUndo();
  const box = $('.tiles');
  while (box.children.length > ps.length) box.lastChild.remove();
  ps.forEach((p, i) => {
    const e = G.entryOf(game, p), t = G.total(game, p), prev = G.entryOf(game, p, game.room.round - 1);
    let b = box.children[i]; if (!b) { b = document.createElement('button'); b.dataset.do = 'enter'; box.append(b); }
    const was = b.dataset.arg === p.id ? +b.dataset.t : t;
    b.className = `tile${e ? ' in' : ''}`; b.dataset.arg = p.id; b.dataset.t = t;
    b.style.setProperty('--c', colorOf(p)); b.style.setProperty('--p', Math.max(0, Math.min(100, t / game.room.target * 100)) + '%');
    b.ariaLabel = `${p.name}, ${t} points. ${e ? 'Change' : 'Enter'} round ${game.room.round}`;
    put(b, `<span><em>${top(p) ? I.crown : ''}${esc(p.name)}</em><b>${plain(t)}</b><small>${e ? (e.s === 'bust' ? 'Bust' : `${signed(G.points(game, p))} this round`) : prev ? (prev.s === 'bust' ? 'Bust last round' : `${signed(G.points(game, p, game.room.round - 1))} last round`) : 'Tap to score'}</small></span><i></i>`);
    roll(b.querySelector('b'), was, t);
  });
  layout();
}
function layout() {
  const el = $('.tiles'); if (!el) return;
  const n = el.children.length; if (!n) return;
  let c = G.bestGrid(n, el.clientWidth, el.clientHeight);
  const tight = el.clientHeight / Math.ceil(n / c) < 92; // too many to fit: readable tiles that scroll
  if (tight) c = Math.max(1, Math.floor(el.clientWidth / 120));
  const rest = n % c || c, unit = c * rest;
  el.style.gridTemplateColumns = `repeat(${unit},minmax(0,1fr))`; el.style.gridAutoRows = tight ? 'minmax(92px,1fr)' : 'minmax(0,1fr)';
  [...el.children].forEach((t, i) => { t.style.gridColumn = `span ${i >= n - rest ? unit / rest : unit / c}`; });
}
const ro = new ResizeObserver(layout);

function live() {
  if (!app.firstChild) app.innerHTML = `<div class="game live"><div class="bar"><span class="net" role="img"></span><h2></h2><button class="ico" data-do="history" aria-label="All rounds">${I.table}</button><button class="ico" data-do="invite" aria-label="Invite players">${I.invite}</button><button class="ico" data-do="menu" aria-label="Menu">${I.menu}</button></div>
    <div class="msg" hidden></div><div class="board"></div><div class="pad"></div></div>`;
  const ps = G.seats(game), over = G.roundOver(game), flip = G.flipper(game);
  const n = $('.net'); n.className = 'net' + (links ? '' : ' off'); n.ariaLabel = links ? 'Connected' : 'Not connected';
  const still = ps.filter(p => !G.isDone(G.entryOf(game, p))).length;
  put($('.bar h2'), `Round ${game.room.round}${ps.length && !over ? `<small>${still} still in</small>` : ''}`);
  const msg = $('.msg'), text = !links && !framed ? 'Reconnecting. Your taps are kept and sent as soon as you are back.' : !ps.length ? 'Waiting for players to join.' : '';
  msg.hidden = !text; put(msg, text);

  const board = $('.board'); board.classList.toggle('few', ps.length < 6); board.classList.toggle('many', ps.length > 6);
  if (!board.firstChild) board.innerHTML = '<div class="cols"><span>Player</span><span>Round</span><span>Saved</span></div>';
  // Order only changes between rounds, so rows never jump under a finger.
  const order = [...ps].sort((a, b) => G.saved(game, b) - G.saved(game, a) || a.at - b.at || (a.id < b.id ? -1 : 1));
  const top = leaders(p => G.total(game, p));
  const now = [...board.querySelectorAll('.pl')].map(r => r.dataset.arg), moved = now.length === order.length && now.some((id, i) => id !== order[i].id);
  const before = moved && !calm.matches ? new Map([...board.querySelectorAll('.pl')].map(r => [r, r.getBoundingClientRect()])) : null;
  for (const r of [...board.querySelectorAll('.pl')]) if (!order.some(p => p.id === r.dataset.arg)) r.remove();
  order.forEach((p, i) => {
    let r = board.querySelector(`.pl[data-arg="${p.id}"]`);
    if (!r) { r = document.createElement('button'); r.dataset.do = 'focus'; r.dataset.arg = p.id; }
    if (board.children[i + 1] !== r) board.insertBefore(r, board.children[i + 1] || null);
    const e = G.entryOf(game, p), f7 = G.isFlip7(e), s = e?.s, bust = s === 'bust';
    r.style.setProperty('--c', colorOf(p));
    const tag = f7 ? 'Flip 7!' : bust ? 'Bust' : s === 'stop' ? 'Stopped' : '';
    const cards = e && e.o == null ? e.c.map(n => `<i style="background:${HUES[n]}">${n}</i>`).join('') + e.m.map(m => `<i class="m">${modName(m)}</i>`).join('') + (e.sc ? '<i class="m">2nd</i>' : '') : '';
    const lv = G.live(game, p), sv = G.saved(game, p), wl = +(r.dataset.lv ?? lv), ws = +(r.dataset.sv ?? sv), sig = `${e?.s}${f7}`, turned = r.dataset.sig && r.dataset.sig !== sig;
    r.className = `pl${G.isDone(e) && !f7 ? ' out' : ''}${bust ? ' busted' : ''}${lv < 0 ? ' neg' : ''}${p.id === focus ? ' focus' : ''}`;
    r.dataset.lv = lv; r.dataset.sv = sv; r.dataset.sig = sig;
    put(r, `<span class="who"><b>${top(p) ? I.crown : ''}${esc(p.name)}${p.id === game.me ? ' (you)' : ''}</b> ${tag ? `<small class="tag">${tag}</small> ` : ''}<small class="hand">${cards}</small></span><span class="lv">${plain(lv)}</span><span class="sv">${plain(sv)}</span>`);
    roll(r.querySelector('.lv'), wl, lv); roll(r.querySelector('.sv'), ws, sv);
    if (turned && !calm.matches) r.animate([{ transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  });
  before?.forEach((b, r) => { // glide to the new rank
    if (!r.isConnected) return;
    const a = r.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
    if (dx || dy) r.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });

  const p = game.players[focus], pad = $('.pad');
  const v = G.version(game), kind = v ? 'v' : 'o', { numbers, mods } = G.deck(v);
  $('.game').classList.toggle('watch', !p || !!p.del);
  if (!p || p.del) { pad.hidden = !over; pad.style.display = over ? '' : 'none'; pad.classList.remove('full'); put(pad, over ? nextButton(flip) : ''); return; }
  pad.hidden = false; pad.style.display = '';
  const e = G.entryOf(game, p) || G.emptyEntry(), mine = p.id === game.me, f7 = G.isFlip7(e), locked = e.s !== 'play' || e.o != null;
  const title = mine ? 'Your cards' : `${esc(p.name)}'s cards`;
  const line = e.o != null ? 'Total typed by hand' : G.breakdown(e, v) || 'Tap each card you draw';
  if (!pad.classList.contains('full') || pad.dataset.kind !== kind) { // built once; later only what changed is touched, so quick taps never miss
    pad.classList.add('full'); pad.dataset.kind = kind; last.delete(pad);
    pad.innerHTML = `<div class="sum"></div><div class="cards">${numbers.map(n => `<button class="card" style="--h:${HUES[n]}" data-do="num" data-arg="${n}">${n}</button>`).join('')}${v ? '' : '<button class="card sc" data-do="sc">2nd chance</button>'}
      ${mods.map(m => `<button class="card mod" data-do="mod" data-arg="${m}">${modName(m)}</button>`).join('')}${v ? '<button class="card sc" data-do="unlucky">Unlucky 7</button>' : '<button class="card sc" data-do="type" aria-label="Type the round total instead">Type total</button>'}</div><div class="foot"></div>`;
  }
  const sum = pad.querySelector('.sum'), pts = G.points(game, p), had = sum.dataset.id === p.id ? +sum.dataset.n : pts; sum.dataset.id = p.id; sum.dataset.n = pts;
  const pips = e.o == null ? `<span class="pips${e.c.length === 6 && !locked ? ' near' : ''}" role="img" aria-label="${e.c.length} of 7 cards">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i${i < e.c.length ? ` style="background:${HUES[e.c[i]]}"` : ''}></i>`).join('')}</span>` : '';
  put(sum, `<div><b>${title}${pips}</b>${line}</div><button class="pts" data-do="type" aria-label="${pts} points. Type the round total instead"><strong>${plain(pts)}</strong>${I.pen}</button>
      <button class="ico" data-do="undo" data-arg="${p.id}" ${canUndo(p.id) ? '' : 'disabled'} aria-label="Undo">${I.undo}</button>
      ${mine || !game.me ? '' : `<button class="ico" data-do="focus" data-arg="${game.me}" aria-label="Back to your cards">${I.close}</button>`}`);
  roll(sum.querySelector('strong'), had, pts);
  const cards = pad.querySelector('.cards'); cards.classList.toggle('off', locked); cards.classList.toggle('modsopen', modsOpen(e));
  for (const b of cards.children) {
    const a = b.dataset.do; if (a === 'type' || a === 'unlucky') continue;
    const on = a === 'num' ? e.c.includes(+b.dataset.arg) : a === 'mod' ? e.m.includes(b.dataset.arg) : !!e.sc;
    b.classList.toggle('on', on); b.classList.toggle('two', on && b.dataset.arg === '13' && e.c.filter(n => n === 13).length === 2); b.ariaPressed = on;
  }
  put(pad.querySelector('.foot'), over ? nextButton(flip) : f7 ? '' : locked
      ? `<div class="acts one">${btn('back', `${e.o != null ? 'Total set' : e.s === 'bust' ? 'Busted' : `Stopped with ${plain(pts)}`}. Back in the round?`, 'alt')}</div>`
      : `<div class="acts">${btn('stop', `Stop, keep ${plain(pts)}`)}${btn('bust', 'Bust', 'bust')}</div>`);
}
/** Vengeance lets others hand minus cards to a player who has stopped; Brutal Mode also to one who bust. */
const modsOpen = e => e.o == null && (e.s === 'play' || (G.version(game) && e.s === 'stop') || (G.version(game) === G.BRUTAL && e.s === 'bust'));
function nextButton(flip) {
  const w = G.winner(game), brutal = flip && G.version(game) === G.BRUTAL, hit = brutal && game.players[G.entryOf(game, flip).hit];
  return `<div class="acts one">${flip ? `<p style="text-align:center">${flip.id === game.me ? 'You' : esc(flip.name)} got Flip 7! ${hit ? `${esc(hit.name)} loses 15.` : 'The others keep their points.'}</p>` : ''}${brutal && focus === flip.id ? btn('hit', hit ? 'Change who loses 15' : 'Take 15 from someone instead', 'alt') : ''}${w ? btn('results', `${esc(w.name)} wins. See results`) : btn('next', `Save and start round ${game.room.round + 1}`)}</div>`;
}

/* ---------- sheets ---------- */
let pad = null; // {id, r, v}
function keypad(id, r = game.room.round, back = '') {
  const e = G.entryOf(game, game.players[id], r); pad = { id, r, back, v: e?.o != null ? String(e.o) : '', fresh: true }; drawPad();
}
function drawPad() {
  const p = game.players[pad.id];
  sheet(`${head(esc(p.name))}<div class="show"></div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button class="k" data-do="key" data-arg="${k}">${k}</button>`).join('')}<button class="k t" data-do="key" data-arg="${G.version(game) === G.BRUTAL ? 'sign' : 'bust'}">${G.version(game) === G.BRUTAL ? '+/−' : 'Bust'}</button><button class="k" data-do="key" data-arg="0">0</button><button class="k t" data-do="key" data-arg="del">Delete</button></div>
    <button class="btn" data-do="savepad" id="sp"></button>`, { cls: 'keypad', color: colorOf(p) });
  padValue();
}
function padValue() {
  const p = game.players[pad.id], n = +pad.v || 0, [lo, hi] = G.LIMITS[G.version(game)], bad = n > hi || n < lo, next = nextSeat(pad.id);
  const rest = G.total(game, p) - G.points(game, p, pad.r);
  put(dlg.querySelector('.show'), `<span>${plain(pad.v || '0')}</span><small>${bad ? (n > hi ? `The most in one round is ${hi}` : `The least in one round is ${plain(lo)}`) : `Round ${pad.r}<br>Total ${plain(rest)} ${n < 0 ? '−' : '+'} ${Math.abs(n)} = <b>${plain(rest + n)}</b>`}</small>`);
  $('#sp').disabled = bad || !/\d/.test(pad.v);
  put($('#sp'), game.mode === 'solo' && next && !pad.back ? `Save, then ${esc(next.name)}` : 'Save');
}
function nextSeat(id) {
  if (pad?.r !== game.room.round) return null;
  const s = G.seats(game), i = s.findIndex(p => p.id === id);
  return [...s.slice(i + 1), ...s.slice(0, i)].find(p => !G.entryOf(game, p)) || null;
}
function savePad(v = pad.v, bust = false) {
  const n = +v || 0, { id, r, back } = pad, next = game.mode === 'solo' && !back ? nextSeat(id) : null;
  edit(game.players[id], e => { e.o = n; e.s = bust ? 'bust' : 'stop'; }, r);
  if (back) return history();
  if (next) return keypad(next.id);
  closeSheet();
  if (game.mode === 'solo' && G.roundOver(game)) { game.room.round++; commit(game.room); if (!G.winner(game)) toast(`Round ${r} saved`); }
}

async function invite() {
  const link = framed ? '' : location.href.split('#')[0] + '#' + game.code;
  let qr = '';
  if (link) try {
    const m = await import('../shared/qrcode.js'), q = (m.default || m.qrcode)(0, 'M'); q.addData(link); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    qr = `<div class="qr"><svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><path d="${d}" fill="#27163f"/></svg></div>`;
  } catch {}
  const count = () => { const n = G.seats(game).length; return `${n} ${n === 1 ? 'player' : 'players'} in: ${G.seats(game).map(p => esc(p.name)).join(', ')}`; };
  const crowd = () => badge('flip7', G.seats(game).length);
  sheet(`${head('Invite players')}${qr || previewNote()}<div class="bigcode">${esc(game.code)}</div><p id="cnt" style="text-align:center">${count()}</p><div id="crowd" style="text-align:center">${crowd()}</div>
    ${link ? btn('share', 'Send the link') : ''}${btn('addhere', 'Add someone without a phone', 'alt')}${btn('close', 'Done', 'alt')}`, { live: () => { put($('#cnt'), count()); put($('#crowd'), crowd()); } });
}
function menu() {
  const L = game.mode === 'live', b = (a, t, x = '') => `<button data-do="${a}" data-arg="${x}">${t}</button>`, f = L && game.players[focus];
  sheet(`${head('Menu')}<p class="note">Playing Flip 7${G.version(game) ? ': ' : ', '}${VERSIONS[G.version(game)]}</p><div class="menu">${b('rules', 'Rules')}${b('history', 'All rounds, change a score')}
    ${L ? b('invite', 'Invite players') : ''}
    ${L && !G.roundOver(game) && G.seats(game).length ? b('askend', 'End this round now') : ''}
    ${L && game.room.round > 1 ? b('prev', `Go back to round ${game.room.round - 1}`) : ''}
    ${b('target', `Play to ${game.room.target} points`)}
    ${f && !f.del ? b('askdel', `Remove ${esc(f.name)}`, f.id) : ''}
    ${L && game.host ? b('newgame', 'Move everyone to another game') : ''}
    ${b('asknew', 'New game or other version')}${b('home', 'Home, keep this game')}${b('askquit', L ? 'Leave this game' : 'End this game')}</div>`);
}
function history() {
  sheet(`${head('All rounds')}<p class="note">Tap any score to change it.</p><div class="scroll"></div>`, { cls: 'keep', live: () => put(dlg.querySelector('.scroll'), roundsTable()) });
  sheetDraw();
}
function roundsTable() {
  const ps = G.seats(game), rs = Array.from({ length: game.room.round }, (_, i) => i + 1);
  return `<table><thead><tr><th></th>${ps.map(p => `<th scope="col">${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${rs.map(r =>
    `<tr><th scope="row">${r}</th>${ps.map(p => { const e = G.entryOf(game, p, r); return `<td><button data-do="fix" data-arg="${p.id} ${r}" aria-label="${esc(p.name)}, round ${r}">${!e && !G.points(game, p, r) ? '–' : e?.s === 'bust' && !G.points(game, p, r) ? 'Bust' : plain(G.points(game, p, r))}${e && e.o == null && (e.c.length || e.m.length) ? `<small>${[...e.c, ...e.m.map(modName)].join(' ')}</small>` : ''}</button></td>`; }).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th></th>${ps.map(p => `<td style="--c:${colorOf(p)}">${plain(G.total(game, p))}</td>`).join('')}</tr></tfoot></table>`;
}
function results() {
  const w = G.winner(game); if (!w) return;
  const rest = G.seats(game).filter(p => p !== w).sort((a, b) => G.total(game, b) - G.total(game, a));
  sheet(`<div class="head"><h2>${I.crown}Winner</h2><button class="ico" data-do="close" aria-label="Close">${I.close}</button></div><div><div class="n">${esc(w.name)}</div><div class="p">${G.total(game, w)}</div>
    ${rest.map(p => `<div class="rank"><span>${esc(p.name)}</span><b>${plain(G.total(game, p))}</b></div>`).join('')}</div>${btn('new', 'New game, same players')}${btn('keepon', 'Play another round', 'alt')}`, { cls: 'win', color: colorOf(w) });
}
function crownWinner() {
  if (!game || !['solo', 'live'].includes(view)) return;
  const w = G.winner(game), k = w ? `${game.room.g}.${game.room.round}.${w.id}` : '';
  if (k && k !== crowned && !(dlg.open && !dlg.classList.contains('win'))) { crowned = k; results(); confetti(); }
  if (!k) { crowned = ''; if (dlg.open && dlg.classList.contains('win')) closeSheet(); }
}

/* ---------- live game ---------- */
function onDoc(raw) {
  const d = G.cleanDoc(raw); if (!d || !game) return;
  const cur = d.id === 'room' ? game.room : game.players[d.id];
  if (cur && !G.newer(d, cur)) return;
  if (d.id === 'room') {
    const was = game.room, moved = game.room.rev && (d.round !== game.room.round || d.g !== game.room.g);
    game.room = d;
    if (moved && view === 'live') { focus = game.me; toast(d.round === 1 ? 'New game' : `Round ${d.round}`); if (dlg.open && (d.g !== was.g || !/keep|keypad/.test(dlg.className))) closeSheet(); }
  } else {
    if (!cur && Object.keys(game.players).length >= 60) return;
    const f = G.isFlip7(cur && G.entryOf(game, cur)); game.players[d.id] = d;
    if (d.del && focus === d.id) focus = game.me === d.id ? null : game.me;
    if (view === 'live' && !f && G.isFlip7(G.entryOf(game, d))) { toast(`${d.name} got Flip 7!`); confetti(); }
  }
  if (!join) persist();
  draw();
}
async function connect() {
  net?.close(); net = null; links = 0; if (framed) return;
  const code = game.code;
  try {
    const { joinRoom } = await import('./net.js');
    const n = await joinRoom(code, { docs: () => (game?.code === code ? [game.room, ...Object.values(game.players)].filter(d => d.rev) : []), onDoc: d => { if (game?.code === code) onDoc(d); }, onStatus: n => { if (game?.code === code) { links = n; draw(); } } });
    if (game?.code === code && !net) net = n; else n.close();
  } catch (e) { toast(e.message === 'insecure' ? 'Live games need an https address' : 'Could not start the connection'); }
}
function disconnect() { net?.close(); net = null; links = 0; }
function openGame(mode) {
  const g = store.get(mode); if (!g) return go('home');
  disconnect(); game = g; undo = []; focus = g.me; join = null; crowned = '';
  if (mode === 'live') { connect(); setHash(g.code); }
  go(mode);
}
const setHash = c => { if (!framed) try { history_.replaceState(null, '', c ? '#' + c : location.pathname + location.search); } catch {} };
const history_ = window.history;
function startJoin(code) {
  const known = store.get('live');
  if (known?.code === code) return openGame('live');
  if (framed) return toast('Phones connect only in the hosted app');
  disconnect(); game = { mode: 'live', code, me: null, room: { id: 'room', rev: 0, by: '', g: 1, round: 1, target: G.TARGET }, players: {} };
  const j = join = { slow: false }; setTimeout(() => { j.slow = true; if (join === j) draw(); }, 6000);
  connect(); setHash(code); go('join');
}
function enter(me) {
  game.me = focus = me; join = null; undo = []; crowned = ''; persist(); setHash(game.code); go('live');
}

/* ---------- actions ---------- */
const cur = () => game.players[focus];
const A = {
  choose: () => go('choose'),
  starthere() { const { code } = game; disconnect(); join = null; game = null; preset = code; go('create'); },
  home() { H.landed(); preset = ''; disconnect(); game = null; join = null; draft = null; setHash(''); go('home'); },
  resume: openGame,
  setup: () => { draft = null; go('setup'); }, create: () => go('create'),
  joinpage() { join = null; go('join'); },
  addseat() { draft.push(''); seatRows(); $(`#n${draft.length - 1}`).focus(); },
  delseat(i) { draft.splice(+i, 1); seatRows(); },
  close: closeSheet, menu, rules: () => sheet(`${head('Rules')}${rulebook(RULES)}`), history, invite, results,
  bigtable(g) { const [title, html] = more(g); sheet(head(title) + html); },
  enter: id => keypad(id),
  key(k) {
    if (k === 'bust') return savePad('0', true);
    if (k === 'del') pad.v = pad.v.slice(0, -1);
    else if (k === 'sign') pad.v = pad.v.startsWith('-') ? pad.v.slice(1) : '-' + pad.v;
    else { const t = pad.fresh ? '' : pad.v, neg = t.startsWith('-'); pad.v = (neg ? '-' : '') + String(+(t.replace('-', '') + k)).slice(0, 3); }
    pad.fresh = false; padValue();
  },
  savepad: () => savePad(),
  undo: id => undoLast(id || null),
  fix(a) { const [id, r] = a.split(' '); keypad(id, +r, 'history'); },
  focus(id) { focus = id; draw(); },
  num(n) {
    const p = cur(), e = G.entryOf(game, p) || G.emptyEntry(); n = +n;
    if (e.s !== 'play' || e.o != null) return toast('Tap "Back in the round" first');
    if (!e.c.includes(n)) { if (e.c.length < 7) { edit(p, x => x.c.push(n)); const hit = G.isFlip7(G.entryOf(game, p)); if (hit) { toast('Flip 7! +15'); confetti(); } } return; }
    if (e.sc) { edit(p, x => { x.sc = 0; }); return toast(`Second chance used on the ${n}`); }
    sheet(`${head(`Another ${n}?`)}${G.isFlip7(e) ? '' : (G.version(game) && n === 13 && e.c.filter(x => x === 13).length === 1 ? btn('lucky', 'I have the Lucky 13, keep both') : '') + btn('dupe', `Yes, bust`, 'bust')}${btn('drop', G.version(game) ? `No, my ${n} is gone or was a mistake` : `No, take my ${n} back`, 'alt', n)}`);
  },
  dupe() { closeSheet(); A.bust(); },
  drop(n) { closeSheet(); edit(cur(), x => { x.c.splice(x.c.lastIndexOf(+n), 1); }); },
  mod(m) {
    const e = G.entryOf(game, cur()) || G.emptyEntry(); if (!modsOpen(e)) return toast('Tap "Back in the round" first');
    edit(cur(), x => { x.m = x.m.includes(m) ? x.m.filter(v => v !== m) : [...x.m, m]; });
  },
  sc() {
    const e = G.entryOf(game, cur()) || G.emptyEntry(); if (e.s !== 'play' || e.o != null) return toast('Tap "Back in the round" first');
    edit(cur(), x => { x.sc = x.sc ? 0 : 1; });
  },
  type: () => keypad(focus),
  stop() { edit(cur(), x => { x.s = 'stop'; }); },
  bust() { edit(cur(), x => { x.s = 'bust'; }); },
  back() { edit(cur(), x => { x.s = 'play'; x.o = null; }); },
  next() { focus = game.me; game.room.round++; commit(game.room); },
  prev() { closeSheet(); game.room.round--; commit(game.room); },
  askend: () => ask('End this round now?', 'Players still in keep the points they have.', 'end', `Save and start round ${game.room.round + 1}`),
  end() { closeSheet(); A.next(); },
  target() {
    const o = [100, 150, 200, 300, 400, 500];
    sheet(`${head('Points to win')}<div class="keys">${o.map(n => `<button class="k" data-do="settarget" data-arg="${n}" ${n === game.room.target ? 'style="background:var(--ink);color:#fff"' : ''}>${n}</button>`).join('')}</div>`);
  },
  settarget(n) { closeSheet(); game.room.target = +n; commit(game.room); },
  askdel: id => ask(`Remove ${esc(game.players[id].name)}?`, 'Their score disappears from the board.', 'del', 'Remove', id),
  del(id) { closeSheet(); const p = game.players[id]; p.del = 1; if (id === game.me) game.me = null; focus = game.me; commit(p); },
  asknew: () => sheet(`${head('Start a new game?')}<p>Same players, and all scores go back to zero.</p>${verPick(G.version(game))}${btn('new', 'New game')}${btn('close', 'Cancel', 'alt')}`),
  new() { const v = verRead(dlg); closeSheet(); newGame(v); },
  hit() {
    const f = G.flipper(game), e = G.entryOf(game, f);
    sheet(`${head('Who loses 15?')}${G.seats(game).filter(p => p !== f).map(p => `<button class="btn${e.hit === p.id ? '' : ' alt'}" data-do="sethit" data-arg="${p.id}">${esc(p.name)}</button>`).join('')}${btn('sethit', `Nobody, ${f.id === game.me ? 'I' : esc(f.name)} take${f.id === game.me ? '' : 's'} +15`, e.hit ? 'alt' : '')}`);
  },
  sethit(id) { closeSheet(); const f = G.flipper(game); if (f) edit(f, x => { x.hit = id || null; }); },
  unlucky() {
    const e = G.entryOf(game, cur()) || G.emptyEntry(); if (e.s !== 'play' || e.o != null) return toast('Tap "Back in the round" first');
    edit(cur(), x => { x.c = [7]; x.m = []; }); toast('Unlucky 7: only the 7 stays');
  },
  lucky() { closeSheet(); edit(cur(), x => { x.c.push(13); }); const hit = G.isFlip7(G.entryOf(game, cur())); if (hit) { toast('Flip 7! +15'); confetti(); } },
  keepon() { closeSheet(); if (game.mode === 'live') A.next(); },
  askquit: () => ask(game.mode === 'live' ? 'Leave this game?' : 'End this game?', game.mode === 'live' ? 'Your score stays on the board. You can come back with the code.' : 'The scores are deleted from this phone.', 'quit', game.mode === 'live' ? 'Leave' : 'End game'),
  quit() { const m = game.mode; closeSheet(); A.home(); store.set(m, null); go('home'); },
  addhere() {
    sheet(`${head('Add a player')}<form data-form="addhere" style="display:grid;gap:12px"><label for="nn">Name</label><input type="text" id="nn" maxlength="14" autocapitalize="words" autocomplete="off" required><p class="note">Tap their row on the scoreboard to enter their cards. Any phone can do it.</p><button class="btn">Add</button></form>`);
    $('#nn').focus();
  },
  async share() {
    const url = location.href.split('#')[0] + '#' + game.code;
    if (navigator.share) try { return await navigator.share({ title: 'Flip 7', text: tr(`Join our Flip 7 game, code ${game.code}`), url }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
  },
  iam: id => enter(id),
  watch: () => enter(null),
};
const F = {
  solo() {
    const names = draft.map((n, i) => G.cleanName(n) || `Player ${i + 1}`); store.set('names', draft);
    if (store.get('solo') && !F.sure) { F.sure = true; return ask('Replace the saved game?', 'You have an unfinished game on this phone.', 'startsolo', 'Start new'); }
    F.sure = false; undo = []; crowned = '';
    game = { mode: 'solo', me: null, room: { id: 'room', rev: 1, by: DEV, g: 1, round: 1, target: G.TARGET, v: verRead(app) ?? 0 }, players: {} };
    names.forEach((n, i) => { const p = mkPlayer(n, i); stamp(p); game.players[p.id] = p; });
    persist(); go('solo');
  },
  create() {
    const name = G.cleanName($('#me').value); store.set('me', name);
    const ver = verRead(app) ?? 0; disconnect(); game = { mode: 'live', host: 1, code: preset || G.newCode(), me: null, room: { id: 'room', rev: 1, by: DEV, g: 1, round: 1, target: G.TARGET, v: ver }, players: {} };
    const p = mkPlayer(name, Date.now()); stamp(p); game.players[p.id] = p; connect(); enter(p.id); H.landed(); if (!preset) invite(); preset = '';
  },
  code() { const c = G.cleanCode($('#code').value); if (c.length !== G.CODE_LEN) return toast(`The code has ${G.CODE_LEN} letters and numbers`); startJoin(c); },
  join() {
    if (!game.room.rev) return;
    const name = G.cleanName($('#me').value); store.set('me', name);
    const p = mkPlayer(name, Date.now()); game.players[p.id] = p; join = null; enter(p.id); commit(p);
  },
  addhere() { const p = mkPlayer($('#nn').value, Date.now()); game.players[p.id] = p; closeSheet(); focus = p.id; commit(p); },
};
/* ---------- moving the table to another game ---------- */
let preset = '', prompted = 0;
A.newgame = () => sheet(`${head('Move to another game')}<p class="note">Everyone is asked to follow. No new QR code needed.</p>${Object.keys(H.NAMES).filter(k => k !== 'flip7').map(k => btn('hop', `<span>${H.NAMES[k]}${many(k)}</span>`, 'alt', k)).join('')}`);
A.hop = to => {
  closeSheet(); const n = Date.now(), name = game.players[game.me]?.name || store.get('me') || 'Player';
  game.room.go = { to, n }; commit(game.room); toast(`Moving to ${H.NAMES[to]}…`);
  prompted = n; // the leader goes first and is never asked to follow: that would drop the leader's role
  const { code, room } = game;
  H.depart(() => !!net?.sent(room), () => toast('Waiting for the connection…'), () => H.goTo(to, code, name, true, n));
};
A.follow = to => H.goTo(to, game.code, game.players[game.me]?.name || store.get('me') || 'Player', false, prompted);
setInterval(() => {
  const go = view === 'live' && game?.room.go;
  if (!go || go.n === prompted || !H.isNew(game.code, go, 'flip7')) return;
  prompted = go.n;
  sheet(`${head(`The table moved to ${H.NAMES[go.to]}`)}${btn('follow', `Go to ${H.NAMES[go.to]}`, '', go.to)}${btn('close', 'Stay here', 'alt')}`);
}, 700);
function arrive(a) {
  store.set('me', a.name);
  const known = store.get('live')?.code === a.code;
  if (known) {
    openGame('live'); if (!a.lead) return;
    game.host = 1; game.room.go = { to: 'flip7', n: a.n }; commit(game.room); H.landed();
  } else if (a.lead) {
    preset = a.code; game = null; go('create');
  } else {
    startJoin(a.code); join.moved = true; draw();
    const wait = setInterval(() => {
      if (!join || game?.code !== a.code) return clearInterval(wait);
      if (!game.room.rev) return;
      clearInterval(wait);
      setTimeout(() => { // give the other players a moment to arrive
        if (!join) return;
        const old = G.seats(game).find(p => p.name === a.name);
        if (old) return enter(old.id);
        const p = mkPlayer(a.name, Date.now()); game.players[p.id] = p; join = null; enter(p.id); commit(p);
      }, 1500);
    }, 300);
  }
}
A.startsolo = () => { closeSheet(); F.sure = true; F.solo(); };

document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) A[b.dataset.do]?.(b.dataset.arg || ''); });
document.addEventListener('submit', e => { e.preventDefault(); document.activeElement?.blur(); F[e.target.dataset.form]?.(); });
document.addEventListener('input', e => { if (e.target.dataset.seat) draft[+e.target.dataset.seat] = e.target.value; });
document.addEventListener('keydown', e => {
  if (dlg.open && dlg.classList.contains('keypad')) {
    if (/^\d$/.test(e.key)) A.key(e.key); else if (e.key === 'Backspace') A.key('del'); else if (e.key === '-' && G.version(game) === G.BRUTAL) A.key('sign');
    else if (e.key === 'Enter' && !$('#sp').disabled) { e.preventDefault(); savePad(); }
  } else if (e.key === 'Enter' && e.target.dataset?.seat) {
    const n = $(`#n${+e.target.dataset.seat + 1}`); if (n) { e.preventDefault(); n.focus(); }
  }
});
const fromHash = () => { const c = G.cleanCode(location.hash.slice(1)); return !framed && c.length === G.CODE_LEN ? c : ''; };
addEventListener('hashchange', () => { const c = fromHash(); if (c && c !== game?.code) startJoin(c); });

const c = fromHash();
let open = null; try { open = sessionStorage.getItem('f7.open'); } catch {}
const arrived = c && H.arrival('flip7', c);
if (arrived) arrive(arrived); else if (c) startJoin(c); else if (open && store.get(open)) openGame(open); else go(framed ? 'home' : 'choose'); // a reload returns to the same screen
if ('serviceWorker' in navigator && !framed) navigator.serviceWorker.register('sw.js').catch(() => {});
