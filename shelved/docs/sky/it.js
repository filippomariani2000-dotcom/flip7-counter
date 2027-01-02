// Italian for this game only; docs/shared/lang.js explains the format. These lines win over the general ones.
// The names of cards, stars, marvels and parts are the rule book's, so they are not typed twice.
import { NAMES_IT } from './rules.js';
import { GOODS } from './cards.js';

const names = Object.entries(NAMES_IT).map(([en, it]) => `${en}|${it}`).join('\n');
// What a city makes, read out as a list ("1 timber, cloth or crystal"): one line for every piece that can open it.
const goods = Object.entries(GOODS), material = { timber: 'legno', copper: 'rame', crystal: 'cristallo', cloth: 'stoffa' };
const lists = goods.map(([, a]) => `${a}|${material[a]}\n# ${a}|# ${material[a]}\n# ${a}, {}|# ${material[a]}, {}`).join('\n') + '\n'
  + goods.flatMap(([, a]) => goods.filter(([, b]) => b !== a).map(([, b]) => `${a} or ${b}|${material[a]} o ${material[b]}\n${a} or ${b}, {}|${material[a]} o ${material[b]}, {}`)).join('\n')
  + '\ntimber or copper or crystal or cloth|una merce a scelta\ntimber or copper or crystal or cloth, {}|una merce a scelta, {}';

export default `
Draft cards and raise a marvel on a floating island.|Scegli le carte e costruisci una meraviglia su un'isola volante.
Everyone chooses one card at the same time, then passes the others to a neighbour.|Tutti scelgono una carta insieme, poi passano le altre a un vicino.
Build the card, use it for a part of your marvel, or sell it for coins.|Costruisci la carta, usala per un pezzo della tua meraviglia o vendila per monete.
Goods you cannot make come from your neighbours: 1 coin for one, 3 for two, 6 for three.|Le merci che non produci le compri dai vicini: 1 moneta per una, 3 per due, 6 per tre.
At the end of each of the three eras the city with more sails wins the race.|Alla fine di ognuna delle tre ere la città con più vele vince la gara.
Gardens, marvels, stars, festivals, races and coins give points. Most points wins.|Giardini, meraviglie, stelle, feste, gare e monete danno punti. Vince chi ne ha di più.
The deck grows with the table: 6 cards for each player in every era.|Il mazzo cresce con il tavolo: 6 carte per ogni giocatore in ogni era.
Everybody chooses at the same time, so a big table is not much slower. You still trade only with your two neighbours.|Tutti scelgono nello stesso momento, quindi un tavolo grande non è molto più lento. Si commercia sempre solo con i due vicini.
The better half of the table gets a prize in the race. With more than 8 players some marvels appear twice.|Nella gara prende un premio la metà migliore del tavolo. Con più di 8 giocatori qualche meraviglia compare due volte.
Marvels|Meraviglie
Dealt at random|Date a caso
Same strength|Stessa forza

Era of Wind|Era del Vento
Era of Sun|Era del Sole
Era of Stars|Era delle Stelle
The end|Fine
choice # of #|scelta # di #
You play from the next game.|Giochi dalla prossima partita.
Waiting for the others|Aspetta gli altri
Choose a card|Scegli una carta
The race|La gara
Final count|Conteggio finale
Last choice: the card left over is thrown away|Ultima scelta: la carta che resta si scarta
← Your other cards go to {}|← Le altre carte vanno a {}
Your other cards go to {} →|Le altre carte vanno a {} →

Workshop|Officina
Market|Mercato
Garden|Giardino
Airship|Aeronave
Observatory|Osservatorio
Festival|Festa
Workshops|Officine
Markets|Mercati
Gardens|Giardini
Airships|Aeronavi
Observatories|Osservatori
Festivals|Feste
workshop|officina
market|mercato
garden|giardino
airship|aeronave
observatory|osservatorio
festival|festa
marvel part|pezzo di meraviglia
kind of building|tipo di edificio
Marvel|Meraviglia
Races|Gare
Star chart|Carta del cielo
Coins|Monete
Buildings|Edifici
No buildings yet|Ancora nessun edificio

Makes any one good, every turn|Produce una merce a scelta a ogni turno
Makes {} or {}, one of the two, every turn|Produce {} o {} (una delle due) a ogni turno
Makes # {} every turn|Produce # {} a ogni turno
1 sail for the race at the end of every era|1 vela per la gara alla fine di ogni era
# sails for the race at the end of every era|# vele per la gara alla fine di ogni era
Lights any square you like in your star chart|Accende una casella a scelta nella tua carta del cielo
Lights {} in your star chart|Accende «{}» nella tua carta del cielo
Each star is 1 point, each full line 5 more|Ogni stella vale 1 punto, ogni linea completa altri 5
Every good you buy costs 1 coin|Ogni merce che compri costa 1 moneta
You get 1 coin more for each card you sell|Incassi 1 moneta in più per ogni carta venduta
You get # coins more for each card you sell|Incassi # monete in più per ogni carta venduta
You get 1 coin now|Incassi subito 1 moneta
You get # coins now|Incassi subito # monete
1 point at the end for every {}, yours and your neighbours'|1 punto alla fine per ogni {}, tuo e dei vicini
# points at the end for every {}, yours and your neighbours'|# punti alla fine per ogni {}, da te e dai vicini
1 point at the end for every {} in your city|1 punto alla fine per ogni {} nella tua città
# points at the end for every {} in your city|# punti alla fine per ogni {} nella tua città
1 coin now for every {}, yours and your neighbours'|Subito 1 moneta per ogni {}, da te e dai vicini
# coins now for every {}, yours and your neighbours'|Subito # monete per ogni {}, da te e dai vicini
1 coin now for every {} in your city|Subito 1 moneta per ogni {} nella tua città
# coins now for every {} in your city|Subito # monete per ogni {} nella tua città
1 point at the end|1 punto alla fine
# points at the end|# punti alla fine

1 coin|1 moneta
# coins|# monete
1 point|1 punto
# points|# punti
1 sail|1 vela
# sails|# vele
1 star|1 stella
# stars|# stelle
1 full line|1 linea completa
# full lines|# linee complete
coins|monete
sails|vele
stars|stelle
points|punti
Sails|Vele
Your coins|Le tue monete
Your sails|Le tue vele
Your stars|Le tue stelle
Marvel parts|Pezzi di meraviglia
Points so far|Punti finora
you make|produci
Makes every turn|Produce ogni turno
no cost|gratis
Cost:|Costo:
nothing|niente
free|gratis
Free|Gratis
yours|tue merci
pay|paghi
need|servono
missing|manca
chosen|scelta
built|costruito
not built|da costruire

Buy from {}: #|Compra da {}: #
from {}: #|da {}: #
To the bank: #|Alla banca: #
Build|Costruisci
not possible|non si può
Use for the marvel|Per la meraviglia
choose a part|scegli il pezzo
all built|completa
Sell|Vendi
for 1 coin|per 1 moneta
for # coins|per # monete
Tap a card to see what it does|Tocca una carta per vedere cosa fa
You sell a card for 1 coin|Vendi una carta per 1 moneta
You sell a card for # coins|Vendi una carta per # monete
You build {}|Costruisci: {}
You build a part of your marvel: {}|Pezzo della tua meraviglia: {}
Waiting for {}|Manca la scelta di {}
Everybody has chosen|Hanno scelto tutti
Change my choice|Cambia scelta
Choose for the missing ones|Scegli per chi manca
Choose for the missing ones?|Scegliere per chi manca?
The phone makes a sensible choice for them.|Il telefono fa una scelta sensata al posto loro.
Choose for them|Scegli tu per loro
They have already chosen|Hanno già scelto
The card is used up, face down. You pay for the part, not for the card.|La carta si consuma, coperta. Paghi il pezzo, non la carta.
Card used:|Carta usata:
Build this|Costruisci questo
You have already chosen. Change your choice to play this one.|Hai già scelto. Cambia scelta per giocare questa.

Your city|La tua città
Last turn|Ultimo turno
sold a card|ha venduto una carta
{} paid you 1 coin|{} ti ha pagato 1 moneta
{} paid you # coins|{} ti ha pagato # monete
You got 1 coin|Hai incassato 1 moneta
You got # coins|Hai incassato # monete
Neighbours|Vicini
Neighbour|Vicino
← On your left|← A sinistra
On your right →|A destra →
Your neighbour|Il tuo vicino
Goods for sale|Merci in vendita
See the city|Guarda la città

no prize|niente premio
The better half of the table gets a prize.|La metà migliore del tavolo prende un premio.
Next era|Prossima era
Play again|Gioca ancora
{} continues when everybody has looked|{} va avanti quando tutti hanno guardato
{} can start a new game|{} può iniziare una nuova partita
All|Tot.
Tap a name to see the city.|Tocca un nome per vedere la città.

The table|Il tavolo
(you)|(tu)
plays from the next game|gioca dalla prossima partita
✓ chosen|✓ ha scelto
choosing…|sta scegliendo…

A new game starts|Inizia una nuova partita
{} builds {}|{} costruisce: {}
{} sells a card|{} vende una carta
{} builds a part of the marvel: {}|{} costruisce un pezzo di meraviglia: {}
The race of the {}|La gara dell'{}
{} wins with 1 point|{} vince con 1 punto
{} wins with # points|{} vince con # punti
{} win with 1 point|{} vincono con 1 punto
{} win with # points|{} vincono con # punti
Paid 1 coin to {}|Pagata 1 moneta a {}
Paid # coins to {}|Pagate # monete a {}
Paid 1 coin to the bank|Pagata 1 moneta alla banca
Paid # coins to the bank|Pagate # monete alla banca
Got 1 coin|Incassata 1 moneta
Got # coins|Incassate # monete
Got 1 coin for the card|Incassata 1 moneta per la carta
Got # coins for the card|Incassate # monete per la carta
#. {}: 1 sail, 1 point|#. {}: 1 vela, 1 punto
#. {}: 1 sail, # points|#. {}: 1 vela, # punti
#. {}: # sails, 1 point|#. {}: # vele, 1 punto
#. {}: # sails, # points|#. {}: # vele, # punti
Points from gardens, marvels, races, stars, festivals, markets and coins.|Punti da giardini, meraviglie, gare, stelle, feste, mercati e monete.
` + names + '\n' + lists;
