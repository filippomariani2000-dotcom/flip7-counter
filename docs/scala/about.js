// What the other games and the start screen know about this game. No DOM.
export default {
  version: 14, // one more with every release of this game: node tools/release.mjs does it
  name: 'Scala 40',
  text: 'Rummy, open with 40 points',
  it: { name: 'Scala 40', text: 'Si apre con 40 punti' },
  group: 'italian', // its place on the start screen
  icon: '🪜',
  color: '#475569', // no other game has it
  players: [2, 6], // best with
  bots: 2,
  more: [
    'With more than 6 players more packs are used, one for every 3 players, each with 2 jollies.',
    'Turns take longer to come round.',
  ], // how a bigger table is handled; the Italian is in it.js
};
