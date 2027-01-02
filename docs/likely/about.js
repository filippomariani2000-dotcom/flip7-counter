// What the other games and the start screen know about this game. No DOM.
export default {
  version: 14, // one more with every release of this game: node tools/release.mjs does it
  name: 'Most likely to',
  text: 'Vote, the chosen one drinks',
  it: { name: 'Chi potrebbe…', text: 'Si vota, chi viene scelto beve' },
  group: 'party', // its place on the start screen
  icon: '👉',
  color: '#b3196b', // no other game has it
  players: [4, 12], // best with
  bots: 1, // bots at one level, in bot.js
  more: [
    'Nothing changes: everybody votes at the same time, so a big table is not slower.',
    'If there is a tie, everybody at the top drinks.',
  ], // how a bigger table is handled; the Italian is in it.js
};
