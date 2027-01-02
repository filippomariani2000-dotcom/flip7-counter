// What the other games and the start screen know about this game. No DOM.
export default {
  version: 22, // one more with every release of this game: node tools/release.mjs does it
  name: 'Poker',
  text: "Texas Hold'em, with real or virtual cards",
  it: { name: 'Poker', text: "Texas Hold'em, con carte vere o virtuali" },
  group: 'cards', // its place on the start screen
  icon: '<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2C14 12 2 18 2 28c0 9 11 12 16 6-1 6-3 8-5 10h14c-2-2-4-4-5-10 5 6 16 3 16-6C38 18 26 12 20 2z" fill="#fff"/></svg>',
  color: '#1f3f8f', // no other game has it
  players: [2, 10], // best with
  bots: 2, // with virtual cards
  more: [
    'Poker tables usually stop at 10, because everybody waits longer for their turn. A time limit in the rules helps.',
    'One pack is enough for 22 players. From 23 the phones shuffle in a second one, from 49 a third.',
    'With more packs the same card can come out twice, and five of a kind beats a straight flush.',
  ], // how a bigger table is handled; the Italian is in it.js
  modes: { // the same for the other ways to play
    pokerreal: { players: [2, 10], more: [
      'Poker tables usually stop at 10, because everybody waits longer for their turn. A time limit in the rules helps.',
      'One pack is enough for 22 players. From 23, shuffle two packs together: five of a kind then beats a straight flush.',
    ] },
  },
};
