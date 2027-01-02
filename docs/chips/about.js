// What the other games and the start screen know about this game. No DOM.
export default {
  version: 27, // one more with every release of this game: node tools/release.mjs does it
  name: 'Poker chips',
  text: 'Real cards, or 7 e ½ with virtual cards',
  it: { name: 'Fiches', text: 'Carte vere, oppure 7 e ½ con carte virtuali' },
  group: 'cards', // its place on the start screen
  icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d63b2f"/><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4.710 4.710"/><circle cx="12" cy="12" r="6" fill="#fff"/><circle cx="12" cy="12" r="4.500" fill="#d63b2f"/></svg>',
  color: '#0b6b45', // no other game has it
  players: [2, 10], // best with
  bots: 2, // at 7 e ½ with virtual cards
  more: [
    'The chips never run out: everybody who joins gets the same number.',
    'With real cards, use one more pack for every 10 players at 7 e ½. At poker one pack is enough for 22 players.',
  ], // how a bigger table is handled; the Italian is in it.js
  modes: { // the same for the other ways to play
    sette: { players: [3, 10], more: [
      'The phones use one pack of 40 cards for every 10 players, all shuffled together at every round.',
      'If the cards run out during a round, another pack is shuffled in.',
      'Every pack has its R[coins]. If you get two of them, only one is wild.',
    ] },
  },
};
