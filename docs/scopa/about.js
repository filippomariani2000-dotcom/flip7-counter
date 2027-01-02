// What the other games and the start screen know about this game. No DOM.
export default {
  version: 17, // one more with every release of this game: node tools/release.mjs does it
  name: 'Scopa',
  text: 'Sweep the table, first to 11',
  it: { name: 'Scopa', text: 'Fai piazza pulita, vince chi arriva a 11' },
  group: 'italian', // its place on the start screen
  icon: '🧹',
  color: '#946200', // no other game has it
  players: [2, 4], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'From 7 players there is one more pack every 6 players.',
    'If the last cards cannot be shared equally, the spare ones go on the table.',
  ], // how a bigger table is handled; the Italian is in it.js
};
