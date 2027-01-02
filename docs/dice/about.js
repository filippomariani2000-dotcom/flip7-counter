// What the other games and the start screen know about this game. No DOM.
export default {
  version: 17, // one more with every release of this game: node tools/release.mjs does it
  name: "Liar's dice",
  text: 'Bid, bluff and call the liar',
  it: { name: 'Dadi bugiardi', text: 'Punta, bluffa e scopri il bugiardo' },
  group: 'table', // its place on the start screen
  icon: '🎲',
  color: '#2e2e35', // no other game has it
  players: [2, 6], // best with
  bots: 2,
  more: [
    'With more players nothing changes: everybody just brings more dice and the bids go higher.',
  ], // how a bigger table is handled; the Italian is in it.js
};
