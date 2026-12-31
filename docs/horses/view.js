import { face, suit, paint } from '../party/cards.js';
import { bets, bet, TOP } from './game.js';
const NAMES = ['♠', '♥', '♦', '♣'], WORDS = ['Spades', 'Hearts', 'Diamonds', 'Clubs']; // the words only for screen readers
let draft = null, auto = false, next = 0, hold = 0, was = []; // hold: a second quick tap on a button that has just changed does not count
const mine = x => bet(x.s, x.me) || (draft?.k === x.st.k ? draft : { h: null, n: 2 });
function send(x, b) { draft = { ...b, k: x.st.k }; if (b.h != null) x.say({ h: b.h, n: b.n }); else x.draw(); }
const nose = (st, p) => 21 + Math.min(p, st.len + 1) * 78 / (st.len + 1); // percent of the lane
function track(st) {
  const at = i => nose(st, i - 0.5), small = st.len > 6 ? 'transform:scale(.88)' : '';
  return `<div class="track"><div class="links">${Array.from({ length: st.len }, (_, i) => `<span style="position:absolute;left:${at(i + 1)}%;${small}">${st.links[i] == null ? '<span class="pc back sm"></span>' : face(st.links[i], 'sm')}</span>`).join('')}</div>${[0, 1, 2, 3].map(h => `<div class="lane">${Array.from({ length: st.len }, (_, i) => `<i style="left:${at(i + 1)}%"></i>`).join('')}<i class="goal" style="left:${at(st.len + 1)}%"></i><span class="run" style="transform:translateX(-100%)" id="run${h}">${suit(h)}<span class="nag">🏇</span></span></div>`).join('')}</div>`;
}
const last = st => (st.last ? `<div class="say"><div class="line">${face(st.last.c, 'deal')}<p>${NAMES[st.last.c & 3]} moves forward${st.last.back.length ? `<br>${st.last.back.map(c => `${NAMES[c & 3]} steps back`).join('<br>')}` : ''}</p>${st.last.back.map(c => face(c, 'sm')).join('')}</div></div>` : '');
function outcome(x) {
  const st = x.st, b = st.bets[x.me], win = Object.entries(st.bets).filter(e => e[1].h === st.win), m = x.t.opts.give;
  return `<p class="big">${NAMES[st.win]} wins the race!</p>${b ? `<div class="say ${b.h === st.win ? 'good' : 'bad'}"><p class="big">${b.h === st.win ? `You give out ${x.sips(b.n * m)}!` : `You drink ${x.sips(b.n)}`}</p></div>` : ''}<ul class="moves hide3">${Object.entries(st.bets).map(([id, v]) => `<li><span>${x.who(id)} ${v.h === st.win ? `gives out ${x.sips(v.n * m)}` : `drinks ${x.sips(v.n)}`}</span></li>`).join('')}</ul>${win.length ? '' : '<p>Nobody bet on the winner.</p>'}`;
}
/** The cards behind one line of the record, and why. Lines of an older version may lack them. */
function why(x, [k, a, n, m, d]) {
  const pic = l => l.map(y => face(y, 'sm')).join('');
  if (k === 'win' && Array.isArray(n)) return { cards: m.length ? `${pic(n)}<i>−</i>${pic(m)}` : pic(n), why: ['First horse over the line.', `Steps forward: ${d}, steps back: ${m.length}.`] };
  if (k === 'gives' && m != null) return { why: `Bet ${m} on the winner, times ${d ?? 1}.` };
  if (k === 'drinks' && m != null) return { why: `The bet was on ${'♠♥♦♣'[m]}, which lost.` };
}
export default {
  title: 'Horse race', emblem: '🏇', unit: 'sips', begin: 'Open the bets', about: 'Bet your sips on an ace and cheer for your horse.',
  how: ['Everyone bets some sips on one of the four aces.', 'Each card drawn moves the horse of its suit one step.', 'When all four horses have passed a card beside the track, it is turned over and the horse of that suit steps back.', 'The first horse over the line wins. Who bet on it gives out sips, everybody else drinks what they bet.'],
  once: ['step'],
  head(x) { const st = x.st; return st.ph === 'bet' ? '<h1>Place your bets</h1>' : track(st); },
  body(x) {
    const st = x.st;
    if (st.ph === 'bet') {
      const b = mine(x);
      return `<div class="stable">${[0, 1, 2, 3].map(h => `<button type="button" data-do="horse" data-arg="${h}" aria-pressed="${b.h === h}" aria-label="${WORDS[h]}"><span class="nag">🏇</span>${suit(h)}</button>`).join('')}</div><div class="step"><button type="button" data-do="more" data-arg="-1" aria-label="One less">−</button><output>${b.n}</output><button type="button" data-do="more" data-arg="1" aria-label="One more">+</button></div><p class="note">${b.h == null ? 'Choose a horse and how many sips you bet.' : `You bet ${x.sips(b.n)} on ${NAMES[b.h]}. You can change it until the start.`}</p>`;
    }
    const b = st.bets[x.me];
    return st.ph === 'over' ? last(st).replace('class="say"', 'class="say hide3"') + outcome(x) : `${x.flat ? last(st) : ''}<p class="big">${b ? `Your horse: ${NAMES[b.h]}, ${x.sips(b.n)}` : 'You bet from the next race.'}</p>`;
  },
  bar(x) {
    const st = x.st; if (!x.boss) return '';
    if (st.ph === 'bet') { const n = Object.keys(bets(x.s)).length; return `<button type="button" class="btn" data-do="go" ${n ? '' : 'disabled'}>Start the race (${n} of ${x.C.seats(x.s).length} have bet)</button>`; }
    if (st.ph === 'over') return x.btn('next', 'Next race');
    return `<div class="two">${x.btn('step', 'Draw a card', auto ? 'soft' : '')}${x.btn('auto', auto ? 'Pause' : 'Run by itself', auto ? '' : 'soft')}</div>`;
  },
  hud(x) { const st = x.st, b = st.bets?.[x.me]; return [st.ph === 'bet' ? 'Place your bets' : st.ph === 'over' ? `${NAMES[st.win]} wins the race!` : b ? `${NAMES[b.h]}, ${x.sips(b.n)}` : 'Horse race', st.ph === 'race' ? `Card ${st.drawn.length}` : '']; },
  note(x, id) { const b = bets(x.s)[id]; return { text: b ? '' : x.st.ph === 'bet' ? 'has not bet yet' : '', html: b ? `<span>${suit(b.h)} × ${b.n}</span>` : '' }; },
  line: (x, [k, a, n]) => ({ go: () => `The race starts with ${a} ${a === 1 ? 'bet' : 'bets'}`, win: () => `${NAMES[a]} wins the race!`, gives: () => `${x.who(a)} gives out ${x.sips(n)}`, drinks: () => `${x.who(a)} drinks ${x.sips(n)}` })[k]?.(),
  why,
  hear(x, a, b) { if (!b) return; if (a?.ph === 'race' && b.ph === 'over') hold = Date.now() + 900; if (b.ph === 'race') x.sound(a?.ph === 'bet' ? 'shout' : 'card'); if (b.ph === 'over' && a?.ph === 'race') x.sound(b.bets[x.me] && b.bets[x.me].h !== b.win ? 'lose' : 'win'); },
  undone() { auto = false; },
  after(x) { const st = x.st; if (!st?.pos) { was = []; return; } for (let h = 0; h < 4; h++) { const e = document.getElementById('run' + h); if (e) { const to = nose(st, st.pos[h]); if (!e.style.left) e.style.left = `${was[h] ?? to}%`; was[h] = to; setTimeout(() => { e.style.left = `${to}%`; }, 20); } } },
  tick(x) { if (!auto) return; if (!x.boss || x.st.ph !== 'race') { auto = false; x.draw(); return; } if (Date.now() >= next && document.visibilityState === 'visible') { next = Date.now() + 1700; x.push(x.G.step(x.s)); } },
  act: {
    horse: (x, h) => send(x, { ...mine(x), h: +h }), more: (x, d) => { const b = mine(x); send(x, { ...b, n: Math.max(1, Math.min(TOP, b.n + +d)) }); },
    go(x) { auto = false; x.push(x.G.go(x.s)); }, step(x) { x.push(x.G.step(x.s)); next = Date.now() + 1700; }, next(x) { if (Date.now() >= hold) x.push(x.G.start(x.s)); }, auto(x) { auto = !auto; next = 0; x.draw(); },
  },
  three: { room: async () => ({ module: await import('../party/race3d.js'), paint }), state: x => ({ st: x.st, mine: (x.st.bets?.[x.me] || bet(x.s, x.me))?.h ?? null, len: x.st.len || x.t.opts.len, bets: bets(x.s) }) },
};
