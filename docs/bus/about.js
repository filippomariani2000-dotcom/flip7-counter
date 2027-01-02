// What the other games and the start screen know about this game. No DOM.
export default {
  version: 14, // one more with every release of this game: node tools/release.mjs does it
  name: 'Ride the Bus',
  text: 'Guess cards, give out sips',
  it: { name: 'Autobus', text: 'Indovina le carte, distribuisci sorsi' },
  group: 'party', // its place on the start screen
  icon: '🚌',
  color: '#c2410c', // no other game has it
  players: [3, 8], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'Each player needs four cards and the pyramid ten. One pack is enough for 9 players, then the phones shuffle in one more for every 13.',
    'With more packs the same card can come out twice.',
    'The bus always runs on a full pack of its own.',
  ], // how a bigger table is handled; the Italian is in it.js
};
