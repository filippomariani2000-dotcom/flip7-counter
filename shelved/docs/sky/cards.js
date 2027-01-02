// Everything that can be built in Sky Marvels: our own cards, marvels and numbers. No DOM, no rules.
// A cost is one letter per good: t timber, c copper, x crystal, s cloth. `n` in front of it is coins for the bank.
// Effects: g goods it makes ('t', 'tt', or 't/c' for one of the two), p points, now coins at once, w sails, s square of the star
// chart (0..8, 9 = any), deal = every good bought costs 1, sell = more coins for each card sold,
// per = { k: kind (or 'part', 'kinds'), p: points at the end or now: coins at once, all: the two neighbours count too }.
export const GOODS = { t: 'timber', c: 'copper', x: 'crystal', s: 'cloth' };
export const KINDS = ['work', 'trade', 'garden', 'wind', 'star', 'feast'];
export const STARS = ['The Kettle', 'The Heron', 'The Ladder', 'The Fox', 'The Compass', 'The Whale', 'The Key', 'The Umbrella', 'The Snail'];
const any = 't/c/x/s', C = (e, k, name, cost, fx) => ({ e, k, name, n: +(/^\d+/.exec(cost)?.[0] || 0), cost: cost.replace(/^\d+/, ''), ...fx });
// The square in the middle is on four lines, a corner on three, a side on two: that is why they do not cost the same.
const STAR_COST = [['c', 't', 'x', 's', 'xc', 't', 'x', 's', 'c'], ['tx', 'c2', 'sx', 'x1', 'txs', 't1', 'cs', 's1', 'tc'], ['xxs', 'tc', 'cct', 'sx', 'ttcs', 'cx', 'sst', 'ts', 'xxc']]
  .map(l => l.map(v => v.replace(/^([a-z]+)(\d)$/, '$2$1')));
const stars = e => STARS.map((name, s) => C(e, 'star', name, STAR_COST[e][s], { s, ...(e && { p: e }) }));

export const CARDS = [
  // ---- Era of Wind
  C(0, 'work', 'Driftwood Raft', '', { g: 't' }), C(0, 'work', 'Kettle Smithy', '', { g: 'c' }), C(0, 'work', 'Crystal Hollow', '', { g: 'x' }), C(0, 'work', 'Weavers\' Loft', '', { g: 's' }),
  C(0, 'work', 'Tinkers\' Yard', '1', { g: 't/c' }), C(0, 'work', 'Lace Lantern Shop', '1', { g: 'x/s' }), C(0, 'work', 'Mast Yard', '1', { g: 't/s' }), C(0, 'work', 'Lens Foundry', '1', { g: 'c/x' }), C(0, 'work', 'Toy Workshop', '1', { g: 't/x' }), C(0, 'work', 'Bell Tent', '1', { g: 'c/s' }),
  C(0, 'trade', 'Ferry Landing', '', { now: 5 }), C(0, 'trade', 'Rope Bridge', '', { deal: 1 }), C(0, 'trade', 'Tea Balloon', '', { now: 3, p: 1 }), C(0, 'trade', 'Toll Gate', '', { per: { k: 'work', now: 1, all: 1 } }),
  C(0, 'garden', 'Picnic Meadow', '', { p: 2 }), C(0, 'garden', 'Moss Terrace', 't', { p: 3 }), C(0, 'garden', 'Chime Court', 'c', { p: 3 }), C(0, 'garden', 'Rain Fountain', 'x', { p: 3 }), C(0, 'garden', 'Kite Square', 's', { p: 3 }),
  C(0, 'wind', 'Paper Glider', '', { w: 1 }), C(0, 'wind', 'Patchwork Skiff', 's', { w: 2 }), C(0, 'wind', 'Barrel Boat', 't', { w: 2 }), C(0, 'wind', 'Copper Propeller', 'c', { w: 2 }),
  ...stars(0),
  // ---- Era of Sun
  C(1, 'work', 'Great Sawmill', '2', { g: 'tt' }), C(1, 'work', 'Twin Furnaces', '2', { g: 'cc' }), C(1, 'work', 'Prism Mine', '2', { g: 'xx' }), C(1, 'work', 'Dye House', '2', { g: 'ss' }), C(1, 'work', 'Inventors\' Hall', 'tc', { g: any }), C(1, 'work', 'Cloud Mill', 'xs', { g: any }),
  C(1, 'trade', 'Balloon Harbour', 't', { now: 7 }), C(1, 'trade', 'Spice Carousel', 'c', { per: { k: 'work', now: 1, all: 1 }, p: 1 }), C(1, 'trade', 'Swap Market', 's', { deal: 1, p: 2 }), C(1, 'trade', 'Auction Gondola', 'x', { sell: 2, p: 2 }), C(1, 'trade', 'Peddlers\' Arcade', 'tc', { g: any }),
  C(1, 'garden', 'Mirror Pond', 'xx', { p: 5 }), C(1, 'garden', 'Hedge Maze', 'tt', { p: 5 }), C(1, 'garden', 'Sundial Plaza', 'cx', { p: 5 }), C(1, 'garden', 'Ribbon Bandstand', 'st', { p: 5 }), C(1, 'garden', 'Butterfly House', 'sxt', { p: 7 }), C(1, 'garden', 'Weathercock Tower', 'ccs', { p: 7 }),
  C(1, 'wind', 'Racing Gondola', 'tt', { w: 3 }), C(1, 'wind', 'Swallow Clipper', 'ss', { w: 3 }), C(1, 'wind', 'Gear Galleon', 'ct', { w: 3 }), C(1, 'wind', 'Bellows Barge', 'csx', { w: 4 }),
  ...stars(1),
  // ---- Era of Stars
  C(2, 'trade', 'Cloud Bank', 'c', { per: { k: 'trade', now: 3 }, p: 2 }), C(2, 'trade', 'Lantern Bazaar', 'ts', { per: { k: 'trade', p: 1 }, now: 4 }), C(2, 'trade', 'Merchants\' Mast', 'xt', { per: { k: 'work', p: 1 }, now: 2 }),
  C(2, 'garden', 'Moonflower Dome', 'xxs', { p: 7 }), C(2, 'garden', 'Waterwheel Park', 'ttc', { p: 7 }), C(2, 'garden', 'Amphitheatre of Echoes', 'ccxt', { p: 9 }), C(2, 'garden', 'Tapestry Gallery', 'sssx', { p: 9 }), C(2, 'garden', 'Palace of Breezes', 'tcxs', { p: 9 }), C(2, 'garden', 'Aurora Gardens', 'ttxxs', { p: 11 }),
  C(2, 'wind', 'Thunder Schooner', 'tts', { w: 5 }), C(2, 'wind', 'Comet Chaser', 'xcc', { w: 5 }), C(2, 'wind', 'Feather Frigate', 'sst', { w: 5 }), C(2, 'wind', 'Flying Lighthouse', 'xctt', { w: 6 }),
  ...stars(2),
  C(2, 'feast', 'Makers\' Supper', 'ttc', { per: { k: 'work', p: 2 } }), C(2, 'feast', 'Bazaar Night', 'css', { per: { k: 'trade', p: 3 } }), C(2, 'feast', 'Blossom Week', 'xts', { per: { k: 'garden', p: 2 } }), C(2, 'feast', 'Captains\' Ball', 'ssc', { per: { k: 'wind', p: 3 } }),
  C(2, 'feast', 'Night of Telescopes', 'xxt', { per: { k: 'star', p: 2 } }), C(2, 'feast', 'Procession of Giants', 'tcx', { per: { k: 'part', p: 1, all: 1 }, p: 2 }), C(2, 'feast', 'Carnival of Colours', 'tcs', { per: { k: 'kinds', p: 2 } }), C(2, 'feast', 'Good Neighbours\' Day', 'xcs', { per: { k: 'garden', p: 1, all: 1 } }),
];

// Each city starts from its marvel, which already makes one good. The three parts can be built in any order.
const M = (name, g, ...parts) => ({ name, g, parts: parts.map(([part, cost, fx]) => ({ name: part, n: 0, cost, ...fx })) });
export const MARVELS = [
  M('The Lantern Whale', 's', ['Tail', 'tt', { p: 2, now: 5 }], ['Belly', 'ccx', { p: 6 }], ['Lantern', 'ssxt', { p: 9 }]),
  M('The Upside-Down Orchard', 't', ['Roots', 'cc', { p: 4 }], ['Branches', 'xxs', { per: { k: 'garden', p: 1 }, p: 3 }], ['Fruit', 'tttc', { p: 9 }]),
  M('The Thousand Bells', 'c', ['Frame', 'tt', { w: 2, p: 2 }], ['Bells', 'ccc', { p: 6 }], ['Echo', 'xxss', { w: 3, p: 5 }]),
  M('The Crystal Staircase', 'x', ['Steps', 'ss', { p: 4 }], ['Landing', 'xxt', { s: 9, p: 2 }], ['Summit', 'xxcc', { p: 9 }]),
  M('The Giant\'s Kite', 's', ['Ribbon', 'tc', { w: 2, p: 2 }], ['Frame', 'ttx', { p: 6 }], ['Sail', 'sssc', { w: 3, p: 5 }]),
  M('The Clockwork Moon', 'c', ['Gears', 'xx', { p: 2, now: 5 }], ['Dial', 'cct', { s: 9, p: 2 }], ['Moon', 'ccxs', { p: 9 }]),
  M('The Singing Waterfall', 'x', ['Pool', 'ts', { sell: 2, p: 3, now: 2 }], ['Falls', 'xxc', { p: 6 }], ['Rainbow', 'sstt', { p: 9 }]),
  M('The Wandering Carousel', 't', ['Platform', 'cs', { g: any, p: 1 }], ['Animals', 'tts', { p: 6 }], ['Canopy', 'ttxc', { p: 9 }]),
];
