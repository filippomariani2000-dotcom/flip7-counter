// Memory: pairs of cards face down, the same on every phone. The layout is sealed; only the cards
// that have been turned travel in the open. A card is a number: set * 100 + picture.
import * as C from '../party/core.js';
import { seal, open, seating, after, may } from '../table/common.js';
export const MIN = 2;
export const OPTS = {
  size: { label: 'Pairs', def: 0, vals: [[0, 'Automatic'], [8, '8 pairs'], [12, '12 pairs'], [18, '18 pairs'], [24, '24 pairs'], [30, '30 pairs']] },
  set: { label: 'Cards', def: 0, vals: [[0, 'Animals'], [1, 'Food'], [2, 'Mixed emoji'], [3, 'Italian cards']] },
};
export const SUGGESTED = [2, 6];
export const EXTRA = ['With more players the grid gets bigger automatically, up to 30 pairs, and everybody takes turns.'];
export const PICTURES = [
  '🐶 🐱 🐭 🐰 🦊 🐻 🐼 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🦉 🦆 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🐙 🦀 🐠 🐳 🐘 🦒 🦓 🐊 🦔 🐫',
  '🍎 🍌 🍇 🍉 🍓 🍒 🍍 🥝 🍋 🍐 🥑 🍆 🥕 🌽 🥦 🍄 🥜 🍞 🥐 🧀 🍕 🍔 🍟 🌭 🌮 🍿 🥚 🍩 🍪 🎂 🍫 🍭 🍦 🥨 🍣',
  '⚽ 🏀 🎲 🎯 🎸 🎺 🎻 🚗 🚲 🚀 🚁 ⛵ 🚂 🏠 🌵 🌲 🌻 🌈 ⭐ 🌙 🔥 💎 🔑 🔔 🎈 🎁 💡 📚 🔨 🧲 🧸 👑 👓 🎩 👟 🌂 ⏰ 📷',
].map(l => l.split(' '));
const POOL = [...PICTURES.map(p => p.length), 40];
export const pairsFor = (size, n) => size || (n <= 3 ? 12 : n <= 6 ? 18 : n <= 9 ? 24 : 30);
export function start(s) {
  const ids = C.seats(s).map(p => p.id); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const order = seating(s, t.st?.first), pairs = pairsFor(t.opts.size, ids.length), set = t.opts.set;
    const picked = C.shuffle(Array.from({ length: POOL[set] }, (_, i) => set * 100 + i)).slice(0, pairs);
    t.st = { ph: 'play', n: (t.st?.n || 0) + 1, order, first: order[0], turn: order[0], size: pairs * 2, deck: seal(s, C.shuffle([...picked, ...picked])), up: [], got: [], seen: [], last: -1 };
    C.note(t, 'start', t.st.n);
  });
}
/** Whoever turns the next card; somebody who has left is passed over. */
export function turn(s) {
  const st = s.table?.st; if (st?.ph !== 'play') return null;
  return C.here(s, st.turn) ? st.turn : after(st.order, st.turn, id => C.here(s, id));
}
/** Where the found cards are: { position: [picture, finder] }. */
export const found = st => Object.fromEntries(st.got.flatMap(([i, j, v, k]) => [[i, [v, st.order[k]]], [j, [v, st.order[k]]]]));
export const pairsOf = (st, id) => st.got.filter(g => st.order[g[3]] === id).length;
/** Who has the most pairs of this round. */
export const winners = st => { const top = Math.max(...st.order.map(id => pairsOf(st, id))); return st.order.filter(id => pairsOf(st, id) === top); };
export function flip(s, i) {
  const st = s.table?.st, id = turn(s); if (!id || !may(s, id) || !Number.isInteger(i) || i < 0 || i >= st.size || found(st)[i]) return null;
  const fresh = st.up.length === 2 || id !== st.turn; // the last miss goes face down again
  if (!fresh && st.up[0]?.[0] === i) return null;
  const v = open(s, st.deck)[i];
  return C.change(s, t => {
    const x = t.st; if (fresh) x.up = []; x.turn = id; x.last = i; x.up.push([i, v]);
    x.seen = [...x.seen.filter(c => c[0] !== i), [i, v]].slice(-8); // what has been shown lately, for auto()
    if (x.up.length < 2) return;
    const [[a, va]] = x.up;
    if (va === v) {
      x.got.push([a, i, v, x.order.indexOf(id)]); x.up = []; x.seen = x.seen.filter(c => c[1] !== v); C.add(t, id, 1); C.note(t, 'pair', id, v, x.got.length * 2 === x.size ? 1 : 0);
      if (x.got.length * 2 === x.size) { x.ph = 'over'; C.note(t, 'over', winners(x), pairsOf(x, winners(x)[0]), x.order.map(p => [p, pairsOf(x, p)])); }
    } else { x.turn = after(x.order, id, p => C.here(s, p)); C.note(t, 'miss', id, va, v); }
  });
}
/** Plays with what everybody has seen, not always remembering it. */
export function auto(s) {
  const st = s.table.st; if (st.ph !== 'play') return null;
  const out = found(st), first = st.up.length === 1 && turn(s) === st.turn ? st.up[0] : null, keen = C.rand(4) > 0;
  const free = Array.from({ length: st.size }, (_, i) => i).filter(i => !out[i] && i !== first?.[0]);
  const seen = st.seen.filter(c => free.includes(c[0]));
  const known = first ? seen.find(c => c[1] === first[1]) : seen.find(c => seen.some(d => d !== c && d[1] === c[1]));
  const unseen = free.filter(i => !seen.some(c => c[0] === i));
  return flip(s, keen && known ? known[0] : C.oneOf(unseen.length ? unseen : free));
}
