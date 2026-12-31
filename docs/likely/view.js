import { prompt } from '../party/prompts.js';
import { votes, vote } from './game.js';
export default {
  title: 'Most likely to', emblem: '👉', unit: 'sips', begin: 'First question', about: 'Everyone votes, the chosen one drinks.',
  how: ['A question appears on every phone: who is most likely to do it?', 'Everyone votes for one player. You may vote for yourself, and change your mind until the result is shown.', 'Whoever gets the most votes drinks.'],
  once: ['show', 'begin'],
  head: x => `<p class="where">Who is most likely to…</p><h1 class="q">${x.esc(prompt(x.st.q))}?</h1>`,
  body(x) {
    const st = x.st;
    if (st.ph === 'vote') return x.names('vote', x.C.seats(x.s).map(p => p.id), { on: vote(x.s, x.me) });
    const max = st.list[0][1], from = id => Object.entries(st.by || {}).filter(e => e[1] === id).map(e => x.who(e[0])).join(', ');
    return `<div class="say ${st.top.includes(x.me) ? 'bad' : ''}"><p class="big">${st.top.map(id => (id === x.me ? `You drink ${x.sips(st.sips)}!` : `${x.who(id)} drinks ${x.sips(st.sips)}`)).join('<br>')}</p></div><ul class="votes">${st.list.map(([id, n]) => `<li style="--w:${100 * n / max}%"><span>${x.who(id)}${st.by ? `<small>${from(id)}</small>` : ''}</span><b>${n}</b></li>`).join('')}</ul>`;
  },
  bar(x) {
    const st = x.st; if (!x.boss) return '';
    if (st.ph === 'show') return x.btn('begin', 'Next question');
    const n = Object.keys(votes(x.s)).length;
    return `<button type="button" class="btn" data-do="show" ${n ? '' : 'disabled'}>Show the result (${n} of ${x.C.seats(x.s).length} have voted)</button>${x.btn('begin', 'Another question', 'soft')}`;
  },
  note: (x, id) => ({ text: x.st.ph !== 'vote' ? '' : vote(x.s, id) ? 'has voted' : 'is thinking' }),
  line: (x, [k, id, q, n]) => (k === 'chosen' ? `<b>${x.who(id)}</b>: <span>${x.esc(prompt(q))}</span> (${n})` : ''),
  hear(x, a, b) { if (b?.ph === 'show' && a?.ph === 'vote') x.sound(b.top.includes(x.me) ? 'lose' : 'win'); else if (b?.ph === 'vote') x.sound('card'); },
  act: { vote: (x, id) => x.say(id), show: x => x.push(x.G.show(x.s)) },
};
