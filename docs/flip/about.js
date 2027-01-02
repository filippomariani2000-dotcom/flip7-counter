// What the other games and the start screen know about this game. No DOM.
export default {
  version: 14, // one more with every release of this game: node tools/release.mjs does it
  name: 'Flip 7, virtual cards',
  tile: 'Flip 7 virtual', // shorter, for the start screen
  text: 'Original or Vengeance, cards on the phones',
  it: { name: 'Flip 7, carte virtuali', tile: 'Flip 7 virtuale', text: 'Originale o Vengeance, carte sui telefoni' },
  group: 'cards', // its place on the start screen
  icon: '<svg viewBox="8 0 74 70" aria-hidden="true"><rect x="12" y="8" width="38" height="56" rx="7" fill="#6fc3ff" stroke="#fff8e6" stroke-width="4" transform="rotate(-9 31 36)"/><rect x="38" y="6" width="38" height="56" rx="7" fill="#ff8468" stroke="#fff8e6" stroke-width="4" transform="rotate(7 57 34)"/><text x="57" y="47" text-anchor="middle" font-family="Lilita,sans-serif" font-size="36" fill="#27163f" transform="rotate(7 57 34)">7</text></svg>',
  color: '#27163f', // no other game has it
  players: [3, 18], // best with
  bots: 2,
  more: [
    'The rulebook asks for a second deck above 18 players. The phones shuffle in one more for every 18 players, from the next round.',
    'When the deck runs out, the discarded cards are shuffled into a new one. The cards in front of the players stay where they are.',
  ], // how a bigger table is handled; the Italian is in it.js
};
