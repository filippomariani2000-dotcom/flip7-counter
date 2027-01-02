// What the other games and the start screen know about this game. No DOM.
export default {
  version: 15, // one more with every release of this game: node tools/release.mjs does it
  name: 'Werewolf',
  text: 'Secret roles and votes',
  it: { name: 'Lupo mannaro', text: 'Ruoli segreti e votazioni' },
  group: 'party', // its place on the start screen
  icon: '🐺',
  color: '#54278f', // no other game has it
  players: [8, 15], // best with
  bots: 2, // bots at two levels, in bot.js
  more: [
    'With Automatic there are 2 werewolves from 8 to 15 players, then one more for every 4 players above 15. The narrator does not count as a player.',
    'There is always one seer and one doctor, if you play with them. Everybody else is a villager.',
  ], // how a bigger table is handled; the Italian is in it.js
};
