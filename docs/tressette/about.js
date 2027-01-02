// What the other games and the start screen know about this game. No DOM.
export default {
  version: 1, // one more with every release of this game: node tools/release.mjs does it
  name: 'Tressette',
  text: 'Follow suit, the three is the highest',
  it: { name: 'Tressette', text: 'Si risponde al seme, il tre è il più forte' },
  group: 'italian', // its place on the start screen
  icon: '3️⃣',
  color: '#1457e6', // no other game has it
  players: [2, 4], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'With 2 players each gets 10 cards, and after every trick both draw one and show it.',
    'With 3 players one 4 is left out, and from 6 more packs are shuffled together, leaving out some 4s (then 5s) so that everybody gets as many cards.',
    'Even numbers from 4 play in two teams, seated alternately. Of two identical cards the first one played wins.',
  ], // how a bigger table is handled; the Italian is in it.js
};
