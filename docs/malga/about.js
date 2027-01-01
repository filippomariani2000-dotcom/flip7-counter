// What the other games and the start screen know about this game. No DOM.
export default {
  version: 1, // one more with every release of this game: node tools/release.mjs does it
  name: 'Malga',
  text: 'Run a mountain farm through the seasons',
  it: { name: 'Malga', text: 'Manda avanti una fattoria di montagna, stagione dopo stagione' },
  group: 'table', // its place on the start screen
  icon: '🐐',
  color: '#7c2d12', // no other game has it
  players: [2, 5], // best with
  more: [
    'Every place in the village gets more room, so that nobody is left without work.',
    'With more than 5 players there are two of each workshop, but never two of the same on one farm.',
    'Helpers still go out one at a time, so a bigger table waits longer: choose the short game.',
  ], // how a bigger table is handled; the Italian is in it.js
};
