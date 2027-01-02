// What the other games and the start screen know about this game. No DOM.
export default {
  version: 15, // one more with every release of this game: node tools/release.mjs does it
  name: 'Horse race',
  text: 'Bet sips on an ace',
  it: { name: 'Corsa dei cavalli', text: 'Punta sorsi su un asso' },
  group: 'party', // its place on the start screen
  icon: '🏇',
  color: '#6b4423', // no other game has it
  players: [2, 12], // best with
  bots: 1, // bots at one level, in bot.js
  more: [
    'There are always four horses: more players simply bet on the same one, and all of them win or drink.',
    'If the cards run out before the finish, the ones already drawn are shuffled again.',
  ], // how a bigger table is handled; the Italian is in it.js
};
