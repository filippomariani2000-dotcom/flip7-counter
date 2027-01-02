// How a bot rides the bus. All cards drawn are on show, and the next one is drawn only when it is guessed.
import { turn, guess, right, busAsk, CHOICES } from './game.js';

/** The guess with the most cards left in the pack that make it right. */
function best(st, q, before) {
  const bus = st.ph === 'bus', left = Array(52).fill(bus ? 1 : st.decks);
  for (const c of bus ? st.row : Object.values(st.hands).flat()) left[c]--;
  const odds = CHOICES[q].map(g => left.reduce((a, n, c) => a + (n > 0 && right(q, before, c, g) ? n : 0), 0));
  return CHOICES[q][odds.indexOf(Math.max(...odds))];
}
export function bot(s, id, level) {
  if (turn(s) !== id) return null;
  const st = s.table.st, q = st.ph === 'guess' ? st.q : busAsk(st.row.length), before = st.ph === 'guess' ? st.hands[id] : st.row;
  // An easy bot mostly guesses; after a few rides on the bus it starts to pay attention, so nobody waits forever.
  const think = level === 2 || Math.random() < 0.2 || (st.ph === 'bus' && st.tries > 6);
  return guess(s, think ? best(st, q, before) : CHOICES[q][Math.floor(Math.random() * CHOICES[q].length)]);
}
