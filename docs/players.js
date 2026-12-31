// How many players each game is best with, and what happens at a bigger table. The games take their number
// of packs from here too, so what the info button says is what they do. No DOM, no network.
export const MOST = 60; // only so that a table still fits through the relays
export const BEST = { flip7: [3, 18], flip: [3, 18], chips: [2, 10], sette: [3, 10], poker: [2, 10], pokerreal: [2, 10], bus: [3, 8], horses: [2, 12], likely: [4, 12], impostor: [4, 12], werewolf: [8, 15], forehead: [3, 10],
  scopa: [2, 4], briscola: [2, 5], scala: [2, 6], ruba: [2, 4], battleship: [2, 4], dice: [2, 6], memory: [2, 6] }; // these bring their own text
export const packs = {
  flip: n => Math.max(1, Math.ceil(n / 18)), // the rulebook: a second deck above 18
  sette: n => Math.max(1, Math.ceil(n / 10)),
  poker: n => Math.max(1, Math.ceil((2 * n + 8) / 52)), // two each, five on the table, three put aside
  bus: n => Math.max(1, Math.ceil((4 * n + 16) / 52)), // four each, ten in the pyramid, a few to spare
};
/** Impostors: 1 up to 6 players, 2 up to 12, then one more for every 4. */
export const impostors = n => (n <= 6 ? 1 : n <= 12 ? 2 : 2 + Math.ceil((n - 12) / 4));
/** Werewolves: 2 at a normal table of 8 to 15, then one more for every 4 above 15. */
export const wolves = n => (n < 8 ? 1 : n <= 15 ? 2 : 2 + Math.ceil((n - 15) / 4));
const MORE = {
  flip7: ['The rulebook asks for a second deck above 18 players: shuffle the two together. Add one more for every 18 players.', 'When the deck runs out, shuffle the discarded cards into a new one. The cards in front of the players stay where they are.', 'The points are counted in the same way.'],
  flip: ['The rulebook asks for a second deck above 18 players. The phones shuffle in one more for every 18 players, from the next round.', 'When the deck runs out, the discarded cards are shuffled into a new one. The cards in front of the players stay where they are.'],
  chips: ['The chips never run out: everybody who joins gets the same number.', 'With real cards, use one more pack for every 10 players at 7 e ½. At poker one pack is enough for 22 players.'],
  sette: ['The phones use one pack of 40 cards for every 10 players, all shuffled together at every round.', 'If the cards run out during a round, another pack is shuffled in.', 'Every pack has its king of coins. If you get two of them, only one is wild.'],
  poker: ['Poker tables usually stop at 10, because everybody waits longer for their turn. A time limit in the rules helps.', 'One pack is enough for 22 players. From 23 the phones shuffle in a second one, from 49 a third.', 'With more packs the same card can come out twice, and five of a kind beats a straight flush.'],
  pokerreal: ['Poker tables usually stop at 10, because everybody waits longer for their turn. A time limit in the rules helps.', 'One pack is enough for 22 players. From 23, shuffle two packs together: five of a kind then beats a straight flush.'],
  bus: ['Each player needs four cards and the pyramid ten. One pack is enough for 9 players, then the phones shuffle in one more for every 13.', 'With more packs the same card can come out twice.', 'The bus always runs on a full pack of its own.'],
  horses: ['There are always four horses: more players simply bet on the same one, and all of them win or drink.', 'If the cards run out before the finish, the ones already drawn are shuffled again.'],
  likely: ['Nothing changes: everybody votes at the same time, so a big table is not slower.', 'If there is a tie, everybody at the top drinks.'],
  impostor: ['With Automatic there is 1 impostor up to 6 players, 2 up to 12, then one more for every 4 players.', 'The clues take longer, so keep them to a single word.'],
  werewolf: ['With Automatic there are 2 werewolves from 8 to 15 players, then one more for every 4 players above 15. The narrator does not count as a player.', 'There is always one seer and one doctor, if you play with them. Everybody else is a villager.'],
  forehead: ['One player guesses at a time and all the others give clues, so the wait for your turn is longer. Shorter turns help.', 'The next one to guess is always whoever has had the fewest turns.'],
};
/** A game that brings its own numbers and text: [least, most] and a list of sentences. */
export const add = (g, range, lines) => { BEST[g] = range; MORE[g] = lines; };
export const best = g => `Best with ${BEST[g][0]} to ${BEST[g][1]} players`;
/** For the menus where a game is chosen. */
export const count = g => `<small class="many">${BEST[g][0]}–${BEST[g][1]} players</small>`;
export const isOver = (g, n) => n > BEST[g][1];
/** What the info button opens: a title and the text. */
export const more = g => [`More than ${BEST[g][1]} players`, `<p>There is no need to stop at ${BEST[g][1]}. This is how the game handles more:</p><ul class="how">${MORE[g].map(l => `<li>${l}</li>`).join('')}</ul>`];
/** The line under a title. The info button appears once the table is bigger than suggested; without a count it is always there. */
export const badge = (g, n = Infinity) => `<p class="best">${best(g)}${isOver(g, n) ? ` <button type="button" class="info" data-do="bigtable" data-arg="${g}" aria-label="How more players are handled">i</button>` : ''}</p>`;
