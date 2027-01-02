// What the other games and the start screen know about this game. No DOM.
export default {
  version: 14, // one more with every release of this game: node tools/release.mjs does it
  name: 'Impostor',
  text: 'One does not know the word',
  it: { name: 'Impostore', text: 'Uno non sa la parola' },
  group: 'party', // its place on the start screen
  icon: '🕵️',
  color: '#a81e2b', // no other game has it
  players: [4, 12], // best with
  bots: 1, // bots that only vote, in bot.js
  more: [
    'With Automatic there is 1 impostor up to 6 players, 2 up to 12, then one more for every 4 players.',
    'The clues take longer, so keep them to a single word.',
  ], // how a bigger table is handled; the Italian is in it.js
};
