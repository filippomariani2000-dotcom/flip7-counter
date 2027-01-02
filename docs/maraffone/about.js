// What the other games and the start screen know about this game. No DOM.
export default {
  version: 1, // one more with every release of this game: node tools/release.mjs does it
  name: 'Maraffone',
  text: 'Tressette with briscola, from Romagna',
  it: { name: 'Maraffone', text: 'Il tressette con la briscola, dalla Romagna' },
  group: 'italian', // its place on the start screen
  icon: '🍇',
  color: '#a0522d', // no other game has it
  players: [4, 4], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'With 2 players each gets 10 cards, and after every trick both draw one and show it. With 3 one 4 is left out and everybody plays alone.',
    'From 6 players more packs are shuffled together, leaving out some 4s (then 5s) so that everybody gets as many cards.',
    'Even numbers from 4 play in two teams, seated alternately. Of two identical cards the first one played wins.',
  ], // how a bigger table is handled; the Italian is in it.js
};
