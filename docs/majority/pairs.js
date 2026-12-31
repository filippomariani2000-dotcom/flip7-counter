// Two choices, English|Italian. Add new ones at the end of the LAST list only: phones remember them by number.
import { lang } from '../shared/lang.js';
const CLASSIC = `Pizza / Sushi|Pizza / Sushi
Sweet breakfast / Savoury breakfast|Colazione dolce / Colazione salata
Coffee / Tea|Caffè / Tè
Carbonara / Lasagne|Carbonara / Lasagne
Ice cream / Tiramisu|Gelato / Tiramisù
Beer / Wine|Birra / Vino
Chocolate / Pistachio|Cioccolato / Pistacchio
Burger / Kebab|Hamburger / Kebab
Chips / Popcorn|Patatine / Popcorn
Meat at the grill / Fish by the sea|Grigliata di carne / Frittura di pesce
Cooking at home / Ordering delivery|Cucinare a casa / Ordinare a domicilio
Thin crust / Thick fluffy crust|Pizza sottile / Pizza alta e soffice
Pineapple on pizza / Fries on pizza|Pizza con l'ananas / Pizza con le patatine
Parmesan on everything / Chilli on everything|Parmigiano su tutto / Peperoncino su tutto
Only pasta for a year / Only pizza for a year|Solo pasta per un anno / Solo pizza per un anno
Never fried food again / Never desserts again|Mai più fritti / Mai più dolci
Long Sunday lunch / Late brunch|Pranzo lungo della domenica / Brunch con calma
Aperitivo with snacks / A proper dinner|Aperitivo con stuzzichini / Cena vera e propria
Still water / Sparkling water|Acqua naturale / Acqua frizzante
Crunchy biscuits / Soft cake|Biscotti croccanti / Torta soffice
Morning shower / Evening shower|Doccia al mattino / Doccia la sera
Early bird / Night owl|Alzarsi presto / Fare le ore piccole
Snooze five times / Get up at the first alarm|Rimandare la sveglia / Alzarsi al primo squillo
Plan everything / Improvise|Programmare tutto / Improvvisare
Arrive very early / Arrive just in time|Arrivare in largo anticipo / Arrivare al pelo
Handwriting / Typing|Scrivere a mano / Scrivere al computer
Voice messages / Long written messages|Vocali lunghissimi / Messaggi scritti lunghissimi
Night on the sofa / Night out|Serata sul divano / Serata fuori
Tidy desk / Creative chaos|Scrivania in ordine / Caos creativo
Clean the bathroom / Do the ironing|Pulire il bagno / Stirare
Wash the dishes / Do the shopping|Lavare i piatti / Fare la spesa
Work from home / Work in the office|Lavorare da casa / Lavorare in ufficio
Four long days of work / Five short days|Quattro giorni lunghi di lavoro / Cinque giorni corti
Cash / Card|Contanti / Carta
Shopping in shops / Shopping online|Comprare in negozio / Comprare online
Cat person / Dog person|Vivere con un gatto / Vivere con un cane
Nap after lunch / Walk after lunch|Pisolino dopo pranzo / Passeggiata dopo pranzo
Read a book / Watch a series|Leggere un libro / Guardare una serie
Sleep with socks / Sleep with feet out|Dormire con i calzini / Dormire con i piedi fuori
Cook for your friends / Get invited to dinner|Cucinare per gli amici / Farti invitare a cena
Sea / Mountains|Mare / Montagna
Sandy beach / Rocky cove|Spiaggia di sabbia / Caletta di scogli
Big city / Small village|Grande città / Piccolo borgo
Plane / Train|Aereo / Treno
Road trip / Cruise|Viaggio in auto / Crociera
Hotel / Camping|Albergo / Campeggio
Window seat / Aisle seat|Posto finestrino / Posto corridoio
Organised tour / Get lost on your own|Viaggio organizzato / Partire all'avventura
A week in Japan / A week in New York|Una settimana in Giappone / Una settimana a New York
Northern lights / Tropical island|Aurora boreale / Isola tropicale
Safari in Africa / Diving on a coral reef|Safari in Africa / Immersioni sulla barriera corallina
Weekend in Paris / Weekend in London|Weekend a Parigi / Weekend a Londra
Three short holidays / One long holiday|Tre vacanze brevi / Una vacanza lunga
Holiday in August / Holiday in June|Ferie ad agosto / Ferie a giugno
Huge suitcase / Just a backpack|Valigia enorme / Solo lo zaino
Drive the whole way / Sleep on the back seat|Guidare tutto il tempo / Dormire sul sedile dietro
Bicycle / Scooter|Bicicletta / Motorino
Museums all day / Food all day|Giornata tra i musei / Giornata tra le trattorie
Going back to a loved place / Somewhere new|Tornare in un posto del cuore / Scoprire un posto nuovo
Cabin in the woods / Flat on the seafront|Baita nel bosco / Casetta sul lungomare
Visit ancient Rome / Visit the year 3000|Visitare l'antica Roma / Visitare l'anno 3000
Comedy / Thriller|Commedia / Thriller
Horror film / Romantic film|Film horror / Film romantico
Film at the cinema / Film at home|Film al cinema / Film a casa
Subtitles / Dubbing|Sottotitoli / Doppiaggio
One episode a week / The whole season at once|Un episodio a settimana / Tutta la stagione in una volta
Cartoons / Documentaries|Cartoni animati / Documentari
Superheroes / Wizards|Supereroi / Maghi
Old classics / New releases|Grandi classici / Ultime uscite
Spoilers are fine / Spoilers are a crime|Gli spoiler non mi toccano / Chi fa spoiler va punito
Concert / Football match|Un concerto / Una partita allo stadio
Board games / Video games|Giochi da tavolo / Videogiochi
Karaoke / Dancing|Karaoke / Ballare
Music from the 80s / Music from the 2000s|Musica anni 80 / Musica anni 2000
Live in a cartoon / Live in a fantasy saga|Vivere in un cartone / Vivere in una saga fantasy
Play an instrument / Sing really well|Suonare uno strumento / Cantare benissimo
Summer / Winter|Estate / Inverno
Spring / Autumn|Primavera / Autunno
Rain on the window / Snow outside|Pioggia sui vetri / Neve fuori
Sunrise / Sunset|Alba / Tramonto
Christmas / New Year's Eve|Natale / Capodanno
Easter Monday picnic / Mid-August beach party|Picnic di Pasquetta / Falò di Ferragosto
Too hot / Too cold|Morire di caldo / Morire di freddo
Air conditioning / Open windows|Aria condizionata / Finestre aperte
Fireplace / Hammock|Camino acceso / Amaca all'ombra
Carnival / Halloween|Carnevale / Halloween
Presents you choose / Surprise presents|Regali scelti da te / Regali a sorpresa
Big birthday party / Quiet dinner|Festone di compleanno / Cena tranquilla
Phone with huge battery / Phone with great camera|Batteria infinita / Fotocamera spettacolare
No internet for a week / No hot water for a week|Una settimana senza internet / Una senza acqua calda
No phone for a month / No TV for a year|Un mese senza telefono / Un anno senza televisione
Paper book / E-reader|Libro di carta / Lettore digitale
Robot that cooks / Robot that cleans|Robot che cucina / Robot che pulisce
Self-driving car / Flying bicycle|Auto che si guida da sé / Bicicletta volante
Lose all your photos / Lose all your contacts|Perdere tutte le foto / Perdere tutti i contatti
Phone always on silent / Ringtone at full volume|Telefono sempre muto / Suoneria al massimo
Quick video call / Drive an hour to meet|Videochiamata veloce / Un'ora di strada per vedersi
Photos of everything / Just enjoy the moment|Fotografare tutto / Godersi il momento
Read a paper map / Follow a chatty sat nav|Leggere la cartina / Seguire un navigatore logorroico
Soup / Salad|Zuppa calda / Insalatona
Garden / Big terrace|Giardino / Grande terrazzo
Huge kitchen / Huge bathroom|Cucina enorme / Bagno enorme
Modern flat / Old house with charm|Appartamento moderno / Vecchia casa con fascino
Speak every language / Play every instrument|Parlare tutte le lingue / Suonare tutti gli strumenti
Holiday with friends / Holiday with family|Vacanze con gli amici / Vacanze in famiglia
Free flights for life / Free dinners for life|Voli gratis a vita / Cene fuori gratis a vita
Extra hour of sleep / Extra hour of free time|Un'ora di sonno in più / Un'ora libera in più
Theme park / Spa day|Parco divertimenti / Giornata alle terme
Stand-up comedy / Magic show|Spettacolo comico / Spettacolo di magia
Flea market / Shopping centre|Mercatino dell'usato / Centro commerciale`;
const WEIRD = `Fight one horse-sized duck / Fight a hundred duck-sized horses|Sfidare un'anatra gigante / Cento cavalli mignon
Be able to fly / Be invisible|Saper volare / Diventare invisibili
Read minds / See one day ahead|Leggere nel pensiero / Vedere il domani
Talk to animals / Talk to plants|Parlare con gli animali / Parlare con le piante
Teleport / Stop time|Teletrasportarti / Fermare il tempo
Always speak in rhyme / Always sing instead of talking|Parlare sempre in rima / Cantare invece di parlare
Have a tail / Have wings that do not fly|Avere una coda / Avere ali che non volano
Sneeze confetti / Cry lemonade|Starnutire coriandoli / Piangere limonata
Live underwater / Live on the Moon|Vivere sott'acqua / Vivere sulla Luna
Have a pet dragon the size of a cat / A cat like a lion|Un drago grande come un gatto / Un gatto grande come un leone
Always wear a clown nose / Always wear flippers|Portare sempre il naso da clown / Portare sempre le pinne
Shout every time you laugh / Hop instead of walking|Urlare ogni volta che ridi / Saltellare invece di camminare
A soundtrack follows you / Subtitles show your thoughts|Una colonna sonora ti segue / Hai i pensieri sottotitolati
Be a famous pigeon / Be an unknown eagle|Essere un piccione famoso / Essere un'aquila sconosciuta
Sofa that walks / Bed that flies slowly|Un divano che cammina / Un letto che vola piano
Every door leads to a random room / Every stair is a slide|Ogni porta dà su una stanza a caso / Ogni scala è uno scivolo
Only whisper / Only shout|Poter solo sussurrare / Poter solo urlare
Walk backwards forever / Always crawl under tables|Camminare sempre all'indietro / Passare sotto ogni tavolo
Survive a zombie invasion / Survive an alien invasion|Invasione di zombi / Invasione di alieni
Stuck in a lift with a mime / With an opera singer|In ascensore con un mimo / Con un tenore
Your shadow does what it likes / Your reflection talks|La tua ombra fa come vuole / Il tuo riflesso parla
Pay everything in coins / Pay everything with a dance|Pagare tutto in monetine / Pagare tutto con un balletto
Spaghetti instead of shoelaces / Mozzarella instead of soap|Spaghetti al posto dei lacci / Mozzarella al posto del sapone
Eat with giant spoons / Drink only from a straw|Mangiare con un mestolo / Bere tutto con la cannuccia
Live in a lighthouse / Live in a treehouse|Vivere in un faro / Vivere in una casa sull'albero
Magic with a broken wand / Superpowers only in pyjamas|Magia con bacchetta rotta / Superpoteri solo in pigiama
Meet your great-great-grandparents / Your great-grandchildren|Conoscere i trisavoli / Conoscere i pronipoti
Relive the same great day / Skip to a surprise future|Rivivere sempre un bel giorno / Saltare in un futuro a sorpresa
A goose follows you all day / A goat lives in your kitchen|Un'oca che ti segue ovunque / Una capra in cucina
A brass band follows you / A film crew follows you|Avere dietro una banda / Avere dietro una troupe TV
Hiccups that sound like a trumpet / Yawns like a lion|Singhiozzo a trombetta / Sbadiglio da leone
Ketchup comes out of the tap / Broth comes out of the shower|Ketchup dal rubinetto / Brodo dalla doccia
Understand what pigeons say / Recover every password|Capire cosa dicono i piccioni / Ritrovare ogni password
Shrink to ant size / Grow as tall as a tower|Diventare come una formica / Diventare come un campanile
Spend a night in a museum / A night in a toy shop|Notte chiusi in un museo / In un negozio di giocattoli
Be a king in the Middle Ages / A nobody today|Nobiltà nel Medioevo / Gente comune oggi
Only eat food that is blue / Only food shaped like a cube|Mangiare solo cibo blu / Solo cibo a cubetti
Your phone is as big as a door / As small as a coin|Telefono grande come una porta / Piccolo come una moneta
Ride an ostrich to work / Row a bathtub to work|Al lavoro in groppa a uno struzzo / Remando in una vasca
Never be able to lie / Always believe everything|Non riuscire a mentire / Credere a qualsiasi cosa
Narrate everything you do / Meow at the end of each sentence|Fare la telecronaca di te / Miagolare a fine frase
Have a rewind button / Have a pause button|Avere il tasto indietro / Avere il tasto pausa
Live in a giant cake / Live in a bouncy castle|Vivere in una torta gigante / Vivere in un castello gonfiabile
Befriend a ghost / Befriend an alien|Fare amicizia con un fantasma / Con un extraterrestre
Every chair squeaks under you / Every balloon follows you|Ogni sedia cigola sotto di te / Ogni palloncino ti insegue
Win every raffle for useless prizes / Find a coin every hour|Vincere sempre premi inutili / Trovare un euro ogni ora
Be excellent at juggling / Be excellent at whistling|Essere fenomeni da giocoliere / Essere fenomeni nel fischiare
Have a butler who judges you / A parrot that repeats all|Un maggiordomo che ti giudica / Un pappagallo che ripete tutto
Sleep in a hammock over crocodiles / In a tent among bears|Amaca sopra i coccodrilli / Tenda in mezzo agli orsi
Be a pirate / Be an astronaut|Fare il mestiere dei pirati / Fare la vita da astronauti
Rain of meatballs / Snow of marshmallows|Una pioggia di polpette / Una nevicata di zucchero filato
Speak only in movie quotes / Only in proverbs|Parlare a citazioni di film / Parlare a proverbi
Always smell of popcorn / Always squeak like a toy|Profumare sempre di popcorn / Cigolare come un giocattolo
Be a frog on Mondays / Be a statue on Fridays|Diventare rane il lunedì / Diventare statue il venerdì
A fridge that refills itself / A wardrobe that dresses you|Un frigo che si riempie / Un armadio che ti veste
Catch every green light / Always find the best parking|Semafori sempre verdi / Parcheggio sempre libero
Live in a world with no queues / With no Mondays|Un mondo senza code / Un mondo senza lunedì
Be a genius at one silly thing / Average at everything|Geni in una cosa inutile / Nella media in tutto
Your dreams air on TV / Your shopping list is read aloud|I tuoi sogni in TV / La tua lista della spesa al megafono
Have gills / Have night vision|Respirare sott'acqua / Vedere al buio
Know how every film ends / Forget every film you have seen|Sapere il finale di ogni film / Dimenticare i film visti
An octopus as flatmate / A penguin as flatmate|Convivere con un polpo / Convivere con un pinguino
Armour on the beach / Swimsuit in the snow|In armatura in spiaggia / In costume sulla neve
Be a garden gnome for a day / A shop mannequin for a day|Un giorno da nano da giardino / Da manichino in vetrina
Your car runs on laughter / Your lights run on compliments|L'auto va a risate / La luce si accende coi complimenti
Duel with baguettes / Duel with wet mops|Duello a colpi di baguette / Duello a colpi di mocio
Applause when you eat / Applause when you sneeze|Applausi quando mangi / Applausi quando starnutisci
Ten arms for chores / Four legs for running|Dieci braccia per le faccende / Quattro gambe per correre
Change hair colour with mood / Ears that wiggle with lies|Capelli che cambiano con l'umore / Orecchie che fischiano
Live inside a snow globe / Inside a board game|Vivere in una palla di neve / Dentro un gioco da tavolo
Bananas grow from your pockets / Coins fall when you jump|Banane nelle tasche ogni ora / Monetine a ogni salto
Conduct an orchestra blind / Pilot a balloon by guesswork|Dirigere un'orchestra a caso / Guidare una mongolfiera a caso
Only elevator music forever / Only marching bands|Solo musica da ascensore / Solo marce da banda
Be best friends with a giant / With a tiny fairy|Amicizia con un gigante / Con una fatina tascabile
Always be slightly damp / Always have sand in your shoes|Vestiti sempre umidi / Sempre sabbia nelle scarpe
A personal cloud that rains on you / A sun that never sets|Una nuvoletta che ti piove addosso / Un sole che non tramonta
Laugh like a cartoon villain / Walk like a top model|Ridere come i cattivi dei cartoni / Sfilare a ogni passo
Every meal is a surprise / The same perfect meal forever|Ogni pasto a sorpresa / Sempre lo stesso piatto preferito
Open any lock / Fix any object|Aprire qualsiasi serratura / Aggiustare qualsiasi oggetto
Lose the remote every day / Lose one sock every wash|Perdere sempre il telecomando / Un calzino a ogni lavaggio
A kangaroo pouch / An elephant trunk|Avere un marsupio da canguro / Una proboscide da elefante
Find a secret passage at home / A treasure map|Un passaggio segreto in casa / Una mappa del tesoro
Be cursed to clap at everything / To bow to everyone|Applaudire qualsiasi cosa / Fare l'inchino a chiunque
Have dinner with a caveman / With a robot from 2500|A cena con un cavernicolo / Con un robot del 2500
Gravity off for an hour a day / Silence for an hour a day|Un'ora al giorno senza gravità / Un'ora di silenzio totale
Be a lighthouse keeper on Mars / A baker at the North Pole|Custodi di un faro su Marte / Fornai al Polo Nord
Every text arrives by pigeon / By town crier|Messaggi col piccione viaggiatore / Col banditore di paese
A tiny trumpet announces you / Red carpet unrolls slowly|Trombe che ti annunciano / Un tappeto rosso lentissimo
Swim in a pool of jelly / Jump into a pool of foam balls|Nuotare nella gelatina / Tuffarsi nelle palline
Be chased by one slow snail forever / By one angry goose today|Una lumaca che ti insegue a vita / Un'oca furiosa per un'ora
Always know the exact time / Always know where north is|Sapere sempre l'ora esatta / Sapere sempre dov'è il nord
Live without chairs / Live without tables|Vivere senza sedie / Vivere senza tavoli
A magic pot of endless pasta / A fountain of endless coffee|Una pentola di pasta infinita / Una fontana di caffè
Voice the station announcements / Voice the sat nav|Dare la voce agli annunci in stazione / Dare la voce al navigatore
Jump as high as a house / Run as fast as a train|Saltare alto come una casa / Correre veloce come un treno
A fortune teller who is often wrong / A very clumsy spy|Fare previsioni sempre sbagliate / Fare spionaggio con goffaggine
Wake up in a random city / Wake up in a random decade|Svegliarti in una città a caso / In un decennio a caso
Glow in the dark / Float on water like a cork|Brillare al buio / Galleggiare come un tappo di sughero
Summon the rain / Summon the wind|Far piovere a comando / Far soffiare il vento a comando
Own a unicorn that bites / A dragon that is afraid of fire|Un unicorno che morde / Un drago che ha paura del fuoco
Honk like a car when surprised / Beep when you reverse|Suonare il clacson di sorpresa / Fare bip andando indietro
Wedding cake at every meal / Aperitivo at every breakfast|Torta nuziale a ogni pasto / Aperitivo a ogni colazione
Live in a soap opera / Live in a cooking show|Finire in una telenovela / Finire in un programma di cucina
Have a chimney on your head / A doorbell on your nose|Un camino sulla testa / Un campanello sul naso
Lay chocolate eggs / Grow strawberries in your hair|Fare uova di cioccolato / Coltivare fragole tra i capelli
Your bed is a boat / Your bathtub is a submarine|Il letto è una barca / La vasca è un sottomarino
Be mayor of the ants / Ambassador of the seagulls|Governare le formiche / Trattare con i gabbiani
A dinosaur in the garden / A mermaid in the pool|Un dinosauro in giardino / Una sirena in piscina
Time travel only one hour / Teleport only ten metres|Viaggi nel tempo di un'ora / Teletrasporto di dieci metri
Wake up as your pet / Wake up as your boss|Svegliarti nei panni del tuo gatto / Nei panni del capo`;
const PARTY = `Dancing on the table / Singing with a microphone|Ballare sul tavolo / Cantare al microfono
House party / Night in a club|Festa in casa / Serata in discoteca
Be the last to leave / Slip away without saying bye|Chiudere la festa / Sparire senza salutare
DJ for the night / Bartender for the night|Fare da DJ / Stare al bancone
Host the party / Bring the crisps and relax|Ospitare la festa / Portare due patatine e rilassarti
Fancy dress party / Elegant dinner|Festa in maschera / Cena elegante
Karaoke solo in front of all / Dance solo in front of all|Karaoke davanti a tutti / Ballo solitario davanti a tutti
Dinner that ends at dawn / Home by midnight|Cena che finisce all'alba / A casa per mezzanotte
Always pay your round / Always split to the cent|Offrire a turno / Dividere al centesimo
Go out every night / Only once a month but big|Uscire ogni sera / Una volta al mese ma alla grande
Friend always late / Friend who cancels last minute|Chi arriva sempre tardi / Chi disdice all'ultimo
Friend who tells hard truths / Who always backs you|Amicizie brutalmente sincere / Sempre dalla tua parte
One best friend / A big group|Una sola amicizia vera / Una compagnia numerosa
Keep a huge secret / Never be told any secret|Custodire un grosso segreto / Non ricevere confidenze
Friends read your chats / See your search history|Gli amici leggono le tue chat / Vedono cosa cerchi
Lend your car / Lend your house for a party|Prestare la macchina / Prestare casa per una festa
Organise the group trip / Just pay and follow|Organizzare il viaggio di gruppo / Pagare e seguire
Be in ten group chats / Be in none|Stare in dieci chat di gruppo / Non stare in nessuna
Move in with your best friend / Live on your own|Convivere con chi ti conosce bene / Vivere per conto tuo
Surprise party for you / Plan your own party|Una festa a sorpresa per te / Organizzarla tu
First date at dinner / First date with a walk|Primo appuntamento a cena / Passeggiando in centro
Someone funny / Someone mysterious|Qualcuno che fa ridere / Qualcuno di misterioso
Flirt by text / Flirt in person|Flirtare in chat / Flirtare dal vivo
Make the first move / Wait and drop hints|Fare il primo passo / Lanciare segnali e aspettare
Breakfast in bed / Candlelit dinner|Colazione a letto / Cena a lume di candela
Blind date / Speed dating|Appuntamento al buio / Serata di incontri lampo
A partner who snores / A partner who steals the duvet|Un partner che russa / Un partner che ruba le coperte
Weekend glued together / Weekend each with their friends|Weekend sempre insieme / Ognuno con i propri amici
Love letter / Surprise trip|Una lettera d'amore / Un viaggio a sorpresa
Public proposal / Proposal at home in pyjamas|Proposta in piazza / Proposta a casa in pigiama
Meet your date on an app / At a friend's party|Conoscersi su un'app / A una festa di amici
Partner who cooks / Partner who does the cleaning|Un partner che cucina / Un partner che fa le pulizie
Stay friends with your ex / Never see your ex again|Restare in amicizia con un ex / Sparire per sempre
Reply at once / Play it cool and wait|Rispondere subito / Tirartela un po' e aspettare
Double date / Just the two of you|Uscita a quattro / Solo voi due
A partner loved by your friends / By your parents|Un partner che piace agli amici / Che piace ai tuoi
Fall in love on holiday / Fall in love with a neighbour|Un amore in vacanza / Un amore nel palazzo
Text your ex by mistake / Text your boss by mistake|Scrivere per sbaglio a un ex / Scrivere per sbaglio al capo
Call your teacher mum / Wave back at a stranger|Chiamare mamma la prof / Salutare chi non salutava te
Fall in front of everyone / Spill a drink on someone|Inciampare davanti a tutti / Rovesciare da bere addosso
Forget a birthday / Forget a name right away|Dimenticare un compleanno / Scordare subito un nome
Food in your teeth all night / Open zip all night|Prezzemolo tra i denti / Cerniera aperta tutta la sera
Loud stomach in silence / Laughing fit in silence|La pancia che brontola / La ridarella nel silenzio
A voice note to the wrong chat / A selfie to the wrong chat|Vocale nella chat sbagliata / Selfie nella chat sbagliata
Your parents join the party / Your boss joins the party|I tuoi alla tua festa / Il capo alla tua festa
Music plays aloud on the train / Phone rings at the theatre|Musica a palla in treno per sbaglio / Squillo a teatro
Turn up overdressed / Turn up underdressed|Arrivare in tiro a una grigliata / In tuta a una cerimonia
Sing the wrong words loudly / Clap at the wrong moment|Cantare a squarciagola sbagliando / Applaudire a sproposito
Your childhood video at a party / Your old posts read aloud|I tuoi video da piccoli alla festa / I tuoi vecchi post
Hug when they offer a hand / Offer a hand when they hug|Abbracciare chi dà la mano / Dare la mano a chi abbraccia
Say you too to the waiter / Push a door that says pull|Dire anche a te al cameriere / Spingere dove c'è tirare
Be caught talking to yourself / Caught singing in the car|Farti beccare a parlare da te / A cantare in macchina
Forget your wallet on a date / Arrive an hour late|Scordare il portafogli / Arrivare con un'ora di ritardo
Wrong party for an hour / Wrong outfit all night|Un'ora alla festa sbagliata / Il vestito sbagliato tutta sera
Your phone read aloud for a minute / Your diary for a minute|Un minuto del tuo telefono / Un minuto del tuo diario
Be the funny one / Be the wise one|Essere l'anima comica / Essere la voce della saggezza
Tell an embarrassing story / Act it out without words|Raccontare una figuraccia / Mimarla senza parole
Truth / Dare|Verità / Obbligo
Party games / Dancing until your feet hurt|Giochi di gruppo / Ballare fino a non sentire i piedi
Cocktail / Shot|Cocktail / Cicchetto
Late night kebab / Croissant at dawn|Kebab di notte / Cornetto all'alba
Walk home / Wait ages for a taxi|Tornare a piedi / Aspettare un taxi per un'ora
Sleep on a friend's sofa / Pay a fortune to get home|Dormire sul divano di amici / Spendere tanto per rientrare
Beach bonfire / Rooftop party|Falò in spiaggia / Festa in terrazza
Huge wedding / Elope with two witnesses|Matrimonio con 300 invitati / Fuga e due testimoni
Wedding guest every weekend / Never invited|Un matrimonio a settimana / Nessun invito
Catch the bouquet / Give the toast|Prendere il bouquet / Fare il discorso
Be on a dating show / Be on a survival show|Andare in un programma di coppie / In uno di sopravvivenza
Go viral for a fall / Go viral for a bad song|Virali per una caduta / Virali per una canzone stonata
Be famous in town for a gaffe / Be totally unnoticed|Fama di paese per una figuraccia / Passare inosservati
Win the pub quiz / Win the dance contest|Vincere il quiz al pub / Vincere la gara di ballo
Cheat at cards / Sulk when you lose|Barare a carte / Fare il muso quando perdi
Friend who films everything / Friend who never replies|Chi filma tutto / Chi non risponde mai
Holiday with your friend's friends / With your partner's|In vacanza con amici di amici / Con la compagnia del partner
Night with old classmates / Night with work colleagues|Cena con i compagni di scuola / Cena con i colleghi
Christmas with in-laws / New Year's Eve with strangers|Natale dai suoceri / Capodanno tra sconosciuti
Give a speech / Do the washing up for everyone|Fare un discorso / Lavare i piatti per tutti
Lose your phone on a night out / Lose your house keys|Perdere il telefono in serata / Perdere le chiavi di casa
Wear the same outfit in all photos / Blink in all photos|Stessi vestiti in ogni foto / Occhi chiusi in ogni foto
Be the designated driver / Choose all the music|Guidare per tutti / Sopportare la musica scelta da altri
Night with no phones / Night spent taking photos|Serata senza telefoni / Serata a fare foto
Neighbours who party / Neighbours who complain|Vicini che fanno festa / Vicini che si lamentano
Always have to be honest / Always have to flatter|Dire sempre la verità / Fare sempre complimenti
Be the one who snores on the trip / Who talks in sleep|Russare in camerata / Parlare nel sonno
Ghost a date / Be honest and awkward|Sparire dopo un appuntamento / Spiegare con imbarazzo
Partner who is jealous / Partner who forgets everything|Un partner geloso / Un partner che scorda tutto
Kiss at midnight / Toast with all your friends|Un bacio a mezzanotte / Un brindisi con tutta la compagnia
Set up two friends / Never get involved|Combinare coppie tra amici / Non metterci mai il becco
Your crush sees your karaoke / Sees you wake up|La tua cotta ti sente al karaoke / Ti vede al risveglio
Gossip all evening / Games all evening|Serata di pettegolezzi / Serata di giochi
Improvise a party tonight / Plan one for a month|Festa improvvisata stasera / Festa preparata da un mese
Tiny bar with friends / Huge festival with a crowd|Baretto con gli amici / Festival con la folla
Be remembered for your dancing / For your jokes|Lasciare il segno ballando / Lasciare il segno con le battute
Confess your crush today / Keep it secret forever|Confessare oggi la tua cotta / Tenerla segreta per sempre
Borrow clothes from a friend / Lend your favourite ones|Farti prestare i vestiti / Prestare i tuoi preferiti
Pyjama party / Party on a boat|Pigiama party / Festa in barca
Arrive first at the party / Arrive when it is nearly over|Arrivare quando si apparecchia / Arrivare al dolce
Sing a duet with a stranger / Slow dance with a friend|Un duetto con sconosciuti / Un lento con chi conosci da sempre
Reveal your worst date / Your worst hangover story|Raccontare il peggior appuntamento / La peggior sbronza
Group holiday with one bathroom / With one bedroom|Vacanza in gruppo con un solo bagno / Con una sola stanza`;
const read = (t, set) => t.split('\n').map(l => { const [en, it] = l.split('|').map(x => x.split(' / ')); return { set, en, it }; });
export const PAIRS = [...read(CLASSIC, 0), ...read(WEIRD, 1), ...read(PARTY, 2)];
/** The two choices in the language of this phone. */
export const pair = i => PAIRS[i]?.[lang === 'it' ? 'it' : 'en'] ?? ['?', '?'];
/** set: 0 everyday, 1 absurd, 2 party, 3 all */
export const pairsFor = set => PAIRS.flatMap((p, i) => (set === 3 || p.set === set ? [i] : []));
