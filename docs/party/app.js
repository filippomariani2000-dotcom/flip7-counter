// The shell of the six party games: rooms, joining, leader, menu, record, undo, 3D switch and updates.
// Each game brings its rules (../<game>/game.js) and its screens (../<game>/view.js).
import { tr, langButton } from '../shared/lang.js';
import * as C from './core.js';
import * as H from '../shared/hop.js';
import { badge, count as many, isOver, more } from '../shared/players.js';
import { rulebook } from '../shared/rules.js';
import { joinRoom } from '../shared/net.js';
import { play as sound, soundButton } from '../shared/sound.js';
import { VERSION, URL_, isNewer, reloadFresh, update } from '../shared/update.js';
import { panel, FILES as FILES3D } from '../room3d/panel.js';
import { GAMES } from '../shared/games.js';
import * as B from '../shared/bots.js';

const HERE = document.documentElement.dataset.game, [{ default: view }, G, { default: RULES }] = await Promise.all([import(`../${HERE}/view.js`), import(`../${HERE}/game.js`), import(`../${HERE}/rules.js`)]);
const BOTS = GAMES[HERE]?.bots || 0, BOT = BOTS ? await import(`../${HERE}/bot.js`).catch(() => null) : null;
const crowded = () => isOver(HERE, C.seats(s).length), crowd = () => (crowded() ? badge(HERE, C.seats(s).length) : '');
const $ = q => document.querySelector(q), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const load = k => read(`${HERE}.${k}`);
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const save = (k, v) => store(`${HERE}.${k}`, v);
const pick = (abc, n) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b % abc.length]).join('');
const rid = () => pick('abcdefghijklmnopqrstuvwxyz234567', 8);
const newCode = () => pick('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
const codeOf = t => { const c = String(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 ? c : ''; };
const DEV = load('dev') || rid(); save('dev', DEV);
const myName = () => read('party.name') || read('poker.name') || read('chips.name') || '';
const btn = (act, label, cls = '', arg = '') => `<button type="button" class="btn ${cls}" data-do="${act}" data-arg="${esc(arg)}">${label}</button>`;
const whatsapp = (title, lines) => `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent([title, ...lines].map(tr).join('\n'))}">Send on WhatsApp</a>`;

let s = null, net = null, links = 0, late = false, slow = false, sheetLive = null, screen = '';

/* ---------- state and network ---------- */
const ownPhone = () => !!s?.me && s.players[s.me]?.dev === DEV;
const seated = () => ownPhone() && !!s.table && !s.players[s.me].left;
const keep = () => { if (s) save('game', { ...s, t: Date.now() }); };
function push(doc) { if (!doc) return false; keep(); net?.publish(doc); draw(); return true; }
function onDoc(raw) {
  const d = C.clean(raw, G.OPTS); if (!d) return;
  const was = s.table, mine = seated();
  if (!C.receive(s, d)) return;
  if (mine && d.id === 'table' && was) {
    if (was.host !== s.table.host && s.table.host === s.me) toast('You are the leader now');
    if (was.st?.ph !== s.table.st?.ph && dlg.querySelector('[data-stale]')) closeSheet();
  }
  keep(); draw();
}
async function connect(code, state) {
  seen.clear(); watch = Date.now(); heard = null;
  net?.close(); net = null; links = 0; late = slow = false;
  s = state || C.newState(code);
  if (location.hash !== '#' + code) history.replaceState(null, '', '#' + code);
  draw();
  setTimeout(() => { late = true; draw(); }, 5000);
  setTimeout(() => { slow = true; draw(); }, 9000);
  try {
    const game = s, n = await joinRoom(`${HERE.toUpperCase()}-${code}`, {
      docs: () => (game.table ? [game.table, ...Object.values(game.players)] : []),
      onDoc: d => { if (game === s) onDoc(d); },
      onBeat: o => { if (game === s) { seen.set(String(o?.id), Date.now()); offerUpdate(o); if (o?.e) V.emote(String(o.id), o.e); } },
      onStatus: k => { if (game === s) { if (!links && k) setTimeout(beat, 1500); links = k; draw(); } },
    });
    if (game !== s) n.close(); else net = n;
  } catch { toast('This browser is too old for the game. Try Chrome or Safari.'); }
}

/* ---------- leader and updates ---------- */
const GONE = load('gone') || 5 * 60e3, BEAT = Math.min(25e3, GONE / 4);
const seen = new Map();
let watch = Date.now(), orphan = 0;
function offerUpdate(o) {
  if (!ownPhone() || !isNewer(o)) return;
  sheet('New version of the game', `<p>Update now to get the new features. The game goes on from where it is.</p>${btn('update', 'Update now', '', o.url)}${btn('close', 'Later', 'soft')}`);
}
const beat = () => { if (seated() && document.visibilityState === 'visible') net?.beat({ id: s.me, v: VERSION, url: URL_ }); };
setInterval(beat, BEAT);
setInterval(() => {
  if (!seated() || !links || document.visibilityState !== 'visible') { watch = Date.now(); orphan = 0; return; }
  if (!C.here(s, s.table.host)) { // the leader left; look twice, in case a document is still on its way
    // The one who should follow may have their phone off: then somebody who is awake does.
    const t = Date.now(), up = C.seats(s).filter(p => p.id === s.me || t - (seen.get(p.id) || 0) < BEAT * 3);
    if (++orphan > 1 && (C.isLeader(s) || (orphan > 10 && C.successor(s, up) === s.me))) push(C.claim(s));
    return;
  }
  orphan = 0;
  const l = s.table.host, t = Date.now(); if (l === s.me || t - Math.max(watch, seen.get(l) || 0) < GONE) return;
  const awake_ = C.seats(s).filter(p => p.id !== l && (p.id === s.me || t - (seen.get(p.id) || 0) < BEAT * 3));
  if (C.successor(s, awake_) === s.me) push(C.claim(s));
}, 1500);
document.addEventListener('visibilitychange', () => { watch = Date.now(); beat(); awake(); });
let lock_ = null;
async function awake() {
  if (!screen.startsWith('game') || document.visibilityState !== 'visible' || (lock_ && !lock_.released)) return;
  try { lock_ = await navigator.wakeLock.request('screen'); } catch {}
}

/* ---------- bots: the leader's phone plays for them ---------- */
const due = B.pace(BOT?.WAIT);
setInterval(() => {
  if (!BOT || !seated() || !s.table.st || s.table.ended || !C.isLeader(s) || !C.seats(s).some(B.level) || !due(s.code + s.table.rev)) return;
  try { push(C.botStep(s, BOT.bot)); } catch (e) { console.error(e); }
}, 150);
const botSheet = () => sheet('Bots', '<div id="bots" class="stack"></div>', () => put($('#bots'), B.sheetHtml(C.seats(s), { btn, esc, many: BOTS, note: BOT?.NOTE })));

/* ---------- small helpers ---------- */
let tt;
function toast(t) {
  const e = $('#toast'); e.textContent = t; (dlg.open ? dlg : document.body).append(e);
  e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500);
}
const shownHtml = new WeakMap();
function put(el, html) { if (el && shownHtml.get(el) !== html) { shownHtml.set(el, html); el.innerHTML = html; } }
function sheet(title, html, live = null) {
  document.body.append($('#toast'));
  dlg.innerHTML = `<div class="stack"><div class="head"><h2>${title}</h2><button data-do="close" aria-label="Close">×</button></div>${html}</div>`;
  sheetLive = live; live?.(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
const closeSheet = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { sheetLive = null; document.body.append($('#toast')); });
dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
const confirmSheet = (title, text, act, label, cls = '', arg = '') => sheet(title, `<p>${text}</p>${btn(act, label, cls, arg)}${btn('close', 'Cancel', 'soft')}`);
const who = id => s.players[id]?.name || 'Someone';

/* ---------- what a game may use ---------- */
const x = {
  C, G, esc, btn, get V() { return V; }, sheet, confirm: confirmSheet, toast, push, draw, closeSheet, sound, load, save, tr, $, put,
  get s() { return s; }, get t() { return s.table; }, get st() { return s.table.st; }, get me() { return s.me; }, get boss() { return C.isLeader(s); }, get flat() { return screen !== 'game3'; },
  who: id => esc(who(id)), whoText: who, seated, say: v => push(C.put(s, v, DEV)), mine: () => C.answer(s, s.me),
  /** Buttons with the names of players; `on` is the chosen one, `note(id)` a small text. */
  names: (act, ids, { on = null, off = () => false, note = () => '' } = {}) => `<div class="names">${ids.map(id => `<button type="button" data-do="${act}" data-arg="${id}" aria-pressed="${on === id}" ${off(id) ? 'disabled' : ''}><span>${esc(who(id))}</span>${note(id) ? `<small>${note(id)}</small>` : ''}</button>`).join('')}</div>`,
  sips: n => `${n} ${n === 1 ? 'sip' : 'sips'}`, points: n => `${n} ${n === 1 ? 'point' : 'points'}`,
};

/* ---------- options ---------- */
const optFields = o => `<div class="two rules">${Object.entries(G.OPTS).map(([k, d]) => `<label class="${d.vals.some(v => v[1].length > 16) ? 'wide' : ''}"><span>${d.label}</span><select id="o-${k}">${d.vals.map(([v, l]) => `<option value="${v}"${(o[k] ?? d.def) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>`;
const readOpts = () => Object.fromEntries(Object.keys(G.OPTS).filter(k => $('#o-' + k)).map(k => [k, Number($('#o-' + k).value)]));
const howTo = () => `<ol class="how">${view.how.map(l => `<li>${l}</li>`).join('')}</ol>${btn('rules', 'Rules and common doubts', 'soft')}`;

/* ---------- screens ---------- */
let queued = 0;
function draw() { if (!queued) queued = setTimeout(() => { queued = 0; render(); }, 16); }
function show(name, html) { if (screen === name) return; V.drop(); screen = name; app.classList.toggle('in3d', name === 'game3'); app.classList.toggle('flat', name === 'game'); app.innerHTML = html(); scrollTo(0, 0); awake(); }
function render() {
  if (!s) home();
  else if (!s.me || !s.table || !s.players[s.me]) joining();
  else if (!ownPhone()) elsewhere();
  else if (s.players[s.me].left) joining();
  else if (s.table.ended) finalScore();
  else play();
  sheetLive?.();
}
const start = (title, body) => () => `<div class="start"><div class="felt"><div class="wrap"><span class="emblem" aria-hidden="true">${view.emblem}</span><h1>${title}</h1></div></div>${body}</div>`;
const nameField = () => `<label for="me">Your name</label><input id="me" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(myName())}" required>`;
function home() {
  show('home', start(view.title, `<form class="wrap stack" data-form="create"><p>${view.about}</p>${badge(HERE)}${nameField()}
    <h2>Options</h2>${optFields(load('opts') || {})}
    <button class="btn">Create a table</button><details><summary>How to play</summary>${howTo()}</details></form>
    <form class="wrap stack" data-form="code"><label for="code">Or type a table code</label><input id="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" required><button class="btn soft">Find table</button><p class="note"><a href="../">Other games</a></p></form>`));
}
function joining() {
  show('join', start(view.title, `<div class="wrap stack"><p id="found"></p><div id="lost" class="stack"></div>
    <form class="stack" data-form="join">${nameField()}<button class="btn" id="joinb">Join</button></form><div id="known" class="stack"></div>${btn('home', 'Start a different table', 'soft')}</div>`));
  const ok = !!s.table, ps = ok ? C.seats(s) : [], full = ps.length >= C.MAX_PLAYERS, ended = s.table?.ended;
  put($('#lost'), !ok && joinAs && slow ? `<p class="note">Is nobody starting it?</p>${btn('starthere', 'Start it on this phone', 'soft')}` : '');
  $('#joinb').disabled = !ok || full || !!ended;
  put($('#found'), !ok ? (joinAs ? `Waiting for the leader to start ${H.NAMES[HERE]}…` : slow ? `No answer from table <b>${esc(s.code)}</b>. Check the code and your connection, and keep the game open on a friend's phone.` : `Looking for table <b>${esc(s.code)}</b>…`)
    : ended ? 'This game has ended. You can join when a new one starts.' : full ? 'The table is full.' : `Table <b>${esc(s.code)}</b>, ${ps.length} seated.`);
  const back = ok ? Object.values(s.players).filter(p => !B.level(p)) : [];
  put($('#known'), back.length ? `<p class="note">Already playing? Tap your name to get your seat back.</p><ul class="list">${back.map(p => `<li><button class="pl" data-do="askback" data-arg="${p.id}"><span class="n">${esc(p.name)}</span><span class="f">${s.table.score[p.id] || 0}</span></button></li>`).join('')}</ul>` : '');
}
function elsewhere() {
  show('elsewhere', start('Playing on another phone', `<div class="wrap stack"><p id="who"></p>${btn('here', 'Play on this phone')}${btn('home', 'Start a different table', 'soft')}</div>`));
  put($('#who'), `${esc(s.players[s.me].name)} is now being played from another phone or browser.`);
}
const undoBtn = () => (C.canUndo(s) ? '<button type="button" data-do="undo" aria-label="Undo">↶<span class="word"> Undo</span></button>' : '');
function play() {
  const st = s.table.st, wide = V.on && has3d();
  const warn = '<div class="warn" id="warn" hidden><div class="wrap">Reconnecting. Your moves are sent when you are back online.</div></div>';
  if (wide) show('game3', () => V.screen(`${warn}<div id="undo3"></div><div id="body"></div><div class="bar" id="bar"><div class="wrap stack" id="actions"></div></div>`));
  else show('game', () => `<div class="felt"><div class="wrap"><div class="top"><b id="my"></b><span id="undo2"></span><span id="tools"></span><button data-do="invite" id="inv">Invite</button><button data-do="menu">Menu</button></div><div id="head"></div></div></div>
    ${warn}<div class="wrap sec" id="body"></div><div class="wrap sec" id="players"></div><div class="bar" id="bar" hidden><div class="wrap stack" id="actions"></div></div>`);
  $('#warn').hidden = !!links || !late;
  put($('#my'), `${esc(s.players[s.me].name)}${x.boss ? '<small>leader</small>' : ''}`); put($('#undo2'), undoBtn()); put($('#undo3'), undoBtn());
  let head = '', body = '', bar = '';
  try { // a table spoiled on its way must not take the whole page down
    if (!st) [head, body, bar] = lobby(); else { head = view.head(x); body = view.body(x); bar = view.bar(x); }
    if (wide) { const [big, small] = view.hud(x); put($('#count'), `<strong>${big}</strong>`); put($('#where'), small); V.update(view.three.state(x)); }
    listen();
  } catch (e) { console.error(e); body = `<p>Something went wrong in this round.</p>${x.boss ? btn('reset', 'Start the round again') : ''}`; }
  put($('#head'), head); put($('#body'), body); put($('#actions'), bar); $('#bar').hidden = !bar;
  put($('#players'), (s.table.st ? crowd() : '') + scoreboard()); put($('#tools'), `<button type="button" data-do="emojis" aria-label="Send a reaction">😀</button>${has3d() ? '<button type="button" data-do="view" aria-label="3D view">3D</button>' : ''}`); if ($('#inv')) $('#inv').hidden = !!st; // while playing, the code is in the menu
  view.after?.(x);
}
function lobby() {
  const n = C.seats(s).length, need = G.MIN + (s.table.opts.nar ? 1 : 0), ok = n >= need;
  return [`<h1>${view.title}</h1><p class="where">Table ${esc(s.code)}</p>`, `${ok ? '' : `<p>You need at least ${need} players.</p>`}${badge(HERE, n)}${btn('invite', 'Show QR code', 'soft')}${BOT && x.boss ? btn('bots', 'Play with bots', 'soft') : ''}<details ${ok ? '' : 'open'}><summary>How to play</summary>${howTo()}</details>`,
    x.boss ? `<button type="button" class="btn" data-do="begin" ${ok ? '' : 'disabled'}>${view.begin}</button>` : `<p>${esc(who(C.leader(s)))} starts the game.</p>`];
}
const better = (a, b) => (view.low ? (s.table.score[a.id] || 0) - (s.table.score[b.id] || 0) : (s.table.score[b.id] || 0) - (s.table.score[a.id] || 0)); // `low`: the fewest points win
function ranking() { return C.seats(s).sort(better); }
function scoreboard(ranked) {
  const own = view.board?.(x, ranked); if (own != null) return own; // a game may draw its own
  const ps = ranked ? ranking() : C.seats(s), lead = C.leader(s), v = id => s.table.score[id] || 0, st = s.table.st;
  return `<h2>${view.unit === 'sips' ? 'Sips drunk' : 'Points'}</h2><ul class="list">${ps.map(p => {
    const n = (st && view.note?.(x, p.id)) || {};
    return `<li data-id="${p.id}" class="pl ${p.id === s.me ? 'me' : ''} ${n.turn ? 'turn' : ''} ${n.out ? 'out' : ''}">${ranked ? `<span class="rank">${1 + ps.findIndex(o => v(o.id) === v(p.id))}</span>` : ''}<span class="n">${esc(p.name)}${p.id === s.me ? ' (you)' : ''}<small>${[n.text, p.id === lead && 'leader', B.LEVELS[BOTS > 1 ? B.level(p) : 0]].filter(Boolean).join(' · ')}</small></span>${n.html || ''}<span class="f">${v(p.id)}</span></li>`;
  }).join('')}</ul>`;
}
// Sounds, from what changed since the last drawing.
let heard = null;
function listen() { const t = s.table, was = heard; heard = t; if (was && was !== t && was.g === t.g && t.L >= was.L && seated()) view.hear?.(x, was.st, t.st); }
function finalScore() {
  show('end', () => `<div class="felt"><div class="wrap"><div class="top"><b>Final score</b><span id="undo2"></span><button data-do="menu">Menu</button></div><h1 id="won"></h1></div></div><div class="wrap"><div id="table"></div><div id="share"></div><div class="actions" id="again"></div></div>`);
  const v = id => s.table.score[id] || 0, rows = ranking().concat(Object.values(s.players).filter(p => p.left && v(p.id))).sort(better), most = v(rows[0]?.id), played = rows.some(p => v(p.id)), top = rows.filter(p => v(p.id) === most && played), names = top.map(p => esc(p.name)).join(' and ');
  const own = view.final?.(x); // a game may bring its own title, table and lines to share
  put($('#undo2'), undoBtn());
  put($('#won'), own ? own.won : !top.length ? 'Nobody scored' : view.unit === 'sips' ? `${names} drank the most` : `${names} ${top.length > 1 ? 'win' : 'wins'}`);
  put($('#table'), own ? own.table : `<table><thead><tr><th></th><th>Player</th><th>${view.unit === 'sips' ? 'Sips' : 'Points'}</th></tr></thead><tbody>${rows.map(p => `<tr class="${v(p.id) === most && played ? 'win' : ''}"><td>${1 + rows.findIndex(o => v(o.id) === v(p.id))}</td><td>${esc(p.name)}${p.left ? ' (left)' : ''}</td><td>${v(p.id)}</td></tr>`).join('')}</tbody></table>`);
  put($('#share'), played ? whatsapp(`${tr(view.title)}: ${tr('Final score')}`, own ? own.share : rows.map((p, i) => `${i + 1}. ${p.name} ${v(p.id)}`)) : '');
  put($('#again'), x.boss ? btn('askagain', 'New game, same players') : `<p class="note">${esc(who(C.leader(s)))} can start a new game.</p>`);
}

/* ---------- sheets ---------- */
const clock_ = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
/** One line of the record: what happened, the cards behind it and why it counts (view.why gives { cards: html, why: text or texts }). */
const event = e => {
  let l = '', w = null; try { l = view.line(x, e); } catch {} if (!l) return '';
  try { w = view.why?.(x, e); } catch {} // a move noted by an older version may lack the cards
  return `${l}${w?.cards ? `<span class="ev">${w.cards}</span>` : ''}${[w?.why || []].flat().filter(Boolean).map(t => `<small class="why">${t}</small>`).join('')}`;
};
const recordSheet = () => sheet('Record', '<div id="rec"></div>', () => put($('#rec'), s.table.log.length ? `<ul class="moves">${[...s.table.log].reverse().map(e => { const l = event(e.slice(1)); return l ? `<li><time>${clock_(e[0])}</time><span>${l}</span></li>` : ''; }).join('')}</ul>` : '<p class="note">Nothing has happened yet.</p>'));
async function invite() {
  const link = location.href.split('#')[0] + '#' + s.code;
  const m = await import('../shared/qrcode.js'), q = (m.default || m.qrcode)(0, 'M'); q.addData(link); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) if (q.isDark(y, i)) d += `M${i} ${y}h1v1h-1z`;
  sheet('Scan to join', `<div class="qr"><svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code to join the table"><path d="${d}" fill="#102a3a"/></svg></div>
    <p class="code">${esc(s.code)}</p><div id="in" style="text-align:center"></div><div class="two">${btn('share', 'Send link', 'soft', link)}${btn('close', 'Done')}</div>`,
    () => put($('#in'), `<p>${C.seats(s).length} seated</p>${crowd()}`));
}
const leaderSheet = () => sheet('Choose a new leader', `<p class="note">They take over at once. You become an ordinary player.</p>${C.seats(s).filter(p => p.id !== s.me && !B.level(p)).map(p => btn('nominate', esc(p.name), 'soft', p.id)).join('')}`);
const menuSheet = () => {
  const boss = x.boss, held = H.side(HERE) && H.lock(), end = s.table.ended, many = C.seats(s).filter(p => !B.level(p)).length > 1;
  sheet('Menu', `<p>Table code <b>${esc(s.code)}</b></p>${held ? `<a class="btn" href="${held.url}">Back to ${held.name}</a>` : ''}<div class="menu">${btn('record', 'Record')}${btn('rules', 'Rules', 'soft')}${V.on && crowded() ? btn('bigtable', 'More players', 'soft', HERE) : ''}${boss && !end ? btn('options', 'Options', 'soft') : ''}${has3d() && !end ? btn('view', V.on ? 'Normal view' : '3D view', 'soft') : ''}${view.three?.people && !end ? btn('look', 'My character', 'soft') : ''}${btn('invite', 'Show QR code', 'soft')}${BOT && boss && !end ? btn('bots', 'Bots', 'soft') : ''}${boss && many ? btn('newleader', 'Choose a new leader', 'soft') : ''}${boss ? btn('newgame', 'Move to another game', 'soft') + btn('refresh', 'Update the game for everyone', 'soft') : ''}${soundButton('soft')}${boss && !end ? btn('askend', 'End the game', 'red') : ''}${btn('askleave', 'Leave this table', 'soft')}${langButton('soft')}</div>`);
};

/* ---------- 3D ---------- */
const has3d = () => !!view.three && !!s?.table?.st && (view.three.when?.(x) ?? true);
const V = panel({ app, dlg, load, save, sheet, btn, toast, draw, closeSheet, playing: () => !!s && screen.startsWith('game'), player: () => s.players[s.me], tap: hit => view.three.tap?.(x, hit),
  saveLook: l => push(C.setLook(s, l, DEV)), send: e => net?.beat({ id: s.me, v: VERSION, url: URL_, e }), room: async () => view.three.room() });

/* ---------- moving the table to another game ---------- */
const arrived = H.arrival(HERE, codeOf(location.hash.slice(1)));
let preset = '', joinAs = '', announce = 0, prompted = 0;
function follow() {
  H.hold(HERE, s?.code, !!s && seated(), !!s?.table && !s.table.ended && !C.isLeader(s), links);
  if (s && H.returned()) sheet(H.STILL[0], `<p>${H.STILL[1]}</p>${btn('close', 'Back to the table')}${btn('goaway', 'Leave this table', 'red')}`);
  if (!s?.code) return;
  if (joinAs && s.table && !s.table.ended && !s.me) {
    const name = joinAs; joinAs = '';
    setTimeout(() => { // give the other documents a moment to arrive
      if (!s || s.me) return;
      const old = Object.values(s.players).find(p => p.dev === DEV);
      push(old ? C.takeOver(s, old.id, DEV) : C.join(s, rid(), name, DEV, Date.now()));
    }, 1500);
  }
  if (announce && seated() && !C.isLeader(s)) push(C.claim(s)); // led here by somebody who was a guest the last time
  if (announce && seated() && C.isLeader(s)) { const d = C.moveTable(s, HERE, announce); if (d) { announce = 0; push(d); H.landed(); bringBots(); } }
  const go = s.table?.go;
  if (go && go.n !== prompted && seated() && H.isNew(s.code, go, HERE) && !(H.side(HERE) && H.lock())) {
    prompted = go.n;
    if (H.follows(HERE, go, C.isLeader(s))) return act.follow(go.to);
    sheet(`The table moved to ${H.NAMES[go.to]}`, `${btn('follow', `Go to ${H.NAMES[go.to]}`, '', go.to)}${btn('close', 'Stay here', 'soft')}`);
  }
}
setInterval(follow, 700);
setInterval(() => { if (seated() && !s.table.ended && s.table.st) view.tick?.(x); }, 200);
const bringBots = () => { if (BOT) for (const d of C.bringBots(s, B.carried(s.code))) push(d); };
const moveSheet = () => sheet('Move to another game', `<p class="note">${H.side(HERE) ? 'Everyone is asked to follow. No new QR code needed.' : 'Everyone comes along. No new QR code needed.'}</p><div class="menu">${Object.keys(H.NAMES).filter(k => k !== HERE).map(k => btn('hop', H.NAMES[k] + many(k), 'soft', k)).join('')}</div>`);
function hop(to) {
  closeSheet(); const n = Date.now(), d = C.moveTable(s, to, n);
  if (!d) return;
  prompted = n; // the leader goes first and is never asked to follow: that would drop the leader's role
  push(d); toast(`Moving to ${H.NAMES[to]}…`); if (BOT) B.carry(s.code, C.seats(s));
  const { code } = s, { name } = s.players[s.me];
  H.depart(() => !!net?.sent(d), () => toast('Waiting for the connection…'), () => H.goTo(to, code, name, true, n));
}

/* ---------- taps ---------- */
const leaveGame = () => { net?.close(); net = null; s = null; preset = joinAs = ''; H.landed(); try { localStorage.removeItem(`${HERE}.game`); } catch {} history.replaceState(null, '', location.pathname); closeSheet(); draw(); };
const act = {
  ...Object.fromEntries(Object.entries(view.act).map(([k, f]) => [k, a => f(x, a)])),
  ...V.act, scores: () => sheet('Scoreboard', '<div id="board3"></div>', () => put($('#board3'), scoreboard(true))),
  begin() { closeSheet(); if (!push(G.start(s))) toast('Not enough players'); },
  undo() { closeSheet(); view.undone?.(x); if (push(C.undo(s))) toast('Undone'); },
  reset() { push(C.lobby(s)); },
  options: () => sheet('Options', `<p class="note">They count from the next round.</p>${optFields(s.table.opts)}${btn('saveopts', 'Save')}`),
  saveopts() { const o = readOpts(); closeSheet(); save('opts', o); if (push(C.setOpts(s, G.OPTS, o))) toast('Options changed'); },
  bigtable: g => sheet(...more(g)), rules: () => sheet('Rules', rulebook(RULES)), record: recordSheet, menu: menuSheet, invite, bots: botSheet,
  addbot(lv) { if (!push(C.addBot(s, +lv))) toast('The table is full.'); }, botlevel(id) { push(C.setBot(s, id, C.isBot(s, id) === 1 ? 2 : 1)); }, dropbot(id) { push(C.dropBot(s, id)); },
  newleader: leaderSheet, newgame: moveSheet, hop,
  starthere() { const { code } = s; net?.close(); net = null; s = null; joinAs = ''; preset = code; draw(); },
  follow: to => H.goTo(to, s.code, s.players[s.me].name, false, prompted),
  goaway() { if (seated()) act.leave(); else leaveGame(); H.onward(); },
  close: closeSheet, home: leaveGame,
  nominate(id) { closeSheet(); if (push(C.nominate(s, id))) toast(`${who(id)} is the leader now`); },
  askend: () => confirmSheet('End the game?', 'Everyone sees the final score.', 'end', 'End the game', 'red'),
  end() { closeSheet(); push(C.end(s)); },
  askagain: () => confirmSheet('Start a new game?', 'The score goes back to zero on every phone.', 'again', 'Start new game'),
  again() { closeSheet(); push(C.again(s)); },
  askleave: () => confirmSheet('Leave this table?', `${x.boss ? 'Another player becomes the leader. ' : ''}You can come back by scanning the QR code.`, 'leave', 'Leave', 'red'),
  leave() { const n = net, d = C.leave(s, DEV); if (d) n?.publish(d); net = null; setTimeout(() => n?.close(), 1500); leaveGame(); },
  askback: id => confirmSheet(`Are you ${esc(who(id))}?`, 'You continue in this seat on this phone. It stops working on the other one.', 'back', 'Yes, that is me', '', id),
  back(id) { closeSheet(); push(C.takeOver(s, id, DEV)); },
  here: () => push(C.takeOver(s, s.me, DEV)),
  update: url => update(url, s.code, FILES3D),
  refresh() { closeSheet(); toast('Getting the latest version…'); reloadFresh(FILES3D); },
  async share(link) {
    try { if (navigator.share) return await navigator.share({ title: tr(view.title), text: tr('Join my table'), url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); }
  },
};
// The same button may change its meaning after a tap: a second tap right after the first is a slip.
let lastTap = { act: '', t: -1e4 };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  const k = b.dataset.do; if (view.once?.includes(k) || k === 'undo' || k === 'begin') { const t = performance.now(); if (t - lastTap.t < 350 && (k !== 'undo' || lastTap.act === k)) return; lastTap = { act: k, t }; }
  act[k]?.(b.dataset.arg);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.form, name = C.cleanName(e.target.querySelector('#me')?.value);
  if (f === 'code') { const c = codeOf($('#code').value); return c ? connect(c) : toast('A code has 6 letters or numbers'); }
  if (!name) return toast('Type your name first');
  store('party.name', name); document.activeElement?.blur();
  if (f === 'create') {
    const o = readOpts(), moved_ = !!preset; save('opts', o);
    const st = C.newState(preset || newCode()); st.table = C.newTable(G.OPTS, o); C.join(st, rid(), name, DEV, Date.now()); C.claim(st);
    connect(st.code, st); if (moved_) bringBots(); keep(); render(); preset = ''; H.landed(); if (!moved_) invite();
  } else if (!push(C.join(s, rid(), name, DEV, Date.now()))) toast('You can no longer join this table');
});

/* ---------- start ---------- */
function boot() {
  const code = codeOf(location.hash.slice(1)), old = load('game');
  if (H.guard(HERE, code)) return;
  if (arrived) {
    store('party.name', arrived.name);
    if (arrived.lead && !(old?.code === code && old.me)) { preset = code; return draw(); }
    if (arrived.lead) announce = arrived.n; else if (!(old?.code === code && old.me)) joinAs = arrived.name;
  }
  if (code) connect(code, old?.code === code ? old : null);
  else if (old?.code && old.me && !old.table?.ended && Date.now() - (old.t || 0) < 864e5) connect(old.code, old);
  else draw();
}
addEventListener('hashchange', () => location.reload());
boot();
