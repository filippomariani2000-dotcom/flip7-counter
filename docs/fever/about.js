// What the other games and the start screen know about this game. No DOM.
export default {
  version: 2, // one more with every release of this game: node tools/release.mjs does it
  name: 'Fever Isles',
  text: 'All together against three funny ailments',
  it: { name: 'Isole in febbre', text: 'Tutti insieme contro tre malanni buffi' },
  group: 'table', // its place on the start screen
  icon: '🏝️',
  color: '#3a1fd0', // no other game has it
  players: [2, 4], // best with
  more: [
    'There are eight roles: from the ninth player they come round again.',
    'The calendar has 24 turns (30 on the big map), or 3 for each player if that is more. On the added turns nobody new falls ill.',
    'Everybody brings one ingredient from home, up to 10, so a big group starts with a fuller shelf.',
  ], // how a bigger table is handled; the Italian is in it.js
};
