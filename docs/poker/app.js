import { tr, langButton } from '../shared/lang.js';
import * as G from './game.js';
import * as C from './cards.js';
import * as W from './why.js';
import { badge, count as many, isOver, more } from '../shared/players.js';
import * as H from '../shared/hop.js';
import * as B from '../shared/bots.js';
import { bot } from './bot.js';
import { VERSION, URL_, isNewer, reloadFresh, update } from '../shared/update.js';
import { rulebook } from '../shared/rules.js';
import RULES from './rules.js';
import * as T from '../tally/tally.js';
import { joinRoom } from '../shared/net.js';
import { play as sound, soundButton } from '../shared/sound.js';
import { panel, moods, chipRow, FILES as FILES3D } from '../room3d/panel.js';

const $ = q => document.querySelector(q), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = k => { try { return JSON.parse(localStorage.getItem('poker.' + k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('poker.' + k, JSON.stringify(v)); } catch {} };
const pick = (abc, n) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b % abc.length]).join('');
const rid = () => pick('abcdefghijklmnopqrstuvwxyz234567', 8);
const newCode = () => pick('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);
const codeOf = t => { const c = String(t).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 ? c : ''; };
const DEV = load('dev') || rid(); save('dev', DEV);
const chip = n => `${n} ${n === 1 ? 'chip' : 'chips'}`;
const euro = c => `€${(Math.abs(c) / 100).toFixed(2)}`;
const gain = c => `<em class="${c > 0 ? 'plus' : c < 0 ? 'minus' : ''}">${c > 0 ? '+' : c < 0 ? '−' : ''}${euro(c)}</em>`;
const btn = (act, label, cls = '', arg = '') => `<button type="button" class="btn ${cls}" data-do="${act}" data-arg="${esc(arg)}">${label}</button>`;
const face = (c, sm = '') => {
  if (c == null) return `<span class="pc back ${sm}" aria-label="Hidden card"></span>`;
  const red = [1, 2].includes(c & 3);
  return `<span class="pc ${red ? 'red' : ''} ${sm}">${C.RANKS[c >> 2]}<span>${C.SUITS[c & 3]}</span></span>`;
};

let s = null, net = null, links = 0, late = false, slow = false, sheetLive = null, screen = '';
let key = load('key'), hole = null, peek = true, picks = [];

const whatsapp = (title, lines) => `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent([title, ...lines].map(tr).join('\n'))}">Send on WhatsApp</a>`;

/* ---------- state and network ---------- */
const ownPhone = () => !!s?.me && s.players[s.me]?.dev === DEV;
const seated = () => ownPhone() && !!s.table && !s.players[s.me].left;
const keep = () => { if (s) save('game', { ...s, t: Date.now() }); };
function push(doc) {
  if (!doc) return false;
  keep(); net?.publish(doc); after(); draw(); return true;
}
function onDoc(raw) {
  const d = G.clean(raw); if (!d) return;
  const mine = seated(), t = s.table, before = d.id === 'table' ? null : s.players[d.id];
  const had = before ? G.extra(s, d.id) : 0, gave = mine ? G.giftList(s).length : 0;
  if (!G.receive(s, d)) return;
  if (mine && d.id !== s.me && before) {
    const more = G.extra(s, d.id) - had;
    if (more > 0) (B.level(d) ? toast : warn)(`${d.name} bought in ${chip(more)} more`);
  }
  if (d.id === 'table' && t) {
    if (t.hand?.turn !== s.table.hand?.turn || !!t.ended !== !!s.table.ended) closeSheet();
    const a = t.rules, b = s.table.rules;
    if (mine && (a.sb !== b.sb || a.bb !== b.bb || a.cards !== b.cards)) warn(`Rules changed: blinds ${b.sb} and ${b.bb}, ${b.cards ? 'cards on the phones' : 'real cards'}`);
    if (mine && t.host !== s.table.host && s.table.host === s.me) toast('You are the leader now');
  }
  if (mine) for (const e of G.giftList(s).slice(0, Math.max(0, G.giftList(s).length - gave))) if (e.to === s.me) { toast(`${who(e.id)} sent you ${chip(e.n)}`); sound('chips'); }
  after(); keep(); draw();
}
// Things this phone does by itself after any change: hand over the lead, open its cards, turn them over.
async function after() {
  if (s?.table) for (const d of G.archive(s)) net?.publish(d);
  if (!seated()) return;
  { const d = G.moveGifts(s); if (d) { keep(); net?.publish(d); draw(); } }
  const h = s.table.hand, box = h?.hole?.[s.me], tag = box ? s.code + box : '';
  if (s.table.rules.cards && !key) { key = await C.newKey(); save('key', key); }
  if (key && s.players[s.me].pub !== key.pub && seated()) { const d = G.setKey(s, key.pub, DEV); keep(); net?.publish(d); }
  if (tag && hole?.tag !== tag && key) {
    const cards = await C.unlock(key.priv, box);
    hole = { tag, cards }; if (cards) { (s.mine ||= {})[`hand.${s.table.g}.${s.table.n}`] = cards; keep(); } draw();
  }
  const now = s?.table?.hand;
  if (now?.show && now.board && hole?.cards && hole.tag === s.code + now.hole[s.me] && G.contenders(now).includes(s.me) && String(G.shown(s, s.me)) !== String(hole.cards)) { // others may still lie there from before an undo
    const d = G.reveal(s, hole.cards, DEV); keep(); net?.publish(d); draw();
  }
  await botCards();
}
async function connect(code, state) {
  seen.clear(); watch = Date.now(); hole = null; picks = [];
  net?.close(); net = null; links = 0; late = slow = false;
  s = state || G.newState(code);
  if (location.hash !== '#' + code) history.replaceState(null, '', '#' + code);
  after(); draw();
  setTimeout(() => { late = true; draw(); }, 5000);
  setTimeout(() => { slow = true; draw(); }, 9000);
  try {
    const game = s, n = await joinRoom('POKER-' + code, {
      docs: () => (game.table ? [game.table, ...Object.values(game.players), ...Object.values(game.hands || {}).filter(h => h.g === game.table.g)] : []),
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
  sheet('New version of the game', `<p>Update now to get the new features. You keep your chips and your seat.</p>${btn('update', 'Update now', '', o.url)}${btn('close', 'Later', 'soft')}`);
}
const kind = () => (s.table.rules.cards ? 'poker' : 'pokerreal');
const crowded = () => isOver(kind(), G.seats(s).length);
const crowd = () => (crowded() ? badge(kind(), G.seats(s).length) : '');
const beat = () => { if (seated() && document.visibilityState === 'visible') net?.beat({ id: s.me, v: VERSION, url: URL_ }); };
setInterval(beat, BEAT);
setInterval(() => {
  if (!seated() || !links || document.visibilityState !== 'visible') { watch = Date.now(); orphan = 0; return; }
  if (!G.seats(s).some(p => p.id === s.table.host)) { // the leader left; look twice, in case a document is still on its way
    if (++orphan > 1 && G.isLeader(s)) push(G.claim(s));
    return;
  }
  orphan = 0;
  const l = s.table.host, t = Date.now(); if (l === s.me || t - Math.max(watch, seen.get(l) || 0) < GONE) return;
  const awake_ = G.seats(s).filter(p => p.id !== l && (p.id === s.me || t - (seen.get(p.id) || 0) < BEAT * 3));
  if (G.successor(s, awake_) === s.me) push(G.claim(s));
}, 1500);
document.addEventListener('visibilitychange', () => { watch = Date.now(); beat(); awake(); });
let lock_ = null;
async function awake() {
  if (!screen.startsWith('game') || document.visibilityState !== 'visible' || (lock_ && !lock_.released)) return;
  try { lock_ = await navigator.wakeLock.request('screen'); } catch {}
}

/* ---------- bots: the leader's phone plays for them, only with virtual cards ---------- */
// Their cards are locked for this phone and stay in its memory: false when it can't open them (it was not the leader when they were dealt). They are never drawn.
const opened = new Map(), due = B.pace(), botsOn = () => !!s?.table?.rules.cards, people = () => G.seats(s).filter(p => !B.level(p));
const leads = () => seated() && !s.table.ended && G.isLeader(s);
async function botCards() {
  if (!leads() || !botsOn() || !key) return;
  const game = s, h = s.table.hand, all = G.bots(s), send = d => { if (d) { keep(); net?.publish(d); draw(); } };
  for (const p of all) if (p.pub !== key.pub) send(G.botKey(s, p.id, key.pub));
  if (!h) return opened.clear();
  for (const p of all) { const box = h.hole[p.id]; if (box && !opened.has(box)) { opened.set(box, null); opened.set(box, await C.unlock(key.priv, box) || false); } }
  for (const p of all) {
    const now = s === game && leads() && s.table.hand; if (!now?.show || !now.board || !G.contenders(now).includes(p.id)) continue;
    const cards = opened.get(now.hole[p.id]); if (cards && String(G.shown(s, p.id)) !== String(cards)) send(G.botShow(s, p.id, cards)); else if (cards === false) push(G.auto(s, () => G.drop(s, p.id)));
  }
}
function sendOff(id) { push(G.drop(s, id)); push(G.dropBot(s, id)); }
const botsBuy = () => { for (const p of G.bots(s)) if (!s.table.hand && G.stack(s, p.id) <= 0 && push(G.botBuy(s, p.id))) toast(`${p.name} bought in ${chip(s.table.rules.start)} more`); };
setInterval(() => {
  if (!s?.table || !leads()) return;
  const all = G.bots(s); if (!all.length) return;
  if (!botsOn()) return all.forEach(p => sendOff(p.id)); // with real cards nobody could deal to them
  if (!due(s.code + s.table.rev)) return;
  const h = s.table.hand; if (!h) return botsBuy();
  const p = all.find(q => q.id === h.turn), cards = p && opened.get(h.hole[p.id]); if (!p) return;
  if (cards == null && h.hole[p.id]) return void botCards(); // not open yet
  let d = null; try { d = G.auto(s, () => bot(s, p.id, B.level(p), cards || null)); } catch (e) { console.error(e); }
  push(d || G.auto(s, () => G.act(s, G.toCall(s, p.id) ? 'fold' : 'check')));
}, 150);
const botSheet = () => sheet('Bots', '<div id="bots" class="stack"></div>', () => put($('#bots'), B.sheetHtml(G.seats(s), { btn, esc, many: 2 })));
const bringBots = () => { if (botsOn()) for (const d of G.bringBots(s, B.carried(s.code), rid)) push(d); };

/* ---------- small helpers ---------- */
let tt;
function toast(t) {
  const e = $('#toast'); e.textContent = t; (dlg.open ? dlg : document.body).append(e);
  e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500);
}
let warnings = [];
function drawWarnings() {
  const e = $('#alert'); e.hidden = !warnings.length; (dlg.open ? dlg : document.body).append(e);
  e.innerHTML = warnings.length ? `<div>${warnings.slice(-4).map(t => `<p>⚠ ${esc(t)}</p>`).join('')}</div><button type="button" data-do="seen">OK</button>` : '';
}
function warn(t) { warnings.push(t); drawWarnings(); }
const clearWarnings = () => { if (warnings.length) { warnings = []; drawWarnings(); } };
const shownHtml = new WeakMap();
function put(el, html) { if (el && shownHtml.get(el) !== html) { shownHtml.set(el, html); el.innerHTML = html; } }
function sheet(title, html, live = null) {
  document.body.append($('#toast'), $('#alert'));
  dlg.innerHTML = `<div class="stack"><div class="head"><h2>${title}</h2><button data-do="close" aria-label="Close">×</button></div>${html}</div>`;
  sheetLive = live; live?.(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; drawWarnings();
}
const closeSheet = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => { sheetLive = null; document.body.append($('#toast'), $('#alert')); });
dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
const confirmSheet = (title, text, act, label, cls = '', arg = '') => sheet(title, `<p>${text}</p>${btn(act, label, cls, arg)}${btn('close', 'Cancel', 'soft')}`);
const who = id => s.players[id]?.name || 'Someone';

/* ---------- rules ---------- */
const FIELDS = { chip: 'Value of a chip, in cents', start: 'Chips to buy in', sb: 'Small blind', bb: 'Big blind', up: 'Minutes until blinds double (0 = never)', clock: 'Seconds to act (0 = no limit)' };
const ruleFields = (r, keys) => `<div class="two rules">${keys.map(k => k === 'cards'
  ? `<label class="wide">Cards<select id="r-cards"><option value="0"${r.cards ? '' : ' selected'}>Real cards on the table</option><option value="1"${r.cards ? ' selected' : ''}>Virtual cards on the phones</option></select></label>`
  : `<label>${FIELDS[k]}<input id="r-${k}" inputmode="numeric" autocomplete="off" value="${r[k]}"></label>`).join('')}</div>`;
const readRules = () => Object.fromEntries([...Object.keys(FIELDS), 'cards'].filter(k => $('#r-' + k)).map(k => [k, Number($('#r-' + k).value.trim())]));
const badRules = 'Use whole numbers, with small blind ≤ big blind ≤ buy-in';

/* ---------- screens ---------- */
let queued = 0;
function draw() { if (!queued) queued = setTimeout(() => { queued = 0; render(); }, 16); }
function show(name, html) { if (screen === name) return; V.drop(); screen = name; app.classList.toggle('in3d', name === 'game3'); app.classList.toggle('flat', name === 'game'); app.innerHTML = html(); scrollTo(0, 0); awake(); }
function render() {
  if (!s) home();
  else if (!s.me) joining();
  else if (!ownPhone()) elsewhere();
  else if (s.players[s.me].left) joining();
  else if (!s.table) joining();
  else if (s.table.ended) finalScore();
  else play();
  sheetLive?.();
}
const start = (title, body) => () => `<div class="start"><div class="felt"><div class="wrap"><span class="suits" aria-hidden="true">♠♥♦♣</span><h1>${title}</h1></div></div>${body}</div>`;
const nameField = () => `<label for="me">Your name</label><input id="me" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="go" value="${esc(load('name') || '')}" required>`;
function home() {
  show('home', start('Poker table', `<form class="wrap stack" data-form="create">${badge('poker')}${nameField()}
    <h2>Options</h2>${ruleFields({ ...G.DEFAULTS, cards: preset && B.carried(preset).length ? 1 : 0 }, ['cards', ...Object.keys(FIELDS)])}
    <button class="btn">Create a table</button><p class="note">Texas Hold'em. Friends scan the QR code and sit down from their own phone.</p></form>
    <form class="wrap stack" data-form="code"><label for="code">Or type a table code</label><input id="code" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" required><button class="btn soft">Find table</button><p class="note"><a href="../">Other games</a></p></form>`));
}
function joining() {
  show('join', start('Sit at the table', `<div class="wrap stack"><p id="found"></p><div id="lost" class="stack"></div>
    <form class="stack" data-form="join">${nameField()}<button class="btn" id="joinb">Join</button></form><div id="known" class="stack"></div>${btn('home', 'Start a different table', 'soft')}</div>`));
  const ok = !!s.table, ps = ok ? G.seats(s) : [], full = ps.length >= G.MAX_PLAYERS, ended = s.table?.ended;
  put($('#lost'), !ok && joinAs && slow ? `<p class="note">Is nobody starting it?</p>${btn('starthere', 'Start it on this phone', 'soft')}` : '');
  $('#joinb').disabled = !ok || full || !!ended;
  put($('#found'), !ok ? (joinAs ? `Waiting for the leader to start ${H.NAMES[HERE]}…` : slow ? `No answer from table <b>${esc(s.code)}</b>. Check the code and your connection, and keep the game open on a friend's phone.` : `Looking for table <b>${esc(s.code)}</b>…`)
    : ended ? 'This game has ended. You can join when a new one starts.' : full ? 'The table is full.' : `Table <b>${esc(s.code)}</b>, ${ps.length} seated.`);
  const back = ok ? Object.values(s.players).filter(p => !B.level(p)) : [];
  put($('#known'), back.length ? `<p class="note">Already playing? Tap your name to get your seat back.</p><ul class="list">${back.map(p =>
    `<li><button class="pl" data-do="askback" data-arg="${p.id}"><span class="n">${esc(p.name)}</span><span class="f">${G.stack(s, p.id)}</span></button></li>`).join('')}</ul>` : '');
}
function elsewhere() {
  show('elsewhere', start('Playing on another phone', `<div class="wrap stack"><p id="who"></p>${btn('here', 'Play on this phone')}${btn('home', 'Start a different table', 'soft')}</div>`));
  put($('#who'), `${esc(s.players[s.me].name)} is now being played from another phone or browser.`);
}
function play() {
  const wide = V.on && !!s.table.rules.cards && !(s.table.hand && !s.table.hand.board);
  if (wide) show('game3', () => V.screen(`<div class="warn" id="warn" hidden>Reconnecting. Your moves are sent when you are back online.</div><div id="showdown"></div><div id="last"></div><div class="stack" id="tail"></div><div class="bar" id="bar" hidden><div class="wrap" id="actions"></div></div>`));
  else show('game', () => `<div class="felt"><div class="wrap"><div class="top"><b id="my"></b><span class="tools" id="tools2"></span><button data-do="invite" id="inv">Invite</button><button data-do="menu">Menu</button></div>
    <div class="table"><div class="stackline" id="count"></div><p class="where" id="where"></p><p class="potline" id="pot"></p><div id="board"></div><div id="mine"></div><div id="tools"></div></div></div></div>
    <div class="side"><div class="warn" id="warn" hidden><div class="wrap">Reconnecting. Your moves are sent when you are back online.</div></div>
    <div class="wrap" id="showdown"></div><div class="wrap" id="last"></div><div class="wrap sec"><div id="players"></div></div><div class="wrap stack tail" id="tail"></div><div class="bar" id="bar" hidden><div class="wrap" id="actions"></div></div></div>`);
  const t = s.table, h = t.hand, ps = G.seats(s), lead = G.leader(s), boss = lead === s.me, virtual = !!t.rules.cards;
  $('#warn').hidden = !!links || !late;
  put($('#my'), `${esc(s.players[s.me].name)}${boss ? '<small>leader</small>' : ''}`);
  put($('#count'), `<strong>${G.stack(s, s.me)}</strong><span>chips</span><small>${euro(G.money(s, s.me))} ${G.money(s, s.me) > 0 ? 'won' : G.money(s, s.me) < 0 ? 'lost' : 'even'}</small>`);
  const cardsNow = h ? h.board != null : virtual;
  put($('#where'), h ? `Hand ${t.n} · ${t.rules.up ? `blinds ${t.rules.sb}/${t.rules.bb} · ` : ''}${h.show ? 'Showdown' : G.STREETS[h.street]}${!cardsNow && !h.show ? ['', ': deal the flop', ': deal the turn', ': deal the river'][h.street] : ''}${wide ? ` · Pot ${G.pot(s)}` : ''}` : `Blinds ${t.rules.sb} and ${t.rules.bb} · ${virtual ? 'virtual cards' : 'real cards'}`);
  put($('#pot'), h ? `Pot ${G.pot(s)}` : '');
  const up = G.faceUp(h);
  put($('#board'), h?.board ? `<div class="cards">${[0, 1, 2, 3, 4].map(i => (i < up ? face(h.board[i], i >= [0, 0, 3, 4][h.street] ? 'deal' : '') : '<span class="pc gap"></span>')).join('')}</div>` : '');
  const inHand = h?.board && h.in.includes(s.me), mineCards = inHand && hole?.tag === s.code + h.hole[s.me] ? hole.cards : null;
  put($('#mine'), inHand ? `<button type="button" class="hole ${h.folded.includes(s.me) ? 'folded' : ''}" data-do="peek" aria-label="Your cards, tap to hide or show">${mineCards && peek ? mineCards.map(c => face(c, 'deal')).join('') : face(null, 'deal') + face(null, 'deal')}</button>${hole && !hole.cards && hole.tag === s.code + h.hole[s.me] ? '<p class="where">This phone can\'t open these cards. You get new ones next hand.</p>' : ''}${mineCards && peek && !h.folded.includes(s.me) ? best(mineCards, h.board.slice(0, up)) : ''}` : '');
  put($('#players'), crowd() + scoreboard());
  if (wide) draw3d(h, ps, up, mineCards);
  listen(h);
  // Once hands are being played the reaction and 3D buttons sit in the top bar; the QR code is in the menu.
  const emo = '<button type="button" data-do="emojis" aria-label="Send a reaction">😀</button>';
  put($('#tools2'), t.n ? emo + (virtual ? '<button type="button" data-do="view" aria-label="3D view">3D</button>' : '') : '');
  put($('#tools'), t.n ? '' : virtual ? V.tools() : emo);
  if ($('#inv')) $('#inv').hidden = !!t.n;
  showdown(h, boss);
  const last = !h && t.past[0];
  put($('#last'), last ? `<div class="last"><b>Hand ${last.n}</b>${Object.entries(last.won).filter(([, v]) => v).map(([id, v]) => {
    const cards = last.hands[id];
    return `<p>${esc(who(id))} won ${chip(v)}${cards && last.board?.length === 5 ? ` with ${C.handName(C.score([...last.board, ...cards])).toLowerCase()}` : ''}</p>`;
  }).join('')}${last.board?.length ? `<div class="cards">${last.board.map(c => face(c, 'sm')).join('')}</div>${Object.entries(last.hands).map(([id, cs]) => `<p>${esc(who(id))} ${cs.map(c => face(c, 'sm')).join(' ')}</p>`).join('')}` : ''}</div>` : '');
  const canBuy = G.canRebuy(s);
  put($('#tail'), `${!h && boss ? (G.canDeal(s) ? btn('deal', `Deal hand ${t.n + 1}`) : `<p class="note">You need two players with chips to deal.</p>`) : ''}${!h && !boss ? `<p class="note">${esc(who(lead))} is the leader and deals the next hand.</p>` : ''}${canBuy ? btn('askbuy', `Buy in ${t.rules.start} more (${euro(t.rules.start * t.rules.chip)})`, 'sun') : ''}${ps.length < 2 ? btn('invite', 'Show QR code', 'soft') : ''}${virtual && boss && !t.n ? btn('bots', 'Play with bots', 'soft') : ''}`);
  const turn = h?.turn, my = turn === s.me;
  $('#bar').hidden = !turn || (!my && !boss);
  if (!turn) return put($('#actions'), '');
  if (!my && wide && !boss) { $('#bar').hidden = false; return put($('#actions'), `<p>${esc(who(turn))}'s turn <span class="secs"></span></p>`); }
  if (!my) return put($('#actions'), boss ? `<p>${esc(who(turn))}'s turn <span class="secs"></span></p>${B.level(s.players[turn]) ? '' : btn('actfor', `Act for ${esc(who(turn))}`, 'soft')}` : '');
  put($('#actions'), `<p>Your turn${G.toCall(s, s.me) ? `: ${G.toCall(s, s.me)} to call` : ''} <span class="secs"></span></p>${actionButtons(turn)}`);
}
// In table order next to the table; as a ranking when it is opened from the 3D view.
function scoreboard(ranked) {
  const t = s.table, h = t.hand, ps = ranked ? G.seats(s).sort((a, b) => G.stack(s, b.id) - G.stack(s, a.id)) : G.seats(s), lead = G.leader(s), virtual = !!t.rules.cards;
  return `<ul class="list">${ps.map(p => {
    const inIt = h?.in.includes(p.id), folded = h?.folded.includes(p.id), stack = G.stack(s, p.id);
    const state = !h ? (stack ? '' : 'out of chips') : !inIt ? 'waiting for the next hand' : folded ? 'folded' : !stack ? 'all in' : h.bet[p.id] ? `bet ${h.bet[p.id]}` : h.acted.includes(p.id) ? 'checked' : '';
    const marks = [p.id === t.button && 'D', p.id === h?.sb && 'SB', p.id === h?.bb && 'BB'].filter(Boolean).map(m => `<span class="d">${m}</span>`).join('');
    const open = h?.board && h.show && inIt && !folded && G.shown(s, p.id);
    return `<li data-id="${p.id}" class="pl ${h?.turn === p.id ? 'turn' : ''} ${folded ? 'out' : ''}">${ranked ? `<span class="rank">${1 + ps.findIndex(o => G.stack(s, o.id) === stack)}</span>` : ''}<span class="n">${esc(p.name)}${p.id === s.me ? ' (you)' : ''}${marks}<small>${[gain(G.money(s, p.id)), state, p.id === lead && 'leader', B.LEVELS[B.level(p)]].filter(Boolean).join(' · ')}</small>${virtual ? chipRow(stack) : ''}</span>${open ? `<span class="show">${open.map(c => face(c, 'sm')).join('')}</span>` : ''}<span class="f">${stack}</span>${p.id !== s.me && G.spare(s, s.me) ? `<button type="button" class="s" data-do="give" data-arg="${p.id}" aria-label="Send chips to ${esc(p.name)}">Send</button>` : ''}</li>`;
  }).join('')}</ul>`;
}
// Sounds, and the bubble when somebody goes all in, from what changed since the last drawing.
let heard = null;
function listen(h) {
  const t = s.table, up = G.faceUp(h), now = { g: t.g, n: t.n, live: !!h, turn: h?.turn, pot: G.pot(s), up, out: h?.folded.length || 0, all: h ? h.in.filter(id => !h.folded.includes(id) && !G.stack(s, id)) : [] }, was = heard; heard = now;
  if (!was || was.g !== now.g || !seated()) return;
  if (now.live && !was.live) sound('deal'); else if (up > was.up) sound(up - was.up > 1 ? 'deal' : 'card'); else if (now.live && now.pot > was.pot) sound('chips'); else if (now.live && now.out > was.out) setTimeout(() => sound('card'), V ? 340 : 0);
  if (was.live && !now.live && now.n === was.n && t.past[0]?.n === now.n) sound(t.past[0].won[s.me] ? 'win' : 'chips');
  for (const id of now.all) if (!(was.n === now.n && was.all.includes(id))) { V.shout(id, 'ALL IN!'); sound('shout'); }
  if (now.turn === s.me && was.turn !== s.me) setTimeout(() => sound('turn'), 180);
}
function best(mine, board) {
  const name = board.length >= 3 ? C.handName(C.score([...mine, ...board])) : mine[0] >> 2 === mine[1] >> 2 ? 'Pair' : '';
  return name ? `<p class="where">You have: ${name.toLowerCase()}</p>` : '';
}
// The turn clock runs on each phone from the moment it sees the turn; only the player's own phone acts on it.
let turnKey = '', turnAt = 0;
setInterval(() => {
  const t = s?.table, h = t?.hand;
  const k = h?.turn ? [t.g, t.n, h.street, h.turn, h.high].join() : '';
  if (k !== turnKey) { turnKey = k; turnAt = Date.now(); }
  if (!k || !t.rules.clock || !seated()) return;
  const left = Math.max(0, Math.ceil(t.rules.clock - (Date.now() - turnAt) / 1000)), e = $('#actions .secs');
  if (e) e.textContent = `${left}s`;
  if (!left && h.turn === s.me && document.visibilityState === 'visible') {
    closeSheet(); if (push(G.act(s, G.toCall(s, s.me) ? 'fold' : 'check'))) toast('Time was up');
  }
}, 400);
function actionButtons(id) {
  const h = s.table.hand, call = G.toCall(s, id);
  return `<div class="three">${btn('move', 'Fold', 'red', 'fold')}${call ? btn('move', `Call ${call}`, '', 'call') : btn('move', 'Check', '', 'check')}${G.canRaise(s, id) ? btn('raise', h.high ? 'Raise' : 'Bet', 'sun') : '<span></span>'}</div>`;
}
function showdown(h, boss) {
  const el = $('#showdown');
  if (!h?.show) { picks = []; return put(el, ''); }
  const all = G.pots(h), name = i => (all.length === 1 ? 'Pot' : i === 0 ? 'Main pot' : `Side pot ${i}`);
  if (h.board) {
    const win = G.winners(s), missing = G.contenders(h).filter(id => !G.shown(s, id));
    return put(el, `<div class="pick">${win ? all.map((p, i) => `<p><b>${name(i)} ${p.size}:</b> ${win[i].map(id => esc(who(id))).join(' and ')}${p.who.length > 1 ? ` with ${C.handName(C.score([...h.board, ...G.shown(s, win[i][0])])).toLowerCase()}` : ''}</p>`).join('') + (boss ? btn('payout', 'Pay the winners') : '<p>The leader pays out.</p>')
      : `<p>Waiting for the cards of ${missing.map(id => esc(who(id))).join(', ')}.</p>${boss ? missing.map(id => btn('muck', `Fold ${esc(who(id))}'s hand`, 'soft', id)).join('') : ''}`}</div>`);
  }
  if (!boss) return put(el, `<div class="pick"><p><b>Showdown.</b> ${esc(who(G.leader(s)))} picks the winner.</p></div>`);
  put(el, `<div class="pick">${all.map((p, i) => (p.who.length === 1 ? `<p><b>${name(i)} ${p.size}</b> goes back to ${esc(who(p.who[0]))}.</p>` : `<p><b>${name(i)} ${p.size}:</b> who won? Tap two for a tie.</p><div class="who">${p.who.map(id => `<button type="button" data-do="choose" data-arg="${i} ${id}" aria-pressed="${!!picks[i]?.includes(id)}">${esc(who(id))}</button>`).join('')}</div>`)).join('')}
    <button type="button" class="btn" data-do="payout" ${all.every((p, i) => p.who.length === 1 || picks[i]?.length) ? '' : 'disabled'}>Pay out</button></div>`);
}
// The evening in a few lines, from the record.
function recap() {
  const all = G.record(s), out = []; if (!all.length) return out;
  const cents = s.table.rules.chip, wins = all.flatMap(p => Object.entries(p.won).filter(([, v]) => v).map(([id, v]) => ({ id, n: p.n, v: v - (p.put[id] || 0), p })));
  const big = [...wins].sort((a, b) => b.v - a.v)[0], bluff = wins.filter(w => !Object.keys(w.p.hands).length && Object.keys(w.p.put).length > 1).sort((a, b) => b.v - a.v)[0];
  const hands = all.flatMap(p => (p.board?.length === 5 ? Object.entries(p.hands).map(([id, c]) => ({ id, n: p.n, v: C.score([...p.board, ...c]), won: p.won[id] })) : [])).sort((a, b) => b.v - a.v), unlucky = hands.find(h => !h.won && C.handName(h.v) !== 'High card');
  const count = {}; for (const w of wins) count[w.id] = (count[w.id] || 0) + 1; const most = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  out.push(`🃏 Hands played: ${all.length}`);
  if (big?.v > 0) out.push(`💰 Biggest win: ${who(big.id)}, ${euro(big.v * cents)} in hand ${big.n}`);
  if (most?.[1] > 1) out.push(`🏆 Most hands won: ${who(most[0])}, ${most[1]}`);
  if (hands[0]) out.push(`✨ Best hand: ${who(hands[0].id)}, ${C.handName(hands[0].v).toLowerCase()}`);
  if (bluff?.v > 0) out.push(`😎 Biggest win without showing: ${who(bluff.id)}, ${euro(bluff.v * cents)}`);
  if (unlucky) out.push(`😭 Unluckiest: ${who(unlucky.id)}, lost with ${C.handName(unlucky.v).toLowerCase()}`);
  return out;
}
function finalScore() {
  show('end', () => `<div class="felt"><div class="wrap"><div class="top"><b>Final score</b><button data-do="menu">Menu</button></div><h1 id="won"></h1></div></div>
    <div class="wrap"><div id="how"></div><div id="table"></div><div id="pay"></div><div id="recap"></div><div id="tally" class="stack tallybox"></div><div class="actions" id="again"></div></div>`);
  const rows = G.results(s), best = rows.filter(r => r.money === rows[0]?.money), list = G.settle(s), l = G.leader(s);
  const split = s.table.split, pool = rows.reduce((n, r) => n + r.bought * s.table.rules.chip, 0);
  const places = split ? split.map((p, i) => `${i + 1}. ${p}%`).join(', ') : '';
  put($('#how'), `<p class="where">${split ? `Pool ${euro(pool)} shared by places: ${places}` : 'Everyone is paid for the chips they hold.'}</p>${l === s.me ? `<div class="two">${btn('bychips', 'By chips', split ? 'soft' : '')}${btn('byplace', 'Prizes for places', split ? '' : 'soft')}</div>` : ''}`);
  put($('#won'), rows.length ? `${best.map(r => esc(r.name)).join(' and ')} ${best.length > 1 ? 'finish' : 'finishes'} on top` : '');
  put($('#table'), `<table><thead><tr><th></th><th>Player</th><th>Chips</th><th>Bought</th><th>Money</th></tr></thead><tbody>${rows.map((r, i) =>
    `<tr class="${r.money === rows[0].money ? 'win' : ''}"><td>${1 + rows.findIndex(o => o.money === r.money)}</td><td>${esc(r.name)}${r.left ? ' (left)' : ''}</td><td>${r.chips}</td><td>${r.bought}</td><td>${gain(r.money)}</td></tr>`).join('')}</tbody></table>`);
  const story_ = recap();
  put($('#recap'), story_.length ? `<ul class="recap"><li><b>The evening</b></li>${story_.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '');
  put($('#tally'), tallyPart());
  put($('#pay'), `<h2 class="pay-t">Who pays whom</h2>${list.length ? `<ul class="moves pay">${list.map(p => `<li${p.from === s.me || p.to === s.me ? ' class="mine"' : ''}><span><b>${esc(who(p.from))}</b> pays <b>${esc(who(p.to))}</b></span><b>${euro(p.cents)}</b></li>`).join('')}</ul>` : '<p>Nobody owes anything.</p>'}${list.length ? whatsapp('Poker: who pays whom', list.map(p => `${who(p.from)} pays ${who(p.to)} ${euro(p.cents)}`).concat(story_.length ? ['', ...story_] : [])) : ''}`);
  put($('#again'), l === s.me ? btn('askagain', 'New game, same players') : `<p class="note">${esc(who(l))} can start a new game.</p>`);
}

/* ---------- sheets ---------- */
function raiseSheet() {
  const id = s.table.hand.turn, h = s.table.hand, { min, max } = G.raiseRange(s, id), clamp = n => Math.max(min, Math.min(max, n));
  const full = G.pot(s) + G.toCall(s, id), presets = [['Min', min], ['½ pot', clamp(h.high + Math.ceil(full / 2))], ['Pot', clamp(h.high + full)], ['All in', max]];
  const value = () => parseInt($('#amount').value.replace(/\D/g, ''), 10) || 0;
  sheet(h.high ? 'Raise to' : 'Bet', `<div class="step"><button data-do="step" data-arg="-1" aria-label="One less">−</button><input id="amount" inputmode="numeric" autocomplete="off" value="${min}" aria-label="Total bet"><button data-do="step" data-arg="1" aria-label="One more">+</button></div>
    <div class="chips">${presets.map(([n, v]) => `<button data-do="set" data-arg="${v}">${n}</button>`).join('')}</div><button class="btn" id="raiseb" data-do="doraise"></button>`, () => {
    const n = value(), ok = n >= min && n <= max;
    put($('#raiseb'), ok ? `${n === max ? 'All in' : h.high ? 'Raise to' : 'Bet'} ${n}` : `Between ${min} and ${max}`); $('#raiseb').disabled = !ok;
  });
}
function giveSheet(id) {
  const presets = [5, 10, 20].map(n => `<button data-do="set" data-arg="${n}">${n}</button>`).join('');
  sheet(`Send chips to ${esc(who(id))}`, `<div class="step"><button data-do="step" data-arg="-1" aria-label="One less">−</button><input id="amount" inputmode="numeric" autocomplete="off" value="10" aria-label="How many chips"><button data-do="step" data-arg="1" aria-label="One more">+</button></div>
    <div class="chips">${presets}<button data-do="set" data-arg="${G.spare(s, s.me)}">All</button></div><p class="note" id="giveinfo"></p><button class="btn" id="giveb" data-do="dogive" data-arg="${id}"></button>`, () => {
    const have = G.spare(s, s.me), n = parseInt($('#amount').value.replace(/\D/g, ''), 10) || 0, ok = n > 0 && n <= have;
    put($('#giveinfo'), n > have ? `You only have ${chip(have)}.` : `You have ${have} and will keep ${have - n}.${s.table.hand ? ' They arrive when this hand ends.' : ''}`);
    put($('#giveb'), ok ? `Send ${chip(n)}` : 'Send'); $('#giveb').disabled = !ok;
  });
}
function rulesSheet() {
  const t = s.table, r = t.rules, boss = G.isLeader(s) && !t.hand;
  sheet('Options', `<p>One chip is ${euro(r.chip)}. The buy-in is ${chip(r.start)}. Blinds ${r.sb} and ${r.bb}. ${r.cards ? 'Virtual cards' : 'Real cards'}.${r.up ? ` Blinds double every ${r.up} minutes.` : ''}${r.clock ? ` ${r.clock} seconds to act.` : ''}</p>${boss
    ? `${ruleFields(r, ['cards', 'sb', 'bb', 'up', 'clock', ...(t.n ? [] : ['chip', 'start'])])}${btn('saverules', 'Change the options')}` : `<p class="note">The leader can change blinds and cards between hands.</p>`}`);
}
function seatsSheet() {
  sheet('Seats', `<p class="note">Put the names in the order you sit, going left.</p><div id="seats" class="stack"></div>`, () => {
    put($('#seats'), G.seats(s).map(p => `<div class="seat"><span>${esc(p.name)}</span><button data-do="up" data-arg="${p.id}" aria-label="Move ${esc(p.name)} up">↑</button><button data-do="down" data-arg="${p.id}" aria-label="Move ${esc(p.name)} down">↓</button></div>`).join(''));
  });
}
const STREET = i => ['Before the flop', 'Flop', 'Turn', 'River'][i];
const deed = ([id, k, n]) => `<b>${esc(who(id))}</b> ${{ s: `small blind ${n}`, b: `big blind ${n}`, k: 'checks', c: `calls ${n}`, r: `bets ${n}`, f: 'folds' }[k]}`;
const small = cs => cs.map(c => face(c, 'sm')).join('');
const story = (log, board) => [0, 1, 2, 3].map(i => {
  const l = log.filter(e => e[3] === i); if (!l.length) return '';
  const cards = board ? board.slice(i === 1 ? 0 : i + 1, [0, 3, 4, 5][i]) : [];
  return `<h3>${STREET(i)}</h3>${i && cards.length ? `<div class="cards">${small(cards)}</div>` : ''}<ul class="moves small">${l.map(e => `<li><span>${deed(e)}</span></li>`).join('')}</ul>`;
}).join('');
const clock_ = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function historySheet() {
  sheet('Record', `<p class="note">Tap a hand to see everything that happened.</p><div id="rec"></div>`, () => {
    const cents = s.table.rules.chip, h = s.table.hand;
    const all = [...G.record(s).map(p => {
      const w = W.explain(p), line = w.reasons.find(r => r.k === 'side') || w.reasons[0];
      return { t: p.t, html: `<button data-do="hand" data-arg="${p.id}"><time>${clock_(p.t)}</time><span><b>Hand ${p.n}</b><small>${Object.entries(p.won || {}).filter(([id]) => w.winners.includes(id)).map(([id, v]) => `${esc(who(id))} won ${v} (${euro(v * cents)})`).join(', ')}</small>${line ? `<small class="why">${W.sentence(line)}</small>` : ''}</span>${p.board?.length ? `<i>${small(p.board)}</i>` : ''}</button>` };
    }),
      ...G.giftList(s).map(b => ({ t: b.t, html: `<div><time>${clock_(b.t)}</time><span>${esc(who(b.id))} sent ${chip(b.n)} to ${esc(who(b.to))}</span></div>` })),
      ...G.buyIns(s).map(b => ({ t: b.t, html: `<div><time>${clock_(b.t)}</time><span>${esc(who(b.id))} bought ${chip(b.n)} (${euro(b.n * cents)})</span></div>` }))].sort((a, b) => b.t - a.t);
    put($('#rec'), `${h ? btn('hand', `Hand ${s.table.n}, so far`, 'soft', 'now') : ''}<ul class="rec">${all.map(e => `<li>${e.html}</li>`).join('')}</ul>${all.length ? '' : '<p class="note">No hands played yet.</p>'}`);
  });
}
function handSheet(id) {
  const h = s.table.hand;
  if (id === 'now') return h && sheet(`Hand ${s.table.n}, so far`, `<div id="now" class="tale"></div>${btn('history', 'Back to the record', 'soft')}`, () => { const x = s.table.hand; if (x) put($('#now'), story(x.log || [], x.board && x.board.slice(0, G.faceUp(x)))); });
  const p = s.hands[id], cents = s.table.rules.chip; if (!p) return;
  const mine = s.mine?.[id], put_ = p.put || {}, won = p.won || {}, hands = p.hands || {}, ids = Object.keys(put_).sort((a, b) => (won[b] || 0) - put_[b] - (won[a] || 0) + put_[a]);
  const w = W.explain(p), why = w.reasons.map(r => `<p class="why">${W.sentence(r)}</p>`).join('') + Object.entries(w.back).map(([x, n]) => `<p class="note">${esc(who(x))} gets ${chip(n)} back, nobody called ${n === 1 ? 'it' : 'them'}</p>`).join('')
    + Object.entries(w.best).map(([x, cs]) => `<div class="best5"><b>${esc(who(x))}</b><i>${small(cs)}</i></div>`).join('');
  sheet(`Hand ${p.n}`, `<div class="tale">${why}${p.board?.length ? `<div class="cards">${small(p.board)}</div>` : ''}<ul class="moves">${ids.map(x => {
    const net_ = (won[x] || 0) - put_[x], cs = hands[x] || (x === s.me && mine);
    return `<li><span><b>${esc(who(x))}</b>${hands[x] && p.board?.length === 5 ? `<small>${C.handName(C.score([...p.board, ...hands[x]]))}</small>` : cs ? '<small>Only you see these cards</small>' : ''}</span>${cs ? `<i>${small(cs)}</i>` : ''}<b class="net">${net_ > 0 ? '+' : net_ < 0 ? '−' : ''}${Math.abs(net_)}<small>${gain(net_ * cents)}</small></b></li>`;
  }).join('')}</ul>${story(p.log || [], p.board)}</div>${btn('history', 'Back to the record', 'soft')}`);
}
async function invite() {
  const link = location.href.split('#')[0] + '#' + s.code;
  const m = await import('../shared/qrcode.js'), q = (m.default || m.qrcode)(0, 'M'); q.addData(link); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  sheet('Scan to join', `<div class="qr"><svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code to join the table"><path d="${d}" fill="#102a3a"/></svg></div>
    <p class="code">${esc(s.code)}</p><div id="in" style="text-align:center"></div><div class="two">${btn('share', 'Send link', 'soft', link)}${btn('close', 'Done')}</div>`,
    () => put($('#in'), `<p>${G.seats(s).length} seated</p>${crowd()}`));
}

const SPLITS = [[100], [65, 35], [50, 30, 20], [40, 30, 20, 10]];
const usual = n => SPLITS[n - 1] || Array.from({ length: n }, (_, i) => Math.floor(100 / n) + (i < 100 % n ? 1 : 0));
const percents = () => [...dlg.querySelectorAll('.pct')].map(e => Number(e.value.trim()));
function splitSheet() {
  const max = G.seats(s).length, now = s.table.split || usual(Math.min(3, max));
  sheet('Prizes for places', `<p class="note">The first places by chips left share everything paid in.</p><label for="places">How many players are paid</label><input id="places" inputmode="numeric" autocomplete="off" value="${now.length}"><div id="pcts" class="two rules"></div><button class="btn" id="splitb" data-do="savesplit"></button>`, () => {
    const n = Math.max(1, Math.min(max, parseInt($('#places').value, 10) || 1)), box = $('#pcts');
    if (box.children.length !== n) box.innerHTML = (n === now.length ? now : usual(n)).map((v, i) => `<label>Place ${i + 1}, %<input class="pct" inputmode="numeric" autocomplete="off" value="${v}"></label>`).join('');
    const p = percents(), sum = p.reduce((a, b) => a + (b || 0), 0), ok = G.validSplit(p);
    put($('#splitb'), ok ? 'Share the money' : sum === 100 ? 'Every place needs a percentage' : `Adds up to ${sum}%, needs 100%`); $('#splitb').disabled = !ok;
  });
}
function leaderSheet() {
  sheet('Choose a new leader', `<p class="note">They take over at once. You become an ordinary player.</p>${people().filter(p => p.id !== s.me).map(p => btn('nominate', esc(p.name), 'soft', p.id)).join('')}`);
}

/* ---------- the 3D room, only for virtual cards ---------- */
const V = panel({ app, dlg, load, save, sheet, btn, toast, draw, closeSheet, playing: () => !!s && screen.startsWith('game'), player: () => s.players[s.me], tap: () => act.peek(),
  saveLook: l => push(G.setLook(s, l, DEV)), send: e => net?.beat({ id: s.me, v: VERSION, url: URL_, e }), room: async () => ({ game: 'poker', ratio: 1.4, plaque: 'D', paint: C.paint, signs: C.SIGNS }) });
function draw3d(h, ps, up, own) {
  const t = s.table, last = h ? null : t.past[0], seen_ = last && s.mine?.[`hand.${t.g}.${last.n}`], mood = moods(ps.map(p => ({ id: p.id, chips: G.stack(s, p.id) + (h?.put[p.id] || 0) })), id => G.money(s, id));
  V.update({
    me: s.me, hand: `${t.g}.${h ? t.n : last?.n || 0}`, live: !!h, pot: G.pot(s), board: h ? (h.board || []).slice(0, up) : last?.board || [],
    won: last ? { key: `${t.g}.${last.n}`, by: last.won } : null,
    seats: ps.map(p => {
      const me = p.id === s.me, chips = G.stack(s, p.id), inIt = h ? h.in.includes(p.id) : !!last && p.id in last.put;
      const folded = h ? h.folded.includes(p.id) : inIt && last.log.some(e => e[0] === p.id && e[1] === 'f');
      const open = h ? h.show && !folded && G.shown(s, p.id) : last?.hands[p.id];
      const allin = !!h && inIt && !folded && !chips, won = last?.won[p.id];
      return { id: p.id, ko: !chips && (!h || !inIt || folded) ? 'OUT' : '', html: esc(p.name), look: p.look, chips, bet: h?.bet[p.id] || 0, folded, allin, away: !!h && !inIt, turn: h?.turn === p.id, button: p.id === t.button, cool: mood.cool === p.id, sweat: mood.sweat === p.id,
        state: won ? `<span class="up">+${won}</span>` : allin ? 'all in' : folded ? 'folded' : h?.acted.includes(p.id) && !h.bet[p.id] ? 'checked' : '',
        cards: !inIt ? null : (me && peek && (own || seen_)) || (!me && open) || [null, null] };
    }),
  });
}

/* ---------- running tally ---------- */
const tally = T.watcher();
const tallyLink = () => s.table?.tally || null, tallyEntry = () => (s.table?.ended ? T.gameNote(`poker.${s.code}.${s.table.g}`, s.table.rev, s.table.past[0]?.t || 1, 'poker', G.results(s)) : null);
setInterval(() => {
  if (!s?.code || !ownPhone() || !links) return;
  const known = tallyLink() ? null : tally.remembered(s.code);
  if (known && G.isLeader(s)) { const l = known, d = G.setTally(s, l); if (d) push(d); }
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
  const d = G.setTally(s, l); if (push(d)) toast(`Added to ${l.name}`);
}

/* ---------- moving the table to another game ---------- */
const HERE = 'poker', arrived = H.arrival(HERE, codeOf(location.hash.slice(1)));
let preset = '', joinAs = '', announce = 0, prompted = 0;
function follow() {
  H.hold(HERE, s?.code, !!s && seated(), !!s?.table && !s.table.ended && !G.isLeader(s), links);
  if (s && H.returned()) sheet(H.STILL[0], `<p>${H.STILL[1]}</p>${btn('close', 'Back to the table')}${btn('goaway', 'Leave this table', 'red')}`);
  if (!s?.code) return;
  if (joinAs && s.table && !s.table.ended && !s.me) {
    const name = joinAs; joinAs = '';
    setTimeout(() => { // give the other documents a moment to arrive
      if (!s || s.me) return;
      const old = Object.values(s.players).find(p => p.dev === DEV);
      push(old ? G.takeOver(s, old.id, DEV) : G.join(s, rid(), name, DEV, Date.now()));
    }, 1500);
  }
  if (announce && seated() && !G.isLeader(s)) push(G.claim(s)); // led here by somebody who was a guest the last time
  if (announce && seated() && G.isLeader(s)) { const d = G.moveTable(s, HERE, announce); if (d) { announce = 0; push(d); H.landed(); bringBots(); } }
  const go = s.table?.go;
  if (go && go.n !== prompted && seated() && H.isNew(s.code, go, HERE)) {
    prompted = go.n;
    if (H.follows(HERE, go, G.isLeader(s))) return act.follow(go.to);
    sheet(`The table moved to ${H.NAMES[go.to]}`, `${btn('follow', `Go to ${H.NAMES[go.to]}`, '', go.to)}${btn('close', 'Stay here', 'soft')}`);
  }
}
setInterval(follow, 700);
const moveSheet = () => sheet('Move to another game', `<p class="note">Everyone comes along. No new QR code needed.</p><div class="menu">${Object.keys(H.NAMES).filter(k => k !== HERE).map(k => btn('hop', H.NAMES[k] + many(k), 'soft', k)).join('')}</div>`);
function hop(to) {
  closeSheet(); const n = Date.now(), d = G.moveTable(s, to, n);
  if (!d) return;
  prompted = n; // the leader goes first and is never asked to follow: that would drop the leader's role
  push(d); toast(`Moving to ${H.NAMES[to]}…`); if (botsOn()) B.carry(s.code, G.seats(s));
  const { code } = s, { name } = s.players[s.me];
  H.depart(() => !!net?.sent(d), () => toast('Waiting for the connection…'), () => H.goTo(to, code, name, true, n));
}

/* ---------- taps ---------- */
const leaveGame = () => { clearWarnings(); net?.close(); net = null; s = null; preset = joinAs = ''; H.landed(); try { localStorage.removeItem('poker.game'); } catch {} history.replaceState(null, '', location.pathname); closeSheet(); draw(); };
async function dealHand() {
  if (!s.table.rules.cards) return push(G.deal(s));
  botsBuy();
  const ids = G.playing(s), deck = C.shuffle(C.packsFor(ids.length)), holes = {};
  const missing = ids.filter(id => !s.players[id].pub);
  if (missing.length) return toast(`Waiting for ${missing.map(who).join(', ')}'s phone to be ready`);
  try { for (let i = 0; i < ids.length; i++) holes[ids[i]] = await C.lock(s.players[ids[i]].pub, deck.slice(2 * i, 2 * i + 2)); } catch { return toast('The cards could not be dealt'); }
  push(G.deal(s, { board: deck.slice(2 * ids.length, 2 * ids.length + 5), hole: holes }));
}
const act = {
  give: giveSheet,
  givewho: () => sheet('Send chips', `<p class="note">${G.spare(s, s.me) ? 'Who gets them?' : 'You can send chips when you are not in a hand.'}</p>${G.spare(s, s.me) ? G.seats(s).filter(p => p.id !== s.me).map(p => btn('give', esc(p.name), 'soft', p.id)).join('') : ''}`),
  dogive(id) { const n = parseInt($('#amount').value.replace(/\D/g, ''), 10); closeSheet(); toast(push(G.gift(s, id, n, DEV)) ? `You sent ${chip(n)} to ${who(id)}` : 'That could not be sent'); },
  bigtable: g => sheet(...more(g)), bots: botSheet,
  addbot(lv) { if (!push(G.addBot(s, rid(), +lv))) toast('The table is full.'); }, botlevel(id) { push(G.setBot(s, id, B.level(s.players[id]) === 1 ? 2 : 1)); }, dropbot: sendOff,
  ...V.act, scores: () => sheet('Scoreboard', '<div id="board3"></div>', () => put($('#board3'), scoreboard(true))),
  addtally: tallySheet, usetally: id => useTally(T.cleanLink(T.get(id))),
  opentally: () => location.assign(`../tally/index.html#${tallyLink().id}`),
  newgame: moveSheet, hop,
  starthere() { const { code } = s; net?.close(); net = null; s = null; joinAs = ''; preset = code; draw(); },
  follow: to => H.goTo(to, s.code, s.players[s.me].name, false, prompted),
  goaway() { if (seated()) act.leave(); else leaveGame(); H.onward(); },
  close: closeSheet, seen: clearWarnings, byplace: splitSheet, newleader: leaderSheet,
  bychips() { push(G.setSplit(s, null)); },
  savesplit() { const d = G.setSplit(s, percents()); if (d) { closeSheet(); push(d); } },
  nominate(id) { closeSheet(); if (push(G.nominate(s, id))) toast(`${who(id)} is the leader now`); }, home: leaveGame, invite, rules: rulesSheet, howto: () => sheet('Rules', rulebook(RULES)), seats: seatsSheet, history: historySheet, hand: handSheet,
  menu: () => sheet('Menu', `<p>Table code <b>${esc(s.code)}</b></p><div class="menu">${btn('history', 'Record of the hands')}${!s.table.ended && G.seats(s).length > 1 ? btn('givewho', 'Send chips', 'soft') : ''}${btn('howto', 'Rules', 'soft')}${btn('rules', 'Options', 'soft')}${s.table.rules.cards && !s.table.ended ? btn('view', V.on ? 'Normal view' : '3D table', 'soft') + btn('look', 'My character', 'soft') : ''}${s.table.rules.cards && !s.table.ended && V.on && crowded() ? btn('bigtable', 'More players', 'soft', kind()) : ''}${btn('invite', 'Show QR code', 'soft')}${botsOn() && leads() ? btn('bots', 'Bots', 'soft') : ''}${G.isLeader(s) && !s.table.ended ? `${s.table.hand ? '' : btn('seats', 'Change seats', 'soft')}${s.table.prev ? btn('undo', 'Undo the last action', 'soft') : ''}${s.table.hand ? '' : btn('askend', 'End the game', 'red')}` : ''}${G.isLeader(s) && people().length > 1 ? btn('newleader', 'Choose a new leader', 'soft') : ''}${G.isLeader(s) && !s.table.hand ? btn('newgame', 'Move to another game', 'soft') : ''}${G.isLeader(s) ? btn('refresh', 'Update the game for everyone', 'soft') : ''}${soundButton('soft')}${btn('askleave', 'Leave this table', 'soft')}${langButton('soft')}</div>`),
  async deal() { if (act.busy) return; act.busy = true; try { await dealHand(); } finally { act.busy = false; } },
  move(type) { push(G.act(s, type)); },
  raise: raiseSheet,
  step: d => { $('#amount').value = Math.max(0, (parseInt($('#amount').value, 10) || 0) + +d); sheetLive?.(); },
  set: n => { $('#amount').value = n; sheetLive?.(); },
  doraise() { const n = parseInt($('#amount').value.replace(/\D/g, ''), 10); closeSheet(); if (!push(G.act(s, 'raise', n))) toast('That raise is not possible'); },
  actfor() { const id = s.table.hand.turn; sheet(`Act for ${esc(who(id))}`, `<p class="note">Use this only if they can't use their phone.</p>${actionButtons(id)}`); },
  choose(a) { const [i, id] = a.split(' '); const set = new Set(picks[i] || []); set.has(id) ? set.delete(id) : set.add(id); picks[i] = [...set]; draw(); },
  payout() { const h = s.table.hand, d = G.award(s, h.board ? G.winners(s) : picks); if (d) { picks = []; push(d); } },
  muck: id => confirmSheet(`Fold ${esc(who(id))}'s hand?`, 'They lose this pot. Use it only if their phone is gone.', 'domuck', 'Fold the hand', 'red', id),
  domuck(id) { closeSheet(); push(G.drop(s, id)); },
  peek() { peek = !peek; draw(); },
  undo() { closeSheet(); if (push(G.undo(s))) toast('Undone'); },
  askbuy: () => confirmSheet(`Buy in ${chip(s.table.rules.start)} more?`, `It costs ${euro(s.table.rules.start * s.table.rules.chip)} and is counted in the final score.`, 'buy', 'Buy in', 'sun'),
  buy() { closeSheet(); if (push(G.rebuy(s, DEV))) warn(`You bought in ${chip(s.table.rules.start)} more`); },
  up(id) { push(G.move(s, id, -1)); }, down(id) { push(G.move(s, id, 1)); },
  saverules() { const d = G.setRules(s, readRules()); if (!d) return toast(badRules); closeSheet(); push(d); toast('Rules changed, everyone is told'); },
  askend: () => confirmSheet('End the game?', 'Everyone sees the final score and who pays whom.', 'end', 'End the game', 'red'),
  end() { closeSheet(); push(G.end(s)); },
  askagain: () => confirmSheet('Start a new game?', 'Everyone goes back to the buy-in, and this score disappears from every phone.', 'again', 'Start new game'),
  again() { closeSheet(); clearWarnings(); push(G.again(s)); },
  askleave: () => confirmSheet('Leave this table?', `${s.table.hand?.in.includes(s.me) ? 'Your hand is folded. ' : ''}${G.isLeader(s) ? 'Another player becomes the leader. ' : ''}Your result stays in the final score.`, 'leave', 'Leave', 'red'),
  leave() {
    const n = net, fold = G.drop(s, s.me); if (fold) n?.publish(fold);
    const d = G.leave(s, DEV); if (d) n?.publish(d); net = null; setTimeout(() => n?.close(), 1500); leaveGame();
  },
  askback: id => confirmSheet(`Are you ${esc(who(id))}?`, 'You continue in this seat on this phone. It stops working on the other one.', 'back', 'Yes, that is me', '', id),
  back(id) { closeSheet(); push(G.takeOver(s, id, DEV)); },
  here: () => push(G.takeOver(s, s.me, DEV)),
  update: url => update(url, s.code, FILES3D),
  refresh() { closeSheet(); toast('Getting the latest version…'); reloadFresh(FILES3D); },
  async share(link) {
    try { if (navigator.share) return await navigator.share({ title: 'Poker table', text: tr('Join my poker table'), url: link }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { toast(link); }
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) act[b.dataset.do]?.(b.dataset.arg); });
document.addEventListener('input', e => { if (e.target.id === 'amount' || e.target.id === 'places' || e.target.classList.contains('pct')) sheetLive?.(); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.form, name = G.cleanName(e.target.querySelector('#me')?.value);
  if (f === 'code') { const c = codeOf($('#code').value); return c ? connect(c) : toast('A code has 6 letters or numbers'); }
  if (f === 'newtally') return useTally(T.cleanLink(T.create($('#tname').value)));
  if (!name) return toast('Type your name first');
  save('name', name); document.activeElement?.blur();
  if (f === 'create') {
    const rules = { ...G.DEFAULTS, ...readRules() };
    if (!G.validRules(rules)) return toast(badRules);
    const moved_ = !!preset;
    const st = G.newState(preset || newCode()); st.table = G.newTable(rules); G.join(st, rid(), name, DEV, Date.now()); G.claim(st);
    connect(st.code, st); if (moved_) bringBots(); keep(); render(); preset = ''; H.landed(); if (!moved_) invite();
  } else if (!push(G.join(s, rid(), name, DEV, Date.now()))) toast('You can no longer join this table');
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
  else if (old?.code && old.me && !old.table?.ended && Date.now() - (old.t || 0) < 864e5) connect(old.code, old);
  else draw();
}
addEventListener('hashchange', () => location.reload());
boot();
