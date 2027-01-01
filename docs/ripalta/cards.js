// Every piece of Ripalta: grapes, orders, guests, buildings, weather, places of the village. Only data, no DOM.
// Names and texts are in English; the Italian is in it.js.

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], TIERS = ['Shore', 'Slope', 'Summit'];

/** Grapes: color w | r, body 1..4, price, the terrace they love (0 shore, 1 slope, 2 summit), cards in the deck. The last two are the old vines everybody starts with. */
export const VINES = [
  { name: 'Salmastra', c: 'w', body: 1, price: 1, loves: 0, n: 5 }, { name: 'Ventola', c: 'w', body: 2, price: 2, loves: 2, n: 4 },
  { name: 'Lumera', c: 'w', body: 2, price: 2, loves: 1, n: 4 }, { name: 'Biancospina', c: 'w', body: 3, price: 4, loves: 2, n: 4 },
  { name: 'Mielina', c: 'w', body: 3, price: 4, loves: 0, n: 4 }, { name: 'Albadoro', c: 'w', body: 4, price: 6, loves: 1, n: 3 },
  { name: 'Scoglina', c: 'r', body: 1, price: 1, loves: 0, n: 5 }, { name: 'Ruggine', c: 'r', body: 2, price: 2, loves: 1, n: 4 },
  { name: 'Ginestrel', c: 'r', body: 2, price: 2, loves: 0, n: 4 }, { name: 'Nerella', c: 'r', body: 3, price: 4, loves: 1, n: 4 },
  { name: 'Tramonta', c: 'r', body: 3, price: 4, loves: 2, n: 4 }, { name: 'Pietranera', c: 'r', body: 4, price: 6, loves: 2, n: 3 },
  { name: 'Old white vine', c: 'w', body: 1, price: 0, loves: -1, n: 0 }, { name: 'Old red vine', c: 'r', body: 1, price: 0, loves: -1, n: 0 },
];
export const OLD = [12, 13];

/** Wines: the crates they take and how many years they get better in the cellar. */
export const WINES = {
  w: { name: 'White', from: 'w', min: 1, max: 3, years: 1 },
  r: { name: 'Red', from: 'r', min: 1, max: 3, years: 3 },
  a: { name: 'Amber', from: 'w', min: 2, max: 3, years: 2, needs: 'jars' },
  p: { name: 'Sweet', from: '*', min: 2, max: 3, years: 4, needs: 'loft' },
};

/** Buildings: each can be built once by every player and is worth 1 renown at the end. */
export const BUILDINGS = {
  cistern: { name: 'Cistern', icon: '💧', price: 3, text: 'Bad weather never lowers your grapes.' },
  hives: { name: 'Beehives', icon: '🐝', price: 3, text: 'When you tend one terrace, you tend all of them.' },
  porch: { name: 'Tasting porch', icon: '⛱️', price: 4, text: 'Each tasting gives 1 coin and 1 renown more.' },
  rooms: { name: 'Guest rooms', icon: '🛏️', price: 3, text: 'You get 2 guests instead of 1 every New Year.' },
  loft: { name: 'Drying loft', icon: '🧺', price: 4, text: 'You can make sweet wine.' },
  jars: { name: 'Clay jars', icon: '🏺', price: 4, text: 'You can make amber wine.' },
  cart: { name: 'Mule and cart', icon: '🫏', price: 5, text: 'Every order you fill gives 1 coin and 1 renown more.' },
  press: { name: 'Great press', icon: '⚙️', price: 6, text: 'Every wine you make gets 1 quality more.' },
  cellar: { name: 'Deep cellar', icon: '🛢️', price: 6, text: '3 more places in the cellar, and every wine gets better for 1 more year.' },
  chapel: { name: 'Chapel', icon: '🔔', price: 9, text: '5 renown at once.' },
};

/** Weather: what it does to the grapes of shore, slope and summit. */
export const WEATHER = [
  { name: 'Gentle summer', icon: '🌤️', d: [1, 1, 1] }, { name: 'Long drought', icon: '🏜️', d: [-1, 0, 1] },
  { name: 'Salt wind', icon: '🌬️', d: [-1, 1, 0] }, { name: 'Hail on the summit', icon: '🌨️', d: [1, 0, -1] },
  { name: 'Morning mist', icon: '🌫️', d: [0, 1, 1] }, { name: 'Warm nights', icon: '🌙', d: [1, 1, 0] },
  { name: 'Landslide rain', icon: '⛈️', d: [0, -1, 0] }, { name: 'Golden sun', icon: '☀️', d: [0, 2, 0] },
  { name: 'Sea breeze', icon: '⛵', d: [2, 0, 0] }, { name: 'Clear mountain air', icon: '🏔️', d: [0, 0, 2] },
];

export const MARKETS = { h: { name: 'Harbor', icon: '⚓' }, c: { name: 'City', icon: '🏛️' }, a: { name: 'Abbey', icon: '⛪' }, o: { name: 'Overseas', icon: '🧭' } };
/** Renown at the end for having served 0, 1, 2, 3 or 4 different markets. */
export const ROUTES = [0, 0, 2, 5, 9];

// Orders: level (1 = may be dealt at the start), market, name, wines asked [type or *, least quality], renown, coins.
const o = (l, m, name, want, r, c) => ({ l, m, name, want, r, c });
export const ORDERS = [
  o(1, 'h', 'Fishermen’s tavern', [['w', 2]], 3, 2), o(1, 'h', 'Net menders', [['r', 2]], 3, 2), o(1, 'c', 'Corner grocer', [['w', 2]], 3, 2), o(1, 'c', 'Night porters', [['r', 2]], 3, 2),
  o(1, 'a', 'Monks’ table', [['r', 3]], 3, 3), o(1, 'a', 'Pilgrims’ hostel', [['w', 3]], 3, 3), o(1, 'o', 'Ship’s cook', [['*', 3]], 3, 2), o(1, 'o', 'Lighthouse keeper', [['*', 3]], 3, 2),
  o(2, 'h', 'Regatta lunch', [['w', 4]], 5, 3), o(2, 'h', 'Customs office', [['r', 4]], 5, 3), o(2, 'c', 'Theater bar', [['w', 4]], 5, 3), o(2, 'c', 'Printers’ dinner', [['r', 4]], 5, 3),
  o(2, 'a', 'Choir rehearsal', [['w', 5]], 6, 3), o(2, 'a', 'Abbot’s birthday', [['r', 5]], 6, 3), o(2, 'o', 'Island hotel', [['w', 5]], 6, 3), o(2, 'o', 'Northern bistro', [['r', 5]], 6, 3),
  o(2, 'h', 'Boat launch', [['w', 3], ['r', 3]], 8, 4), o(2, 'c', 'Wedding feast', [['w', 4], ['r', 3]], 9, 4), o(2, 'a', 'Harvest mass', [['r', 3], ['*', 3]], 8, 4), o(2, 'o', 'Mixed cargo', [['*', 4], ['*', 2]], 8, 4),
  o(2, 'h', 'Oyster stall', [['a', 4]], 7, 3), o(2, 'c', 'Pastry shop', [['p', 4]], 7, 3), o(2, 'a', 'Infirmary cordial', [['p', 5]], 8, 3), o(2, 'o', 'Spice trader', [['a', 5]], 8, 3),
  o(3, 'h', 'Admiral’s table', [['r', 7]], 10, 4), o(3, 'h', 'Grand regatta', [['w', 6]], 8, 4), o(3, 'c', 'Opera gala', [['w', 6]], 8, 4), o(3, 'c', 'Bankers’ club', [['r', 7]], 10, 4),
  o(3, 'a', 'Jubilee wine', [['r', 8]], 12, 4), o(3, 'a', 'Relic procession', [['r', 5], ['w', 5]], 12, 4), o(3, 'o', 'Royal embassy', [['r', 6], ['w', 5]], 14, 5), o(3, 'o', 'Ocean liner', [['r', 6]], 7, 5),
  o(3, 'h', 'Smoked fish house', [['a', 6]], 10, 4), o(3, 'c', 'Collector’s vault', [['p', 7]], 12, 4), o(3, 'a', 'Bishop’s gift', [['p', 6], ['r', 4]], 15, 4), o(3, 'o', 'Desert caravan', [['a', 5], ['p', 5]], 16, 5),
];

/** Guests: the seasons they come in (0 spring … 3 winter). `act` is an action of the village done through them, with `m` making it better;
    `ask` is another choice: 'sky' | 'wine'. The rest is in game.js. */
const ANY = [0, 1, 2, 3], g = (name, icon, s, text, more = {}) => ({ name, icon, s, text, ...more });
export const GUESTS = [
  g('Retired sailor', '🧔', ANY, 'Get 4 coins.'),
  g('Seedling seller', '🌱', [0], 'Plant up to 2 vines and pay 3 coins less in all.', { act: 'plant', m: { off: 3 } }),
  g('Master mason', '🧱', [0, 3], 'Build and pay 3 coins less.', { act: 'build', m: { off: 3 } }),
  g('Dry-wall crew', '🪨', [0], 'Open the next terrace for free, get 2 coins and 1 renown.', { act: 'clear', m: { off: 9, c: 2 } }),
  g('Botanist', '🔬', [1], 'All your grapes get 1 quality more this year.'),
  g('Village children', '🧒', [1], 'Tend a terrace: its grapes get 2 quality more instead of 1.', { act: 'tend', m: { plus: 1 } }),
  g('Travel writer', '📓', [1], 'Hold a tasting and get 2 renown more.', { act: 'taste', m: { r: 2 } }),
  g('Wine broker', '💼', [1, 3], 'Take an order and get 3 coins.', { act: 'broker', m: { c: 3 } }),
  g('Grape pickers', '🧑‍🌾', [2], 'Harvest all your terraces at once.', { act: 'harvest', m: { all: 1 } }),
  g('Enologist', '🧪', [2], 'Make up to 2 wines, each with 1 quality more.', { act: 'ferment', m: { plus: 1 } }),
  g('Jam maker', '🍯', [2], 'Sell up to 3 crates and get 1 coin more for each.', { act: 'market', m: { plus: 1 } }),
  g('Ship captain', '👩‍✈️', [3], 'Make a delivery and get 2 renown more.', { act: 'deliver', m: { r: 2 } }),
  g('Old cellarman', '👴', [3], 'All your wines get 1 quality more.'),
  g('Cousin from the hills', '💪', [0, 1, 2], 'You get 2 more hands until the end of the year.'),
  g('Bell founder', '🛎️', ANY, 'Pay 3 coins and get 3 renown.'),
  g('Wine judge', '🏅', [3], 'Get 3 renown if you have a wine of quality 6 or more, else 1.'),
  g('Landscape painter', '🎨', ANY, 'Get 1 renown for each open terrace.'),
  g('Old fisherwoman', '🎣', [0], 'Choose which of the two forecasts comes true, and get 2 coins.', { ask: 'sky' }),
  g('Night smuggler', '🌘', ANY, 'Sell a wine for 3 coins more than its quality.', { ask: 'wine' }),
  g('Mail carrier', '📬', ANY, 'Get 1 coin and draw 2 guests.'),
  g('Cooper', '🪵', [2, 3], 'A wine gets 2 quality more.', { ask: 'wine' }),
  g('Baker', '🥖', ANY, 'Get 2 coins and 1 renown.'),
  g('Schoolteacher', '👩‍🏫', ANY, 'Get 1 renown for every 2 vines on your terraces, at most 4.'),
  g('Village mayor', '🎖️', ANY, 'Get 2 coins for each of your buildings, at most 6.'),
];

/** Places of the village: the seasons they are open. `wide` ones have one place more; `free` ones are never full. */
export const PLACES = {
  plant: { name: 'Nursery', icon: '🌱', s: [0], text: 'Buy up to 2 vines and plant them' },
  clear: { name: 'Dry walls', icon: '🪨', s: [0], text: 'Open your next terrace and get 1 renown' },
  hire: { name: 'Hiring fair', icon: '🤝', s: [0], text: 'One more hand, from next year on' },
  tend: { name: 'Vineyard', icon: '✂️', s: [1], text: 'Tend a terrace: better grapes this year' },
  taste: { name: 'Tasting', icon: '🍷', s: [1], text: 'Let visitors try a wine, for coins' },
  square: { name: 'Village square', icon: '⛲', s: [1], text: 'Draw 2 guests' },
  harvest: { name: 'Harvest', icon: '🧺', s: [2], text: 'Pick all the grapes of up to 2 terraces', wide: 1 },
  ferment: { name: 'Winery', icon: '🍇', s: [2], text: 'Make up to 2 wines', wide: 1 },
  market: { name: 'Grape market', icon: '⚖️', s: [2], text: 'Sell up to 3 crates of grapes' },
  feast: { name: 'Village feast', icon: '🎉', s: [2], text: 'Pay 3 coins for 2 renown' },
  deliver: { name: 'Pier', icon: '⛵', s: [3], text: 'Fill up to 2 orders with your wines', wide: 1 },
  rack: { name: 'Cellar work', icon: '🕯️', s: [3], text: 'Up to 2 wines age a year at once: 1 quality more' },
  broker: { name: 'Order board', icon: '📜', s: [1, 3], text: 'Take an order' },
  build: { name: 'Builders', icon: '🔨', s: [0, 3], text: 'Put up a building' },
  inn: { name: 'Inn', icon: '🏠', s: [0, 1, 2, 3], text: 'Play one of your guests' },
  jobs: { name: 'Odd jobs', icon: '🪙', s: [0, 1, 2, 3], text: 'Get 2 coins', free: 1 },
};
export const placesIn = season => Object.keys(PLACES).filter(k => PLACES[k].s.includes(season));
