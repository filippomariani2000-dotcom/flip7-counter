// What the other games and the start screen know about this game. No DOM.
export default {
  version: 14, // one more with every release of this game: node tools/release.mjs does it
  name: 'Battleship',
  text: 'Find and sink the hidden fleet',
  it: { name: 'Battaglia navale', text: 'Trova e affonda la flotta nascosta' },
  group: 'table', // its place on the start screen
  icon: '🚢',
  color: '#0f3d6e', // no other game has it
  players: [2, 4], // best with
  bots: 2,
  more: [
    'With more players everyone still has their own sea and fires at whoever they like.',
    'A round just takes longer.',
  ], // how a bigger table is handled; the Italian is in it.js
};
