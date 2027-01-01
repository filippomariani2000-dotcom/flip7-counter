// The names and short texts of every piece, used by the screens. The Italian is in it.js.
export const GOOD = { w: ['🪵', 'Wood'], s: ['🪨', 'Stone'], f: ['🍄', 'Wild food'], r: ['🌾', 'Rye'], m: ['🥛', 'Milk'], c: ['🧀', 'Cheese'], h: ['🌿', 'Hay'], o: ['🪙', 'Coins'], a: ['🍎', 'Apples'] };
export const ANIMAL = { g: ['🐐', 'Goat', 'Goats'], s: ['🐑', 'Sheep', 'Sheep'], k: ['🐄', 'Cow', 'Cows'], p: ['🐖', 'Pig', 'Pigs'] };
export const PLOT = ['Grass', 'Trees', 'Rocks', 'Field', 'Sown field', 'Meadow', 'Pasture', 'Orchard'];
export const LEVEL = ['High', 'Slope', 'Valley', 'Riverside'];
/** [icon, name, one line on the tile, the whole rule in the panel] */
export const PLACE = {
  sow: ['🌱', 'Sowing', 'Sow all your fields', 'All your empty fields are sown. The rye comes in at the end of autumn: 3 from a valley field, 2 from one on the slope, 1 more beside a pasture. The first helper here also gets 1 rye.'],
  mow: ['🌿', 'Mowing', 'Hay from every meadow', 'Every meadow gives 2 hay, 1 more beside a pasture. The first helper here gets 2 hay more.'],
  alp: ['🏔️', 'High pastures', 'Extra milk up there', 'Goats and cows go up to your high pastures: 1 milk for each that fits, 3 on each high pasture. At the end of summer they are milked as always.'],
  dairy: ['🧀', 'Dairy', 'Milk becomes cheese', 'Each milk becomes 1 cheese. The first helper turns up to 6 milk into cheese, the others up to 4.'],
  fair: ['🎪', 'Autumn fair', 'Sell what you like', 'Sell as much as you like: cheese 3 coins, rye 1, goat 2, sheep 3, cow 5.'],
  woods: ['🌲', 'Woods', 'Wood', 'The first helper brings home 4 wood, the second 3, the others 2.'],
  quarry: ['⛏️', 'Quarry', 'Stone', 'The first helper brings home 3 stone, the second 2, the others 1.'],
  forage: ['🧺', 'Foraging', 'Wild food', 'The first helper finds 4 wild food, the second 3, the others 2. In autumn everyone finds 1 more.'],
  land: ['🪓', 'Work the land', 'Turn wild plots into farm', 'Turn a wild plot into a field, a meadow or a pasture. The first helper does up to 2 plots, the others 1. A pasture costs 2 wood. Trees give 1 wood when cleared, rocks 1 stone. No fields up high.'],
  build: ['🔨', 'Workshops', 'Build one workshop', 'Build one of the five workshops on show and pay its cost. A new one takes its place at once.'],
  rooms: ['🛏️', 'New bedroom', '1 more bed', 'Pay 3 wood and 1 stone for 1 more bed, up to 5.'],
  welcome: ['👋', 'Welcome', '1 more helper', 'With a free bed, pay 2 coins and somebody comes to live with you. They work from the next season, and eat in winter.'],
  stock: ['🐄', 'Livestock', 'Buy 1 or 2 animals', 'Buy up to 2 animals you have room for: goat 2 coins, sheep 2, cow 4.'],
  inn: ['🍷', 'Inn', '1 coin, and start first', 'Take 1 coin. You start the next season.'],
  work: ['🪙', 'Day work', '2 coins, always free', 'Take 2 coins. There is always room here.'],
  pedlar: ['🎒', 'Pedlar', 'Buy goods, 1 coin each', 'Buy up to 4 goods for 1 coin each: wood, stone, wild food, hay or apples.'],
  apples: ['🍎', 'Apple picking', 'Apples from every orchard', 'Every orchard gives 2 apples, 1 more beside a meadow. The first helper here gets 2 apples more.'],
  feast: ['🥧', 'Village feast', 'Different foods for points', 'Bring 2 to 5 different foods, one of each: wild food, apples, rye, milk, cheese. 2 foods are worth 2 points, 3 are worth 4, 4 are worth 7, 5 are worth 10.'],
  deliver: ['📜', 'Requests', 'Bring what is asked', 'Bring the goods of a request on show and take its points and coins. The first helper can bring 2 requests, the others 1.'],
};
export const SHOP = {
  oven: ['🍞', 'Bread oven', 'In winter each rye feeds 2'], cellar: ['🏚️', 'Cheese cellar', 'At the end 1 more point for each cheese, up to 6'], loft: ['🏠', 'Hay loft', '1 more hay from each meadow you mow'],
  stall: ['🐮', 'Big stall', 'Room for 3 more animals'], saw: ['🪚', 'Sawmill', '1 more wood in the woods'], hoist: ['🏗️', 'Stone hoist', '1 more stone in the quarry'],
  bees: ['🐝', 'Beehives', '1 wild food for each meadow at the end of summer'], mill: ['💧', 'Water channel', '1 more rye from each sown field'], kettle: ['🍲', 'Copper kettle', '1 more cheese each time at the dairy'],
  wheel: ['🧶', 'Spinning wheel', 'Sheep give 2 coins instead of 1 in spring'], chapel: ['⛪', 'Chapel', 'Nothing but points'], guests: ['🧳', 'Guest room', '1 coin at the start of each season'],
  herbs: ['🪴', 'Herb garden', 'In winter your people need 2 less food'], fence: ['🚧', 'Fence maker', 'Pastures cost no wood'], school: ['🏫', 'School', 'At the end 1 point for each of your people'],
  tower: ['🔔', 'Bell tower', 'At the end 2 more points for each full row'], stand: ['🛒', 'Market stand', 'Cheese sells for 1 coin more at the fair'], dog: ['🐕', 'Sheepdog', 'In spring 1 more young if there is room'],
  press: ['🧃', 'Cider press', '1 coin for each orchard at the end of autumn'], sty: ['🐖', 'Pigsty', 'Your pigs need no hay'], cart: ['🛷', 'Handcart', 'Bring 1 more request each time'],
  loom: ['🧵', 'Loom', 'At the end 1 more point for each sheep'], pond: ['🐟', 'Trout pond', '2 wild food at the end of each spring'], shed: ['🧰', 'Tool shed', 'Always change up to 2 plots when you work the land'],
  table: ['🪑', 'Long table', '2 more points for each feast'], graft: ['🌳', 'Tree nursery', '1 more apple from each orchard'], well: ['🪣', 'Stone well', 'In winter your animals need 2 less hay in all'],
  dial: ['🕰️', 'Sundial', 'At the end 1 point for each of your workshops'], bridge: ['🌉', 'Footbridge', 'At the end 4 more points if the riverside is full'], sign: ['🪧', 'Inn sign', '2 more coins each time you go to the inn'],
};
/** Talents of the grand farm: each family has one. */
export const TALENT = {
  woodman: ['🪓', 'Woodcutter', '1 more wood each time in the woods'], mason: ['🧱', 'Mason', 'A new bedroom costs only 1 wood and 1 stone'], picker: ['🧺', 'Gatherer', '1 more each time you go foraging or apple picking'],
  herder: ['🐏', 'Herder', 'Room for 2 more animals'], cheeser: ['🧀', 'Cheesemaker', '1 more cheese each time at the dairy'], trader: ['💼', 'Handyman', 'Day work brings 3 coins'],
  host: ['🤝', 'Good host', 'Welcome costs no coins'], sower: ['🌾', 'Sower', '1 rye for each field when you sow'], carter: ['📯', 'Messenger', '2 more coins for each request'],
  mower: ['🌿', 'Mower', '2 more hay each time you mow'], saver: ['💰', 'Saver', '3 coins at the start of each spring after the first'], cook: ['👩‍🍳', 'Cook', '2 more points for each feast'],
};
export const PRIZE = { cheese: ['🧀', 'Most cheese'], animals: ['🐾', 'Most animals'], cows: ['🐄', 'Most cows'], goats: ['🐐', 'Most goats'], sheep: ['🐑', 'Most sheep'], fields: ['🌾', 'Most fields'], meadows: ['🌿', 'Most meadows'], people: ['🧑‍🌾', 'Most people'], workshops: ['🔨', 'Most workshops'], coins: ['🪙', 'Most coins'], orchards: ['🍎', 'Most orchards'], pigs: ['🐖', 'Most pigs'], requests: ['📜', 'Most requests'], feasts: ['🥧', 'Most feast points'] };
/** Why a place cannot be used now (codes of barred in game.js). */
export const WHY = { closed: 'Closed in this season', full: 'No room left here this season', nofield: 'You have no empty field', nomeadow: 'You have no meadow', nohigh: 'You have no high pasture', nomilkers: 'You have no goats or cows', nomilk: 'You have no milk', nosale: 'You have nothing to sell', noplot: 'All your plots are in use', nobuild: 'You cannot pay for any workshop on show', norequest: 'You cannot fill any request on show', noorchard: 'You have no orchard', nofeast: 'You need at least 2 different foods', maxrooms: 'You have all the beds', norooms: 'You need 3 wood and 1 stone', maxppl: 'Your family is complete', nobed: 'You need a free bed', nocoins: 'You need more coins', noroom: 'You have no room for more animals' };
export const LINES = { people: 'People', rooms: 'New bedrooms', plots: 'Plots in use', rows: 'Full rows', animals: 'Animals', sets: 'Goat, sheep and cow together', cheese: 'Cheese', coins: 'Coins', workshops: 'Workshops', hunger: 'Hunger', mixed: 'Mixed levels', requests: 'Requests', feasts: 'Feasts', cold: 'No firewood', prizes: 'Village prizes', total: 'Total' };
/** What each line is worth, for the score table and the help. */
export const WORTHS = { people: '3 each', rooms: '1 each', plots: '1 each', rows: '2 each', animals: 'goat 2, sheep 2, cow 3', sets: '3 each set', cheese: '1 each', coins: '1 for every 3', workshops: 'the points on them', hunger: '−2 for each missing meal', mixed: '3 each full level with 3 different uses', requests: 'the points on them', feasts: 'the points won', cold: '−1 for each missing wood', prizes: 'most 4, second 2' };
/** Rules of places that the grand farm changes. */
export const GRAND_RULE = {
  sow: 'All your empty fields are sown. The rye comes in at the end of autumn: 4 from a field by the river, 3 in the valley, 2 on the slope, 1 more beside a pasture. The first helper here also gets 1 rye.',
  fair: 'Sell as much as you like: cheese 3 coins, rye 1, apples 1, goat 2, sheep 3, cow 5, pig 3.',
  land: 'Turn a wild plot into a field, a meadow, a pasture or an orchard. The first helper does up to 2 plots, the others 1. A pasture costs 2 wood, an orchard 1 coin. Trees give 1 wood when cleared, rocks 1 stone. No fields or orchards up high, no pastures by the river.',
  build: 'Build one of the six workshops on show and pay its cost. A new one takes its place at once.',
  rooms: 'Pay 3 wood and 1 stone for 1 more bed, up to 7.',
  stock: 'Buy up to 2 animals you have room for: goat 2 coins, sheep 2, cow 4, pig 3.',
};
export const GRAND_WORTHS = { animals: 'goat 2, sheep 2, cow 3, pig 2' };
