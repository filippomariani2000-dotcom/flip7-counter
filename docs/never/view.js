import { statement, LIST } from './statements.js';
import { dare, isDry, setDry } from '../party/dares.js';
import { voted, vote } from './game.js';
let hold = '', full = 0; // a sentence reopened with Undo waits for the leader; full: since when everybody has answered
const next = x => { if (!x.push(x.G.start(x.s, x.load('old') || []))) return x.toast('Not enough players'); };
const did = x => vote(x.s, x.me)?.c === 1;
export default {
  title: 'Never have I ever', emblem: '🙋', unit: 'sips', begin: 'First sentence', about: 'If you have done it, you drink.',
  how: ['A sentence appears on every phone: never have I ever…', 'Tap "I have" or "I never have". Nobody sees it before the result.', 'Who has done it takes a sip. Water is fine.', 'No alcohol at all? Turn on the button under the question: you do a small dare instead.'],
  once: ['show', 'next'],
  head: x => `<p class="where">Never have I ever…</p><h1 class="q" translate="no">…${x.esc(statement(x.st.q))}</h1>`,
  body(x) {
    const st = x.st;
    if (st.ph === 'vote') {
      const mine = vote(x.s, x.me)?.c;
      return `<div class="duel">${['I never have', 'I have'].map((t, i) => `<button type="button" data-do="vote" data-arg="${i}" aria-pressed="${mine === i}">${t}</button>`).join('')}</div><p class="note">${mine == null ? 'Nobody sees your answer before the result.' : 'You can change it until the result.'}</p><button type="button" class="dry" data-do="dry" aria-pressed="${isDry()}">${isDry() ? '🥤 No alcohol: on' : '🥤 No alcohol: off'}</button>`;
    }
    const me = did(x) ? `<div class="say bad"><p class="big">${isDry() ? 'No alcohol: do a dare' : 'You drink 1 sip!'}</p>${isDry() ? `<p translate="no">${x.esc(dare(st.k + x.me))}</p>` : ''}</div>` : `<div class="say good"><p class="big">${st.count ? 'You are safe!' : 'Nobody has done it!'}</p></div>`;
    return `${me}<p class="tally">${st.count} of ${st.of} have done it</p>${st.yes ? `<ul class="who">${st.yes.map(id => `<li>${x.who(id)}</li>`).join('')}</ul>` : '<p class="note">Names are secret.</p>'}`;
  },
  bar(x) {
    if (!x.boss) return ''; if (x.st.ph === 'show') return x.btn('next', 'Next sentence');
    const n = voted(x.s).length;
    return `<button type="button" class="btn" data-do="show" ${n ? '' : 'disabled'}>Show the result (${n} of ${x.C.seats(x.s).length} have voted)</button>${x.btn('next', 'Another sentence', 'soft')}`;
  },
  note(x, id) {
    const st = x.st; if (st.ph === 'vote') return { text: vote(x.s, id) ? 'has voted' : 'is thinking' };
    return st.yes?.includes(id) ? { text: st.dry?.includes(id) ? 'does a dare' : 'drinks 1' } : { text: '' };
  },
  line(x, [k, q, yes, of, ids]) { return k !== 'q' ? '' : `<span translate="no">…${x.esc(statement(q))}</span><br><span>${yes} of ${of} have done it</span>${ids?.length ? `<br><span translate="no">${ids.map(x.who).join(', ')}</span>` : ''}`; },
  hear(x, a, b) { if (b?.ph === 'show' && a?.ph === 'vote') x.sound(did(x) ? 'lose' : 'win'); else if (b?.ph === 'vote' && a?.k !== b.k) x.sound('card'); },
  after(x) { // every phone remembers what it has seen, so the next party starts with new sentences
    const q = x.st?.q, old = x.load('old') || [];
    if (x.st && old.at(-1) !== q) x.save('old', [...old.filter(i => i !== q), q].slice(-Math.floor(LIST.length * 0.7)));
  },
  tick(x) { // everybody has answered: the result comes by itself, after a moment to change one's mind
    const st = x.st; if (!x.boss || st.ph !== 'vote' || hold === st.k || voted(x.s).length < x.C.seats(x.s).length) { full = 0; return; }
    full ||= Date.now(); if (Date.now() - full > 1500) x.push(x.G.show(x.s));
  },
  undone(x) { hold = x.st?.k || ''; },
  act: {
    vote: (x, i) => x.say({ c: +i, dry: isDry() ? 1 : 0 }), show: x => x.push(x.G.show(x.s)), next, begin: next,
    dry(x) { setDry(!isDry()); const v = vote(x.s, x.me); if (v) x.say({ c: v.c, dry: isDry() ? 1 : 0 }); else x.draw(); },
  },
};
