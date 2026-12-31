import { word, CATS, WORDS } from '../party/words.js';
import { secretCard, paint, SIGNS } from '../party/cards.js';
import { secret, plays, crew, vote, votes, fled, opener } from './game.js';
let open = false, seen = '';
const over = st => st.ph === 'over';
function card(x) {
  const st = x.st, z = secret(x.s), bad = z.imp.includes(x.me);
  return secretCard(open, bad ? `<span class="icon">🕵️</span><b>You are the impostor</b>${st.hint >= 0 ? `<span>${CATS[st.hint]}</span>` : ''}` : `<b>${x.esc(word(z.w))}</b><span>${CATS[WORDS[z.w]?.cat] || ''}</span>`, 'Tap to see your word');
}
const list = (x, ids) => ids.map(x.whoText).map(x.esc).join(', ');
export default {
  title: 'Impostor', emblem: '🕵️', unit: 'points', begin: 'Deal the words', about: 'Everyone knows the secret word, except the impostor.',
  how: ['Everyone gets the same secret word, except the impostor. Tap the card to see yours.', 'In turn, each player says one word about it out loud. Not too clear, or the impostor will understand.', 'Then everyone votes for who they think is the impostor. A tie saves the impostor.', 'A caught impostor can still win by guessing the word.', 'Points: impostor not caught 3, caught but guesses the word 2. Otherwise the others get 1, and 1 more if they voted right.'],
  once: ['closevote', 'tovote'],
  head(x) {
    const st = x.st, z = secret(x.s); if (seen !== st.x) { seen = st.x; open = false; }
    if (over(st)) return `<p class="where">${st.win === 'imp' ? (st.out ? `${x.who(st.out)} was innocent` : 'The vote was a tie') : st.win === 'guess' ? 'Caught, but guessed the word' : 'Caught!'}</p><h1>${st.win === 'crew' ? 'The impostor loses' : 'The impostor wins'}</h1><p class="where">The word was</p><p class="theword">${x.esc(word(st.w))}</p>`;
    if (st.ph === 'last') return `<h1>${z.imp.includes(x.me) ? 'You have been caught' : `${x.who(st.out)} is the impostor`}</h1><p class="where">Last chance: guess the word out loud</p>`;
    if (fled(x.s)) return '<h1>The impostor has left</h1>';
    return st.ph === 'vote' ? '<h1>Who is the impostor?</h1>' : `<p class="where">${st.round > 1 ? `Round ${st.round} of clues` : 'One clue each, in turn'}</p><h1>${opener(x.s) === x.me ? 'You start' : `${x.who(opener(x.s))} starts`}</h1>`;
  },
  body(x) {
    const st = x.st, on = plays(x.s, x.me);
    if (over(st)) return `<p class="big">${st.imp.length > 1 ? `The impostors were ${list(x, st.imp)}` : `The impostor was ${x.who(st.imp[0])}`}</p>${votesList(x)}`;
    if (!on) return '<p>You join from the next round.</p>';
    if (fled(x.s)) return card(x);
    const pick = vote(x.s, x.me);
    return `${st.ph === 'last' ? votesList(x) : card(x)}${st.ph === 'talk' && st.n > 1 ? `<p>There are ${st.n} impostors.</p>` : ''}${st.ph === 'vote' ? x.names('vote', crew(x.s).filter(id => id !== x.me), { on: pick }) + `<p class="note">You can change your vote until it closes.</p>` : ''}`;
  },
  bar(x) {
    const st = x.st, secret3 = !x.flat && plays(x.s, x.me) && ['talk', 'vote'].includes(st.ph) ? (open ? `<p>${secret(x.s).imp.includes(x.me) ? 'You are the impostor' : x.esc(word(secret(x.s).w))}</p>` : '<p>Tap the table to turn your card</p>') : ''; if (!x.boss) return secret3;
    if (fled(x.s)) return secret3 + x.btn('begin', 'Next word');
    if (st.ph === 'talk') return `${secret3}${x.btn('tovote', 'Vote')}<div class="two">${x.btn('clues', 'More clues', 'soft')}${x.btn('asknew', 'Change the word', 'soft')}</div>`;
    if (st.ph === 'vote') { const n = Object.keys(votes(x.s)).length; return `${secret3}<button type="button" class="btn" data-do="closevote" ${n ? '' : 'disabled'}>Close the vote (${n} of ${crew(x.s).length} have voted)</button>`; }
    if (st.ph === 'last') return `<p>Did they guess the word?</p><div class="two">${x.btn('last', 'Yes', '', 1)}${x.btn('last', 'No', 'dark', 0)}</div>`;
    return x.btn('begin', 'Next word');
  },
  hud(x) { const st = x.st; if (fled(x.s)) return ['The impostor has left', '']; return [over(st) ? x.esc(word(st.w)) : st.ph === 'vote' ? 'Who is the impostor?' : st.ph === 'last' ? x.who(st.out) : x.who(opener(x.s)), over(st) ? (st.win === 'crew' ? 'The impostor loses' : 'The impostor wins') : st.ph === 'last' ? 'Last chance' : st.ph === 'talk' ? 'starts with a clue' : '']; },
  note(x, id) { const st = x.st; return { text: !plays(x.s, id) ? 'waiting for the next round' : over(st) && st.imp.includes(id) ? 'impostor' : st.ph === 'vote' ? (vote(x.s, id) ? 'has voted' : 'is thinking') : '', turn: st.ph === 'talk' && opener(x.s) === id, html: over(st) && st.pts[id] ? `<b>+${st.pts[id]}</b>` : '' }; },
  line: (x, [k, id, w, n]) => { const names = n > 1 ? `${x.who(id)} +${n - 1}` : x.who(id); return `<b>${x.esc(word(w))}</b> · <span>${{ crew: `${names} was caught`, guess: `${names} was caught but guessed the word`, imp: `${names} got away with it` }[k]}</span>`; },
  hear(x, a, b) { if (!b) return; if (!a || a.x !== b.x) x.sound('deal'); else if (b.ph === 'last' && a.ph === 'vote') x.sound('shout'); else if (over(b) && !over(a)) x.sound(b.pts[x.me] ? 'win' : 'lose'); else if (a.ph !== b.ph) x.sound('turn'); },
  act: {
    peek(x) { open = !open; x.draw(); }, tovote: x => x.push(x.G.openVote(x.s)), clues(x) { if (x.push(x.G.moreClues(x.s))) x.toast('Another round of clues'); },
    vote(x, id) { if (id !== x.me) x.say(id); }, closevote: x => x.push(x.G.close(x.s)), last: (x, v) => x.push(x.G.lastGuess(x.s, +v)),
    asknew: x => x.confirm('Change the word?', 'Everyone gets a new word and the impostor is drawn again.', 'begin', 'Change the word'),
  },
  three: {
    people: true, tap(x) { if (plays(x.s, x.me) && !over(x.st)) { open = !open; x.draw(); } },
    room: () => ({ game: 'impostor', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, z = secret(x.s), tell = id => (z.imp.includes(id) ? `🕵️|${id === x.me && !over(st) ? 'You are the impostor' : 'Impostor'}|#1b1b1f` : `|${word(z.w)}|#a81e2b`);
      return { me: x.me, hand: st.x.slice(0, 40), live: true, show: true, pot: 0, board: [], won: over(st) ? { key: st.x.slice(0, 20) + st.win, by: st.pts, plain: 1 } : null,
        seats: x.C.seats(x.s).map(p => { const on = plays(x.s, p.id), n = st.list?.find(e => e[0] === p.id)?.[1]; return { id: p.id, ko: over(st) && st.win === 'crew' && st.imp.includes(p.id) ? 'OUT' : '', html: x.esc(p.name), look: p.look, chips: 0, label: x.points(x.t.score[p.id] || 0), bet: 0, away: !on, turn: st.ph === 'talk' ? opener(x.s) === p.id : st.out === p.id, cool: over(st) && st.win !== 'crew' && st.imp.includes(p.id), sweat: st.ph === 'last' && st.out === p.id,
          state: ['last', 'over'].includes(st.ph) ? (n ? `${n} ${n === 1 ? 'vote' : 'votes'}` : '') : st.ph === 'vote' && vote(x.s, p.id) ? '<span class="up">has voted</span>' : '', cards: !on ? null : over(st) || (p.id === x.me && open) ? [tell(p.id)] : [null] }; }) };
    },
  },
};
function votesList(x) { const st = x.st; return st.list?.length ? `<ul class="votes hide3">${st.list.map(([id, n]) => `<li style="--w:${100 * n / st.list[0][1]}%"><span>${x.who(id)}<small>${Object.entries(st.by).filter(e => e[1] === id).map(e => x.who(e[0])).join(', ')}</small></span><b>${n}</b></li>`).join('')}</ul>` : ''; }
