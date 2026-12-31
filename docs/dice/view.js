// The screens of Liar's dice, inside the shell of the party games.
import { playFor, away, gone } from '../table/view.js';
import { dice, count, kept, total, alive, living, counts, parts, least, turn } from './game.js';

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const at = i => [27 + (i % 3) * 23, 27 + Math.floor(i / 3) * 23];
/** One die as a picture; no value gives a die turned away. A 1 that counts as any number is red. */
const die = (v, cls = '', wild = 0) => `<svg class="die ${v ? '' : 'dark'} ${wild && v === 1 ? 'wild' : ''} ${cls}" viewBox="0 0 100 100" role="img" aria-label="${v || '?'}"><rect x="4" y="4" width="92" height="92" rx="20"/>${PIPS[v || 0].map(i => { const [x, y] = at(i); return `<circle cx="${x}" cy="${y}" r="9.5"/>`; }).join('')}</svg>`;
const WORDS = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const word = n => WORDS[n] || String(n);
const cap = t => t[0].toUpperCase() + t.slice(1);
const many = (q, f) => `${word(q)} ${f}${q === 1 ? '' : 's'}`;

/** "Two 3s + three 1s (wild) = five 3s"; empty when no wild one is in the count. */
const sum = (wild, all, f) => { const [n, ones] = parts(wild, all, f); return ones ? `${cap(many(n, f))} + ${many(ones, 1)} (wild) = ${many(n + ones, f)}` : ''; };

/* ---------- the record: every cup of a call, as [id, "135", id, …] ---------- */
function shown(x, [k, , , q, f, have, , cups, wild]) {
  if (k === 'won') return { why: 'The last one still in the game gets 1 point.' };
  if (k !== 'call') return;
  const hit = v => counts({ wild }, v, f), all = cups || [], few = all.length > 20; // over 10 players: only the dice that count
  let cards = '';
  for (let i = 0; i < all.length; i += 2) {
    const vs = [...all[i + 1]].map(Number).filter(v => !few || hit(v));
    if (vs.length) cards += `<span class="ev" style="flex-basis:100%"><b>${x.who(all[i])}</b>${vs.map(v => die(v, hit(v) ? 'hit' : 'miss', wild).replace('<svg ', '<svg style="width:26px;height:26px" ')).join('')}</span>`;
  }
  return { cards, why: [`The bid was ${q} and the count is ${have}: ${have >= q ? 'the bid was true, so the caller loses a die' : 'the bid was false, so the bidder loses a die'}.`,
    sum(wild, all.filter((_, i) => i % 2).flatMap(l => [...l].map(Number)), f), few ? 'Only the dice that count are shown.' : ''] };
}

/* ---------- the bid being built on my phone ---------- */
let pick = { key: '', q: 1, f: 1 };
function chosen(x) {
  const st = x.st, key = `${x.t.g}.${st.seed}.${st.n}.${st.bid?.join('.')}`;
  if (pick.key !== key) { const f = st.bid && st.bid[1] < 6 ? st.bid[1] + 1 : 1; pick = { key, f, q: least(st, f) }; }
  return pick;
}
function controls(x) {
  const st = x.st, max = total(st), low = least(st, 6), liar = st.bid ? x.btn('liar', 'Liar!', 'red') : '';
  if (low > max) return liar; // nothing higher exists
  const p = chosen(x);
  return `<div class="bidder"><button type="button" data-do="qty" data-arg="-1" aria-label="One less" ${p.q <= low ? 'disabled' : ''}>−</button><b>${p.q}<i>×</i>${die(p.f, '', st.wild)}</b><button type="button" data-do="qty" data-arg="1" aria-label="One more" ${p.q >= max ? 'disabled' : ''}>+</button></div>
    <div class="faces">${[1, 2, 3, 4, 5, 6].map(f => `<button type="button" data-do="face" data-arg="${f}" aria-pressed="${p.f === f}" ${least(st, f) > max ? 'disabled' : ''}>${die(f, '', st.wild)}</button>`).join('')}</div>
    ${st.wild ? `<p class="tip">${p.f === 1 ? 'A bid on 1s counts only 1s' : '1s count as any number'}</p>` : ''}
    <div class="${liar ? 'two' : ''}">${x.btn('bidit', `Bid ${many(p.q, p.f)}`)}${liar}</div>`;
}
/** "There are six 5s: Bea was right, Anna loses a die" */
function verdict(x) {
  const r = x.st.res, right = r.have >= r.q ? r.on : r.by;
  return `There ${r.have === 1 ? 'is' : 'are'} ${many(r.have, r.f)}: ${x.who(right)} was right, ${x.who(r.lost)} loses a die`;
}
const made = x => { const st = x.st, t = sum(st.wild, st.order.flatMap(id => dice(x.s, id)), st.res.f); return t && `<p class="made">${t}</p>`; };
function reveal(x) {
  const st = x.st, r = st.res;
  return `<div class="reveal">${st.order.filter(id => count(st, id)).map(id => `<div class="${r.lost === id ? 'lost' : ''}"><span>${x.who(id)}</span><span class="dice">${dice(x.s, id).map(v => die(v, counts(st, v, r.f) ? 'hit' : 'miss', st.wild)).join('')}</span></div>`).join('')}</div>`;
}
const prompt = x => {
  const st = x.st, id = turn(x.s);
  if (st.ph === 'over') return st.champ === x.me ? 'You win!' : `${x.who(st.champ)} wins!`;
  if (st.ph === 'show') return st.res.lost === x.me ? 'You lose a die' : `${x.who(st.res.lost)} loses a die`;
  return id === x.me ? 'Your turn' : `${x.who(id)}'s turn`;
};

export default {
  title: 'Liar\'s dice', emblem: '🎲', unit: 'points', begin: 'Roll the dice', about: 'Bid on all the hidden dice, bluff, and call the liar.',
  how: ['Everybody rolls their dice under a cup and looks only at their own.', 'In turn, bid how many dice of one face there are on the whole table, for example "four 5s".', 'Each bid must be higher: more dice of any face, or the same number of a higher face.', 'If you do not believe the last bid, call "Liar!". All dice are shown. If there are at least as many as bid, the caller loses a die, otherwise the bidder does.', '1s count as any number, unless the leader turns that off: two 3s and three 1s make five 3s. A bid on 1s counts only the 1s.', 'No dice left: you are out. The last player with dice wins the point.'],
  once: ['bidit', 'liar', 'roll'],
  head(x) {
    const st = x.st, b = st.bid;
    const top = st.ph === 'bid' ? (b ? `<div class="bidnow">${die(b[1], '', st.wild)}<div><h1>${cap(many(b[0], b[1]))}</h1><p>${b[2] === x.me ? 'Your bid' : `Bid by ${x.who(b[2])}`}</p></div></div>` : '<h1>No bid yet</h1>') : '';
    return `<p class="where">${total(st)} dice on the table${st.wild ? ' · 1s count as any number' : ' · 1s are just 1s'}</p>${top}<p class="now">${prompt(x)}</p>`;
  },
  body(x) {
    const st = x.st, me = st.order.includes(x.me);
    if (st.ph !== 'bid') return `${st.res ? `<div class="say">${made(x)}<p>${verdict(x)}</p></div>` : ''}${st.ph === 'over' ? `<p class="big">${x.who(st.champ)} gets 1 point</p>` : ''}${st.res ? `<div class="hide3">${reveal(x)}</div>` : ''}`;
    if (!me) return '<p>You play from the next game.</p>';
    if (!count(st, x.me)) return '<p>You have no dice left. Watch the others.</p>';
    return `<div class="hide3"><p class="where">Your dice</p><div class="dice mine">${dice(x.s, x.me).map(v => die(v, st.bid && counts(st, v, st.bid[1]) ? 'hit' : '', st.wild)).join('')}</div></div>`;
  },
  bar(x) {
    const st = x.st, id = turn(x.s);
    if (st.ph === 'over') return x.boss ? x.btn('begin', 'New game') : `<p>${x.who(x.C.leader(x.s))} starts the next game.</p>`;
    if (living(x.s).length < 2) return x.boss ? x.btn('finish', 'End the round') : '';
    if (st.ph === 'show') return id === x.me || st.res.lost === x.me || x.boss ? x.btn('roll', 'Roll again') : `<p>${x.who(id)} rolls again.</p>`;
    if (id === x.me) return controls(x);
    return `${x.flat ? '' : `<p>${x.who(id)}'s turn</p>`}${playFor(x, id)}`;
  },
  hud(x) { const b = x.st.bid; return [prompt(x), x.st.ph === 'bid' && b ? `${cap(many(b[0], b[1]))}${x.st.wild && b[1] > 1 ? ' · 1s count too' : ''}` : `${total(x.st)} dice on the table`]; },
  note(x, id) {
    const st = x.st; if (!st.order.includes(id)) return { text: 'waiting for the next game' };
    const n = kept(st, id); return { turn: turn(x.s) === id && st.ph === 'bid', out: !n, text: n ? (n === 1 ? '1 die' : `${n} dice`) : 'out' };
  },
  line: (x, [k, a, b, q, f, have, lost]) => ({
    start: () => 'New game', roll: () => `${x.who(a)} starts a new roll`, won: () => `${x.who(a)} wins!`,
    bid: () => `${x.who(a)} bids ${many(b, q)}`, call: () => `${x.who(a)} calls ${x.who(b)} a liar on ${many(q, f)}: ${x.who(lost)} loses a die`,
  })[k]?.(),
  why: shown,
  hear(x, a, b) {
    if (!b) return;
    if (!a || a.seed !== b.seed || a.n !== b.n) x.sound('deal');
    else if (a.ph === 'bid' && b.ph !== 'bid') { x.V.shout(b.res.by, x.tr('Liar!')); x.sound(b.ph === 'over' && b.champ === x.me ? 'win' : b.res.lost === x.me ? 'lose' : 'shout'); return; }
    else if (b.bid?.join() !== a.bid?.join()) x.sound('card');
    if (b.ph === 'bid' && turn(x.s) === x.me && (!a || a.turn !== b.turn || a.n !== b.n)) setTimeout(() => x.sound('turn'), 200);
  },
  tick(x) { if (x.st.ph === 'over') return; if (x.boss && living(x.s).length < 2) return x.push(x.G.finish(x.s)); gone(x); },
  act: {
    ...away,
    qty(x, d) { const p = chosen(x); p.q = Math.min(total(x.st), Math.max(least(x.st, 6), p.q + +d)); if (p.q < least(x.st, p.f)) p.f = x.st.bid[1] + 1; x.draw(); },
    face(x, f) { const p = chosen(x); p.f = +f; p.q = Math.max(p.q, least(x.st, p.f)); x.draw(); },
    bidit(x) { const p = chosen(x); x.push(x.G.bid(x.s, p.q, p.f)); },
    liar: x => x.push(x.G.call(x.s)), roll: x => x.push(x.G.roll(x.s)), finish: x => x.push(x.G.finish(x.s)),
  },
  three: {
    people: true, room: () => ({ game: 'dice', cube: true, ratio: 1, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, id = turn(x.s), r = st.res, open = st.ph !== 'bid' && !!r, face = open ? r.f : st.bid?.[1];
      const mark = v => { const hit = face && counts(st, v, face); return st.wild && v === 1 ? (hit || !open ? (hit ? 41 : 31) : 21) : hit ? v + 10 : open ? v + 20 : v; }; // see paint
      return { me: x.me, hand: `${x.t.g}.${st.seed.slice(0, 12)}.${st.n}`, live: true, pot: 0, nopack: true,
        rows: st.ph === 'bid' && st.bid ? [Array(Math.min(3, st.bid[0])).fill(st.wild && st.bid[1] === 1 ? 31 : st.bid[1])] : [],
        won: st.ph === 'over' ? { key: st.seed, by: { [st.champ]: 1 }, plain: 1 } : null,
        seats: x.C.seats(x.s).map(p => {
          const inGame = st.order.includes(p.id), mine = inGame && (p.id === x.me || open) ? dice(x.s, p.id) : null, n = inGame ? kept(st, p.id) : 0;
          return { id: p.id, html: x.esc(p.name), look: p.look, chips: 0, label: inGame ? (n === 1 ? '1 die' : `${n} dice`) : '', bet: 0, ko: inGame && !n ? 'OUT' : '', away: !inGame,
            turn: id === p.id && st.ph === 'bid', state: open && r.lost === p.id ? 'loses a die' : '', cup: st.ph === 'bid' && inGame && count(st, p.id) && p.id !== x.me ? 1 : 0,
            cards: mine?.length ? mine.map(mark) : null };
        }) };
    },
  },
};

/** A die face for the 3D table: ivory with dark pips, or a dark face. The tens say what the die is: 1 counts (yellow), 2 does not (grey),
    3 is a 1 that stands for any number (red), 4 the same and it counts. From 100 up it is a side of that die: darker and faint, so the number itself stands out. */
const LOOK = [['#f7f0dc', '#cdbf9a'], ['#ffcf3f', '#8a5a00'], ['#98938a', '#78736a'], ['#d63b2f', '#8f1d15'], ['#d63b2f', '#ffcf3f']];
function paint(v) {
  const e = document.createElement('canvas'); e.width = e.height = 200; const c = e.getContext('2d'), side = v >= 100, t = Math.floor((v || 0) % 100 / 10), [face, edge] = v ? LOOK[t] : ['#2e2e35', '#c9a24a'];
  c.fillStyle = face; c.fillRect(0, 0, 200, 200); c.lineWidth = t === 4 ? 22 : 8; c.strokeStyle = edge; c.strokeRect(c.lineWidth / 2 + 4, c.lineWidth / 2 + 4, 192 - c.lineWidth, 192 - c.lineWidth);
  if (side) { c.fillStyle = 'rgb(40 25 10/.24)'; c.fillRect(0, 0, 200, 200); c.globalAlpha = 0.28; }
  c.fillStyle = t > 2 ? '#fff' : '#1d1d24'; for (const i of PIPS[(v || 0) % 10]) { const [x, y] = at(i); c.beginPath(); c.arc(x * 2, y * 2, t > 2 && !side ? 32 : 19, 0, 7); c.fill(); }
  return e;
}
const SIGNS = [1, 5, 3, 6].map(v => c => {
  c.fillStyle = '#fffaf0'; c.strokeStyle = '#1d1d24'; c.lineWidth = 6; c.beginPath(); c.roundRect(-58, -58, 116, 116, 22); c.fill(); c.stroke();
  c.fillStyle = v === 1 ? '#d63b2f' : '#1d1d24'; for (const i of PIPS[v]) { const [x, y] = at(i); c.beginPath(); c.arc((x - 50) * 1.3, (y - 50) * 1.3, 11, 0, 7); c.fill(); }
});
