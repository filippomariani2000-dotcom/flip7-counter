// "Would you rather…", one line each: English|other English|Italian|other Italian. Add new ones at the end of the LAST list only.
import { lang } from '../shared/lang.js';
const FUNNY = `Fight one horse-sized duck|Fight a hundred duck-sized horses|Combattere un'anatra grande come un cavallo|Combattere cento cavalli grandi come anatre
Own a cat as big as a large dog|Own a dog as big as a van|Avere un gatto grande come un cane lupo|Avere un cane grande come un furgone
Have a cat with a human face|Have a dog with human hands|Avere un gatto con la faccia umana|Avere un cane con le mani umane
Have every song sung by the same shouting singer|Have every film dubbed by one bored voice|Sentire ogni canzone cantata dallo stesso urlatore|Vedere ogni film doppiato da una sola voce annoiata
Shout every time you speak|Run every time you walk|Urlare ogni volta che parli|Correre ogni volta che cammini
Have legs as long as your fingers|Have fingers as long as your legs|Avere le gambe lunghe come le dita|Avere le dita lunghe come le gambe
Have skin made of denim|Live inside a giant carton of milk|Avere la pelle di jeans|Vivere dentro un enorme cartone del latte
Be a door|Be a window|Essere una porta|Essere una finestra
Be unable to tell a baby from a muffin|Change hair colour every time you sneeze|Non distinguere un neonato da un muffin|Cambiare colore di capelli a ogni starnuto
Always be a bit sticky|Always be a bit itchy|Essere sempre un po' appiccicoso|Avere sempre un po' di prurito
Pay for everything in small coins|Get everywhere on a pogo stick|Pagare tutto in monetine|Spostarti solo col bastone saltellante
Sweat mayonnaise|Cry ketchup|Sudare maionese|Piangere ketchup
Have four hands|Have four feet|Avere quattro mani|Avere quattro piedi
Run at 150 km/h|Fly at 15 km/h|Correre a 150 all'ora|Volare a 15 all'ora
Speak with a duck voice|Walk like a penguin|Parlare con la voce da papera|Camminare come un pinguino
Have a tail that shows your mood|Have ears that move when you lie|Avere una coda che mostra il tuo umore|Avere orecchie che si muovono quando menti
Burp glitter|Sneeze confetti|Ruttare brillantini|Starnutire coriandoli
Have your own theme music everywhere|Have a narrator describing what you do|Avere una colonna sonora ovunque vai|Avere un narratore che racconta ciò che fai
Only be able to whisper|Only be able to sing|Poter solo sussurrare|Poter solo cantare
Wear clown shoes forever|Wear a top hat forever|Portare scarpe da clown per sempre|Portare il cilindro per sempre
Be followed by one goose for life|Be followed by a mariachi band for a week|Avere un'oca che ti segue per tutta la vita|Avere un gruppo di mariachi dietro per una settimana
Have a nose that glows in the dark|Have eyebrows that grow a metre a day|Avere un naso che brilla al buio|Avere sopracciglia che crescono un metro al giorno
Sleep in a bed full of crumbs|Wear wet socks all day|Dormire in un letto pieno di briciole|Portare calzini bagnati tutto il giorno
Talk to animals and find them very rude|Talk to your furniture and find it very needy|Parlare con gli animali e scoprirli maleducati|Parlare con i mobili e scoprirli appiccicosi
Have a rewind button for ten seconds|Have a pause button for one minute a day|Avere un tasto per tornare indietro di dieci secondi|Avere un tasto pausa per un minuto al giorno
Hiccup for the rest of your life|Feel about to sneeze for the rest of your life|Avere il singhiozzo per sempre|Avere sempre lo starnuto che non esce
Find a stranger living in your attic|Find a thousand cockroaches in your attic|Trovare uno sconosciuto che vive in soffitta|Trovare mille scarafaggi in soffitta
Be the best at a magic school and hate it|Be the worst at a magic school and love it|Essere il migliore in una scuola di magia e odiarla|Essere il peggiore in una scuola di magia e amarla
Eat a muffin that tastes of nose|Eat a soup that tastes of ear|Mangiare un muffin al sapore di naso|Mangiare una zuppa al sapore di orecchio
Have hands for feet|Have feet for hands|Avere mani al posto dei piedi|Avere piedi al posto delle mani
Laugh at all sad news|Cry at all jokes|Ridere a ogni brutta notizia|Piangere a ogni barzelletta
Only eat with very long chopsticks|Only drink from a baby bottle|Mangiare solo con bacchette lunghissime|Bere solo dal biberon
Be invisible only when nobody is looking|Fly only while you hold your breath|Essere invisibile solo quando nessuno guarda|Volare solo finché trattieni il fiato
Teleport, but to a random place|Have super speed, but only backwards|Teletrasportarti, ma in un posto a caso|Avere la super velocità, ma solo all'indietro
Have all traffic lights turn green for you|Never queue again|Trovare sempre il semaforo verde|Non fare mai più una coda
Slide a fainted giant down a water slide|Carry a fainted giant down five flights of stairs|Far scendere un gigante svenuto dallo scivolo del parco acquatico|Portare un gigante svenuto giù per cinque piani`;
const HARD = `Know how you will die|Know when you will die|Sapere come morirai|Sapere quando morirai
Live five years longer and know the exact day you die|Live as long as you would and never know|Vivere cinque anni in più ma sapere il giorno esatto della morte|Vivere quanto ti tocca senza saperlo
Never enjoy music again|Never enjoy food again|Non goderti mai più la musica|Non goderti mai più il cibo
Be the one who loves more|Be the one who is loved more|Essere quello che ama di più|Essere quello che è amato di più
Forget who your mother is|Have your mother forget you|Dimenticare chi è tua madre|Essere dimenticato da tua madre
Be much smarter and less good-looking|Be much better-looking and less smart|Essere molto più intelligente e meno bello|Essere molto più bello e meno intelligente
Live the life your parents wanted for you|Live the life you dreamed of as a child|Fare la vita che volevano i tuoi genitori|Fare la vita che sognavi da bambino
Die famous and remembered|Live powerful and be forgotten|Morire famoso ed essere ricordato|Vivere potente ed essere dimenticato
Speak every language|Play every instrument|Parlare tutte le lingue|Suonare tutti gli strumenti
Read minds|See the future|Leggere nel pensiero|Vedere il futuro
Have your whole life streamed live|Have your thoughts written above your head|Avere tutta la tua vita in diretta streaming|Avere i tuoi pensieri scritti sopra la testa
Show your browsing history to your parents|Show it to your boss|Far vedere la cronologia ai tuoi genitori|Farla vedere al tuo capo
Have ten million now|End one war forever|Avere dieci milioni subito|Far finire per sempre una guerra
Have three children and no money|Have no children and three times the money|Avere tre figli e niente soldi|Nessun figlio e il triplo dei soldi
Marry your first love|Keep your first job for life|Sposare il tuo primo amore|Tenere il primo lavoro per tutta la vita
Lose your arms|Lose your legs|Perdere le braccia|Perdere le gambe
Be blind|Be deaf|Essere cieco|Essere sordo
Always be a little thirsty|Always be a little tired|Avere sempre un po' di sete|Essere sempre un po' stanco
Win 50,000 euros|Let your best friend win 500,000 euros|Vincere 50.000 euro|Far vincere 500.000 euro al tuo migliore amico
Get 50,000 euros with no strings|Get 50 million and never use any transport again|Avere 50.000 euro senza condizioni|Avere 50 milioni ma non usare mai più nessun mezzo
Die of heat in a desert|Die of cold in a snowstorm|Morire di caldo nel deserto|Morire di freddo in una bufera
Live for ever|Die right now|Vivere per sempre|Morire adesso
Always say what you think|Never be able to give your opinion|Dire sempre quello che pensi|Non poter mai dare la tua opinione
Know every truth about your friends|Never find out that they lie to you|Sapere tutta la verità sui tuoi amici|Non scoprire mai che ti mentono
Restart life at ten with what you know now|Jump to fifty with ten million|Ripartire dai dieci anni sapendo quello che sai|Saltare ai cinquanta con dieci milioni
Lose all your photos|Lose all your contacts|Perdere tutte le tue foto|Perdere tutti i contatti
Give up the internet for a year|Give up seeing your friends for a year|Rinunciare a internet per un anno|Non vedere gli amici per un anno
Do a job you love for little money|Do a job you hate for a fortune|Fare un lavoro che ami per pochi soldi|Fare un lavoro che odi per una fortuna
Be the funniest person in the room|Be the most interesting person in the room|Essere la persona più simpatica della stanza|Essere la persona più interessante della stanza
Relive the best day of your life once a year|Erase the worst day of your life|Rivivere una volta l'anno il giorno più bello|Cancellare il giorno più brutto
Be feared and respected|Be loved and ignored|Essere temuto e rispettato|Essere amato e ignorato
Work longer hours|Deal with furious customers all day|Lavorare più ore|Avere clienti furiosi tutto il giorno
Never be late again|Never have to wait for anyone again|Non arrivare mai più in ritardo|Non dover mai più aspettare nessuno
Always know when someone is lying|Always get away with your own lies|Capire sempre quando qualcuno mente|Riuscire sempre a farla franca con le bugie
Give up your favourite food for ever|Wake up with a one in fifty chance of being covered in peanut butter|Rinunciare per sempre al tuo cibo preferito|Avere una possibilità su cinquanta di svegliarti coperto di burro di arachidi`;
const WEIRD = `Spend a night in a dark room with one giant spider|Spend it in a lit room with a thousand tiny ones|Passare la notte al buio con un ragno gigante|Passarla alla luce con mille ragnetti
Use a stranger's toothbrush once|Never brush your teeth for a month|Usare una volta lo spazzolino di uno sconosciuto|Non lavarti i denti per un mese
Read fifty years of old newspapers|Watch every documentary about aliens twice|Leggere cinquant'anni di vecchi giornali|Guardare due volte tutti i documentari sugli alieni
Invade Russia in winter|Play one board game with your family until someone wins|Invadere la Russia d'inverno|Finire un gioco da tavolo in famiglia senza litigare
Visit the bottom of the ocean|Visit the surface of Mars|Visitare il fondo dell'oceano|Visitare la superficie di Marte
Have dinner with your great-grandparents|Have dinner with your great-grandchildren|Cenare con i tuoi bisnonni|Cenare con i tuoi pronipoti
Live in a lighthouse alone|Live in a flat with ten flatmates|Vivere da solo in un faro|Vivere con dieci coinquilini
Have coffee with a film star and everyone believes you|Have a wild night with them and nobody believes you|Un caffè con una star e tutti ti credono|Una notte folle con una star e nessuno ti crede
Only ever whisper to your boss|Only ever shout at your grandmother|Poter solo sussurrare col capo|Poter solo urlare con tua nonna
Never use a fork again|Never use a pillow again|Non usare mai più la forchetta|Non usare mai più il cuscino
Eat only cold pizza|Drink only warm beer or warm cola|Mangiare solo pizza fredda|Bere solo birra o cola calda
Be stuck in a lift with your ex|Be stuck in a lift with your boss|Restare chiuso in ascensore con l'ex|Restare chiuso in ascensore col capo
Send your last message to everyone you know|Show your last ten photos to everyone here|Mandare il tuo ultimo messaggio a tutti i contatti|Mostrare le tue ultime dieci foto a tutti qui
Let the group post one thing from your phone|Let the group choose your haircut|Lasciare che il gruppo pubblichi una cosa dal tuo telefono|Lasciare che il gruppo scelga il tuo taglio di capelli
Sing at every meeting|Dance every time music plays|Cantare a ogni riunione|Ballare ogni volta che senti musica
Have no internet|Have no hot water|Restare senza internet|Restare senza acqua calda
Be a famous person's double|Be famous only in one small village|Essere il sosia di una persona famosa|Essere famoso solo in un paesino
Survive a zombie attack with this group|Survive it completely alone|Affrontare gli zombie con questo gruppo|Affrontarli completamente da solo
Time travel to the past|Time travel to the future|Viaggiare nel passato|Viaggiare nel futuro
Know the answer to one great mystery|Get one wish for something small every week|Avere la risposta a un grande mistero|Avere ogni settimana un piccolo desiderio
Have a dragon that does the washing up|Have a ghost that does your taxes|Avere un drago che lava i piatti|Avere un fantasma che ti fa le tasse
Smell everything ten times stronger|Hear everything ten times louder|Sentire gli odori dieci volte più forti|Sentire i rumori dieci volte più forti
Be able to talk to your pet for one hour|Have your pet live twice as long|Parlare un'ora con il tuo animale|Far vivere il doppio il tuo animale
Have a wedding in a supermarket|Have a birthday in a dentist's waiting room|Sposarti in un supermercato|Festeggiare il compleanno nella sala d'attesa del dentista`;
const read = (t, set) => t.split('\n').map(l => { const [a, b, c, d] = l.split('|'); return { set, en: [a, b], it: [c, d] }; });
export const LIST = [...read(FUNNY, 0), ...read(HARD, 1), ...read(WEIRD, 2)];
/** set: 0 funny, 1 hard, 2 weird, 3 all */
export const questionsFor = set => LIST.flatMap((p, i) => (set === 3 || p.set === set ? [i] : []));
export const question = i => LIST[i]?.[lang === 'it' ? 'it' : 'en'] ?? ['?', '?'];
