// The whole rule book of Sky Marvels, in our own words. The lists of cards and marvels, and the numbers, are built from
// the game itself, so they cannot go out of date.
import { deck, HAND, TURNS, START, LINE, RATE, PRIZES } from './game.js';
import { CARDS, MARVELS, STARS, KINDS } from './cards.js';

export const NAMES_IT = {
  // workshops
  'Driftwood Raft': 'Zattera di legnetti', 'Kettle Smithy': 'Fucina dei paioli', 'Crystal Hollow': 'Grotta di cristallo', 'Weavers\' Loft': 'Soffitta dei tessitori',
  'Tinkers\' Yard': 'Cortile degli stagnini', 'Lace Lantern Shop': 'Bottega delle lanterne di pizzo', 'Mast Yard': 'Cantiere degli alberi maestri', 'Lens Foundry': 'Fonderia delle lenti', 'Toy Workshop': 'Officina dei giocattoli', 'Bell Tent': 'Tenda a campana',
  'Great Sawmill': 'Grande segheria', 'Twin Furnaces': 'Forni gemelli', 'Prism Mine': 'Miniera dei prismi', 'Dye House': 'Tintoria', 'Inventors\' Hall': 'Salone degli inventori', 'Cloud Mill': 'Mulino delle nuvole',
  // markets
  'Ferry Landing': 'Approdo del traghetto', 'Rope Bridge': 'Ponte di corda', 'Tea Balloon': 'Mongolfiera del tè', 'Toll Gate': 'Casello del pedaggio',
  'Balloon Harbour': 'Porto delle mongolfiere', 'Spice Carousel': 'Giostra delle spezie', 'Swap Market': 'Mercatino del baratto', 'Auction Gondola': 'Gondola delle aste', 'Peddlers\' Arcade': 'Portico degli ambulanti',
  'Cloud Bank': 'Banca delle nuvole', 'Lantern Bazaar': 'Bazar delle lanterne', 'Merchants\' Mast': 'Pennone dei mercanti',
  // gardens
  'Picnic Meadow': 'Prato del picnic', 'Moss Terrace': 'Terrazza di muschio', 'Chime Court': 'Cortile dei campanellini', 'Rain Fountain': 'Fontana della pioggia', 'Kite Square': 'Piazza degli aquiloni',
  'Mirror Pond': 'Stagno a specchio', 'Hedge Maze': 'Labirinto di siepi', 'Sundial Plaza': 'Piazza della meridiana', 'Ribbon Bandstand': 'Palchetto dei nastri', 'Butterfly House': 'Casa delle farfalle', 'Weathercock Tower': 'Torre della banderuola',
  'Moonflower Dome': 'Cupola dei fiori di luna', 'Waterwheel Park': 'Parco delle ruote ad acqua', 'Amphitheatre of Echoes': 'Anfiteatro degli echi', 'Tapestry Gallery': 'Galleria degli arazzi', 'Palace of Breezes': 'Palazzo delle brezze', 'Aurora Gardens': 'Giardini dell\'aurora',
  // airships
  'Paper Glider': 'Aliante di carta', 'Patchwork Skiff': 'Barchetta a toppe', 'Barrel Boat': 'Botte volante', 'Copper Propeller': 'Elica di rame',
  'Racing Gondola': 'Gondola da corsa', 'Swallow Clipper': 'Veliero rondine', 'Gear Galleon': 'Galeone a ingranaggi', 'Bellows Barge': 'Chiatta a mantici',
  'Thunder Schooner': 'Goletta del tuono', 'Comet Chaser': 'Inseguicomete', 'Feather Frigate': 'Fregata di piume', 'Flying Lighthouse': 'Faro volante',
  // stars
  'The Kettle': 'Il Paiolo', 'The Heron': 'L\'Airone', 'The Ladder': 'La Scaletta', 'The Fox': 'La Volpe', 'The Compass': 'La Bussola', 'The Whale': 'La Balena', 'The Key': 'La Chiave', 'The Umbrella': 'L\'Ombrello', 'The Snail': 'La Chiocciola',
  // festivals
  'Makers\' Supper': 'Cena degli artigiani', 'Bazaar Night': 'Notte del bazar', 'Blossom Week': 'Settimana in fiore', 'Captains\' Ball': 'Ballo dei capitani', 'Night of Telescopes': 'Notte dei telescopi', 'Procession of Giants': 'Sfilata dei giganti', 'Carnival of Colours': 'Carnevale dei colori', 'Good Neighbours\' Day': 'Festa del buon vicinato',
  // marvels and their parts
  'The Lantern Whale': 'La Balena Lanterna', 'Tail': 'Coda', 'Belly': 'Pancia', 'Lantern': 'Lanterna',
  'The Upside-Down Orchard': 'Il Frutteto Sottosopra', 'Roots': 'Radici', 'Branches': 'Rami', 'Fruit': 'Frutti',
  'The Thousand Bells': 'Le Mille Campane', 'Frame': 'Telaio', 'Bells': 'Campane', 'Echo': 'Eco',
  'The Crystal Staircase': 'La Scala di Cristallo', 'Steps': 'Gradini', 'Landing': 'Pianerottolo', 'Summit': 'Cima',
  'The Giant\'s Kite': 'L\'Aquilone del Gigante', 'Ribbon': 'Nastro', 'Sail': 'Vela',
  'The Clockwork Moon': 'La Luna a Orologeria', 'Gears': 'Ingranaggi', 'Dial': 'Quadrante', 'Moon': 'Luna',
  'The Singing Waterfall': 'La Cascata Canterina', 'Pool': 'Laghetto', 'Falls': 'Salto', 'Rainbow': 'Arcobaleno',
  'The Wandering Carousel': 'La Giostra Girovaga', 'Platform': 'Pedana', 'Animals': 'Animali', 'Canopy': 'Tendone',
};

const LANG = {
  en: {
    name: n => n, and: ' and ', or: ' or ', free: 'free', cost: 'Cost',
    good: { t: 'timber', c: 'copper', x: 'crystal', s: 'cloth' },
    coins: n => `${n} ${n === 1 ? 'coin' : 'coins'}`, points: n => `${n} ${n === 1 ? 'point' : 'points'}`,
    eras: ['Era of Wind', 'Era of Sun', 'Era of Stars'],
    kind: { work: 'workshops', trade: 'markets', garden: 'gardens', wind: 'airships', star: 'observatories', feast: 'festivals' },
    one: { work: 'workshop', trade: 'market', garden: 'garden', wind: 'airship', star: 'observatory', part: 'marvel part', kinds: 'different kind of building' },
    makes: g => `makes ${g} every turn`, choice: g => `makes ${g} every turn (only one of these)`, now: c => `${c} at once`,
    sails: n => `${n} ${n === 1 ? 'sail' : 'sails'}`,
    star: s => `a star on ${s}`, anyStar: 'a free star on any square of your chart',
    deal: 'every good you buy costs 1 coin', sell: n => `${n} more coins for every card you sell`,
    per: (what, k, all) => `${what} for each ${k} ${all ? 'in your city and in your neighbours\' cities' : 'in your city'}`,
    atOnce: ' (paid at once)', atEnd: ' (counted at the end)',
  },
  it: {
    name: n => NAMES_IT[n], and: ' e ', or: ' o ', free: 'gratis', cost: 'Costo',
    good: { t: 'legno', c: 'rame', x: 'cristallo', s: 'stoffa' },
    coins: n => `${n} ${n === 1 ? 'moneta' : 'monete'}`, points: n => `${n} ${n === 1 ? 'punto' : 'punti'}`,
    eras: ['Era del Vento', 'Era del Sole', 'Era delle Stelle'],
    kind: { work: 'officine', trade: 'mercati', garden: 'giardini', wind: 'aeronavi', star: 'osservatori', feast: 'feste' },
    one: { work: 'officina', trade: 'mercato', garden: 'giardino', wind: 'aeronave', star: 'osservatorio', part: 'pezzo di meraviglia', kinds: 'tipo diverso di edificio' },
    makes: g => `produce ${g} a ogni turno`, choice: g => `produce ${g} a ogni turno (una sola a scelta)`, now: c => `${c} subito`,
    sails: n => `${n} ${n === 1 ? 'vela' : 'vele'}`,
    star: s => `una stella nella casella ${s}`, anyStar: 'una stella libera in una casella a scelta della tua carta del cielo',
    deal: 'ogni merce che compri costa 1 moneta', sell: n => `${n} monete in più per ogni carta che vendi`,
    per: (what, k, all) => `${what} per ogni ${k} ${all ? 'nella tua città e in quelle dei vicini' : 'nella tua città'}`,
    atOnce: ' (incassi subito)', atEnd: ' (si conta alla fine)',
  },
};
const cap = s => s[0].toUpperCase() + s.slice(1);
const join = (list, L) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')}${L.and}${list.at(-1)}`);
const goods = (letters, L) => join(Object.keys(L.good).map(g => [g, [...letters].filter(x => x === g).length]).filter(q => q[1]).map(([g, n]) => `${n} ${L.good[g]}`), L);
const price = (f, L) => join([...(f.n ? [L.coins(f.n)] : []), ...(f.cost ? [goods(f.cost, L)] : [])], L) || L.free;
function effect(f, L) {
  const out = [];
  if (f.g) out.push(f.g.includes('/') ? L.choice(f.g.split('/').map(g => `1 ${L.good[g]}`).join(L.or)) : L.makes(goods(f.g, L)));
  if (f.s != null) out.push(f.s === 9 ? L.anyStar : L.star(L.name(STARS[f.s])));
  if (f.w) out.push(L.sails(f.w));
  if (f.deal) out.push(L.deal);
  if (f.sell) out.push(L.sell(f.sell));
  if (f.now) out.push(L.now(L.coins(f.now)));
  if (f.per?.now) out.push(L.per(L.coins(f.per.now), L.one[f.per.k], f.per.all) + L.atOnce);
  if (f.per?.p) out.push(L.per(L.points(f.per.p), L.one[f.per.k], f.per.all) + L.atEnd);
  if (f.p) out.push(L.points(f.p));
  return out.join('; ');
}
const line = (f, L) => `${L.name(f.name)}. ${L.cost}: ${price(f, L)}. ${cap(effect(f, L))}.`;
const cardParts = L => [0, 1, 2].flatMap(e => KINDS.map(k => [`${L.eras[e]}: ${L.kind[k]}`, CARDS.filter(c => c.e === e && c.k === k).map(c => line(c, L))]).filter(p => p[1].length));
const marvelParts = (L, title, start) => MARVELS.map(m => [`${title}: ${L.name(m.name)}`, [start(goods(m.g, L)), ...m.parts.map(p => line(p, L))]]);
/** How many of each kind a three-player table has in an era, e.g. "8 workshops, 2 markets". */
const mix = (e, L) => { const d = deck(e, 3).map(i => CARDS[i].k); return join(KINDS.map(k => [k, d.filter(x => x === k).length]).filter(q => q[1]).map(([k, n]) => `${n} ${L.kind[k]}`), L); };
const prizes = (e, L) => `${L.eras[e]}: ${PRIZES[e].join(', ')}.`;
const chartRows = L => [0, 3, 6].map(i => STARS.slice(i, i + 3).map(L.name).join(', '));
const E = LANG.en, I = LANG.it;

export default {
  en: {
    goal: 'Build the finest city on your floating island. After three eras the player with the most points wins.',
    parts: [
      ['What is in the game', [
        'A city and a marvel for every player. The phone keeps the cards, the coins and the points.',
        'Four goods: timber, copper, crystal and cloth. Coins are not a good.',
        `Three decks, one for each era: ${join(E.eras, E)}. Each deck has ${HAND} cards for each player.`,
        `With 3 players the first deck has ${mix(0, E)}.`,
        `The second has ${mix(1, E)}. The third has ${mix(2, E)}.`,
        'Other tables have the same mix, in proportion. Every different card of a kind is used once before any is used twice.',
        'So a game may not use every card. In the Era of Wind the four workshops that make one fixed good come first.',
        `${MARVELS.length} marvels, each with three parts. All cards and marvels are listed below.`,
      ]],
      ['Setting up', [
        'At least 2 players, best with 3 to 7.',
        `Everyone starts with ${START} coins and one marvel. The marvel already makes one good every turn.`,
        'Marvels are dealt at random. With the option Same strength everyone gets the same marvel.',
        'The players sit in a circle. The one before you and the one after you are your two neighbours.',
        `Each player gets ${HAND} secret cards from the deck of the first era.`,
      ]],
      ['A turn', [
        'Everyone chooses one card at the same time, in secret, and what to do with it.',
        'Build it: pay its cost and it joins your city.',
        'Or use it to build a part of your marvel: pay the cost of the part. The card itself does nothing.',
        'Or sell it for coins.',
        'When everyone has chosen, all choices happen together. First all building and paying, then all coins earned.',
        'Then you pass the cards you have left to a neighbour.',
        'In the first and third era the cards go to the player after you, on your right. In the second era they go to the left.',
        `An era has ${TURNS} turns. The last card in each hand is thrown away, and nobody sees it.`,
      ]],
      ['Goods and costs', [
        'A cost can ask for goods, coins, or both. Coins in a cost are paid to the bank.',
        'Your buildings and your marvel make their goods again every turn. Goods are never used up or saved.',
        'A workshop marked "only one of these" gives you only one of them each turn. You can pick a different one next turn.',
        'Only what was in your city before this turn helps you pay.',
        'You can build a card only if you can pay its whole cost. You cannot build on credit.',
      ]],
      ['Buying from your neighbours', [
        'Missing a good? You can buy it from a neighbour who makes it.',
        'For sale are only the first good of their marvel and the goods of their workshops.',
        'Goods from markets and from marvel parts are never for sale.',
        'The first good you buy from a neighbour costs 1 coin, the second 2, the third 3, and so on.',
        'The count starts again every turn, and it is separate for each neighbour.',
        'With a Rope Bridge or a Swap Market every good you buy costs 1 coin.',
        'The coins go to that neighbour. They can spend them from the next turn.',
        'Neighbours cannot refuse, and they still have the good for themselves.',
        'You only buy goods from buildings they had before this turn.',
        'If there is more than one fair way to pay, you choose how much goes to each side.',
      ]],
      ['Selling a card', [
        `In the ${E.eras[0]} a card sells for 2 coins, in the ${E.eras[1]} for 3, in the ${E.eras[2]} for 4.`,
        'An Auction Gondola or the Pool of the Singing Waterfall adds 2 coins to every sale. Both together add more.',
        'Nobody sees which card you sold.',
      ]],
      ['Your marvel', [
        'A marvel has three parts. You can build them in any order, each one only once.',
        'Any card of your hand can be used to build a part.',
        'The parts are not buildings: they do not count as workshops, gardens or any other kind.',
      ]],
      ['The six kinds of building', [
        'Workshops make goods.',
        'Markets bring coins, cheaper buying, better sales, goods for yourself, or points.',
        'Gardens are worth points.',
        'Airships have sails for the race at the end of each era.',
        'Observatories draw stars on your star chart.',
        'Festivals, only in the third era, give points for what you and sometimes your neighbours have built.',
        'A card that pays coins for buildings counts them after everyone has built this turn, the card itself too if it fits.',
        'Points for buildings are counted at the very end. A festival counts itself when it fits what it counts.',
      ]],
      ['The star chart', [
        'Your chart has 9 squares in 3 rows of 3. Each square is a constellation.',
        `Top row: ${chartRows(E)[0]}. Middle row: ${chartRows(E)[1]}. Bottom row: ${chartRows(E)[2]}.`,
        'Every observatory is worth 1 point, and in the later eras its card adds more points.',
        `Every full line of 3 stars, across, down or diagonal, is worth ${LINE} points. One star can be part of several lines.`,
        'The same star a second time gives its points, but it fills no new square.',
        'A free star from a marvel is placed by the phone where it is worth most. It is worth 1 point too, and it can move as your chart grows.',
      ]],
      ['The race', [
        'At the end of each era the airships race. Count all your sails, from all eras, marvel parts included.',
        'Everybody races against the whole table, not only against neighbours.',
        'The better half of the table, rounded up, wins a prize. With 5 players that is 3 places.',
        `Points for first, second and third place. ${prizes(0, E)}`,
        prizes(1, E),
        prizes(2, E),
        'Places after the third that still win get the third prize.',
        'Players with the same sails share the place and each gets its full prize. The next places are skipped.',
        'With no sails you win no prize.',
      ]],
      ['End of the game', [
        'After the race of the third era everyone adds up their points.',
        'Points come from gardens, marvel parts, race prizes, the star chart, observatories, festivals and markets.',
        `Every ${RATE} coins left are worth 1 point. Leftover coins below ${RATE} are worth nothing.`,
        'Most points wins. In a tie, the one with more coins wins. If that is equal too, they share the win.',
        'The table keeps adding up the points of every game you play.',
      ]],
      ['Two players and big tables', [
        'With 2 players you have only one neighbour. You buy only from them, and cards that look at neighbours count them once.',
        'With 2 players the cards always go to the other one, and only the winner of the race gets a prize.',
        'With more than 7 players the rules stay the same. The decks grow with the table.',
        `With more than ${MARVELS.length} players and random marvels, some marvels appear twice.`,
      ]],
      ['Away, leaving, joining and undo', [
        'If someone is away, the leader can let the phone choose for them.',
        'For a player who has left, the phone chooses every turn. Their city stays and can still win.',
        'Someone who joins during a game waits and plays from the next game.',
        'The leader can undo. If a turn is undone, everyone chooses again.',
      ]],
      ...cardParts(E),
      ...marvelParts(E, 'Marvel', g => `Makes ${g} every turn from the start, and your neighbours can buy it.`),
    ],
    doubts: [
      ['Can I build two copies of the same card?', 'Yes. Both work and both count.'],
      ['Can my neighbour refuse to sell me goods?', 'No. Buying is automatic and they get the coins.'],
      ['If a neighbour buys my timber, can I still use it?', 'Yes. Goods are never used up, and both neighbours can buy the same good in the same turn.'],
      ['Can I spend this turn the coins a neighbour pays me this turn?', 'No. You can spend them from the next turn.'],
      ['My neighbour builds a workshop this turn. Can I buy from it right away?', 'No, only from the next turn.'],
      ['Can I buy from a neighbour\'s Peddlers\' Arcade or marvel part?', 'No. Only their marvel\'s first good and their workshops are for sale.'],
      ['I need two goods and both neighbours have them. What is cheapest?', 'One from each side costs 2 coins in all. Two from the same side cost 3 coins.'],
      ['Does a workshop with a choice give both goods?', 'No, one of them each turn. A double workshop, like the Great Sawmill, really gives two.'],
      ['I have a Rope Bridge and a Swap Market. Are goods free now?', 'No. Each good still costs 1 coin.'],
      ['Does the Toll Gate count a workshop built this very turn?', 'Yes, yours and your neighbours\'. Coins for buildings are counted after everyone has built.'],
      ['Do marvel parts count for festivals?', 'Only for the Procession of Giants, which counts marvel parts. They are not buildings of any kind.'],
      ['Does the Carnival of Colours count festivals too?', 'Yes. It is a building, so the festival kind counts.'],
      ['Can I use a card I cannot afford to build a marvel part?', 'Yes. You only pay the cost of the part.'],
      ['Must I build the marvel parts in order?', 'No. Any order, but each part only once.'],
      ['Can I build an Auction Gondola and sell for more in the same turn?', 'No. You do one thing with one card each turn.'],
      ['I have the same star twice. Is it wasted?', 'No. It still gives its points, but it does not help to make a new line.'],
      ['Two players tie for first in the race. Who gets second prize?', 'Nobody. Both get the first prize and the next one is third.'],
      ['Nobody has any sails. Who wins the race?', 'Nobody. With no sails there is no prize.'],
      ['Can I change my choice?', 'Yes, until the last player has chosen.'],
      ['Someone leaves in the middle of the game. Do we stop?', 'No. The phone chooses for them and the cards keep going round.'],
    ],
  },
  it: {
    goal: 'Costruisci la città più bella sulla tua isola volante. Dopo tre ere vince chi ha più punti.',
    parts: [
      ['Cosa c\'è nel gioco', [
        'Una città e una meraviglia per ogni giocatore. Il telefono tiene carte, monete e punti.',
        'Quattro merci: legno, rame, cristallo e stoffa. Le monete non sono una merce.',
        `Tre mazzi, uno per ogni era: ${I.eras[0]}, ${I.eras[1]} ed ${I.eras[2]}. Ogni mazzo ha ${HAND} carte per giocatore.`,
        `Con 3 giocatori il primo mazzo ha ${mix(0, I)}.`,
        `Il secondo ha ${mix(1, I)}. Il terzo ha ${mix(2, I)}.`,
        'Negli altri tavoli il miscuglio è lo stesso, in proporzione. Ogni carta diversa di un tipo esce una volta prima che una esca due volte.',
        'Quindi in una partita potresti non vedere tutte le carte. Nell\'Era del Vento escono prima le quattro officine con una merce fissa.',
        `${MARVELS.length} meraviglie, ognuna con tre pezzi. Carte e meraviglie sono elencate qui sotto.`,
      ]],
      ['Preparazione', [
        'Almeno 2 giocatori, meglio da 3 a 7.',
        `Ognuno parte con ${START} monete e una meraviglia. La meraviglia produce già una merce a ogni turno.`,
        'Le meraviglie sono date a caso. Con l\'opzione Stessa forza tutti hanno la stessa meraviglia.',
        'I giocatori stanno in cerchio. Chi viene prima di te e chi viene dopo sono i tuoi due vicini.',
        `Ognuno riceve ${HAND} carte segrete dal mazzo della prima era.`,
      ]],
      ['Un turno', [
        'Tutti scelgono una carta nello stesso momento, in segreto, e cosa farne.',
        'La costruisci: paghi il suo costo e va nella tua città.',
        'Oppure la usi per costruire un pezzo della tua meraviglia: paghi il costo del pezzo. La carta in sé non fa niente.',
        'Oppure la vendi per avere monete.',
        'Quando tutti hanno scelto, succede tutto insieme. Prima si costruisce e si paga, poi si incassa.',
        'Poi passi le carte che ti restano a un vicino.',
        'Nella prima e nella terza era le carte vanno a chi viene dopo di te, a destra. Nella seconda era vanno a sinistra.',
        `Un'era dura ${TURNS} turni. L'ultima carta di ogni mano si scarta e nessuno la vede.`,
      ]],
      ['Merci e costi', [
        'Un costo può chiedere merci, monete o tutte e due. Le monete del costo vanno alla banca.',
        'I tuoi edifici e la tua meraviglia producono di nuovo le merci a ogni turno. Le merci non si consumano e non si conservano.',
        'Un\'officina con "una sola a scelta" ti dà una sola di quelle merci a turno. Al turno dopo puoi sceglierne un\'altra.',
        'Per pagare vale solo quello che era nella tua città prima di questo turno.',
        'Puoi costruire una carta solo se riesci a pagare tutto il costo. Niente debiti.',
      ]],
      ['Comprare dai vicini', [
        'Ti manca una merce? Puoi comprarla da un vicino che la produce.',
        'Sono in vendita solo la prima merce della sua meraviglia e le merci delle sue officine.',
        'Le merci dei mercati e dei pezzi di meraviglia non si vendono mai.',
        'La prima merce che compri da un vicino costa 1 moneta, la seconda 2, la terza 3, e così via.',
        'Il conto riparte a ogni turno ed è separato per ciascun vicino.',
        'Con il Ponte di corda o il Mercatino del baratto ogni merce che compri costa 1 moneta.',
        'Le monete vanno a quel vicino, che può spenderle dal turno dopo.',
        'Il vicino non può rifiutare, e la merce resta anche a lui.',
        'Compri solo le merci degli edifici che aveva prima di questo turno.',
        'Se ci sono più modi convenienti di pagare, scegli tu quanto dare a ogni lato.',
      ]],
      ['Vendere una carta', [
        `Nell'${I.eras[0]} una carta si vende per 2 monete, nell'${I.eras[1]} per 3, nell'${I.eras[2]} per 4.`,
        'La Gondola delle aste e il Laghetto della Cascata Canterina aggiungono 2 monete a ogni vendita. Insieme si sommano.',
        'Nessuno vede quale carta hai venduto.',
      ]],
      ['La tua meraviglia', [
        'Una meraviglia ha tre pezzi. Li costruisci nell\'ordine che vuoi, ognuno una volta sola.',
        'Per costruire un pezzo puoi usare qualsiasi carta della tua mano.',
        'I pezzi non sono edifici: non contano come officine, giardini o altro.',
      ]],
      ['I sei tipi di edificio', [
        'Le officine producono merci.',
        'I mercati danno monete, acquisti più economici, vendite migliori, merci per te o punti.',
        'I giardini valgono punti.',
        'Le aeronavi hanno le vele per la gara alla fine di ogni era.',
        'Gli osservatori disegnano stelle sulla tua carta del cielo.',
        'Le feste, solo nella terza era, danno punti per quello che avete costruito tu e a volte i tuoi vicini.',
        'Una carta che paga monete per gli edifici li conta dopo che tutti hanno costruito in quel turno, anche la carta stessa se rientra.',
        'I punti per gli edifici si contano alla fine. Una festa conta anche se stessa, se rientra in quello che conta.',
      ]],
      ['La carta del cielo', [
        'La tua carta del cielo ha 9 caselle in 3 righe da 3. Ogni casella è una costellazione.',
        `Riga in alto: ${chartRows(I)[0]}. Riga di mezzo: ${chartRows(I)[1]}. Riga in basso: ${chartRows(I)[2]}.`,
        'Ogni osservatorio vale 1 punto, e nelle ere successive la sua carta dà anche altri punti.',
        `Ogni linea completa di 3 stelle, in riga, in colonna o in diagonale, vale ${LINE} punti. Una stella può stare in più linee.`,
        'La stessa stella una seconda volta dà i suoi punti, ma non riempie nuove caselle.',
        'La stella libera di una meraviglia la mette il telefono dove vale di più. Vale anche lei 1 punto e può spostarsi mentre la carta si riempie.',
      ]],
      ['La gara', [
        'Alla fine di ogni era le aeronavi fanno la gara. Conta tutte le tue vele, di tutte le ere, pezzi di meraviglia compresi.',
        'Si gareggia contro tutto il tavolo, non solo contro i vicini.',
        'Vince un premio la metà migliore del tavolo, arrotondata per eccesso. In 5 sono 3 posti.',
        `Punti per primo, secondo e terzo posto. ${prizes(0, I)}`,
        prizes(1, I),
        prizes(2, I),
        'I posti dopo il terzo che vincono ancora prendono il terzo premio.',
        'Chi ha le stesse vele divide il posto e ognuno prende il premio intero. I posti successivi si saltano.',
        'Senza vele non prendi nessun premio.',
      ]],
      ['Fine della partita', [
        'Dopo la gara della terza era ognuno somma i suoi punti.',
        'I punti vengono da giardini, pezzi di meraviglia, premi delle gare, carta del cielo, osservatori, feste e mercati.',
        `Ogni ${RATE} monete rimaste valgono 1 punto. Le monete in più, meno di ${RATE}, non valgono niente.`,
        'Vince chi ha più punti. In caso di parità vince chi ha più monete. Se anche quelle sono uguali, la vittoria si divide.',
        'Il tavolo continua a sommare i punti di tutte le partite che giocate.',
      ]],
      ['In due e in tanti', [
        'In 2 hai un solo vicino. Compri solo da quel giocatore, e le carte che guardano i vicini lo contano una volta.',
        'In 2 le carte passano sempre all\'altro, e nella gara prende il premio solo chi vince.',
        'Con più di 7 giocatori le regole non cambiano. I mazzi crescono con il tavolo.',
        `Con più di ${MARVELS.length} giocatori e meraviglie a caso, qualcuna compare due volte.`,
      ]],
      ['Assenti, uscite, arrivi e annulla', [
        'Se qualcuno è assente, il leader può far scegliere al telefono.',
        'Per chi è uscito sceglie il telefono a ogni turno. La sua città resta e può ancora vincere.',
        'Chi entra a partita iniziata aspetta e gioca dalla prossima.',
        'Il leader può annullare. Se si annulla un turno, tutti scelgono di nuovo.',
      ]],
      ...cardParts(I),
      ...marvelParts(I, 'Meraviglia', g => `Produce ${g} a ogni turno fin dall'inizio, e i vicini possono comprarla.`),
    ],
    doubts: [
      ['Posso costruire due copie della stessa carta?', 'Sì. Funzionano e contano tutte e due.'],
      ['Il mio vicino può rifiutarsi di vendermi le merci?', 'No. L\'acquisto è automatico e le monete vanno a lui.'],
      ['Se un vicino compra il mio legno, posso usarlo anch\'io?', 'Sì. Le merci non si consumano, e tutti e due i vicini possono comprare la stessa merce nello stesso turno.'],
      ['Posso spendere subito le monete che un vicino mi paga in questo turno?', 'No. Le puoi spendere dal turno dopo.'],
      ['Il vicino costruisce un\'officina in questo turno. Posso comprarci subito?', 'No, solo dal turno dopo.'],
      ['Posso comprare dal Portico degli ambulanti o dai pezzi di meraviglia di un vicino?', 'No. Sono in vendita solo la prima merce della sua meraviglia e le sue officine.'],
      ['Mi servono due merci e le hanno tutti e due i vicini. Come spendo meno?', 'Una per lato costa 2 monete in tutto. Due dallo stesso lato ne costano 3.'],
      ['Un\'officina a scelta dà tutte e due le merci?', 'No, una sola a turno. Un\'officina doppia, come la Grande segheria, ne dà davvero due.'],
      ['Ho il Ponte di corda e il Mercatino del baratto. Ora le merci sono gratis?', 'No. Ogni merce costa sempre 1 moneta.'],
      ['Il Casello del pedaggio conta un\'officina costruita in questo stesso turno?', 'Sì, tua o dei vicini. Le monete per gli edifici si contano dopo che tutti hanno costruito.'],
      ['I pezzi di meraviglia contano per le feste?', 'Solo per la Sfilata dei giganti, che conta proprio i pezzi. Non sono edifici di nessun tipo.'],
      ['Il Carnevale dei colori conta anche le feste?', 'Sì. È un edificio, quindi il tipo festa conta.'],
      ['Posso usare una carta che non riesco a pagare per un pezzo di meraviglia?', 'Sì. Paghi solo il costo del pezzo.'],
      ['Devo costruire i pezzi della meraviglia in ordine?', 'No. Nell\'ordine che vuoi, ma ognuno una volta sola.'],
      ['Posso costruire la Gondola delle aste e vendere a più nello stesso turno?', 'No. A ogni turno fai una cosa sola con una sola carta.'],
      ['Ho due volte la stessa stella. È sprecata?', 'No. Dà comunque i suoi punti, ma non aiuta a fare nuove linee.'],
      ['Due giocatori sono primi a pari merito nella gara. Chi prende il secondo premio?', 'Nessuno. Entrambi prendono il primo premio e chi segue è terzo.'],
      ['Nessuno ha vele. Chi vince la gara?', 'Nessuno. Senza vele non c\'è premio.'],
      ['Posso cambiare la mia scelta?', 'Sì, finché non ha scelto l\'ultimo giocatore.'],
      ['Qualcuno esce a metà partita. Ci fermiamo?', 'No. Il telefono sceglie al suo posto e le carte continuano a girare.'],
    ],
  },
};
