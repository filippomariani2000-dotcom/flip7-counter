// What the other games and the start screen know about this game. No DOM.
export default {
  version: 16, // one more with every release of this game: node tools/release.mjs does it
  name: 'Briscola',
  text: 'Trumps, pairs or a secret partner',
  it: { name: 'Briscola', text: 'Da soli, a coppie o con il compagno segreto' },
  group: 'italian', // its place on the start screen
  icon: '🃏',
  color: '#4d770e', // no other game has it
  players: [2, 5], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'With 3 players one 2 is left out, and with more than 6 more packs are shuffled together, leaving out some 2s (then 4s) so that everybody gets as many cards.',
    'Of two identical cards the first one played wins.',
  ], // how a bigger table is handled; the Italian is in it.js
};
