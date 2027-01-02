import { pair, PAIRS } from './pairs.js';
import { dare, isDry, setDry } from '../party/dares.js';
import { voted, vote, drinks } from './game.js';
let key = '', from = 0, hold = ''; // when this phone first saw the question; a question reopened with Undo waits for the leader
const left = x => { const { k, secs } = x.st; if (key !== k) { key = k; from = Date.now(); } return secs ? Math.max(0, Math.ceil(secs - (Date.now() - from) / 1000)) : 0; };
const clock = x => { const e = x.$('#left'); if (!e || x.st?.ph !== 'vote') return; const n = x.st.secs && hold !== x.st.k ? String(left(x)) : ''; if (e.textContent !== n) e.textContent = n; };
const names = (x, ids) => ids.map(x.who).join(', ');
const side = (x, i) => { const st = x.st, l = st.side[i], all = st.side[0].length + st.side[1].length, p = Math.round(100 * l.length / all);
  return `<li class="${st.lose === 2 || st.lose === i ? 'lose' : ''}" style="--w:${p}%"><span><span translate="no">${x.esc(pair(st.q)[i])}</span><small translate="no">${names(x, l)}</small></span><b>${l.length}</b></li>`; };
function verdict(x) {
  const st = x.st, me = st.side.findIndex(l => l.includes(x.me)), alone = me >= 0 && st.side[me].length === 1;
  if (me < 0) return '<div class="say"><p class="big">You did not choose this time</p></div>';
  if (!drinks(st, x.me)) return `<div class="say good"><p class="big">${st.lose < 0 ? 'Everybody agrees, nobody drinks!' : 'You are safe!'}</p></div>`;
  const why = st.lose === 2 ? '<p>It is a tie: everybody drinks.</p>' : alone ? '<p>You are the only one!</p>' : '';
  return `<div class="say bad"><p class="big">${st.dry.includes(x.me) ? `No alcohol: do a dare` : `You drink ${x.sips(st.sips)}!`}</p>${st.dry.includes(x.me) ? `<p translate="no">${x.esc(dare(st.k + x.me))}</p>` : ''}${why}</div>`;
}
const next = x => { if (!x.push(x.G.start(x.s, x.load('old') || []))) return x.toast('Not enough players'); };
export default {
  title: 'Majority wins', emblem: '⚖️', unit: 'points', begin: 'First question', about: 'Two choices, and the smaller side drinks.',
  how: ['Two choices appear on every phone. Tap the one you like best before the time runs out.', 'The smaller side drinks. The fewer you are, the more you drink.', 'If you are not on the side that drinks, you get a point.', 'No alcohol? Tap the button under the question: you do a small dare instead.'],
  once: ['show', 'next'],
  head: x => `<p class="where">Question ${x.st.n}</p>${x.st.ph === 'vote' ? '<h1>Which one do you choose?</h1><p class="count3" id="left" translate="no"></p>' : `<h1>${x.st.lose < 0 ? 'Nobody drinks' : x.st.lose === 2 ? 'A tie!' : 'The votes are in'}</h1>`}`,
  body(x) {
    const st = x.st;
    if (st.ph === 'show') return `${verdict(x)}<ul class="votes sides">${side(x, 0)}${side(x, 1)}</ul>`;
    const mine = vote(x.s, x.me)?.c;
    return `<div class="duel">${pair(st.q).map((t, i) => `<button type="button" data-do="vote" data-arg="${i}" aria-pressed="${mine === i}" translate="no">${x.esc(t)}</button>`).join('')}</div><p class="note">${mine == null ? 'Nobody sees your choice until the result.' : 'You can change it until the result.'}</p><button type="button" class="dry" data-do="dry" aria-pressed="${isDry()}">${isDry() ? '🥤 No alcohol: on' : '🥤 No alcohol: off'}</button>`;
  },
  bar(x) {
    if (!x.boss) return ''; if (x.st.ph === 'show') return x.btn('next', 'Next question');
    const n = voted(x.s).length;
    return `<button type="button" class="btn" data-do="show" ${n > 1 ? '' : 'disabled'}>Show the result (${n} of ${x.C.seats(x.s).length} have voted)</button>${x.btn('next', 'Another question', 'soft')}`;
  },
  note(x, id) {
    const st = x.st; if (st.ph === 'vote') return { text: vote(x.s, id) ? 'has voted' : 'is thinking' };
    return drinks(st, id) ? { text: st.dry.includes(id) ? 'does a dare' : `drinks ${st.sips}` } : { text: '', html: st.side.some(l => l.includes(id)) ? '<b>+1</b>' : '' };
  },
  line(x, [k, q, a, b, lose, sips]) {
    if (k !== 'q') return ''; const p = pair(q), row = i => `<span translate="no"><b>${x.esc(p[i])}</b> ${[a, b][i]}</span>`;
    return `${row(0)} · ${row(1)}<br><span>${lose < 0 ? 'Everybody agreed, nobody drank' : lose > 1 ? 'A tie: everybody drank 1 sip' : `The side with ${[a, b][lose]} drank ${x.sips(sips)}`}</span>`;
  },
  hear(x, a, b) { if (b?.ph === 'show' && a?.ph === 'vote') x.sound(drinks(b, x.me) ? 'lose' : 'win'); else if (b?.ph === 'vote' && a?.k !== b.k) x.sound('card'); },
  after(x) { // every phone remembers what it has seen, so the next party starts with new questions
    clock(x); const q = x.st?.q, old = x.load('old') || [];
    if (x.st && old.at(-1) !== q) x.save('old', [...old.filter(i => i !== q), q].slice(-Math.floor(PAIRS.length * 0.7)));
  },
  tick(x) {
    clock(x); left(x); const st = x.st; if (!x.boss || st.ph !== 'vote' || hold === st.k) return;
    const n = voted(x.s).length, all = n === x.C.seats(x.s).length;
    if (all ? Date.now() - from > 1500 && key === st.k : st.secs && !left(x) && Date.now() - from > st.secs * 1000 + 1000) x.push(x.G.show(x.s)); // the second leaves room for the last votes
  },
  undone(x) { hold = x.st?.k || ''; },
  act: {
    vote: (x, i) => x.say({ c: +i, dry: isDry() ? 1 : 0 }), show: x => x.push(x.G.show(x.s)), next, begin: next,
    dry(x) { setDry(!isDry()); const v = vote(x.s, x.me); if (v) x.say({ c: v.c, dry: isDry() ? 1 : 0 }); else x.draw(); },
  },
};
