// What the other games and the start screen know about this game. No DOM.
export default {
  version: 3,
  name: 'Never have I ever',
  text: 'Done it? Own up and drink',
  it: { name: 'Non ho mai…', text: 'Chi l\'ha fatto lo ammette e beve' },
  group: 'party', // its place on the start screen
  icon: '🙋',
  color: '#e03131', // no other game has it
  players: [3, 12], // best with
  bots: 1, // bots at one level, in bot.js
  more: ['Nothing changes: everybody answers at the same time, so a big table is not slower.'], // how a bigger table is handled
};
