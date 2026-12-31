import { word } from '../party/words.js';
import { paint, SIGNS } from '../party/cards.js';
import { points, LEAD } from './game.js';
// Every phone counts for itself from the moment it sees the turn begin, so clocks that differ don't matter.
let turnId = null, t0 = 0, watched = false, late = 0;
function left(x) {
  const st = x.st; if (st.ph !== 'go') { watched = st.ph === 'ready'; return 0; }
  if (turnId !== st.id) { turnId = st.id; late = 0; const old = x.load('turn'); t0 = old?.id === st.id ? old.t0 : watched ? Date.now() + LEAD : Math.min(st.t0, Date.now() + LEAD); x.save('turn', { id: st.id, t0 }); }
  return st.secs - (Date.now() - t0) / 1000;
}
const secs = x => { const l = left(x), s = x.st.secs; return l > s ? Math.ceil(l - s) : Math.max(0, Math.ceil(l)); };
const lifting = x => left(x) > x.st.secs;
const apart = x => !!(x.st?.apart ?? x.t.opts.apart), mine = x => x.st.who === x.me;
let full = null, shown = '', sumAt = 0;
const gone = x => !x.C.here(x.s, x.st.who);
function fullScreen(x) { // the phone on the forehead: only the word, as large as it can be, sideways
  const on = x.st?.ph === 'go' && mine(x) && !apart(x);
  if (!on) { full?.remove(); full = null; shown = ''; return; }
  if (!full?.isConnected) { full = document.createElement('div'); full.id = 'full'; (x.$('#app') || document.body).append(full); shown = ''; }
  const up = lifting(x), w = up ? 'Phone on your forehead!' : word(x.st.w), key = [w, innerWidth, innerHeight, document.fonts?.status].join();
  if (key !== shown) { // the largest letters that fit, whatever the word and the phone; the time stays below
    shown = key; full.innerHTML = `<div><b>${x.esc(w)}</b><small style="position:absolute;bottom:8px;line-height:1"></small></div>`;
    const box = full.firstChild, b = box.firstChild, fits = () => b.offsetWidth <= box.clientWidth - 40 && b.offsetHeight <= box.clientHeight - 96;
    let size = Math.min(innerWidth, innerHeight) * 0.7; do { b.style.fontSize = `${size}px`; size *= 0.95; } while (size > 16 && !fits());
  }
  full.querySelector('small').textContent = secs(x);
}
export default {
  title: 'Word on your forehead', emblem: '🤔', unit: 'points', begin: 'Start', about: 'Friends give clues, you guess the word on your forehead.',
  how: ['Together: when it is your turn, hold the phone on your forehead with the screen towards your friends. It shows a word that you must not see.', 'Your friends give clues without saying the word. They tap "Got it" when you guess it, or "Skip".', 'Guess as many words as you can before the time is over. One point each.', 'Far apart: get on a call and choose the 3D table in the options. The word is on the forehead of your character, and your own phone hides it.'],
  once: ['mark', 'done', 'go'],
  head(x) {
    const st = x.st;
    if (st.ph === 'ready') return `<p class="where">Next to guess</p><h1>${mine(x) ? 'It is your turn' : x.who(st.who)}</h1>`;
    if (st.ph === 'go') return `<p class="where">${mine(x) ? 'Listen to your friends and guess' : `Give clues to ${x.who(st.who)}`}</p><p class="count3 secs"></p><p class="theword" data-word></p>`;
    return `<p class="where">Time is over</p><h1>${mine(x) ? `You guessed ${points(st)}` : `${x.who(st.who)} guessed ${points(st)}`}</h1>`;
  },
  body(x) {
    const st = x.st;
    if (st.ph === 'ready') return `<p class="big">${mine(x) ? (apart(x) ? 'The word will be on the forehead of your character. Only your friends see it.' : 'Hold the phone on your forehead, with the screen towards your friends. Do not look!') : apart(x) ? 'You will see the word on their forehead. Give clues without saying it.' : 'You will see the word here and on their forehead. Give clues without saying it.'}</p>${apart(x) && x.flat ? x.btn('view', 'Open the 3D table', 'soft') : ''}`;
    if (st.ph === 'go') return x.flat ? `<p class="where">Words guessed: ${points(st)}</p>` : `<p class="theword"><span data-word></span> <span class="secs"></span></p>`;
    return st.got.length ? `<ul class="got">${st.got.map(([w, ok], i) => `<li><button type="button" data-do="flipword" data-arg="${i}" ${x.boss ? '' : 'disabled'}><span>${x.esc(word(w))}</span>${ok ? '<b>Got it</b>' : '<b class="no">Skipped</b>'}</button></li>`).join('')}</ul>${x.boss ? '<p class="note">Tap a word to correct it.</p>' : ''}` : '<p>No words this time.</p>';
  },
  bar(x) {
    const st = x.st;
    if (st.ph === 'ready') return `${mine(x) || x.boss ? x.btn('go', mine(x) ? 'I am ready' : 'Start the time', mine(x) ? '' : 'soft') : ''}${x.boss && !mine(x) ? x.btn('pass', 'Skip this player', 'soft') : ''}`;
    if (st.ph === 'go') return mine(x) ? '' : `<div class="two">${x.btn('mark', 'Skip', 'dark', 0)}${x.btn('mark', 'Got it', '', 1)}</div>`;
    return x.boss ? x.btn('done', 'Next player') : '';
  },
  hud(x) { const st = x.st; return [mine(x) ? 'Your turn' : x.who(st.who), st.ph === 'go' ? `Words guessed: ${points(st)}` : st.ph === 'sum' ? 'Time is over' : 'Next to guess']; },
  note: (x, id) => ({ turn: x.st.who === id, text: '' }),
  line: (x, [k, id, n]) => (k === 'turn' ? `${x.who(id)} guessed ${n}` : ''),
  hear(x, a, b) { if (!b) return; if (b.ph === 'go' && a?.ph === 'go') x.sound(points(b) > points(a) ? 'win' : 'card'); else if (b.ph === 'sum' && a?.ph === 'go') x.sound('shout'); else if (b.ph !== a?.ph) x.sound('turn'); },
  after(x) { if (x.st) { clockwork(x); if (apart(x) && x.load('view3d') == null) x.V.act.view(); } else fullScreen(x); },
  tick(x) {
    clockwork(x);
    if (x.boss && gone(x)) { if (x.st.ph === 'ready') return x.push(x.G.pass(x.s)); if (x.st.ph === 'go') return x.push(x.G.stop(x.s)); }
    if (x.st.ph !== 'go' || left(x) > 0) return;
    // The guesser's phone ends the turn; the leader's does it if that one is gone.
    late ||= Date.now(); if (mine(x) || Date.now() - late > 2500) x.push(x.G.stop(x.s));
  },
  act: {
    go: x => x.push(x.G.begin(x.s)), pass: x => x.push(x.G.pass(x.s)), done: x => { if (!(Date.now() - sumAt < 350)) x.push(x.G.done(x.s)); }, flipword: (x, i) => x.push(x.G.flip(x.s, +i)),
    mark(x, ok) { // two friends tapping for the same word count it once
      if (!lifting(x) && Date.now() - wordAt > 350) x.push(x.G.mark(x.s, +ok)); },
  },
  three: {
    people: true, when: apart, room: () => ({ game: 'forehead', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, go = st.ph === 'go' && !lifting(x);
      return { me: x.me, hand: String(x.t.g), live: true, show: true, pot: 0, board: [], won: null, seats: x.C.seats(x.s).map(p => ({ id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: x.points(x.t.score[p.id] || 0), bet: 0, folded: false, away: false, turn: st.who === p.id, cool: false, sweat: go && p.id === st.who && left(x) < 10, state: '', cards: null, brow: go && p.id === st.who && p.id !== x.me ? word(st.w) : '' })) };
    },
  },
};
let wasUp = false, wordAt = 0, wordKey = '';
function clockwork(x) {
  if (x.st.ph !== 'sum') sumAt = 0; else sumAt ||= Date.now();
  if (x.st.ph !== 'go') { left(x); wasUp = false; return fullScreen(x); }
  const k = x.st.id + '.' + x.st.got.length; if (k !== wordKey) { wordKey = k; wordAt = Date.now(); }
  const n = secs(x), up = lifting(x), text = up ? 'Get ready…' : mine(x) ? '?' : word(x.st.w);
  for (const e of document.querySelectorAll('.secs')) if (e.textContent !== String(n)) e.textContent = n;
  for (const e of document.querySelectorAll('[data-word]')) if (e.textContent !== text) e.textContent = text;
  if (wasUp && !up) x.draw(); wasUp = up; fullScreen(x);
}
