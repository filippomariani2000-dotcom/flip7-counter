import { tr, langButton } from '../shared/lang.js';
import * as G from './game.js';
import * as H from '../shared/hop.js';
import * as T from '../tally/tally.js';
import { joinRoom } from '../shared/net.js';
import * as S from './sette.js';
import * as B from '../shared/bots.js';
import { bot, chores } from './bot.js';
import { VERSION, URL_, isNewer, reloadFresh, update } from '../shared/update.js';
import { rulebook } from '../shared/rules.js';
import CHIPS from './rules.js';
import SETTE from './sette-rules.js';
import { badge, count as many, isOver, more } from '../shared/players.js';
import { virtual } from './virtual.js';
import { soundButton, play as sound } from '../shared/sound.js';
import { FILES as FILES3D } from '../room3d/panel.js';

const $ = q => document.querySelector(q), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = k => { try { return JSON.parse(localStorage.getItem('chips.' + k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('chips.' + k, JSON.stringify(v)); } catch {} };
const pick = (abc, n) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b % abc.length]).join('');
const rid = () => pick('abcdefghijklmnopqrstuvwxyz234567', 8);
const newCode = () => pick('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
const codeOf = t => { const c = String(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 ? c : ''; };
const DEV = load('dev') || rid(); save('dev', DEV);
const chip = n => `${n} ${n === 1 ? 'chip' : 'chips'}`;
const icon = '<svg aria-hidden="true"><use href="#chip"/></svg>';

let s = null, net = null, links = 0, late = false, slow = false, sheetLive = null, screen = '';

/* ---------- state and network ---------- */
const ownPhone = () => !!s?.me && s.players[s.me]?.dev === DEV;
const keep = () => { if (s) save('game', { ...s, t: Date.now() }); };
function push(doc) {
  if (!doc) return false;
  keep(); net?.publish(doc);
  for (const d of S.archive(s)) net?.publish(d);
  keep(); draw(); return true;
}
function onDoc(raw) {
  const c = S.clean(raw);
  if (c) { // the table of 7 e 1/2 with virtual cards
    const was = S.isOn(s), inside = ownPhone() && !!s.room; if (!S.receive(s, c)) return;
    if (inside && was !== S.isOn(s)) warn(`${S.isOn(s) ? '7 e ½ with cards on the phones' : 'Back to real cards'}: ${who(G.leader(s))} changed the rules`);
    if (c.id === 'sette') for (const d of S.archive(s)) net?.publish(d);
    keep(); return draw();
  }
  const d = G.clean(raw); if (!d) return;
  const mine = ownPhone(), g = s.room?.g, ended = s.room?.end;
  const from = s.players[d.id], had = mine && d.id !== 'room' ? G.received(s, s.me) : 0, hadBought = d.id === 'room' ? 0 : G.bought(s, d.id);
  const wanted = d.id !== 'room' ? s.players[d.id]?.asks?.[s.me]?.k : 0, waiting = mine && d.id !== 'room' ? G.asked(s, s.me, d.id) : 0;
  const rule = G.rules(s);
  if (!G.receive(s, d)) return;
  const now = G.rules(s);
  if (mine && s.room?.g === g && now.v > rule.v && (now.min !== rule.min || now.max !== rule.max)) warn(`${who(now.by)} changed the rules: ask for ${limits(now)} at a time`);
  if (mine && d.id !== 'room' && d.id !== s.me && s.room?.g === g && from) {
    const got = G.received(s, s.me) - had, b = G.bought(s, d.id) - hadBought;
    if (got > 0) { toast(`${d.name} sent you ${chip(got)}`); sound('chips'); }
    if (b > 0) (B.level(d) ? toast : warn)(`${d.name} bought in ${chip(b)}`);
    const wants = G.asked(s, d.id, s.me);
    const q = s.players[d.id].asks?.[s.me];
    if (wants && q.k !== wanted) { toast(`${d.name} asks you ${q.back ? 'back ' : ''}for ${chip(wants)}`); sound('chips'); }
    else if (waiting && !G.asked(s, s.me, d.id) && !got && G.active(s).some(p => p.id === d.id)) toast(`${d.name} said no to your request`);
  }
  if (s.room && (s.room.g !== g || s.room.end !== ended)) closeSheet();
  if (s.room && g && s.room.g !== g) clearWarnings();
  keep(); draw();
}
const whatsapp = (title, lines) => `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent([title, ...lines].map(tr).join('\n'))}">Send on WhatsApp</a>`;
async function connect(code, state) {
  seen.clear(); V.reset(); watch = Date.now(); chief = null; orphan = 0;
  net?.close(); net = null; links = 0; late = slow = false;
  s = state || G.newState(code);
  if (location.hash !== '#' + code) history.replaceState(null, '', '#' + code);
  draw();
  setTimeout(() => { late = true; draw(); }, 5000);
  setTimeout(() => { slow = true; draw(); }, 9000);
  try {
    const game = s, n = await joinRoom(code, {
      docs: () => (game.room ? [game.room, ...Object.values(game.players), ...S.docs(game)] : []),
      onDoc: d => { if (game === s) onDoc(d); },
      onBeat: o => { if (game === s) { seen.set(String(o?.id), Date.now()); offerUpdate(o); if (o?.e) V.emote(String(o.id), o.e); } },
      onStatus: k => { if (game === s) { if (!links && k) setTimeout(beat, 1500); links = k; draw(); } },
    });
    if (game !== s) n.close(); else net = n;
  } catch { toast('This browser is too old for the game. Try Chrome or Safari.'); }
}

/* ---------- leader ---------- */
// Open phones say so every 25 s. If the leader's phone has been silent for GONE, a random player who is there takes over.
const GONE = load('gone') || 5 * 60e3, BEAT = Math.min(25e3, GONE / 4);
const seen = new Map();
let watch = Date.now(), chief = null, orphan = 0;
function offerUpdate(o) {
  if (!ownPhone() || !isNewer(o)) return;
  sheet('New version of the game', `<p>Update now to get the new features. You keep your chips and stay in this game.</p>${btn('update', 'Update now', '', o.url)}${btn('close', 'Later', 'soft')}`);
}
const playing = () => ownPhone() && s.room && !s.players[s.me].left && G.active(s).some(p => p.id === s.me);
const kind = () => (S.isOn(s) ? 'sette' : 'chips');
const crowded = () => isOver(kind(), G.active(s).length);
const crowd = () => (crowded() ? badge(kind(), G.active(s).length) : '');
const beat = () => { if (playing() && document.visibilityState === 'visible') net?.beat({ id: s.me, v: VERSION, url: URL_ }); };
setInterval(beat, BEAT);
setInterval(() => {
  if (!playing() || !links || document.visibilityState !== 'visible') { watch = Date.now(); orphan = 0; return; }
  const t = Date.now();
  if (!G.hasLeader(s)) { // the leader left; look twice, in case a document is still on its way
    if (++orphan > 1 && G.isLeader(s)) push(G.claim(s, DEV));
    return;
  }
  orphan = 0;
  const l = G.leader(s); if (l === s.me || t - Math.max(watch, seen.get(l) || 0) < GONE) return;
  const here = G.active(s).filter(p => p.id !== l && (p.id === s.me || t - (seen.get(p.id) || 0) < BEAT * 3));
  if (G.successor(s, here) === s.me) push(G.claim(s, DEV));
}, 1500);
document.addEventListener('visibilitychange', () => { watch = Date.now(); beat(); });
function noteLeader() {
  if (!playing()) { chief = null; return; }
  const l = G.leader(s);
  if (chief && chief !== l && G.hasLeader(s)) toast(l === s.me ? 'You are the leader now' : `${s.players[l].name} is the leader now`);
  if (!chief || G.hasLeader(s)) chief = l;
}

/* ---------- bots: the leader's phone plays for them, only at 7 e 1/2 with virtual cards ---------- */
const due = B.pace(), dealing = B.pace(4500), people = () => G.active(s).filter(p => !B.level(p)), botsOn = () => S.isOn(s);
const leads = () => playing() && !s.room.end && G.isLeader(s);
function sendOff(id) { push(S.drop(s, id)); push(G.dropBot(s, id)); }
setInterval(() => {
  if (!s || !leads()) return;
  const all = G.bots(s); if (!all.length) return;
  if (!botsOn()) return all.forEach(p => sendOff(p.id)); // with real cards nobody could deal to them
  const t = S.table(s), h = t.hand, k = [s.code, t.rev].join(), ready = due(k), id = h ? h.turn : S.bank(s), lv = B.level(s.players[id]);
  // The next round starts after a while, when somebody has chips to play it and the leader isn't reading something.
  const next = !h && dealing(k + dlg.open) && !dlg.open && t.n > 0 && S.canDeal(s) && people().some(p => G.chips(s, p.id) > 0);
  try {
    if (ready) for (const p of all) {
      const q = G.asked(s, s.me, p.id), had = G.chips(s, s.me), b = G.bought(s, p.id); if (!push(chores(s, p.id))) continue;
      if (G.bought(s, p.id) > b) toast(`${p.name} bought in ${chip(G.bought(s, p.id) - b)}`);
      else if (q && !G.asked(s, s.me, p.id)) toast(G.chips(s, s.me) > had ? `${p.name} sent you ${chip(q)}` : `${p.name} said no to your request`);
      return;
    }
    if (lv && (h ? ready : next)) push(S.auto(s, () => bot(s, id, lv)));
  } catch (e) { console.error(e); }
}, 150);
const botSheet = () => sheet('Bots', '<div id="bots" class="stack"></div>', () => put($('#bots'), B.sheetHtml(G.active(s), { btn, esc, many: 2 })));
const bringBots = () => { if (botsOn()) for (const d of G.bringBots(s, B.carried(s.code), rid)) push(d); };

/* ---------- small helpers ---------- */
let tt;
function toast(t) {
  const e = $('#toast'); e.textContent = t; (dlg.open ? dlg : document.body).append(e);
  e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500);
}
// Purchases stay on screen until tapped away, above an open sheet too.
let warnings = [];
function drawWarnings() {
  const e = $('#alert'); e.hidden = !warnings.length; (dlg.open ? dlg : document.body).append(e);
  e.innerHTML = warnings.length ? `<div>${warnings.slice(-4).map(t => `<p>⚠ ${esc(t)}</p>`).join('')}</div><button type="button" data-do="seen">OK</button>` : '';
}
function warn(t) { warnings.push(t); drawWarnings(); }
const clearWarnings = () => { if (warnings.length) { warnings = []; drawWarnings(); } };
const shown = new WeakMap();
function put(el, html) { if (el && shown.get(el) !== html) { shown.set(el, html); el.innerHTML = html; } }
function sheet(title, html, live = null) {
  document.body.append($('#toast'), $('#alert'));
  dlg.innerHTML = `<div class="stack"><div class="head"><h2>${title}</h2><button data-do="close" aria-label="Close">×</button></div>${html}</div>`;
  sheetLive = live; live?.(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; drawWarnings();
}
const closeSheet = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { sheetLive = null; document.body.append($('#toast'), $('#alert')); });
dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
const btn = (act, label, cls = '', arg = '') => `<button type="button" class="btn ${cls}" data-do="${act}" data-arg="${esc(arg)}">${label}</button>`;

let lock = null;
async function awake() {
  if (!/^(game|sette)/.test(screen) || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
  try { lock = await navigator.wakeLock.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', awake);

const euro = c => `€${(Math.abs(c) / 100).toFixed(2)}`;
const net_ = c => `<em class="${c > 0 ? 'plus' : c < 0 ? 'minus' : ''}">${c > 0 ? '+' : c < 0 ? '−' : ''}${euro(c)}</em>`;

const RULES = { chip: 'Value of a chip, in cents', start: 'Chips to buy in', min: 'Least to ask for', max: 'Most to ask for' };
const limits = r => (r.min === r.max ? chip(r.min) : `${r.min} to ${chip(r.max)}`);
const ruleFields = (r, keys = Object.keys(RULES)) => `<div class="two rules">${keys.map(k => `<label>${RULES[k]}<input id="r-${k}" inputmode="numeric" autocomplete="off" value="${r[k]}"></label>`).join('')}</div>`;
const cardFields = (on, wild, clock) => `<div class="two rules"><label class="wide">Cards<select id="r-cards"><option value="0"${on ? '' : ' selected'}>Real cards on the table</option><option value="1"${on ? ' selected' : ''}>7 e ½, virtual cards on the phones</option></select></label></div>
  <div class="two rules" id="v7" ${on ? '' : 'hidden'}><p class="note wide">The least and most to ask for are also the smallest and biggest bet.</p><label>R[coins] card<select id="r-wild"><option value="1"${wild ? ' selected' : ''}>Wild (matta)</option><option value="0"${wild ? '' : ' selected'}>Normal card</option></select></label><label>Seconds to play (0 = no limit)<input id="r-clock" inputmode="numeric" autocomplete="off" value="${clock}"></label></div>`;
const readCards = () => ({ on: $('#r-cards').value === '1', wild: $('#r-wild').value === '1', clock: Number($('#r-clock').value.trim()) });
const okCards = c => !c.on || (Number.isInteger(c.clock) && c.clock >= 0 && c.clock <= 600);
const readRules = keys => Object.fromEntries(keys.map(k => [k, Number($('#r-' + k).value.trim())]));
const badRules = 'Use whole numbers up to 1000, with the least not above the most';

/* ---------- screens ---------- */
let queued = 0;
function draw() { if (!queued) queued = setTimeout(() => { queued = 0; render(); }, 16); }
function show(name, html) { if (screen === name) return; V.drop(); screen = name; app.innerHTML = html(); app.className = name === 'sette3' ? 'in3d' : name === 'game' || name === 'sette' ? 'flat' : ''; scrollTo(0, 0); awake(); }
function render() {
  if (!s) home();
  else if (!s.me) joining();
  else if (!ownPhone()) elsewhere();
  else if (s.players[s.me].left) joining();
  else if (s.room.end) results();
  else if (!G.canAct(s)) full();
  else play();
  noteLeader(); sheetLive?.();
}
const start = (title, body) => () => `<div class="start"><div class="felt"><div class="wrap">${icon}<h1>${title}</h1></div></div>${body}</div>`;
const nameField = () => `<label for="me">Your name</label><input id="me" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(load('name') || '')}" required>`;

function home() {
  show('home', start('Poker chips', `<form class="wrap stack" data-form="create">${badge('chips')}${nameField()}
    <h2>Options</h2>${cardFields(preset && B.carried(preset).length ? 1 : 0, 1, 0)}${ruleFields(G.DEFAULTS)}
    <button class="btn">Create a game</button><p class="note">You get a QR code. Friends scan it and play from their own phone.</p></form>
    <form class="wrap stack" data-form="code"><label for="code">Or type a game code</label><input id="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" required><button class="btn soft">Find game</button><p class="note"><a href="../">Other games</a></p></form>`));
}
const playersIn = n => `${n} ${n === 1 ? 'player' : 'players'} in`;
function joining() {
  show('join', start('Join the game', `<div class="wrap stack"><p id="found"></p><div id="lost" class="stack"></div>
    <form class="stack" data-form="join">${nameField()}<button class="btn" id="joinb">Join</button></form><div id="known" class="stack"></div>${btn('home', 'Start a different game', 'soft')}</div>`));
  // Wait for a moment after the room appears, so the list of players is complete.
  const ok = !!s.room, ps = ok ? G.active(s) : [], gone = ok ? Object.values(s.players).filter(p => p.left) : [];
  const isFull = ps.length >= G.MAX_PLAYERS, end = s.room?.end;
  put($('#lost'), !ok && joinAs && slow ? `<p class="note">Is nobody starting it?</p>${btn('starthere', 'Start it on this phone', 'soft')}` : '');
  $('#joinb').disabled = !ok || isFull || !!end;
  put($('#found'), !ok ? (joinAs ? `Waiting for the leader to start ${H.NAMES[HERE]}…` : slow ? `No answer from game <b>${esc(s.code)}</b>. Check the code and your connection, and keep the game open on a friend's phone.` : `Looking for game <b>${esc(s.code)}</b>…`)
    : end ? 'This game has already ended. You can join when the others start a new one.' : isFull ? `The game is full: ${G.MAX_PLAYERS} players are in.` : `Game <b>${esc(s.code)}</b>, ${playersIn(ps.length)}.`);
  const back = (isFull ? ps : [...ps, ...gone]).filter(p => !B.level(p));
  put($('#known'), back.length ? `<p class="note">Already playing? Tap your name to get your chips back.</p><ul class="list">${back.map(p =>
    `<li><button class="pl" data-do="askback" data-arg="${p.id}"><span class="n">${esc(p.name)}</span><span class="f">${G.chips(s, p.id)}</span></button></li>`).join('')}</ul>` : '');
}
function elsewhere() {
  show('elsewhere', start('Playing on another phone', `<div class="wrap stack"><p id="who"></p>${btn('here', 'Play on this phone')}${btn('home', 'Start a different game', 'soft')}</div>`));
  put($('#who'), `${esc(s.players[s.me].name)} is now being played from another phone or browser.`);
}
function full() {
  show('full', start('The game is full', `<div class="wrap stack"><p>${G.MAX_PLAYERS} players got in before you. You will enter if someone leaves.</p>${btn('home', 'Start a different game', 'soft')}</div>`));
}
function play() {
  const seven = S.isOn(s);
  if (seven) show(V.name(), V.html);
  else show('game', () => `<div class="felt"><div class="wrap"><div class="top"><b id="my"></b><button data-do="invite">Invite</button><button data-do="menu">Menu</button></div>
    <div class="table"><div class="count" id="count"></div><div class="total" id="total"></div><div class="total" id="limit"></div><div class="pile" id="pile" aria-hidden="true"></div>
    <div class="two">${btn('askbuy', 'Buy 10', 'sun', 10)}${btn('askbuy', 'Buy 20', 'sun', 20)}</div></div></div></div>
    <div class="side"><div class="warn" id="warn" hidden><div class="wrap">Reconnecting. Your moves are kept and sent when you are back online.</div></div>
    <div class="wrap" id="reqs"></div><div class="wrap" id="last"></div><div class="wrap sec"><h2 id="ptitle"></h2><div id="players"></div></div><div class="wrap vote" id="lead"></div></div>`);
  const ps = G.active(s), n = G.chips(s, s.me), b = G.bought(s, s.me), chiefId = G.leader(s);
  $('#warn').hidden = !!links || !late;
  put($('#my'), esc(s.players[s.me].name));
  put($('#count'), `<strong>${n}</strong><span>${n === 1 ? 'chip' : 'chips'}</span><small>${b ? `${b} bought` : ''}</small>`);
  put($('#pile'), icon.repeat(Math.max(0, Math.min(n, 60))) + (n > 60 ? `<span>+${n - 60}</span>` : ''));
  const own = G.history(s).filter(m => m.from === s.me || m.to === s.me).slice(0, 4);
  put($('#last'), own.length ? `<p class="last-t">Your last moves</p><ul class="moves small">${own.map(m => {
    const out = m.from === s.me && m.to;
    return `<li><span>${!m.to ? 'You bought' : out ? `To ${esc(who(m.to))}` : `From ${esc(who(m.from))}`}</span><b class="${out ? 'minus' : ''}">${out ? '−' : '+'}${m.n}</b></li>`;
  }).join('')}</ul>` : '');
  put($('#total'), totalText());
  put($('#limit'), `Ask for ${limits(G.rules(s))} at a time. Sending is free.`);
  put($('#reqs'), G.requests(s).map(r => `<div class="req"><p><b>${esc(r.name)}</b> asks you ${r.back ? 'back ' : ''}for <b>${chip(r.n)}</b>${2 * r.n > n ? `<small>You only have ${n}.</small>` : ''}</p>
    <div class="two">${[['no', 'No', 'soft', 0], ['give', `Give ${r.n}`, '', r.n], ['back', `Ask back ${r.n}`, 'alt', 0], ['double', `Double: give ${2 * r.n}`, 'alt', 2 * r.n]].map(([how, label, cls, pay]) =>
      `<button type="button" class="btn ${cls}" data-do="reply" data-arg="${r.from} ${r.k} ${how}" ${pay > n || (how === 'back' && (r.n < G.rules(s).min || r.n > G.rules(s).max)) ? 'disabled' : ''}>${label}</button>`).join('')}</div></div>`).join(''));
  put($('#ptitle'), ps.length > 1 ? `Players (${ps.length})` : 'No one else is here yet');
  put($('#players'), crowd() + scoreboard());
  put($('#lead'), ps.length < 2 ? '' : chiefId === s.me ? `<p class="note">You are the leader, so you decide when the game ends.</p>${btn('askend', 'End the game', 'red')}` : `<p class="note">${esc(s.players[chiefId].name)} is the leader and decides when the game ends.</p>`);
  if (seven) V.fill();
}
const totalText = () => `${G.total(s)} chips in the game, worth ${euro(G.total(s) * G.rules(s).chip)}`;
// Everybody, most chips first, with their money.
function scoreboard() {
  const ps = G.active(s), chiefId = G.leader(s);
  return ps.length > 1 ? `<ul class="list">${ps.map(p => ({ ...p, c: G.chips(s, p.id) })).sort((a, b) => b.c - a.c || a.name.localeCompare(b.name)).map((p, i, all) => {
    const rank = `<span class="rank">${1 + all.findIndex(o => o.c === p.c)}</span>`;
    const q = G.asked(s, s.me, p.id), extra = [net_(G.money(s, p.id)), p.bought && `${p.bought} bought`, p.id === chiefId && 'leader', S.isOn(s) && p.id === S.bank(s) && 'bank', B.LEVELS[B.level(p)], q && `you asked for ${q}`].filter(Boolean).join(' · ');
    const label = `<span class="n">${esc(p.name)}<small>${extra}</small>${S.isOn(s) ? V.chipRow(p.c) : ''}</span><span class="f">${p.c}</span>`;
    // My own line keeps the same columns, with "You" where the buttons would be.
    if (p.id === s.me) return `<li class="pl me">${rank}${label}<span class="you">You</span></li>`;
    return `<li class="pl">${rank}${label}<button type="button" class="s alt" data-do="want" data-arg="${p.id}" aria-label="Ask ${esc(p.name)} for chips">Ask</button><button type="button" class="s" data-do="give" data-arg="${p.id}" aria-label="Send chips to ${esc(p.name)}" ${G.spare(s, s.me) ? '' : 'disabled'}>Send</button></li>`;
  }).join('')}</ul>` : `<div class="stack" style="margin-top:12px"><p>Let your friends scan the QR code to get in.</p>${btn('invite', 'Show QR code')}</div>`;
}
function results() {
  show('end', () => `<div class="felt"><div class="wrap"><div class="top"><b>Final score</b><button data-do="menu">Menu</button></div><h1 id="won"></h1></div></div>
    <div class="wrap"><div id="table"></div><div id="pay"></div><div id="recap"></div><div id="tally" class="stack tallybox"></div><div class="actions"></div></div>`);
  const l = G.leader(s);
  put($('.actions'), l === s.me ? btn('askagain', 'New game, same players') : l ? `<p class="note">${esc(s.players[l].name)} is the leader and can start a new game.</p>` : '');
  const t = G.table(s), w = t.filter(r => r.rank === 1);
  put($('#won'), `${w.map(r => esc(r.name)).join(' and ')} ${w.length > 1 ? 'win' : 'wins'} with ${chip(w[0].chips)}`);
  put($('#tally'), tallyPart());
  const story = V.recap();
  put($('#recap'), story.length ? `<ul class="recap"><li><b>The evening</b></li>${story.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '');
  put($('#pay'), payments(story));
  put($('#table'), `<table><thead><tr><th></th><th>Player</th><th>Chips</th><th>Bought</th><th>Money</th></tr></thead><tbody>${t.map(r =>
    `<tr class="${r.rank === 1 ? 'win' : ''}"><td>${r.rank}</td><td>${esc(r.name)}${r.id === s.me ? ' (you)' : ''}${r.left ? ' (left)' : ''}</td><td>${r.chips}</td><td>${r.bought}</td><td>${net_(G.money(s, r.id))}</td></tr>`).join('')}</tbody></table>`);
}

const payments = story => {
  const list = G.settle(s);
  return `<h2 class="pay-t">Who pays whom</h2>${list.length ? `<ul class="moves pay">${list.map(p => `<li${p.from === s.me || p.to === s.me ? ' class="mine"' : ''}><span><b>${esc(who(p.from))}</b> pays <b>${esc(who(p.to))}</b></span><b>${euro(p.cents)}</b></li>`).join('')}</ul>` : '<p>Nobody owes anything.</p>'}${list.length ? whatsapp('Poker chips: who pays whom', list.map(p => `${who(p.from)} pays ${who(p.to)} ${euro(p.cents)}`).concat(story.length ? ['', ...story] : [])) : ''}`;
};

/* ---------- sheets ---------- */
const who = id => s.players[id]?.name || 'Someone';
function historySheet() {
  const at = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  sheet('Record', `<p><b id="htotal"></b></p><div id="hlist"></div>`, () => {
    const all = G.history(s);
    put($('#htotal'), `${G.total(s)} chips in the game`);
    const rounds = V.pages();
    if (rounds.length) return put($('#hlist'), `<ul class="rec">${[...rounds, ...all.map(m => ({ t: m.t, html: `<li><div><time>${at(m.t)}</time><span>${m.to ? `${esc(who(m.from))} sent ${chip(m.n)} to ${esc(who(m.to))}` : `${esc(who(m.from))} bought ${chip(m.n)} (${euro(m.n * G.rules(s).chip)})`}</span></div></li>` }))].sort((a, b) => b.t - a.t).map(e => e.html).join('')}</ul>`);
    put($('#hlist'), all.length ? `<ul class="moves">${all.map(m => `<li><time>${at(m.t)}</time><span>${esc(who(m.from))} ${m.to ? `→ ${esc(who(m.to))}` : 'bought'}</span><b>${m.n}</b><small>${euro(m.n * G.rules(s).chip)}</small></li>`).join('')}</ul>` : '<p class="note">No chips have moved yet.</p>');
  });
}
function giveSheet(id) {
  const p = s.players[id];
  sheet(`Send chips to ${esc(p.name)}`, `<div class="step"><button data-do="step" data-arg="-1" aria-label="One less">−</button><input id="amount" inputmode="numeric" autocomplete="off" value="1" aria-label="How many chips"><button data-do="step" data-arg="1" aria-label="One more">+</button></div>
    <div class="chips">${[5, 10, 20].map(n => `<button data-do="set" data-arg="${n}">${n}</button>`).join('')}<button data-do="set" data-arg="all">All</button></div>
    <p class="note" id="after"></p><button class="btn" id="sendb" data-do="send" data-arg="${id}"></button>`, () => {
    const have = G.spare(s, s.me), n = amount(), ok = n > 0 && n <= have;
    for (const b of dlg.querySelectorAll('.chips button')) b.disabled = b.dataset.arg !== 'all' && +b.dataset.arg > have;
    put($('#after'), n > have ? `You only have ${chip(have)}.` : `You have ${have} and will keep ${have - n}.`);
    put($('#sendb'), ok ? `Send ${chip(n)}` : 'Send'); $('#sendb').disabled = !ok;
  });
}
function askSheet(id) {
  const p = s.players[id], q = G.asked(s, s.me, id);
  sheet(`Ask ${esc(p.name)} for chips`, `<div class="step"><button data-do="step" data-arg="-1" aria-label="One less">−</button><input id="amount" inputmode="numeric" autocomplete="off" value="${q || G.rules(s).min}" aria-label="How many chips"><button data-do="step" data-arg="1" aria-label="One more">+</button></div>
    ${quick()}
    <p class="note">${q ? `You are waiting for ${chip(q)}. A new request replaces it.` : `${esc(p.name)} has to say yes first.`}</p><button class="btn" id="askb" data-do="request" data-arg="${id}"></button>${q ? btn('unask', 'Cancel my request', 'soft', id) : ''}`, () => {
    const n = amount(), r = G.rules(s), ok = n >= r.min && n <= r.max;
    put($('#askb'), ok ? `Ask for ${chip(n)}` : `Ask ${limits(r)}`); $('#askb').disabled = !ok;
  });
}
const amount = () => parseInt($('#amount').value.replace(/\D/g, ''), 10) || 0;
function setAmount(n) { const r = G.rules(s), ask = !!$('#askb'); $('#amount').value = Math.max(ask ? r.min : 1, Math.min(ask ? r.max : G.spare(s, s.me), n)); sheetLive?.(); }
// One-tap amounts inside the leader's limits.
function quick() {
  const r = G.rules(s);
  return `<div class="chips">${[...new Set([r.min, Math.round((r.min + r.max) / 2), r.max])].map(n => `<button data-do="set" data-arg="${n}">${n}</button>`).join('')}</div>`;
}
function rulesSheet() {
  const r = G.rules(s), boss = G.isLeader(s) && !s.room.end;
  sheet('Options', `<p>One chip is ${euro(r.chip)}. Everyone buys in with ${chip(r.start)}.</p>${boss
    ? `${s.sette?.hand ? '<p class="note">Between rounds you can also change the cards.</p>' : cardFields(S.isOn(s), S.table(s).wild, S.table(s).clock)}${ruleFields(r, ['min', 'max'])}<p class="note">This limits asking only. A double can still give twice as many.</p>${btn('saverules', 'Change the options')}`
    : `<p>Ask for ${limits(r)} at a time. A double can give twice as many. Sending is free.</p>${S.isOn(s) ? '<p>7 e ½ with cards on the phones: 7½ is paid double and takes the bank. The bank wins ties.</p>' : ''}<p class="note">Only the leader can change this.</p>`}`);
}

async function invite() {
  const link = location.href.split('#')[0] + '#' + s.code;
  const m = await import('../shared/qrcode.js'), q = (m.default || m.qrcode)(0, 'M'); q.addData(link); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  sheet('Scan to join', `<div class="qr"><svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code to join the game"><path d="${d}" fill="#102a3a"/></svg></div>
    <p class="code">${esc(s.code)}</p><div id="in" style="text-align:center"></div><div class="two">${btn('share', 'Send link', 'soft', link)}${btn('close', 'Done')}</div>`,
    () => put($('#in'), `<p>${playersIn(G.active(s).length)}</p>${crowd()}`));
}
const confirmSheet = (title, text, act, label, cls = '', arg = '') => sheet(title, `<p>${text}</p>${btn(act, label, cls, arg)}${btn('close', 'Cancel', 'soft')}`);

/* ---------- running tally ---------- */
const tally = T.watcher();
const tallyLink = () => G.tallyOf(s) || null, tallyEntry = () => (s.room?.end ? T.gameNote(`chips.${s.code}.${s.room.g}`, 1 + Object.values(s.players).reduce((a, p) => a + p.rev, 0), G.history(s)[0]?.t || 1, 'chips', G.table(s).map(r => ({ id: r.id, name: r.name, money: G.money(s, r.id) }))) : null);
setInterval(() => {
  if (!s?.code || !ownPhone() || !links) return;
  const known = tallyLink() ? null : tally.remembered(s.code);
  if (known && G.isLeader(s)) { const l = known, d = G.setTally(s, l, DEV); if (d) push(d); }
  tally.tick(s.code, tallyLink(), tallyEntry());
}, 900);
const tallyPart = () => {
  const l = tallyLink();
  return `${l ? `<p class="where">Saved in the tally ${esc(l.name)}</p>${btn('opentally', 'See the running tally', 'soft')}` : ''}${G.isLeader(s) ? btn('addtally', l ? 'Use another tally' : 'Add to a running tally', 'soft') : l ? '' : '<p class="note">The leader can add this game to a running tally.</p>'}`;
};
const tallySheet = () => sheet('Running tally', `<p class="note">It adds up who owes whom over many games. Every game of this table goes in, now and later.</p>${T.list().map(v => btn('usetally', esc(v.name), 'soft', v.id)).join('')}<form class="stack" data-form="newtally"><label for="tname">New tally</label><input id="tname" maxlength="24" autocomplete="off" placeholder="Friends" enterkeyhint="go" required><button class="btn">Create</button></form>`);
async function useTally(l) {
  const before = tallyLink(), e = tallyEntry(); closeSheet();
  if (!l || before?.id === l.id) return;
  if (before && e) await tally.add(T.note('skip', { ref: e.id })); // it moves, so it must not count twice
  const d = G.setTally(s, l, DEV); if (push(d)) toast(`Added to ${l.name}`);
}

/* ---------- moving the table to another game ---------- */
const seated = () => ownPhone() && !!s.room && !s.players[s.me].left;
const HERE = 'chips', arrived = H.arrival(HERE, codeOf(location.hash.slice(1)));
let preset = '', joinAs = '', announce = 0, prompted = 0;
function follow() {
  H.hold(HERE, s?.code, !!s && playing(), !!s?.room && !s.room.end && !G.isLeader(s), links);
  if (s && H.returned()) sheet(H.STILL[0], `<p>${H.STILL[1]}</p>${btn('close', 'Back to the table')}${btn('goaway', 'Leave this table', 'red')}`);
  if (!s?.code) return;
  if (joinAs && s.room && !s.room.end && !s.me) {
    const name = joinAs; joinAs = '';
    setTimeout(() => { // give the other documents a moment to arrive
      if (!s || s.me) return;
      const old = Object.values(s.players).find(p => p.dev === DEV);
      push(old ? G.takeOver(s, old.id, DEV) : G.join(s, rid(), name, DEV, Date.now()));
    }, 1500);
  }
  if (announce && seated() && !G.isLeader(s)) push(G.claim(s, DEV)); // led here by somebody who was a guest the last time
  if (announce && seated() && G.isLeader(s)) { const d = G.moveTable(s, HERE, announce, DEV); if (d) { announce = 0; push(d); H.landed(); bringBots(); } }
  const go = G.moved(s);
  if (go && go.n !== prompted && seated() && H.isNew(s.code, go, HERE)) {
    prompted = go.n;
    if (H.follows(HERE, go, G.isLeader(s))) return act.follow(go.to);
    sheet(`The table moved to ${H.NAMES[go.to]}`, `${btn('follow', `Go to ${H.NAMES[go.to]}`, '', go.to)}${btn('close', 'Stay here', 'soft')}`);
  }
}
setInterval(follow, 700);
const moveSheet = () => sheet('Move to another game', `<p class="note">Everyone comes along. No new QR code needed.</p><div class="menu">${Object.keys(H.NAMES).filter(k => k !== HERE).map(k => btn('hop', H.NAMES[k] + many(k), 'soft', k)).join('')}</div>`);
function hop(to) {
  closeSheet(); const n = Date.now(), d = G.moveTable(s, to, n, DEV);
  if (!d) return;
  prompted = n; // the leader goes first and is never asked to follow: that would drop the leader's role
  push(d); toast(`Moving to ${H.NAMES[to]}…`); if (botsOn()) B.carry(s.code, G.active(s));
  const { code } = s, { name } = s.players[s.me];
  H.depart(() => !!net?.sent(d), () => toast('Waiting for the connection…'), () => H.goTo(to, code, name, true, n));
}

/* ---------- taps ---------- */
const leaveGame = () => { clearWarnings(); net?.close(); net = null; s = null; preset = joinAs = ''; H.landed(); try { localStorage.removeItem('chips.game'); } catch {} history.replaceState(null, '', location.pathname); closeSheet(); draw(); };
const V = virtual({ $, app, dlg, put, esc, btn, sheet, closeSheet, who, chip, euro, gain: net_, toast, push, draw, load, save, tr, dev: DEV, scoreboard, totalText, seated, state: () => s, screen: () => screen, sendEmoji: e => net?.beat({ id: s.me, v: VERSION, url: URL_, e }) });
const act = {
  ...V.act,
  addtally: tallySheet, usetally: id => useTally(T.cleanLink(T.get(id))),
  opentally: () => location.assign(`../tally/index.html#${tallyLink().id}`),
  newgame: moveSheet, hop,
  starthere() { const { code } = s; net?.close(); net = null; s = null; joinAs = ''; preset = code; draw(); },
  follow: to => H.goTo(to, s.code, s.players[s.me].name, false, prompted),
  goaway() { if (seated()) act.leave(); else leaveGame(); H.onward(); },
  close: closeSheet,
  seen: clearWarnings,
  update: url => update(url, s.code, FILES3D),
  refresh() { closeSheet(); toast('Getting the latest version…'); reloadFresh(FILES3D); },
  home: leaveGame,
  invite,
  bigtable: g => sheet(...more(g)), bots: botSheet,
  addbot(lv) { if (!push(G.addBot(s, rid(), +lv))) toast('The table is full.'); }, botlevel(id) { push(G.setBot(s, id, B.level(s.players[id]) === 1 ? 2 : 1)); }, dropbot: sendOff,
  history: historySheet,
  menu: () => sheet('Menu', `<p>Game code <b>${esc(s.code)}</b></p><div class="menu">${btn('history', 'Record of the moves')}${S.isOn(s) ? V.menu() : ''}${S.isOn(s) && V.name() === 'sette3' && crowded() ? btn('bigtable', 'More players', 'soft', kind()) : ''}${btn('howto', 'Rules', 'soft')}${btn('rules', 'Options', 'soft')}${btn('invite', 'Show QR code', 'soft')}${botsOn() && leads() ? btn('bots', 'Bots', 'soft') : ''}${G.isLeader(s) && people().length > 1 ? btn('newleader', 'Choose a new leader', 'soft') : ''}${G.isLeader(s) ? btn('newgame', 'Move to another game', 'soft') : ''}${G.isLeader(s) ? btn('refresh', 'Update the game for everyone', 'soft') : ''}${G.isLeader(s) && !s.room.end && V.name() === 'sette3' && S.isOn(s) ? btn('askend', 'End the game', 'red') : ''}${soundButton('soft')}${btn('askleave', 'Leave this game', 'soft')}${langButton('soft')}</div>`),
  askleave: () => confirmSheet('Leave this game?', (G.isLeader(s) && people().length > 1 ? 'Another player, picked at random, becomes the leader. ' : '') + 'Your chips stay in the score table if you traded or bought any.', 'leave', 'Leave', 'red'),
  leave() { const n = net, out = S.drop(s, s.me); if (out) n?.publish(out); const d = G.leave(s, DEV); keep(); n?.publish(d); net = null; setTimeout(() => n?.close(), 1500); leaveGame(); },
  askbuy: n => confirmSheet(`Buy ${n} chips?`, `The ${n} chips cost ${euro(n * G.rules(s).chip)}. They are added now, and the purchase is shown in the final table.`, 'buy', `Buy ${n} chips`, 'sun', n),
  buy(n) { closeSheet(); if (push(G.buy(s, +n, DEV))) warn(`You bought in ${chip(+n)}`); },
  give: giveSheet,
  want: askSheet,
  request(id) { const n = amount(), name = s.players[id].name, d = G.ask(s, id, n, DEV); closeSheet(); toast(d ? `You asked ${name} for ${chip(n)}` : 'That could not be asked'); push(d); },
  unask(id) { closeSheet(); if (push(G.ask(s, id, 0, DEV))) toast('Request cancelled'); },
  reply(a) {
    const [id, k, how] = a.split(' '), n = G.asked(s, id, s.me), name = s.players[id].name;
    if (push(G.answer(s, id, +k, how, DEV)) && how !== 'no') toast(how === 'back' ? `You asked ${name} for ${chip(n)}` : `You sent ${chip(how === 'double' ? 2 * n : n)} to ${name}`);
  },
  step: d => setAmount(amount() + +d),
  set: n => setAmount(n === 'all' ? Infinity : +n),
  rules: rulesSheet, howto: () => sheet('Rules', rulebook(S.isOn(s) ? SETTE : CHIPS)),
  newleader: () => sheet('Choose a new leader', `<p class="note">They take over at once. You become an ordinary player.</p>${people().filter(p => p.id !== s.me).map(p => btn('nominate', esc(p.name), 'soft', p.id)).join('')}`),
  nominate(id) { closeSheet(); if (push(G.nominate(s, id, DEV))) toast(`${who(id)} is the leader now`); },
  saverules() {
    const { min, max } = readRules(['min', 'max']), c = $('#r-cards') && readCards();
    if (c && !okCards(c)) return toast('The seconds go from 0 to 600');
    const d = G.setLimits(s, min, max, DEV);
    if (!d) return toast(badRules);
    closeSheet(); push(d); const t = S.table(s); if (c && (c.on || S.isOn(s)) && (c.on !== !!t.on || c.wild !== !!t.wild || c.clock !== t.clock)) push(S.setup(s, c)); toast('Rules changed, everyone is told');
  },
  send(id) { const n = amount(), name = s.players[id].name, ok = G.send(s, id, n, DEV); closeSheet(); toast(ok ? `You sent ${chip(n)} to ${name}` : 'That could not be sent'); push(ok); },
  askend: () => confirmSheet('End the game?', 'Trading stops and everyone sees the final score.', 'end', 'End the game', 'red'),
  end() { closeSheet(); if (s.sette?.hand && s.sette.g === s.room.g) return toast('Finish the round first'); push(G.finish(s)); },
  askagain: () => confirmSheet('Start a new game?', `This table disappears from every phone.</p>${ruleFields(G.rules(s))}<p>`, 'again', 'Start new game'),
  again() {
    const next = readRules(Object.keys(RULES));
    if (!G.validRules(next)) return toast(badRules);
    closeSheet(); clearWarnings(); push(G.again(s)); push(G.openRules(s, next, DEV));
  },
  askback: id => confirmSheet(`Are you ${esc(s.players[id].name)}?`, 'You continue with these chips on this phone. It stops working on the other one.', 'back', 'Yes, that is me', '', id),
  back(id) { closeSheet(); push(G.takeOver(s, id, DEV)); },
  here: () => push(G.takeOver(s, s.me, DEV)),
  async share(link) {
    try { if (navigator.share) return await navigator.share({ title: 'Poker chips', text: tr('Join my poker chips game'), url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); }
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) act[b.dataset.do]?.(b.dataset.arg); });
document.addEventListener('input', e => { if (e.target.id === 'amount') sheetLive?.(); });
document.addEventListener('change', e => { if (e.target.id === 'r-cards') $('#v7').hidden = e.target.value !== '1'; });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target.dataset.form, name = G.cleanName(e.target.querySelector('#me')?.value);
  if (f === 'code') { const c = codeOf($('#code').value); return c ? connect(c) : toast('A code has 6 letters or numbers'); }
  if (f === 'newtally') return useTally(T.cleanLink(T.create($('#tname').value)));
  if (!name) return toast('Type your name first');
  save('name', name); document.activeElement?.blur();
  if (f === 'create') {
    const next = readRules(Object.keys(RULES));
    if (!G.validRules(next)) return toast(badRules);
    const cards = readCards(); if (!okCards(cards)) return toast('The seconds go from 0 to 600');
    const moved_ = !!preset;
    const st = G.newState(preset || newCode()); st.room = G.roomDoc(); G.join(st, rid(), name, DEV, Date.now()); G.claim(st, DEV); G.openRules(st, next, DEV); if (cards.on) S.setup(st, cards);
    connect(st.code, st); if (moved_) bringBots(); keep(); render(); preset = ''; H.landed(); if (!moved_) invite();
  } else if (!push(G.join(s, rid(), name, DEV, Date.now()))) toast('You can no longer join this game');
});

/* ---------- start ---------- */
function boot() {
  const code = codeOf(location.hash.slice(1)), old = load('game');
  if (H.guard(HERE, code)) return;
  if (arrived) {
    save('name', arrived.name);
    if (arrived.lead && !(old?.code === code && old.me)) { preset = code; return draw(); }
    if (arrived.lead) announce = arrived.n; else if (!(old?.code === code && old.me)) joinAs = arrived.name;
  }
  if (code) connect(code, old?.code === code ? old : null);
  // Without a code, only a game that is still going is worth reopening.
  else if (old?.code && old.me && !old.room?.end && Date.now() - (old.t || 0) < 864e5) connect(old.code, old);
  else draw();
}
addEventListener('hashchange', () => location.reload());
boot();
