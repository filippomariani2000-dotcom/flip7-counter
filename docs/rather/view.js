import { question, LIST } from './questions.js';
import { voted, vote } from './game.js';
let hold = '', full = 0; // a question reopened with Undo waits for the leader; full: since when everybody has chosen
const next = x => { if (!x.push(x.G.start(x.s, x.load('old') || []))) return x.toast('Not enough players'); };
const pct = (n, i) => Math.round(100 * n[i] / (n[0] + n[1]));
const side = (x, i) => { const st = x.st;
  return `<li style="--w:${pct(st.count, i)}%"><span><span translate="no">${x.esc(question(st.q)[i])}</span>${st.side ? `<small translate="no">${st.side[i].map(x.who).join(', ')}</small>` : ''}</span><b>${st.count[i]}</b></li>`; };
export default {
  title: 'Would you rather', emblem: '🤔', unit: 'points', begin: 'First question', about: 'Pick one of two, then argue about it.',
  how: ['Two choices appear on every phone. Tap the one you would rather have.', 'Nobody sees it before the result.', 'Then the phone picks somebody from the smaller side to say why.', 'There is no drinking and no score.'],
  once: ['show', 'next'],
  head: x => `<p class="where">Question ${x.st.n}</p><h1>Would you rather…</h1>`,
  body(x) {
    const st = x.st;
    if (st.ph === 'vote') {
      const mine = vote(x.s, x.me);
      return `<div class="duel">${question(st.q).map((t, i) => `<button type="button" data-do="vote" data-arg="${i}" aria-pressed="${mine === i}" translate="no">${x.esc(t)}</button>`).join('<p class="or">or</p>')}</div><p class="note">${mine == null ? 'Nobody sees your choice before the result.' : 'You can change it until the result.'}</p>`;
    }
    const why = st.why ? `<div class="say"><p class="big">${st.why === x.me ? 'Your turn: say why!' : `${x.who(st.why)} says why`}</p></div>` : '';
    return `${why}<ul class="votes sides">${side(x, 0)}${side(x, 1)}</ul>`;
  },
  bar(x) {
    if (!x.boss) return ''; if (x.st.ph === 'show') return x.btn('next', 'Next question');
    const n = voted(x.s).length;
    return `<button type="button" class="btn" data-do="show" ${n ? '' : 'disabled'}>Show the result (${n} of ${x.C.seats(x.s).length} have voted)</button>${x.btn('next', 'Another question', 'soft')}`;
  },
  // No score: the list of players is only there before the first question.
  board: x => (x.st ? '' : null),
  final: x => ({ won: 'Thanks for playing', table: '<p class="note">This game has no score.</p>', share: [] }),
  line(x, [k, q, a, b]) { return k !== 'q' ? '' : question(q).map((t, i) => `<span translate="no"><b>${x.esc(t)}</b> ${[a, b][i]}</span>`).join(' · '); },
  hear(x, a, b) { if (b?.ph === 'show' && a?.ph === 'vote') x.sound('win'); else if (b?.ph === 'vote' && a?.k !== b.k) x.sound('card'); },
  after(x) { // every phone remembers what it has seen, so the next party starts with new questions
    const q = x.st?.q, old = x.load('old') || [];
    if (x.st && old.at(-1) !== q) x.save('old', [...old.filter(i => i !== q), q].slice(-Math.floor(LIST.length * 0.7)));
  },
  tick(x) { // everybody has chosen: the result comes by itself, after a moment to change one's mind
    const st = x.st; if (!x.boss || st.ph !== 'vote' || hold === st.k || voted(x.s).length < x.C.seats(x.s).length) { full = 0; return; }
    full ||= Date.now(); if (Date.now() - full > 1500) x.push(x.G.show(x.s));
  },
  undone(x) { hold = x.st?.k || ''; },
  act: { vote: (x, i) => x.say(+i), show: x => x.push(x.G.show(x.s)), next, begin: next },
};
