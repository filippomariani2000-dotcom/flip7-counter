// The screens of 7 e 1/2 with cards on the phones, inside the chips game. app.js lends its helpers as `x`.
import * as G from './game.js';
import * as S from './sette.js';
import * as K from '../shared/italian.js';
import * as Y from './why.js';
import { level } from '../shared/bots.js';
import { play as sound } from '../shared/sound.js';
import { panel, moods } from '../room3d/panel.js';

export function virtual(x) {
  const { $, put, esc, btn, sheet, closeSheet, who, chip, euro, gain, toast, push, draw } = x;
  // Every chip is worth the same here, so the line shows as many as the player has, in rolls of ten.
  const chipRow = n => (n > 0 ? `<span class="same" aria-hidden="true">${Array.from({ length: Math.min(6, Math.ceil(n / 10)) }, (_, i) => `<i style="--n:${Math.min(10, n - i * 10)}"></i>`).join('')}</span>` : '');
  let peek = true, bet = 0, heard = null, turnKey = '', turnAt = 0, forOther = false;
  const st = () => x.state(), mine = () => st().me, table = () => S.table(st());
  const P = panel({ ...x, playing: () => !!st() && x.screen().startsWith('sette'), player: () => st().players[mine()], tap: () => act.peek(),
    saveLook: l => push(G.setLook(st(), l, x.dev)), send: x.sendEmoji, room: async () => ({ game: 'sette', ratio: 1.6, one: '#d63b2f', plaque: x.tr('BANK'), paint: K.paint, signs: K.SIGNS }) });

  /* ---------- what is on the table ---------- */
  // While a round runs these are its cards; after it, the last round stays until the next deal.
  function view() {
    const s = st(), t = table(), h = t.hand, last = h ? null : t.past[0]?.n === t.n ? t.past[0] : null, src = h || last, b = S.bank(s);
    return { s, t, h, last, b, seats: S.seats(s).map(p => {
      const cs = src?.cards[p.id] || null, seen = !cs ? null : last ? cs : S.visible(h, p.id, mine()), how = src?.done[p.id], full = seen && !seen.includes(null), v = full ? S.value(seen, last ? last.wild : t.wild) : 0, net = last?.won[p.id];
      const state = !cs ? (h ? 'waiting for the next round' : G.chips(s, p.id) <= 0 ? 'no chips' : '') : how === 'out' ? 'out' : how === 'mezzo' ? '7½!' : how === 'bust' ? `bust with ${S.say(v)}` : last ? `had ${S.say(v)}` : how === 'stay' ? 'stays' : '';
      return { id: p.id, p, cards: seen, how, state, net, bet: src?.bet[p.id] || 0, turn: h?.turn === p.id, bank: p.id === b, in: !!cs, chips: G.chips(s, p.id) };
    }) };
  }
  const value = () => { const t = table(), c = t.hand?.cards[mine()]; return c ? S.value(c, t.wild) : 0; };

  /* ---------- screens ---------- */
  const name = () => (P.on ? 'sette3' : 'sette');
  const warnBar = '<div class="warn" id="warn" hidden><div class="wrap">Reconnecting. Your moves are kept and sent when you are back online.</div></div>';
  const html = () => (P.on ? P.screen(`${warnBar}<div id="reqs"></div><div id="result" class="last"></div><div class="stack" id="tail"></div><div class="bar" id="bar" hidden><div id="actions"></div></div>`)
    : `<div class="felt sette"><div class="wrap"><div class="top"><b id="my"></b><span class="tools" id="tools2"></span><button data-do="invite" id="inv">Invite</button><button data-do="menu">Menu</button></div>
    <div class="table"><div class="count" id="count"></div><div class="total" id="total"></div><p class="where" id="where"></p><div id="mine"></div><div id="seats7" class="seats7"></div><div id="tools"></div></div></div></div>
    <div class="side">${warnBar}<div class="wrap" id="reqs"></div><div class="wrap last" id="result"></div><div class="wrap stack" id="tail"></div>
    <div class="wrap sec"><h2 id="ptitle"></h2><div id="players"></div></div><div class="wrap" id="last"></div><div class="wrap sec"><div class="two">${btn('askbuy', 'Buy 10', 'sun', 10)}${btn('askbuy', 'Buy 20', 'sun', 20)}</div></div><div class="wrap vote" id="lead"></div><div class="bar" id="bar" hidden><div class="wrap" id="actions"></div></div></div>`);
  // Cards overlap just enough to fit in the space they have.
  const cardsHtml = (list, cls = '') => { const [w, free, step] = cls === 'big' ? [92, 340, 70] : [36, 90, 24], n = list.length; return list.map((c, i) => K.html(c, `${cls} ${i === n - 1 ? 'deal' : ''}`, i ? Math.round(Math.min(step, (free - w) / (n - 1)) - w) : 0)).join(''); };

  // Whoever leaves closes their own hand; if that message got lost, the leader's phone does it for them.
  let clearing = 0; const gone = () => { const id = table().hand?.turn; return id && st().players[id]?.left ? id : null; };
  function fill() {
    const v = view(), { s, t, h, last, b } = v, me = v.seats.find(p => p.id === mine()), boss = G.isLeader(s), bank = b === mine(), money = G.money(s, mine());
    if (P.on) put($('#count'), `<strong>${G.chips(s, mine())}</strong><span>${x.tr('chips')}</span><small>${euro(money)} ${money > 0 ? 'won' : money < 0 ? 'lost' : 'even'}</small>`);
    put($('#where'), h ? `Round ${t.n} · ${bank ? 'You have the bank' : `${esc(who(b))} has the bank`}` : t.n ? (bank ? 'You have the bank' : `${esc(who(b))} has the bank`) : bank ? 'You start with the bank' : `${esc(who(b))} starts with the bank`);
    put($('#seats7'), v.seats.filter(p => p.id !== mine()).map(p => `<div class="s7 ${p.turn ? 'turn' : ''} ${p.how === 'bust' || p.how === 'out' ? 'gone' : ''}" data-id="${p.id}"><b>${esc(p.p.name)}</b><span>${p.bank ? '<i class="bank">BANK</i>' : p.bet ? `bet ${p.bet}` : ''}</span><div class="row7">${p.cards ? cardsHtml(p.cards, 'sm') : '<span class="it gap sm"></span>'}</div><em class="${p.net > 0 ? 'up' : ''}">${p.net ? `${p.net > 0 ? '+' : '−'}${Math.abs(p.net)} · ` : ''}${p.state || (p.turn ? 'playing' : '')}</em></div>`).join(''));
    put($('#mine'), me?.in ? `<button type="button" class="hand7 ${me.how === 'bust' ? 'gone' : ''}" data-do="peek" aria-label="Your cards, tap to hide or show">${cardsHtml(peek || last ? me.cards : me.cards.map(() => null), 'big')}</button><p class="where">${h ? (peek ? (me.how === 'bust' ? `Bust with ${S.say(value())}` : `You have ${S.say(value())}`) : 'Tap to see your cards') : `You had ${S.say(S.value(me.cards, last.wild))}`}${me.bet ? ` · bet ${me.bet}` : ''}</p>` : h ? '<p class="where">You play from the next round.</p>' : '');
    // Once rounds are being played the reaction and 3D buttons sit in the top bar; the QR code is in the menu.
    put($('#tools2'), t.n ? '<button type="button" data-do="emojis" aria-label="Send a reaction">😀</button><button type="button" data-do="view" aria-label="3D view">3D</button>' : '');
    put($('#tools'), t.n ? '' : P.tools()); if ($('#inv')) $('#inv').hidden = !!t.n;
    // how the last round went
    const won = last && last.won[mine()];
    put($('#result'), last ? `<p><b>Round ${last.n}</b>${mine() in last.won ? ` · ${won > 0 ? `You won ${chip(won)}` : won < 0 ? `You lost ${chip(-won)}` : 'You are even'}` : ''}</p>${last.next ? `<p>${last.next === mine() ? 'You made 7½ and take the bank!' : `${esc(who(last.next))} made 7½ and takes the bank`}</p>` : last.done[last.bank] === 'bust' ? '<p>The bank went bust</p>' : ''}` : '');
    const stop = S.blocked(s), can = S.canDeal(s) && S.allowed(s), alone = G.active(s).length < 2;
    put($('#tail'), h ? '' : [can ? btn('deal7', bank ? `Deal round ${t.n + 1}` : `Deal round ${t.n + 1} for ${esc(who(b))}`, bank ? '' : 'soft') : '',
      alone ? '<p class="note">Let your friends scan the QR code to get in.</p>' + btn('invite', 'Show QR code', 'soft') : stop === 'bank' ? `<p class="note">${bank ? 'You have the bank but no chips. Buy some, or give the bank to somebody else.' : `${esc(who(b))} has the bank but no chips. They can buy some or give the bank away.`}</p>` : stop === 'players' ? '<p class="note">The other players have no chips left.</p>' : !can ? `<p class="note">${esc(who(b))} has the bank and deals the next round.</p>` : '',
      boss && !t.n ? btn('bots', 'Play with bots', 'soft') : '',
      bank && S.canGive(s) && t.held > 0 || stop === 'bank' && S.canGive(s) ? btn('givebank', 'Give the bank', 'soft') : '',
      (P.on || G.chips(s, mine()) <= 0) && G.chips(s, mine()) < G.rules(s).max ? `<div class="two">${btn('askbuy', 'Buy 10', 'sun', 10)}${btn('askbuy', 'Buy 20', 'sun', 20)}</div>` : ''].join(''));
    if (boss && gone()) { clearTimeout(clearing); clearing = setTimeout(() => { const id = gone(); if (id && G.isLeader(st())) push(S.drop(st(), id)); }, 1500); }
    actions(v, me, boss); if (P.on) show3d(v); listen(v);
  }
  function betRow(id) {
    const { min, max } = S.betRange(st(), id); bet = Math.max(min, Math.min(max, bet || min));
    const many = max - min > 5;
    return max < 1 ? '' : `<div class="bet7"><span>Bet</span>${many ? `<button type="button" data-do="bet7" data-arg="${Math.max(min, bet - 1)}" aria-label="One less">−</button><b>${bet}</b><button type="button" data-do="bet7" data-arg="${Math.min(max, bet + 1)}" aria-label="One more">+</button>` : Array.from({ length: max - min + 1 }, (_, i) => min + i).map(n => `<button type="button" data-do="bet7" data-arg="${n}" aria-pressed="${n === bet}">${n}</button>`).join('')}</div>`;
  }
  const buttons = () => `<div class="two">${btn('card7', 'Card')}${btn('stay7', 'Stay', 'sun')}</div>`;
  function actions(v, me, boss) {
    const { s, h } = v, el = $('#actions'), id = h?.turn; if (id === mine()) forOther = false;
    const ready = !!h && id !== mine() && me?.in && !me.how && !me.bet && !me.bank;
    $('#bar').hidden = !id || (id !== mine() && !boss && !ready && !P.on);
    if (!id) return put(el, '');
    const first = id !== h.bank && !h.bet[id], secs = '<span class="secs"></span>';
    if (id === mine()) return put(el, `<p>${me.bank ? 'You are the bank' : 'Your turn'}: ${S.say(value())} ${secs}</p>${first ? betRow(id) : ''}${buttons()}`);
    put(el, `<p>${esc(who(id))}'s turn ${secs}</p>${ready ? `<p class="small">Choose your bet meanwhile:</p>${betRow(mine())}` : ''}${boss && !level(s.players[id]) ? btn('actfor7', `Play for ${esc(who(id))}`, 'soft') : ''}`);
  }
  function scoreboard3d() { x.sheet('Scoreboard', '<p id="total3" class="note"></p><div id="board3" class="b3"></div>', () => { put($('#total3'), x.totalText()); put($('#board3'), x.scoreboard()); }); }
  function show3d({ s, t, h, last, seats }) {
    const mood = moods(seats, id => G.money(s, id));
    P.update({ me: mine(), hand: `${t.g}.${t.n}`, live: !!h, pot: 0, banker: true, board: [], won: last ? { key: `${t.g}.${last.n}`, by: last.won, bank: last.bank } : null,
      seats: seats.map(p => ({ id: p.id, ko: p.how === 'bust' || p.how === 'out' || (!p.in && p.chips <= 0) ? 'OUT' : '', html: esc(p.p.name), look: p.p.look, chips: p.chips - (h ? p.bet : 0), bet: h ? p.bet : 0, folded: p.how === 'bust' || p.how === 'out', allin: false, away: !!h && !p.in, turn: p.turn, button: p.bank, badge: p.bank ? 'BANK' : '',
        cool: mood.cool === p.id, sweat: mood.sweat === p.id, state: p.net ? `<span class="${p.net > 0 ? 'up' : ''}">${p.net > 0 ? '+' : '−'}${Math.abs(p.net)}</span>` : p.how === 'mezzo' ? '7½!' : p.how === 'bust' ? 'bust' : p.how === 'stay' && h ? 'stays' : '',
        cards: !p.in ? null : p.id === mine() && !peek && h ? p.cards.map(() => null) : p.cards })) });
  }
  // Sounds and bubbles, from what changed since the last drawing.
  function listen(v) {
    const { t, h } = v, src = h || v.last, now = { g: t.g, n: t.n, live: !!h, turn: h?.turn, count: src ? Object.values(src.cards).reduce((a, c) => a + c.length, 0) : 0, bets: Object.keys(src?.bet || {}).length, done: { ...src?.done }, bank: v.b }, was = heard; heard = now;
    if (!was || was.g !== now.g) return;
    const fresh = now.n !== was.n;
    if (now.live && fresh) sound('deal'); else if (now.count > was.count) sound('card'); if (!fresh && now.bets > was.bets) sound('chips');
    for (const [id, how] of Object.entries(now.done)) if ((fresh || was.done[id] !== how) && now.n >= was.n) { if (how === 'mezzo') { P.shout(id, '7½!'); sound('win'); } else if (how === 'bust') { P.shout(id, x.tr('BUST!')); if (id === mine()) sound('lose'); } }
    const all = h && v.seats.find(p => p.bet && p.bet >= p.chips && !(was.all || []).includes(p.id)); now.all = h ? v.seats.filter(p => p.bet && p.bet >= p.chips).map(p => p.id) : [];
    if (all && !fresh && !now.done[all.id]) { P.shout(all.id, 'ALL IN!'); sound('shout'); }
    if (!now.live && was.live && !fresh) { const w = t.past[0]?.won[mine()]; sound(w > 0 ? 'win' : 'chips'); }
    if (now.turn === mine() && was.turn !== mine()) { sound('turn'); }
    if (now.bank !== was.bank && now.bank === mine() && !fresh && !t.past[0]?.next) toast('You have the bank now');
  }
  // The clock runs on each phone from the moment it sees the turn; only the player's own phone acts on it.
  setInterval(() => {
    const s = st(); if (!s?.me || !S.isOn(s)) return; const t = table(), h = t.hand, k = h?.turn ? [t.g, t.n, h.turn, h.cards[h.turn]?.length].join() : '';
    if (k !== turnKey) { turnKey = k; turnAt = Date.now(); }
    if (!k || !t.clock || !x.seated()) return;
    const left = Math.max(0, Math.ceil(t.clock - (Date.now() - turnAt) / 1000)), e = $('#actions .secs'); if (e) e.textContent = `${left}s`;
    if (!left && h.turn === mine() && document.visibilityState === 'visible') { const r = S.betRange(s, mine()); closeSheet(); if (push(S.act(s, 'stay', Math.max(r.min, Math.min(r.max, bet || r.min))))) toast('Time was up'); }
  }, 400);

  /* ---------- sheets ---------- */
  const time = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const line = r => { const w = Object.entries(r.won || {}).filter(([id, v]) => v > 0).sort((a, b) => b[1] - a[1]); return w.length ? w.map(([id, v]) => `${esc(who(id))} +${v}`).join(', ') : 'Nobody won'; };
  const pages = () => S.record(st()).map(r => {
    const y = Y.summary(r), cs = r.cards?.[y.id] || [];
    return { t: r.t, html: `<li><button data-do="round7" data-arg="${r.id}"><time>${time(r.t)}</time><span><b>Round ${r.n}</b><small>${line(r)}</small>${y.text ? `<small class="why">${y.text}</small>` : ''}</span>${cs.length ? `<i class="row7">${cs.map((c, k) => K.html(c, 'sm', k ? Math.round(Math.min(14, 84 / (cs.length - 1)) - 36) : 0)).join('')}</i>` : ''}</button></li>` };
  });
  function roundSheet(id) {
    const r = st().rounds[id], cents = G.rules(st()).chip; if (!r) return;
    const cards = r.cards || {}, ids = [r.bank, ...Object.keys(cards).filter(i => i !== r.bank)].filter(i => cards[i]);
    sheet(`Round ${r.n}`, `<div class="tale">${ids.map(i => { const v = S.value(cards[i], r.wild), w = r.won?.[i] || 0, why = [Y.reason(r, i), Y.wildNote(r, i)]; return `<div class="who7"><div><b>${esc(who(i))}</b>${i === r.bank ? ' <i class="bank">BANK</i>' : ''}<small>${[r.bet?.[i] ? `bet ${r.bet[i]}` : '', r.done?.[i] === 'out' ? 'out' : r.done?.[i] === 'bust' ? `bust with ${S.say(v)}` : S.say(v)].filter(Boolean).join(' · ')}</small>${why.map(t => (t ? `<small class="why">${t}</small>` : '')).join('')}</div><b class="net">${w > 0 ? '+' : w < 0 ? '−' : ''}${Math.abs(w)}<small>${gain(w * cents)}</small></b><div class="row7">${cards[i].map((c, k) => K.html(c, 'sm', k ? -8 : 0)).join('')}</div></div>`; }).join('')}</div>${r.next ? `<p>${esc(who(r.next))} took the bank with 7½</p>` : ''}${btn('history', 'Back to the record', 'soft')}`);
  }
  const act = {
    ...P.act, scores: scoreboard3d, round7: roundSheet,
    peek() { if (table().hand) { peek = !peek; draw(); } },
    deal7() { closeSheet(); if (push(S.deal(st()))) peek = true; },
    bet7(n) { bet = +n; draw(); if (x.dlg.open && forOther) act.actfor7(); },
    card7: () => play_('card'), stay7: () => play_('stay'),
    actfor7() { const id = table().hand?.turn; if (!id) return; forOther = true; const h = table().hand; sheet(`Play for ${esc(who(id))}`, `<p class="note">Use this only if they can't use their phone.</p>${id !== h.bank && !h.bet[id] ? betRow(id) : ''}${buttons()}`); x.dlg.dataset.turn = [table().n, id, h.cards[id].length].join(); },
    givebank: () => sheet('Give the bank', `<p class="note">They hold the bank from the next round.</p>${S.seats(st()).filter(p => p.id !== S.bank(st())).map(p => btn('dogivebank', `${esc(p.name)} (${G.chips(st(), p.id)})`, 'soft', p.id)).join('')}`),
    dogivebank(id) { closeSheet(); toast(push(S.giveBank(st(), id)) ? `${who(id)} has the bank now` : 'The bank can be given between rounds'); },
    seats7: () => sheet('Seats', '<p class="note">Put the names in the order you sit, going left.</p><div id="seats" class="stack"></div>', () => put($('#seats'), S.seats(st()).map(p => `<div class="seat"><span>${esc(p.name)}</span><button data-do="up7" data-arg="${p.id}" aria-label="Move ${esc(p.name)} up">↑</button><button data-do="down7" data-arg="${p.id}" aria-label="Move ${esc(p.name)} down">↓</button></div>`).join(''))),
    up7(id) { push(S.move(st(), id, -1)); }, down7(id) { push(S.move(st(), id, 1)); },
    undo7() { closeSheet(); if (push(S.undo(st()))) toast('Undone'); },
  };
  function play_(type) {
    const h = table().hand; if (!h?.turn) return;
    // A sheet opened for one player must never play for the next.
    if (x.dlg.open && x.dlg.dataset.turn !== [table().n, h.turn, h.cards[h.turn].length].join()) return closeSheet();
    const r = S.betRange(st(), h.turn), b = Math.max(r.min, Math.min(r.max, bet || r.min)); closeSheet(); forOther = false; push(S.act(st(), type, b));
  }
  function recap() {
    const cents = G.rules(st()).chip;
    return S.recap(st()).map(e => ({ rounds: () => `🃏 Rounds played: ${e.v}`, best: () => `💰 Biggest win: ${who(e.id)}, ${euro(e.v * cents)} in round ${e.n}`, mezzo: () => `✨ Most 7½: ${who(e.id)}, ${e.v}`, bust: () => `😭 Most times bust: ${who(e.id)}, ${e.v}`, bank: () => `🏦 Longest bank: ${who(e.id)}, ${e.v} rounds in a row` })[e.k]());
  }
  const menu = () => { const s = st(), t = table(), boss = G.isLeader(s); return s.room.end ? '' : `${P.on ? `<div class="two">${btn('askbuy', 'Buy 10', 'sun', 10)}${btn('askbuy', 'Buy 20', 'sun', 20)}</div>` : ''}${btn('view', P.on ? 'Normal view' : '3D table', 'soft')}${btn('look', 'My character', 'soft')}${S.canGive(s) ? btn('givebank', boss && S.bank(s) !== s.me ? 'Choose who has the bank' : 'Give the bank', 'soft') : ''}${boss && !t.hand ? btn('seats7', 'Change seats', 'soft') : ''}${boss && t.prev ? btn('undo7', 'Undo the last action', 'soft') : ''}`; };
  return { act, name, html, fill, pages, recap, menu, drop: P.drop, emote: P.emote, chipRow, reset() { heard = null; bet = 0; peek = true; } };
}
