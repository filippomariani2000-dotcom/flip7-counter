// What the other games and the start screen know about this game. No DOM.
export default {
  version: 1, // one more with every release of this game: node tools/release.mjs does it
  name: 'Reversi',
  text: 'Trap the discs and turn them your colour',
  it: { name: 'Reversi', text: 'Chiudi le pedine e girale nel tuo colore' },
  group: 'table', // its place on the start screen
  icon: '⚪',
  color: '#15803d', // no other game has it
  players: [2, 4], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'With more than two players you choose: two teams, or winner stays on.',
    'In a team the players move in turn.',
    'With winner stays on, two play and the others wait in line.',
  ], // how a bigger table is handled; the Italian is in it.js
};
