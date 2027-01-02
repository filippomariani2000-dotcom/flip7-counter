// What the other games and the start screen know about this game. No DOM.
export default {
  version: 3, // one more with every release of this game: node tools/release.mjs does it
  name: 'Flip 7 counter',
  text: 'Keep the score of your card game',
  it: { name: 'Contapunti Flip 7', text: 'Tieni i punti del gioco di carte' },
  group: 'cards', // its place on the start screen
  icon: '<svg viewBox="22 3 46 64" aria-hidden="true"><rect x="22" y="3" width="46" height="64" rx="8" fill="#fff8e6"/><text x="45" y="52" text-anchor="middle" font-family="Lilita,sans-serif" font-size="46" fill="#27163f">7</text></svg>',
  color: '#27163f', // no other game has it
  players: [3, 18], // best with
  more: [
    'The rulebook asks for a second deck above 18 players: shuffle the two together. Add one more for every 18 players.',
    'When the deck runs out, shuffle the discarded cards into a new one. The cards in front of the players stay where they are.',
    'The points are counted in the same way.',
  ], // how a bigger table is handled; the Italian is in it.js
};
