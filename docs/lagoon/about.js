// What the other games and the start screen know about this game. No DOM.
export default {
  version: 2, // one more with every release of this game: node tools/release.mjs does it
  name: 'Lagoon Mystery',
  text: 'Who did it, with what and where?',
  it: { name: 'Mistero in laguna', text: 'Chi è stato, con cosa e dove?' },
  group: 'table', // its place on the start screen
  icon: '🎭',
  color: '#134e4a', // no other game has it
  players: [3, 6], // best with
  more: [
    'Up to 9 players everyone investigates alone, with fewer cards each.',
    'From 10 players you form 6 teams: a team shares its cards and takes turns asking.',
  ], // how a bigger table is handled; the Italian is in it.js
};
