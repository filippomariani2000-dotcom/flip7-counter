// What the other games and the start screen know about this game. No DOM.
export default {
  version: 3, // one more with every release of this game: node tools/release.mjs does it
  name: 'Bestia',
  text: 'Knock or pass, and play for the pot',
  it: { name: 'Bestia', text: 'Bussa o passa, e giocati il piatto' },
  group: 'italian', // its place on the start screen
  icon: '🐗',
  color: '#7c2d12', // no other game has it
  players: [3, 8], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'More than 12 players are dealt from two or more packs shuffled together.',
    'When the pack runs out, the discarded cards are shuffled and used again.',
  ], // how a bigger table is handled; the Italian is in it.js
};
