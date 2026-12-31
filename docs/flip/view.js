// The screens of virtual Flip 7, inside the shell of the party games.
import { html as card, nameOf, paint, SIGNS } from './cards.js';
import * as G from './game.js';
const VERSIONS = ['Original', 'With a Vengeance', 'Brutal Mode'];
const plain = n => String(n).replace('-', '−'), signed = n => (n < 0 ? '−' + -n : '+' + n);
let first = null, key = ''; // the first card of a swap
const stateOf = (st, id) => (st.flip === id ? 'Flip 7!' : { stay: 'stays', ice: 'frozen', bust: 'bust', out: 'out' }[st.is[id]] || '');
const cards = (st, id, cls = '') => st.hands[id].map((c, i, all) => card(c, `${cls} ${st.last?.id === id && st.last.c === c && i === all.length - 1 ? 'deal' : ''}`, st.v)).join('');
const HINT = {
  FZ: 'Who is frozen? They keep their points and are out of the round.', F3: 'Who has to turn three cards?', F4: 'Who has to turn four cards?', J1: 'Who takes one more card and then has to stay?', SC: 'You already have a second chance. Who gets this one?',
  ST: 'Who has to steal a card?', DI: 'Which card is discarded?', SW: 'Which two cards change places?',
};
/** What has to be done now, in a few words. */
function ask(w, st) {
  if (w.k === 'bonus') return 'Flip 7! Take 15 points, or take 15 away from somebody.';
  if (w.k === 'take') return 'Which card do you steal?';
  if (w.k === 'flip') return w.c === 'J1' ? 'One more card, then you stay' : `Turn ${w.n} more ${w.n === 1 ? 'card' : 'cards'}`;
  if (w.k === 'use') return HINT[w.c] || `Who gets the ${nameOf(w.c)} card?`;
  return G.canStay(st, w.id) || !st.hands[w.id].length ? 'Your turn' : 'With The Zero you have to go on';
}
const waitText = (x, w) => (w.k === 'turn' ? `${x.who(w.id)}'s turn` : w.k === 'flip' ? `${x.who(w.id)} turns ${w.n} more ${w.n === 1 ? 'card' : 'cards'}` : `${x.who(w.id)} is choosing: ${w.k === 'bonus' ? 'Flip 7' : nameOf(w.c)}`);
/** The buttons for whoever has to act; `lead` when the leader plays for them. */
function controls(x, w, lead) {
  const st = x.st; if (key !== w.key) { key = w.key; first = null; }
  const you = id => (id === w.id ? (lead ? 'themselves' : 'yourself') : '');
  const top = `<p>${lead ? x.esc(x.whoText(w.id)) + ': ' : ''}${w.k === 'use' ? `<b class="nm">${nameOf(w.c)}</b> ` : ''}${ask(w, st)}</p>`;
  if (w.k === 'turn') { const can = G.canStay(st, w.id), n = plain(G.points(st, w.id)); return `${top}<div class="two">${x.btn('hit', 'Card')}${can ? x.btn('stay', `Stay, keep ${n}`, 'sun') : '<span></span>'}</div>`; }
  if (w.k === 'flip') return top + x.btn('flip', 'Turn a card');
  if (w.k === 'bonus') return `${top}${x.btn('use', `${lead ? 'They take' : 'I take'} 15 points`, 'sun', w.id)}${x.names('use', G.options(st, w).filter(id => id !== w.id), { note: () => '−15' })}`;
  const list = G.options(st, w);
  if (w.k === 'take' || w.c === 'DI' || w.c === 'SW') { // cards on the table, player by player
    const by = {}; for (const p of w.c === 'SW' ? G.loose(st) : list) { const [id, c] = p.split('.'); (by[id] ||= []).push(c); }
    return `${top}<div class="picks">${Object.entries(by).map(([id, cs]) => `<div><span>${x.who(id)}</span>${cs.map(c => `<button type="button" data-do="${w.c === 'SW' ? 'swap' : 'use'}" data-arg="${id}.${c}" aria-pressed="${first === `${id}.${c}`}" ${first && first !== `${id}.${c}` && first.startsWith(id) ? 'disabled' : ''}>${card(c, 'mid', st.v)}</button>`).join('')}</div>`).join('')}</div>`;
  }
  return top + x.names('use', list, { note: id => [you(id), st.is[id] === 'bust' ? 'bust' : plain(G.points(st, id)), ['stay', 'ice'].includes(st.is[id]) ? 'stays' : ''].filter(Boolean).join(' · ') });
}
/** What the last move did. */
function news(x) {
  const st = x.st, e = st.ev, has = k => e.find(v => v[0] === k), me = id => id === x.me, l = k => sentence(x, k);
  const bust = has('bust'), f7 = has('flip7'), saved = has('saved'), wipe = has('wipe'), used = e.findLast(v => ['use', 'take', 'void', 'bonus'].includes(v[0]));
  const main = f7 || bust || saved || wipe || used || e.findLast(v => v[0] === 'card' && !/^\d+$/.test(v[2])); if (!main) return '';
  const c = main[0] === 'use' || main[0] === 'void' ? main[2] : main[0] === 'take' ? main[3].split('.')[1] : main[0] === 'wipe' ? 'U7' : ['bust', 'saved', 'card'].includes(main[0]) ? main[2] : null;
  const text = (main === bust ? e.filter(v => v[0] === 'bust').map(l) : [l(main)]).concat(used && main !== used ? [l(used)] : []);
  return `<div class="say ${main === f7 ? 'good' : main === bust ? 'bad' : ''}"><div class="line">${c ? card(c, 'mid deal', st.v) : ''}<p>${text.join('<br>')}</p></div></div>`;
}
const place = (x, p) => { const [id, c] = p.split('.'); return `${nameOf(c, x.t.opts.v)} (${x.who(id)})`; };
function sentence(x, [k, id, c, to]) {
  const w = () => x.who(id), n = () => nameOf(c, x.t.opts.v);
  return ({
    start: () => `Round ${id}, ${x.who(c)} deals`, shuffle: () => 'The pack was shuffled again', card: () => `${w()} gets ${n()}`, stay: () => `${w()} stays`,
    bust: () => `${w()} is bust with another ${G.value(c)}`, saved: () => `The second chance saves ${w()} from another ${n()}`, wipe: () => `Unlucky 7: ${w()} loses all other cards`, flip7: () => `${w()} has Flip 7!`, void: () => `Nobody can use ${nameOf(c)}`,
    bonus: () => (to === id ? `${w()} takes 15 points` : `${w()} takes 15 points away from ${x.who(to)}`), take: () => `${w()} steals ${place(x, to)}`,
    use: () => (c === 'SW' ? `${w()} swaps ${to.split(' ').map(p => place(x, p)).join(' and ')}` : c === 'DI' ? `${w()} discards ${place(x, to)}` : `${w()} plays ${nameOf(c)} on ${x.who(to)}`),
  })[k]?.();
}
/** The sum behind a round's points, step by step, in the order of score() in ../game.js. */
export function reckon(h, is, v, gave, lost) {
  const parts = [], bust = is === 'bust', nums = bust ? [] : G.numbers(h).map(G.value); let n = 0;
  const step = (to, t) => { n = to; parts.push(`${t} = ${n}`); };
  if (is === 'out') return { parts, total: 0 };
  if (bust && v !== 2) parts.push('Bust: no points');
  else if (v && !bust && h.includes('0') && nums.length < 7) parts.push('The Zero: no points');
  else {
    if (bust) parts.push('Bust: the numbers count 0');
    else if (nums.length > 1) step(nums.reduce((a, b) => a + b), nums.join(' + ')); else if (nums.length) parts.push(String((n = nums[0])));
    if (h.includes('X2')) step(n * 2, '×2');
    if (h.includes('H2')) step(Math.floor(n / 2), '÷2');
    for (const c of h) if (/^[PM]\d/.test(c)) step(n + (c[0] === 'P' ? 1 : -1) * G.value(c), (c[0] === 'P' ? '+' : '−') + G.value(c));
    if (v !== 2 && n < 0) parts.push(`Never below zero: ${(n = 0)}`);
    if (nums.length >= 7) { if (gave) parts.push('Flip 7: the 15 points are taken from somebody else'); else step(n + 15, '+15 Flip 7'); }
  }
  if (lost) step(n - 15, '−15 Flip 7');
  return { parts: parts.map(plain), total: n };
}
function endLine(x, [, round, all, v, flip, hit]) {
  return `<b>Round ${round}</b>${Object.entries(all).map(([id, t]) => {
    const [n, is, ...h] = t.split(' '), held = h.filter(Boolean), sum = v == null ? [] : reckon(held, is, v, flip === id && hit, hit === id).parts;
    return `<span class="rl"><span>${x.who(id)}</span> <b>${signed(+n)}</b> ${held.map(c => card(c, 'sm')).join('')}</span>${sum.length > 1 || /\D/.test(sum[0] || '') ? `<small class="why">${sum.join(' · ')}</small>` : ''}`;
  }).join('')}`;
}
/** What a card does to whoever has it. */
function effect(c, v) {
  if (c[0] === 'P') return `Adds ${G.value(c)} points to this round.`;
  if (c[0] === 'M') return `Takes ${G.value(c)} points off this round.`;
  return { X2: 'Doubles the number cards.', H2: 'Halves the number cards.', SC: 'Saves once from a repeated number.', L13: 'With the Lucky 13 a second 13 is allowed.', 0: v ? 'With The Zero there are no points without a Flip 7.' : '' }[c];
}
const ACT = { F3: 'Three cards have to be turned, one after the other.', F4: 'Four cards have to be turned, one after the other.', J1: 'One more card, and then no more.', ST: 'A card has to be taken from another player.', DI: 'The discarded card does not count any more.', SW: 'The two cards change owner.' };
/** The cards behind one line of the record, and why. Lines of an older version may lack them. */
function why(x, [k, id, c, to, more]) {
  const v = x.st?.v ?? x.t.opts.v, pic = l => l.map(y => card(y, 'sm', v)).join(''), list = s => String(s || '').split(' ').filter(Boolean), join = (a, b, i = '+') => (a && b ? `${a}<i>${i}</i>${b}` : a || b);
  if (k === 'card') return { cards: /^[1-9]\d*$/.test(c) ? '' : pic([c]), why: /^(0|L13|SC)$/.test(c) || (!v && /^(P\d+|X2)$/.test(c)) ? effect(c, v) : '' };
  if (k === 'bust') { const h = list(to), i = h.lastIndexOf(c); if (i >= 0) h.splice(i, 1); return { cards: join(pic(h), pic([c])), why: [`There was already a ${G.value(c)}.`, 'No points for the number cards this round.'] }; }
  if (k === 'saved') return { cards: join(pic([c]), pic(['SC'])), why: [`There was already a ${G.value(c)}.`, `The second chance and the new ${G.value(c)} are discarded.`] };
  if (k === 'wipe') return { cards: join(pic(['U7']), pic(list(to)), '→'), why: 'Unlucky 7 throws away all the other cards.' };
  if (k === 'flip7') return { cards: pic(list(to)), why: ['Seven different numbers end the round at once.', v === 2 ? '15 points to take, or to take away from somebody.' : 'They are worth 15 points more.'] };
  if (k === 'stay') return { cards: pic(list(to)), why: c === '' || c == null ? '' : `Points kept: ${plain(c)}.` };
  if (k === 'void') return { cards: pic([c]), why: 'Nobody can take it, so it is discarded.' };
  if (k === 'bonus') return { why: to === id ? 'The reward for the Flip 7.' : 'Instead of taking the 15 points of the Flip 7.' };
  if (k === 'take') return { cards: pic([to.split('.')[1]]), why: 'The card moves to the one who stole it.' };
  if (k !== 'use') return;
  const picked = String(to).split(' ').filter(p => p.includes('.')).map(p => pic([p.split('.')[1]]));
  return { cards: join(pic([c]), picked.join('<i>⇄</i>'), '→'), why: c === 'FZ' ? (more == null ? 'Frozen: out of the round.' : `Frozen: out of the round, points kept: ${plain(more)}.`) : ACT[c] || effect(c, v) };
}
function sheetTable(x) { // the points of every round
  const st = x.st, ids = Object.keys(st.hist).sort((a, b) => (x.t.score[b] || 0) - (x.t.score[a] || 0)), n = Math.max(0, ...ids.map(id => st.hist[id].length));
  return !n ? '<p class="note">Nothing has happened yet.</p>' : `<div class="rounds"><table><thead><tr><th>Player</th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>Total</th></tr></thead><tbody>${ids.map(id => `<tr><td>${x.who(id)}</td>${Array.from({ length: n }, (_, i) => `<td>${st.hist[id][i] == null ? '' : plain(st.hist[id][i])}</td>`).join('')}<td><b>${plain(x.t.score[id] || 0)}</b></td></tr>`).join('')}</tbody></table></div>`;
}
const pips = (st, id) => { const n = G.numbers(st.hands[id]).length; return `<span class="pips ${n === 6 ? 'near' : ''}" role="img" aria-label="${n} of 7 cards">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; };
const prompt = x => { const w = G.waiting(x.st); return !w ? (x.st.win ? `${x.who(x.st.win)} wins the game!` : `Round ${x.st.n} is over`) : w.id === x.me ? (w.k === 'turn' ? 'Your turn' : 'You choose') : waitText(x, w); };
export default {
  title: 'Flip 7, virtual cards', emblem: '7', unit: 'points', begin: 'Deal', about: 'The phones deal the cards: the original Flip 7 or With a Vengeance.',
  how: ['On your turn take a card or stay. A number you already have makes you bust: no points for this round.', 'There is one 1, two 2s, three 3s and so on: high numbers are worth more, but come twice more easily.', 'Seven different number cards are a Flip 7: the round ends at once and you get 15 points more.', 'Whoever draws an action card chooses who gets it.', 'Original: Freeze makes a player stop with their points, Flip Three makes them turn three cards, Second Chance saves you once from going bust. ×2 doubles the number cards, then + cards are added.',
    'Vengeance: minus cards and ÷2 go to any player who is not bust. Just One More: a last card, then you stay. Flip Four: turn four cards. Swap, Steal and Discard move cards on the table, also of players who stay.', 'Vengeance: with The Zero you have no points and cannot stay, unless you Flip 7. Unlucky 7 throws away your other cards. With Lucky 13 you may have two 13s.', 'Brutal Mode: points can go below zero, busted players can get minus cards too, and a Flip 7 can take 15 points away from somebody.', 'The first round that ends with somebody at 200 points ends the game: the most points win. A tie plays on.'],
  files: ['cards.js', 'style.css', '../game.js'],
  once: ['hit', 'flip', 'stay', 'use', 'finish'],
  head(x) {
    const st = x.st, own = st.hands[x.me], n = own && G.points(st, x.me);
    return `<p class="where">Round ${st.n} · ${VERSIONS[st.v]}</p><h1>${prompt(x)}</h1>${own ? `<div class="hand ${st.is[x.me] === 'bust' ? 'gone' : ''}">${cards(st, x.me, own.length > 4 ? 'big less' : 'big') || card(null, 'big gap')}</div><p class="mine"><strong>${plain(n)}</strong> ${pips(st, x.me)} <span>${stateOf(st, x.me)}</span></p>` : '<p class="where">You play from the next round.</p>'}`;
  },
  body(x) {
    const st = x.st;
    return `${news(x)}${st.ph === 'over' ? `<div class="hide3">${sheetTable(x)}</div>` : ''}`;
  },
  bar(x) {
    const st = x.st, w = G.waiting(st);
    if (!w) return st.win ? (x.boss ? x.btn('finish', 'Final score') : '') : x.boss ? x.btn('begin', `Deal round ${st.n + 1}`) : `<p>${x.who(x.C.leader(x.s))} deals the next round.</p>`;
    if (w.id === x.me) return controls(x, w);
    return `${x.flat ? '' : `<p>${waitText(x, w)}</p>`}${x.boss ? x.btn('actfor', `Play for ${x.who(w.id)}`, 'soft') : ''}`;
  },
  hud(x) { const st = x.st, own = st.hands[x.me]; return [prompt(x), own ? `${plain(G.points(st, x.me))} now · total ${plain(x.t.score[x.me] || 0)}` : 'You play from the next round.']; },
  note(x, id) {
    const st = x.st, h = st.hands[id], w = G.waiting(st); if (!h) return { text: 'waiting for the next round' };
    return { turn: w?.id === id, out: st.is[id] === 'bust' && !w, text: [`${signed(G.points(st, id))} this round`, stateOf(st, id), id === st.dealer && 'deals'].filter(Boolean).join(' · '), html: `<span class="show ${st.is[id] === 'bust' ? 'gone' : ''}">${cards(st, id, 'sm')}</span>` };
  },
  line: (x, e) => (e[0] === 'end' ? endLine(x, e) : sentence(x, e)), why,
  hear(x, a, b) {
    if (!b) return; const ev = b.ev, w = G.waiting(b), was = G.waiting(a), new_ = !a || a.n !== b.n;
    if (new_) x.sound('deal'); else if (ev.some(e => ['card', 'take', 'use'].includes(e[0]))) x.sound('card');
    for (const [k, id] of ev) { if (k === 'bust') { x.V.shout(id, x.tr('BUST!')); if (id === x.me) x.sound('lose'); } else if (k === 'flip7') { x.V.shout(id, 'FLIP 7!'); x.sound('win'); } }
    if (w?.id === x.me && (new_ || was?.id !== x.me)) setTimeout(() => x.sound('turn'), 200);
  },
  after(x) { document.documentElement.dataset.v = x.st?.v ?? x.t.opts.v; },
  undone() { first = null; },
  tick(x) { if (x.boss && x.st.ph === 'play' && x.t.rev !== this.tried) { const w = G.waiting(x.st); if (w && !x.C.here(x.s, w.id)) { this.tried = x.t.rev; x.push(G.drop(x.s)); } } },
  act: {
    hit(x) { x.closeSheet(); x.push(G.hit(x.s)); }, stay(x) { x.closeSheet(); x.push(G.stay(x.s)); }, flip(x) { x.closeSheet(); x.push(G.flip(x.s)); },
    use(x, pick) { x.closeSheet(); x.push(G.use(x.s, pick)); },
    swap(x, p) { if (first === p) first = null; else if (!first) first = p; else { const both = `${first} ${p}`; first = null; x.closeSheet(); x.push(G.use(x.s, both)); return; } x.draw(); },
    finish: x => x.push(x.C.end(x.s)),
    actfor(x) {
      const w = G.waiting(x.st); if (!w) return;
      // A sheet opened for one move must never play the next.
      x.sheet(`Play for ${x.who(w.id)}`, '<div id="for" class="stack"></div>', () => { const now = x.t.ended ? null : G.waiting(x.st); if (now?.key !== w.key) x.closeSheet(); else x.put(x.$('#for'), controls(x, w, true)); });
    },
  },
  three: {
    people: true, room: () => ({ game: 'flip', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, w = G.waiting(st), all = x.C.seats(x.s), best = Math.max(...all.map(p => x.t.score[p.id] || 0)), top = all.filter(p => (x.t.score[p.id] || 0) === best);
      return { me: x.me, hand: `${x.t.g}.${st.n}`, live: true, pot: 0, center: true, board: w && ['use', 'flip', 'take'].includes(w.k) ? [w.c] : [],
        won: st.ph === 'over' ? { key: `${x.t.g}.${st.n}`, by: Object.fromEntries(st.order.map(id => [id, st.win ? (id === st.win ? 1 : 0) : Math.max(0, G.points(st, id))])), plain: 1 } : null,
        seats: all.map(p => { const h = st.hands[p.id], n = h ? G.points(st, p.id) : 0, s = h ? stateOf(st, p.id) : ''; return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: `${plain(x.t.score[p.id] || 0)}${h && st.ph === 'play' && n ? ` ${signed(n)}` : ''}`, bet: 0, folded: st.is[p.id] === 'bust', ko: st.is[p.id] === 'bust' ? 'BUST!' : '', away: !h, turn: w?.id === p.id,
          cool: best > 0 && top.length === 1 && top[0].id === p.id, sweat: st.is[p.id] === 'in' && G.numbers(h).length >= 5, state: s ? (st.flip === p.id ? `<span class="up">${s}</span>` : s) : '', cards: h?.length ? h : null }; }) };
    },
  },
};
