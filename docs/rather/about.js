// What the other games and the start screen know about this game. No DOM.
export default {
  version: 3,
  name: 'Would you rather',
  text: 'Pick one of two, then argue',
  it: { name: 'Cosa preferiresti', text: 'Si sceglie tra due, poi si discute' },
  group: 'party', // its place on the start screen
  icon: '🤔',
  color: '#0b827a', // no other game has it
  players: [2, 12], // best with
  bots: 1, // bots at one level, in bot.js
  more: ['Nothing changes: everybody chooses at the same time, so a big table is not slower.'], // how a bigger table is handled
};
