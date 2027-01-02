// What the other games and the start screen know about this game. No DOM.
export default {
  version: 15, // one more with every release of this game: node tools/release.mjs does it
  name: 'Memory',
  text: 'Find the pairs together',
  it: { name: 'Memory', text: 'Trova le coppie di carte' },
  group: 'table', // its place on the start screen
  icon: '🧠',
  color: '#0878b5', // no other game has it
  players: [2, 6], // best with
  bots: 2,
  more: [
    'With more players the grid gets bigger automatically, up to 30 pairs, and everybody takes turns.',
  ], // how a bigger table is handled; the Italian is in it.js
};
