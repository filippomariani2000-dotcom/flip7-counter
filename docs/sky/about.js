// What the other games and the start screen know about this game. No DOM.
export default {
  version: 1, // one more with every release of this game: node tools/release.mjs does it
  name: 'Sky Marvels',
  text: 'Draft cards and raise a marvel on a floating island',
  it: { name: 'Meraviglie del cielo', text: 'Scegli le carte e costruisci una meraviglia su un\'isola volante' },
  group: 'table', // its place on the start screen
  icon: '🎈',
  color: '#3a6ea5', // no other game has it
  players: [3, 7], // best with
  more: [
    'The deck grows with the table: 6 cards for each player in every era.',
    'Everybody chooses at the same time, so a big table is not much slower. You still trade only with your two neighbours.',
    'The better half of the table gets a prize in the race. With more than 8 players some marvels appear twice.',
  ], // how a bigger table is handled; the Italian is in it.js
};
