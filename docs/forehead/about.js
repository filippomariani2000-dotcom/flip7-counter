// What the other games and the start screen know about this game. No DOM.
export default {
  version: 15, // one more with every release of this game: node tools/release.mjs does it
  name: 'Word on your forehead',
  text: 'Friends give you clues',
  it: { name: 'Parola in fronte', text: 'Gli amici ti danno gli indizi' },
  group: 'party', // its place on the start screen
  icon: '🤔',
  color: '#0b6f7c', // no other game has it
  players: [3, 10], // best with
  more: [
    'One player guesses at a time and all the others give clues, so the wait for your turn is longer. Shorter turns help.',
    'The next one to guess is always whoever has had the fewest turns.',
  ], // how a bigger table is handled; the Italian is in it.js
};
