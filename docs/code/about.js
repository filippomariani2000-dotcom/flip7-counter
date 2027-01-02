// What the other games and the start screen know about this game. No DOM.
export default {
  version: 3, // one more with every release of this game: node tools/release.mjs does it
  name: 'Secret code',
  text: 'Crack the colors in the fewest guesses',
  it: { name: 'Codice segreto', text: 'Scopri i colori in meno tentativi' },
  group: 'table', // its place on the start screen
  icon: '🔐',
  color: '#8b1fa0', // no other game has it
  players: [2, 6], // best with
  bots: 2,
  more: [
    'Everybody cracks at the same time, each on their own phone, so a big table is not slower.',
    'With codes made by the players, each one still makes a single code, for the next player round the table.',
  ], // how a bigger table is handled; the Italian is in it.js
};
