// What the other games and the start screen know about this game. No DOM.
export default {
  version: 1, // one more with every release of this game: node tools/release.mjs does it
  name: 'Ripalta',
  text: 'Grow grapes, make wine, fill orders',
  it: { name: 'Ripalta', text: 'Coltiva l’uva, fai il vino, servi gli ordini' },
  group: 'table', // its place on the start screen
  icon: '🍇',
  color: '#7e2463', // no other game has it
  players: [1, 6], // best with
  most: 20,
  more: [
    'Every place of the village has as many places as half the players, rounded up. Harvest, Winery and Pier have one more.',
    'One more set of vine, order and guest cards is shuffled in for every 6 players started.',
    'The rows of vines and orders on offer get longer.',
  ], // how a bigger table is handled; the Italian is in it.js
};
