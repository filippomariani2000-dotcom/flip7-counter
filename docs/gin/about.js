// What the other games and the start screen know about this game. No DOM.
export default {
  version: 2, // one more with every release of this game: node tools/release.mjs does it
  name: 'Gin rummy',
  text: 'Make sets and runs, then knock',
  it: { name: 'Gin rummy', text: 'Fai tris e scale, poi bussa' },
  group: 'cards', // its place on the start screen
  icon: '🍸',
  color: '#7a4b6d', // no other game has it
  players: [2, 4], // best with
  bots: 2,
  more: [
    'All together: everybody gets 10 cards, with one more pack for every 3 players started.',
    'The one who knocks is compared with each opponent separately, and each opponent lays off only on the melds of the knocker.',
    'Or choose Two play, winner stays: the others wait their turn.',
  ], // how a bigger table is handled; the Italian is in it.js
};
