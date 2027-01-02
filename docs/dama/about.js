// What the other games and the start screen know about this game. No DOM.
export default {
  version: 2, // one more with every release of this game: node tools/release.mjs does it
  name: 'Checkers',
  text: 'Jump the other pieces and make kings',
  it: { name: 'Dama', text: 'Mangia le pedine degli altri e fai dama' },
  group: 'table', // its place on the start screen
  icon: '⛀',
  color: '#5e1224', // no other game has it
  players: [2, 4], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'With more than two players you choose: two teams, or two who play while the others wait.',
    'In a team the players take turns moving.',
    'With Winner stays on, the winner plays again against the next one waiting.',
  ], // how a bigger table is handled; the Italian is in it.js
};
