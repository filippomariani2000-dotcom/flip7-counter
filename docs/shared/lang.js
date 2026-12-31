// Italian. The games are written in English; this file swaps every phrase just before it is drawn,
// so the games themselves need no changes. It also draws the suits: see suits.js. {} stands for anything (a name, an amount), # for a number.
import { bare, drawSuits, suitWords } from './suits.js';
const saved = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })();
export const lang = saved || ((navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en');

const IT = `
#–# players|#–# giocatori
Briscola|Briscola
Scopa|Scopa
Scala 40|Scala 40
Rubamazzo|Rubamazzo
Battleship|Battaglia navale
Liar's dice|Dadi bugiardi
Memory|Memory
Sweep the table, first to 11|Fai piazza pulita, vince chi arriva a 11
Trumps, pairs or a secret partner|Da soli, a coppie o con il compagno segreto
Rummy, open with 40 points|Si apre con 40 punti
Steal the pile of the others|Ruba il mazzetto agli altri
Find and sink the hidden fleet|Trova e affonda la flotta nascosta
Bid, bluff and call the liar|Punta, bluffa e scopri il bugiardo
Find the pairs together|Trova le coppie di carte
Italian cards and rummy|Carte italiane e Scala 40
Table games|Giochi da tavolo
Flip 7 virtual|Flip 7 virtuale
Original or Vengeance, cards on the phones|Originale o Vengeance, carte sui telefoni
Virtual cards|Carte virtuali
No cards needed: the phones deal, in 2D or 3D|Senza carte vere: le danno i telefoni, in 2D o 3D
Flip 7, virtual cards|Flip 7, carte virtuali
Flip 7, virtual cards: Final score|Flip 7, carte virtuali: punteggio finale
The phones deal the cards: the original Flip 7 or With a Vengeance.|I telefoni danno le carte: il Flip 7 originale oppure With a Vengeance.
Original Flip 7|Flip 7 originale
With a Vengeance|With a Vengeance
The game ends at|La partita finisce a
200 points (official)|200 punti (ufficiale)
100 points (short game)|100 punti (partita breve)
On your turn take a card or stay. A number you already have makes you bust: no points for this round.|Quando tocca a te, prendi una carta o stai. Se esce un numero che hai già, sballi: nessun punto in questo round.
There is one 1, two 2s, three 3s and so on: high numbers are worth more, but come twice more easily.|C'è un solo 1, due 2, tre 3 e così via: i numeri alti valgono di più, ma è più facile che si ripetano.
Seven different number cards are a Flip 7: the round ends at once and you get 15 points more.|Sette carte numero diverse sono un Flip 7: il round finisce subito e prendi 15 punti in più.
Whoever draws an action card chooses who gets it.|Chi pesca una carta azione sceglie a chi darla.
Original: Freeze makes a player stop with their points, Flip Three makes them turn three cards, Second Chance saves you once from going bust. ×2 doubles the number cards, then + cards are added.|Originale: Congela ferma un giocatore con i punti che ha, Gira tre gli fa girare tre carte, Seconda chance ti salva una volta quando sballi. ×2 raddoppia le carte numero, poi si aggiungono le carte +.
Vengeance: minus cards and ÷2 go to any player who is not bust. Just One More: a last card, then you stay. Flip Four: turn four cards. Swap, Steal and Discard move cards on the table, also of players who stay.|Vengeance: le carte meno e ÷2 vanno a chiunque non abbia sballato. Ancora una: un'ultima carta, poi stai. Gira quattro: giri quattro carte. Scambia, Ruba e Scarta spostano le carte sul tavolo, anche di chi sta.
Vengeance: with The Zero you have no points and cannot stay, unless you Flip 7. Unlucky 7 throws away your other cards. With Lucky 13 you may have two 13s.|Vengeance: con Lo Zero non hai punti e non puoi stare, a meno di fare Flip 7. Il 7 sfortunato ti fa scartare tutte le altre carte. Con il 13 fortunato puoi avere due 13.
Brutal Mode: points can go below zero, busted players can get minus cards too, and a Flip 7 can take 15 points away from somebody.|Modalità brutale: i punti possono andare sotto zero, anche chi ha sballato può ricevere carte meno, e un Flip 7 può togliere 15 punti a qualcuno.
The first round that ends with somebody at 200 points ends the game: the most points win. A tie plays on.|Il primo round che finisce con qualcuno a 200 punti chiude la partita: vince chi ha più punti. In caso di parità si continua.
Freeze|Congela
Flip Three|Gira tre
Flip Four|Gira quattro
Second Chance|Seconda chance
Just One More|Ancora una
Swap|Scambia
Steal|Ruba
Discard|Scarta
The Zero|Lo Zero
Lucky 13|13 fortunato
FLIP 7!|FLIP 7!
Flip 7!|Flip 7!
frozen|al gelo
yourself|tu
themselves|sé
deals|mazziere
# this round|# in questo round
# now|# adesso
total #|totale #
Total|Totale
You choose|Scegli tu
Who is frozen? They keep their points and are out of the round.|Chi si ferma? Tiene i suoi punti ed esce dal round.
Who has to turn three cards?|Chi deve girare tre carte?
Who has to turn four cards?|Chi deve girare quattro carte?
Who takes one more card and then has to stay?|Chi prende un'ultima carta e poi deve stare?
You already have a second chance. Who gets this one?|Hai già una seconda chance. A chi dai questa?
Who has to steal a card?|Chi deve rubare una carta?
Which card is discarded?|Quale carta si scarta?
Which two cards change places?|Quali due carte si scambiano?
Which card do you steal?|Quale carta rubi?
Who gets the # card?|A chi va la carta #?
Who gets the {} card?|A chi va la carta {}?
Flip 7! Take 15 points, or take 15 away from somebody.|Flip 7! Prendi 15 punti, oppure toglili a qualcuno.
With The Zero you have to go on|Con Lo Zero devi continuare
One more card, then you stay|Ancora una carta, poi stai
Turn 1 more card|Gira ancora 1 carta
Turn # more cards|Gira ancora # carte
Turn a card|Gira una carta
I take 15 points|Prendo 15 punti
They take 15 points|Prende 15 punti
Stay, keep #|Stai, tieni #
Round #, {} deals|Round #, dà le carte {}
Round # is over|Il round # è finito
{} deals the next round.|{} dà le carte per il prossimo round.
{} wins the game!|{} vince la partita!
{} turns 1 more card|{} gira ancora 1 carta
{} turns # more cards|{} gira ancora # carte
{} is choosing: {}|{} sta scegliendo: {}
The pack was shuffled again|Il mazzo è stato rimescolato
{} is bust with another #|{} sballa con un altro #
The second chance saves {} from another #|La seconda chance salva {} da un altro #
Unlucky 7: {} loses all other cards|7 sfortunato: {} perde tutte le altre carte
{} has Flip 7!|{} fa Flip 7!
Nobody can use {}|Nessuno può usare {}
{} takes 15 points away from {}|{} toglie 15 punti a {}
{} takes 15 points|{} prende 15 punti
{} steals {}|{} ruba {}
{} swaps {} and {}|{} scambia {} e {}
{} discards {}|{} scarta {}
{} plays {} on {}|{} gioca {} su {}
{} gets {}|{} riceve {}
{} stays|{} sta
{} ({})|{} ({})
i|i
The rulebook asks for a second deck above 18 players: shuffle the two together. Add one more for every 18 players.|Il regolamento vuole un secondo mazzo sopra i 18 giocatori: mescolali insieme. Aggiungine un altro ogni 18 giocatori.
When the deck runs out, shuffle the discarded cards into a new one. The cards in front of the players stay where they are.|Quando il mazzo finisce, le carte scartate si mescolano in un mazzo nuovo. Le carte davanti ai giocatori restano dove sono.
The points are counted in the same way.|I punti si contano nello stesso modo.
The rulebook asks for a second deck above 18 players. The phones shuffle in one more for every 18 players, from the next round.|Il regolamento vuole un secondo mazzo sopra i 18 giocatori. I telefoni ne aggiungono uno ogni 18 giocatori, dal round successivo.
When the deck runs out, the discarded cards are shuffled into a new one. The cards in front of the players stay where they are.|Quando il mazzo finisce, le carte scartate si mescolano in un mazzo nuovo. Le carte davanti ai giocatori restano dove sono.
The chips never run out: everybody who joins gets the same number.|Le fiches non finiscono mai: chi entra riceve lo stesso numero.
With real cards, use one more pack for every 10 players at 7 e ½. At poker one pack is enough for 22 players.|Con le carte vere, usa un mazzo in più ogni 10 giocatori a 7 e ½. A poker un mazzo basta per 22 giocatori.
The phones use one pack of 40 cards for every 10 players, all shuffled together at every round.|I telefoni usano un mazzo da 40 carte ogni 10 giocatori, tutti mescolati insieme a ogni round.
If the cards run out during a round, another pack is shuffled in.|Se le carte finiscono durante un round, si aggiunge un altro mazzo mescolato.
Every pack has its R[coins]. If you get two of them, only one is wild.|Ogni mazzo ha il suo R[coins]. Se ne hai due, solo uno fa da matta.
Poker tables usually stop at 10, because everybody waits longer for their turn. A time limit in the rules helps.|I tavoli di poker di solito si fermano a 10, perché in tanti si aspetta troppo il proprio turno. Un limite di tempo nelle regole aiuta.
One pack is enough for 22 players. From 23 the phones shuffle in a second one, from 49 a third.|Un mazzo basta per 22 giocatori. Da 23 i telefoni ne aggiungono un secondo, da 49 un terzo.
With more packs the same card can come out twice, and five of a kind beats a straight flush.|Con più mazzi la stessa carta può uscire due volte, e cinque uguali battono la scala colore.
One pack is enough for 22 players. From 23, shuffle two packs together: five of a kind then beats a straight flush.|Un mazzo basta per 22 giocatori. Da 23 mescola insieme due mazzi: così cinque uguali battono la scala colore.
Each player needs four cards and the pyramid ten. One pack is enough for 9 players, then the phones shuffle in one more for every 13.|Ogni giocatore ha bisogno di quattro carte e la piramide di dieci. Un mazzo basta per 9 giocatori, poi i telefoni ne aggiungono uno ogni 13.
With more packs the same card can come out twice.|Con più mazzi la stessa carta può uscire due volte.
The bus always runs on a full pack of its own.|L'autobus usa sempre un mazzo intero tutto suo.
There are always four horses: more players simply bet on the same one, and all of them win or drink.|I cavalli sono sempre quattro: se siete in tanti, più giocatori puntano sullo stesso e vincono o bevono tutti.
If the cards run out before the finish, the ones already drawn are shuffled again.|Se le carte finiscono prima del traguardo, quelle già pescate si rimescolano.
Nothing changes: everybody votes at the same time, so a big table is not slower.|Non cambia niente: tutti votano nello stesso momento, quindi un tavolo grande non è più lento.
If there is a tie, everybody at the top drinks.|In caso di parità, bevono tutti quelli in testa.
With Automatic there is 1 impostor up to 6 players, 2 up to 12, then one more for every 4 players.|Con Automatico c'è 1 impostore fino a 6 giocatori, 2 fino a 12, poi uno in più ogni 4 giocatori.
The clues take longer, so keep them to a single word.|Gli indizi richiedono più tempo, quindi tienili a una sola parola.
With Automatic there are 2 werewolves from 8 to 15 players, then one more for every 4 players above 15. The narrator does not count as a player.|Con Automatico ci sono 2 lupi mannari da 8 a 15 giocatori, poi uno in più ogni 4 giocatori sopra 15. Il narratore non conta come giocatore.
There is always one seer and one doctor, if you play with them. Everybody else is a villager.|C'è sempre un veggente e un dottore, se li usate. Tutti gli altri sono villici.
One player guesses at a time and all the others give clues, so the wait for your turn is longer. Shorter turns help.|Un giocatore indovina alla volta e tutti gli altri danno indizi, quindi il tuo turno arriva più tardi. Turni più brevi aiutano.
The next one to guess is always whoever has had the fewest turns.|Il prossimo a indovinare è sempre chi ha fatto meno turni.
Best with # to # players|Ideale da # a # giocatori
More than # players|Più di # giocatori
There is no need to stop at #. This is how the game handles more:|Non serve fermarsi a #. Ecco come il gioco gestisce chi c'è in più:
How more players are handled|Come si gestiscono più giocatori
# players in|# giocatori
# player in|# giocatore
More players|Più giocatori
Five of a kind|Cinque uguali
Party games
Party games|Giochi da festa
Cards and chips|Carte e fiches
Guess cards, give out sips|Indovina le carte, distribuisci sorsi
Bet sips on an ace|Punta sorsi su un asso
Vote, the chosen one drinks|Si vota, chi viene scelto beve
One does not know the word|Uno non sa la parola
Secret roles and votes|Ruoli segreti e votazioni
Friends give you clues|Gli amici ti danno gli indizi
This game needs JavaScript.|Questo gioco ha bisogno di JavaScript.
Ride the Bus|Autobus
Horse race|Corsa dei cavalli
Most likely to|Chi potrebbe…
Impostor|Impostore
Werewolf|Lupo mannaro
Word on your forehead|Parola in fronte
Table {}|Tavolo {}
{}: Final score|{}: Risultato finale
Update now to get the new features. The game goes on from where it is.|Aggiorna ora per avere le novità. La partita riprende da dove eravate.
Options|Opzioni
How to play|Come si gioca
Rules and common doubts|Regole e dubbi frequenti
↶ Undo|↶ Annulla
Something went wrong in this round.|Qualcosa è andato storto in questo giro.
Start the round again|Ricomincia il giro
3D view|Vista 3D
You need at least # players.|Servono almeno # giocatori.
{} starts the game.|Fa partire il gioco {}.
Sips drunk|Sorsi bevuti
Sips|Sorsi
Points|Punti
Nobody scored|Nessuno ha fatto punti
{} and {} drank the most|{} e {} hanno bevuto di più
{} drank the most|{} ha bevuto di più
{} wins the race!|{} vince la corsa!
{} and {} win|{} e {} vincono
{} wins|{} vince
Nothing has happened yet.|Non è ancora successo niente.
Not enough players|Non ci sono abbastanza giocatori
They count from the next round.|Valgono dal prossimo giro.
Options changed|Opzioni cambiate
Everyone sees the final score.|Tutti vedono il risultato finale.
The score goes back to zero on every phone.|Il punteggio torna a zero su tutti i telefoni.
You can come back by scanning the QR code.|Puoi tornare inquadrando il codice QR.
Another player becomes the leader. You can come back by scanning the QR code.|Un altro giocatore diventa leader. Puoi tornare inquadrando il codice QR.
Join my table|Entra nel mio tavolo
You join from the next round.|Entri dal prossimo giro.
You join from the next game.|Entri dalla prossima partita.
# sip|# sorso
# sips|# sorsi
# point|# punto
# points|# punti
# vote|# voto
# votes|# voti
# cards|# carte
# seconds|# secondi
# minutes|# minuti
Red or black?|Rosso o nero?
Higher or lower?|Più alta o più bassa?
Inside or outside?|Dentro o fuori?
Which suit?|Quale seme?
{}: red or black?|{}: rosso o nero?
{}: higher or lower?|{}: più alta o più bassa?
{}: inside or outside?|{}: dentro o fuori?
{}: which suit?|{}: quale seme?
♥ ♦ Red|♥ ♦ Rosso
♠ ♣ Black|♠ ♣ Nero
▲ Higher|▲ Più alta
▼ Lower|▼ Più bassa
→ ← Inside|→ ← Dentro
← → Outside|← → Fuori
Nobody has this card|Nessuno ha questa carta
Right!|Giusto!
Right! Give out {}|Giusto! Distribuisci {}
Wrong! Drink {}|Sbagliato! Bevi {}
{} is right and gives out {} ({})|{} indovina e distribuisce {} ({})
{} is right and gives out {}|{} indovina e distribuisce {}
{} is wrong and drinks {} ({})|{} sbaglia e beve {} ({})
{} is wrong and drinks {}|{} sbaglia e beve {}
You give out {}!|Distribuisci {}!
{} gives out {} ({})|{} distribuisce {} ({})
{} gives out {}|{} distribuisce {}
gives out #|distribuisce #
You drink {}!|Bevi {}!
You drink {}|Bevi {}
{} drinks {}|{} beve {}
drinks #|beve #
Deal|Dai le carte
Guess the cards, give out sips, and do not end up on the bus.|Indovina le carte, distribuisci sorsi e non finire sull'autobus.
Everyone guesses four cards: red or black, higher or lower than the first, inside or outside the first two, and the suit.|Ognuno indovina quattro carte: rosso o nero, più alta o più bassa della prima, dentro o fuori dalle prime due, e il seme.
Right: give out sips. Wrong: drink them. The first card is worth 1, the fourth 4. The same number again is always wrong.|Se indovini distribuisci sorsi, se sbagli li bevi. La prima carta vale 1, la quarta 4. Se esce lo stesso numero, è sempre sbagliato.
Then the pyramid: who holds the card that is turned over gives out sips, more in the higher rows, and gets rid of it.|Poi la piramide: chi ha la carta che viene girata distribuisce sorsi, di più nelle file alte, e la scarta.
Whoever has the most cards left rides the bus: guess them all in a row, or drink a sip and start again.|Chi resta con più carte sale sull'autobus: deve indovinarle tutte di fila, altrimenti beve un sorso e ricomincia.
Card # of #|Carta # di #
Card #|Carta #
The pyramid|La piramide
Pyramid|Piramide
With the pyramid|Con la piramide
Straight to the bus|Subito sull'autobus
Bus stops|Fermate dell'autobus
The bus has arrived|L'autobus è arrivato
Try #|Tentativo #
You ride the bus|Sei sull'autobus
{} rides the bus|{} sale sull'autobus
Who rides the bus?|Chi sale sull'autobus?
{} may get off the bus|{} può scendere dall'autobus
{} got off the bus after # try|{} scende dall'autobus dopo # tentativo
{} got off the bus after # tries|{} scende dall'autobus dopo # tentativi
Most cards left.|Ha più carte di tutti.
Most cards left, chosen by chance among equals.|Ha più carte di tutti, a sorte tra i pari merito.
Most sips drunk.|Ha bevuto più sorsi di tutti.
Most sips drunk, chosen by chance among equals.|Ha bevuto più sorsi di tutti, a sorte tra i pari merito.
Get off the bus|Scendi dall'autobus
Let them off the bus|Fai scendere dall'autobus
Turn a card, worth {}|Gira una carta, vale {}
Skip this card|Salta questa carta
on the bus|sull'autobus
New round|Nuovo giro
Spades|Picche
Hearts|Cuori
Diamonds|Quadri
Clubs|Fiori
{} moves forward|{} avanza
{} steps back|{} torna indietro
Nobody bet on the winner.|Nessuno ha puntato sul vincitore.
Open the bets|Apri le puntate
Bet your sips on an ace and cheer for your horse.|Punta i tuoi sorsi su un asso e tifa per il tuo cavallo.
Everyone bets some sips on one of the four aces.|Ognuno punta dei sorsi su uno dei quattro assi.
Each card drawn moves the horse of its suit one step.|Ogni carta pescata fa avanzare di un passo il cavallo del suo seme.
When all four horses have passed a card beside the track, it is turned over and the horse of that suit steps back.|Quando tutti e quattro i cavalli hanno superato una carta a bordo pista, la carta si gira e il cavallo di quel seme torna indietro.
The first horse over the line wins. Who bet on it gives out sips, everybody else drinks what they bet.|Vince il primo cavallo al traguardo. Chi ci ha puntato distribuisce sorsi, tutti gli altri bevono quelli che hanno puntato.
Place your bets|Fate le vostre puntate
Choose a horse and how many sips you bet.|Scegli un cavallo e quanti sorsi puntare.
You bet {} on {}. You can change it until the start.|Hai puntato {} su {}. Puoi cambiare fino alla partenza.
Your horse: {}, {}|Il tuo cavallo: {}, {}
♠, {}|♠, {}
♥, {}|♥, {}
♦, {}|♦, {}
♣, {}|♣, {}
You bet from the next race.|Punti dalla prossima corsa.
Start the race (# of # have bet)|Via alla corsa (puntate: # su #)
Next race|Prossima corsa
Draw a card|Pesca una carta
Pause|Pausa
Run by itself|Vai in automatico
has not bet yet|non ha ancora puntato
The race starts with # bet|Si parte con # puntata
The race starts with # bets|Si parte con # puntate
Length of the track|Lunghezza della pista
Short, 4 cards|Corta, 4 carte
Normal, 6 cards|Normale, 6 carte
Long, 8 cards|Lunga, 8 carte
Winners give out|Chi vince distribuisce
What they bet|Quello che ha puntato
Double what they bet|Il doppio di quello che ha puntato
First question|Prima domanda
Everyone votes, the chosen one drinks.|Tutti votano, chi viene scelto beve.
A question appears on every phone: who is most likely to do it?|Su ogni telefono appare una domanda: chi potrebbe farlo più degli altri?
Everyone votes for one player. You may vote for yourself, and change your mind until the result is shown.|Ognuno vota una persona. Puoi votare anche te, e cambiare idea finché non esce il risultato.
Whoever gets the most votes drinks.|Chi prende più voti beve.
Who is most likely to…|Chi potrebbe…
Next question|Prossima domanda
Another question|Un'altra domanda
Show the result (# of # have voted)|Mostra il risultato (voti: # su #)
has voted|ha votato
is thinking|ci sta pensando
Questions|Domande
For everyone|Per tutti
Spicy|Piccanti
Both|Tutte e due
The chosen one drinks|Chi viene scelto beve
One sip|Un sorso
One sip for every vote|Un sorso per ogni voto
Who voted for whom|Chi ha votato chi
Shown|Visibile
Secret|Segreto
You are the impostor|L'impostore sei tu
Tap to see your word|Tocca per vedere la tua parola
Deal the words|Distribuisci le parole
Everyone knows the secret word, except the impostor.|Tutti sanno la parola segreta, tranne l'impostore.
Everyone gets the same secret word, except the impostor. Tap the card to see yours.|Tutti ricevono la stessa parola segreta, tranne l'impostore. Tocca la carta per vedere la tua.
In turn, each player says one word about it out loud. Not too clear, or the impostor will understand.|A turno, ognuno dice ad alta voce una parola che c'entra. Non troppo chiara, o l'impostore capisce.
Then everyone votes for who they think is the impostor. A tie saves the impostor.|Poi ognuno vota chi secondo lui è l'impostore. Il pareggio salva l'impostore.
A caught impostor can still win by guessing the word.|Se viene scoperto, l'impostore può ancora vincere indovinando la parola.
Points: impostor not caught 3, caught but guesses the word 2. Otherwise the others get 1, and 1 more if they voted right.|Punti: impostore non scoperto 3, scoperto ma indovina la parola 2. Altrimenti gli altri prendono 1 punto, più 1 se hanno votato giusto.
{} was innocent|{} era innocente
The vote was a tie|La votazione è finita in pareggio
Caught, but guessed the word|Scoperto, ma ha indovinato la parola
Caught!|Scoperto!
The impostor loses|L'impostore perde
The impostor wins|L'impostore vince
The impostor has left|L'impostore se n'è andato
Change the word?|Cambiare parola?
Everyone gets a new word and the impostor is drawn again.|Tutti ricevono una nuova parola e l'impostore viene estratto di nuovo.
The word was|La parola era
You have been caught|Ti hanno scoperto
{} is the impostor|L'impostore è {}
Last chance: guess the word out loud|Ultima possibilità: indovina la parola ad alta voce
Last chance|Ultima possibilità
Who is the impostor?|Chi è l'impostore?
Round # of clues|Giro di indizi #
One clue each, in turn|Un indizio a testa, a turno
You start|Inizi tu
{} starts|Inizia {}
starts with a clue|inizia con un indizio
The impostors were {}|Gli impostori erano {}
The impostor was {}|L'impostore era {}
There are # impostors.|Ci sono # impostori.
You can change your vote until it closes.|Puoi cambiare voto finché la votazione è aperta.
Tap the table to turn your card|Tocca il tavolo per girare la tua carta
Vote|Si vota
More clues|Altri indizi
Change the word|Cambia parola
Close the vote (# of # have voted)|Chiudi la votazione (voti: # su #)
Did they guess the word?|Ha indovinato la parola?
Next word|Prossima parola
{} was caught but guessed the word|Hanno scoperto {}, ma la parola è stata indovinata
{} was caught|Hanno scoperto {}
{} got away with it|{} l'ha fatta franca
Difficulty|Difficoltà
Easy|Facile
Medium|Media
Hard|Difficile
All levels|Tutti i livelli
Category|Categoria
All categories|Tutte le categorie
Animals|Animali
Food and drink|Cibi e bevande
Places|Luoghi
Jobs|Lavori
Objects|Oggetti
Sports and games|Sport e giochi
Nature and science|Natura e scienza
People and characters|Persone e personaggi
Clothes and body|Vestiti e corpo
Ideas and actions|Idee e azioni
Impostors|Impostori
# (from # players)|# (da # giocatori in su)
The impostor sees|L'impostore vede
The category|La categoria
Nothing|Niente
Werewolves|Lupi mannari
Seer|Veggente
Doctor|Medico
Villager|Contadino
Every night, choose a victim with the other werewolves.|Ogni notte scegli una vittima con gli altri lupi mannari.
Every night, find out if one player is a werewolf.|Ogni notte scopri se un giocatore è un lupo mannaro.
Every night, protect one player, even yourself. Not the same one twice in a row.|Ogni notte proteggi un giocatore, anche te. Mai lo stesso due volte di fila.
You have no special power. Find the werewolves by talking.|Non hai poteri speciali. Trova i lupi mannari parlando con gli altri.
With you: {}|Con te: {}
Tap to see your role|Tocca per vedere il tuo ruolo
Read out: everyone, close your eyes. Werewolves, wake up and choose a victim.|Leggi ad alta voce: chiudete tutti gli occhi. Lupi mannari, svegliatevi e scegliete una vittima.
Then the seer and the doctor.|Poi il veggente e il medico.
Everyone taps a name on their phone, so nobody can hear who is awake.|Tutti toccano un nome sul telefono, così nessuno sente chi è sveglio.
Choose a victim|Scegli una vittima
{} is a werewolf!|{} è un lupo mannaro!
{} is not a werewolf|{} non è un lupo mannaro
Whose role do you want to see?|Di chi vuoi vedere il ruolo?
Who do you protect?|Chi proteggi?
Who do you suspect?|Di chi sospetti?
This does nothing: it only hides who is awake.|Non cambia niente: serve solo a nascondere chi è sveglio.
Keep it to yourself, or not.|Tienilo per te, oppure no.
One player each night.|Un giocatore a notte.
You can change until the night ends. If you disagree, chance decides.|Puoi cambiare fino alla fine della notte. Se non siete d'accordo, decide il caso.
You can change until the night ends.|Puoi cambiare fino alla fine della notte.
It is you. They were a werewolf!|Sei tu. Eri un lupo mannaro!
It is you. They were: {}|Sei tu. Eri: {}
It is you.|Sei tu.
They were a werewolf!|Era un lupo mannaro!
They were: {}|Era: {}
Deal the roles|Distribuisci i ruoli
Secret roles on every phone. Find the werewolves before they eat you all.|Ruoli segreti su ogni telefono. Trovate i lupi mannari prima che vi mangino tutti.
Every phone gets a secret role: werewolf, seer, doctor or villager.|Ogni telefono riceve un ruolo segreto: lupo mannaro, veggente, medico o contadino.
At night the werewolves choose a victim, the seer checks one player and the doctor protects one. Everyone taps a name, so nobody can tell who is awake.|Di notte i lupi mannari scelgono una vittima, il veggente controlla un giocatore e il medico ne protegge uno. Tutti toccano un nome, così nessuno capisce chi è sveglio.
In the morning you find out who died. Talk, then vote: the player with the most votes is out. A tie saves everyone.|Al mattino scoprite chi è morto. Parlatene, poi votate: chi prende più voti è fuori. Il pareggio salva tutti.
The village wins when no werewolf is left. The werewolves win when they are as many as the others.|Il villaggio vince quando non ci sono più lupi mannari. I lupi mannari vincono quando sono tanti quanti gli altri.
The leader can narrate and see everything, or play too: choose it in the options.|Il leader può narrare e vedere tutto, oppure giocare anche lui: si sceglie nelle opzioni.
Look at your role|Guarda il tuo ruolo
Do not show it to anyone|Non farlo vedere a nessuno
🌙 Night #|🌙 Notte #
Night #|Notte #
Day #|Giorno #
Morning #|Mattina #
Evening #|Sera #
Everyone taps a name|Tutti toccano un nome
{} did not survive the night|{} non ha superato la notte
Nobody died tonight|Stanotte non è morto nessuno
Who is a werewolf?|Chi è un lupo mannaro?
Vote for someone to send away|Vota chi cacciare dal villaggio
{} is sent away|Il villaggio caccia {}
Nobody is sent away|Il villaggio non caccia nessuno
🐺 The werewolves win|🐺 Vincono i lupi mannari
The werewolves win|Vincono i lupi mannari
The village wins|Vince il villaggio
{} was the last to go|L'ultima persona a uscire: {}
Nobody|Nessuno
What only you see|Quello che vedi solo tu
You are out. Watch, and do not tell what you know.|Sei fuori. Guarda, e non dire quello che sai.
Ready. Wait for the others.|Fatto. Aspetta gli altri.
I know my role|Ho visto il mio ruolo
Talk about it: who is a werewolf?|Parlatene: chi è un lupo mannaro?
Tap the table to see your role|Tocca il tavolo per vedere il tuo ruolo
Start the night (# of # ready)|Inizia la notte (pronti: # su #)
Wake up the village (# of # ready)|Sveglia il villaggio (pronti: # su #)
Start the vote|Si vota
Start the night|Inizia la notte
Next game|Prossima partita
narrator|narra la storia
waiting for the next game|aspetta la prossima partita
dead|fuori gioco
ready|ha fatto
New game: # players, # werewolf|Nuova partita: # giocatori, # lupo mannaro
New game: # players, # werewolves|Nuova partita: # giocatori, # lupi mannari
Check {}?|Controllare {}?
You can check only one player each night.|Puoi controllare un solo giocatore a notte.
Narrates and sees everything|Narra e vede tutto
Plays too|Gioca anche lui
Automatic|Automatico
Role of the dead|Ruolo di chi muore
Phone on your forehead!|Telefono sulla fronte!
Start|Inizia
Friends give clues, you guess the word on your forehead.|Gli amici danno indizi, tu indovini la parola che hai in fronte.
Together: when it is your turn, hold the phone on your forehead with the screen towards your friends. It shows a word that you must not see.|Insieme: quando tocca a te, tieni il telefono sulla fronte con lo schermo verso gli amici. Mostra una parola che tu non devi vedere.
Your friends give clues without saying the word. They tap "Got it" when you guess it, or "Skip".|Gli amici ti danno indizi senza dire la parola. Toccano "Indovinata" quando ci arrivi, oppure "Salta".
Guess as many words as you can before the time is over. One point each.|Indovina più parole che puoi prima che scada il tempo. Un punto l'una.
Far apart: get on a call and choose the 3D table in the options. The word is on the forehead of your character, and your own phone hides it.|A distanza: fate una chiamata e scegliete il tavolo 3D nelle opzioni. La parola è sulla fronte del tuo personaggio, e il tuo telefono la nasconde.
Next to guess|Ora indovina
It is your turn|Tocca a te
Listen to your friends and guess|Ascolta gli amici e indovina
Give clues to {}|Dai indizi a {}
Time is over|Tempo scaduto
You guessed 1|Ne hai indovinata 1
You guessed #|Ne hai indovinate #
{} guessed 1|{} ne ha indovinata 1
{} guessed #|{} ne ha indovinate #
The word will be on the forehead of your character. Only your friends see it.|La parola sarà sulla fronte del tuo personaggio. La vedono solo i tuoi amici.
Hold the phone on your forehead, with the screen towards your friends. Do not look!|Tieni il telefono sulla fronte, con lo schermo verso gli amici. Non guardare!
You will see the word on their forehead. Give clues without saying it.|Vedrai la parola sulla sua fronte. Dai indizi senza dirla.
You will see the word here and on their forehead. Give clues without saying it.|Vedrai la parola qui e sulla sua fronte. Dai indizi senza dirla.
Open the 3D table|Apri il tavolo 3D
Words guessed: #|Parole indovinate: #
Got it|Indovinata
Skipped|Saltata
Skip|Salta
Tap a word to correct it.|Tocca una parola per correggerla.
No words this time.|Nessuna parola stavolta.
I am ready|Ci sono
Start the time|Fai partire il tempo
Skip this player|Salta questo giocatore
Next player|Prossimo giocatore
Get ready…|Preparati…
How you play|Come giocate
Together, phone on the forehead|Insieme, telefono sulla fronte
Far apart, 3D table|A distanza, tavolo 3D
The leader|Il leader
Time for each turn|Tempo per ogni turno
And the other games.
OK|OK
OUT|FUORI
Close|Chiudi
Cancel|Annulla
Later|Più tardi
Done|Fatto
Menu|Menu
Invite|Invita
Join|Entra
Leave|Esci
Create|Crea
Send|Invia
Add|Aggiungi
Save|Salva
Name|Nome
Back|Indietro
Delete|Cancella
Remove|Togli
Undo|Annulla
Redo|Ripeti
Yes|Sì
No|No
Player|Giocatore
Players|Giocatori
Chips|Fiches
Bought|Comprate
Money|Soldi
Someone|Qualcuno
Hidden card|Carta coperta
Send on WhatsApp|Invia su WhatsApp
You are the leader now|Ora sei tu il leader
This browser is too old for the game. Try Chrome or Safari.|Questo browser è troppo vecchio per il gioco. Prova Chrome o Safari.
New version of the game|Nuova versione del gioco
Update now to get the new features. You keep your chips and your seat.|Aggiorna ora per avere le novità. Tieni le tue fiches e il tuo posto.
Update now to get the new features. You keep your chips and stay in this game.|Aggiorna ora per avere le novità. Tieni le tue fiches e resti in partita.
Update now|Aggiorna ora
Value of a chip, in cents|Valore di una fiche, in centesimi
Chips to buy in|Fiches iniziali
Small blind|Piccolo buio
Big blind|Grande buio
Minutes until blinds double (0 = never)|Minuti prima che i bui raddoppino (0 = mai)
Seconds to act (0 = no limit)|Secondi per giocare (0 = nessun limite)
Cards|Carte
Real cards on the table|Carte vere sul tavolo
Virtual cards on the phones|Carte virtuali sui telefoni
Use whole numbers, with small blind ≤ big blind ≤ buy-in|Usa numeri interi, con piccolo buio ≤ grande buio ≤ fiches iniziali
Your name|Il tuo nome
Poker table|Tavolo da poker
Rules|Regole
Create a table|Crea un tavolo
Texas Hold'em. Friends scan the QR code and sit down from their own phone.|Texas Hold'em. Gli amici inquadrano il codice QR e si siedono dal loro telefono.
Or type a table code|Oppure scrivi il codice di un tavolo
Find table|Trova il tavolo
Other games|Altri giochi
Sit at the table|Siediti al tavolo
Start a different table|Apri un altro tavolo
Start a different game|Inizia un'altra partita
This game has ended. You can join when a new one starts.|Questa partita è finita. Potrai entrare quando ne inizia una nuova.
The table is full.|Il tavolo è pieno.
Table|Tavolo
No answer from table|Nessuna risposta dal tavolo
No answer from game|Nessuna risposta dalla partita
. Check the code and your connection, and keep the game open on a friend's phone.|. Controlla il codice e la connessione, e tieni il gioco aperto sul telefono di un amico.
Looking for table|Cerco il tavolo
Looking for game|Cerco la partita
, # seated.|, # seduti.
# seated|# seduti
Already playing? Tap your name to get your seat back.|Stai già giocando? Tocca il tuo nome per riavere il posto.
Already playing? Tap your name to get your chips back.|Stai già giocando? Tocca il tuo nome per riavere le tue fiches.
Playing on another phone|Stai giocando da un altro telefono
{} is now being played from another phone or browser.|Ora {} gioca da un altro telefono o browser.
Play on this phone|Gioca su questo telefono
Reconnecting. Your moves are sent when you are back online.|Mi ricollego. Le tue mosse partono appena torni online.
Reconnecting. Your moves are kept and sent when you are back online.|Mi ricollego. Le tue mosse sono salvate e partono appena torni online.
chips|fiches
chip|fiche
{} won|{} vinti
{} lost|{} persi
{} even|{} pari
Hand #, so far|Mano #, finora
Hand #|Mano #
blinds #/#|bui #/#
Blinds # and #|Bui # e #
Blinds #/#|Bui #/#
virtual cards|carte virtuali
real cards|carte vere
Pre-flop|Pre-flop
Flop|Flop
Turn|Turn
River|River
Showdown|Showdown
Pre-flop: deal the flop|Pre-flop
Flop: deal the flop|Flop: scopri tre carte
Turn: deal the turn|Turn: scopri la quarta carta
River: deal the river|River: scopri la quinta carta
Pot #|Piatto #
Pot|Piatto
Main pot|Piatto principale
Side pot #|Piatto laterale #
Pot #:|Piatto #:
Main pot #:|Piatto principale #:
Side pot # #:|Piatto laterale # #:
Your cards, tap to hide or show|Le tue carte, tocca per nasconderle o mostrarle
This phone can't open these cards. You get new ones next hand.|Questo telefono non può aprire queste carte. Ne avrai di nuove alla prossima mano.
out of chips|senza fiches
waiting for the next hand|aspetta la prossima mano
folded|passato
all in|all in
bet #|puntato #
checked|check
leader|leader
{} (you)|{} (tu)
{} (left)|{} (uscito)
SB|PB
BB|GB
Send a reaction|Manda una reazione
{} won {} with {}|{} vince {} con {}
{} won {}|{} vince {}
You need two players with chips to deal.|Servono due giocatori con fiches per dare le carte.
Deal hand #|Dai la mano #
{} is the leader and deals the next hand.|{} è il leader e dà la prossima mano.
Buy in # more ({})|Ricompra # fiches ({})
Buy in {} more?|Ricompri {}?
It costs {} and is counted in the final score.|Costa {} e conta nel risultato finale.
Buy in|Ricompra
You bought in {} more|Hai ricomprato {}
You bought in {}|Hai ricomprato {}
{} bought in {} more|{} ha ricomprato {}
{} bought in {}|{} ha ricomprato {}
Show QR code|Mostra il codice QR
Your turn: # to call|Tocca a te: # per vedere
Your turn|Tocca a te
You have: {}|Hai: {}
Pair|Coppia
High card|Carta alta
Two pair|Doppia coppia
Three of a kind|Tris
Straight|Scala
Flush|Colore
Full house|Full
Four of a kind|Poker
Straight flush|Scala colore
Time was up|Tempo scaduto
Fold|Passa
Call #|Vedi #
Check|Check
Raise|Rilancia
Bet|Punta
Raise to|Rilancia a
Raise to #|Rilancia a #
Bet #|Punta #
All in|All in
All in #|All in #
Min|Min
½ pot|½ piatto
One less|Uno in meno
One more|Uno in più
Total bet|Puntata totale
Between # and #|Tra # e #
Act for {}|Gioca per {}
Use this only if they can't use their phone.|Usalo solo se non può usare il suo telefono.
Pay the winners|Paga i vincitori
Pay out|Paga
The leader pays out.|Il leader paga.
{} starts with the bank|{} inizia col banco
{} took the bank with 7½|{} ha preso il banco con 7½
Bust with {}|Sballato con {}
Stopped with {}. Back in the round?|Fermo con {}. Torni in gioco?
{} with {}|{} con {}
Waiting for the cards of {}.|Aspetto le carte di {}.
Fold {}'s hand?|Far passare {}?
Fold {}'s hand|Fai passare {}
They lose this pot. Use it only if their phone is gone.|Perde questo piatto. Usalo solo se il suo telefono non c'è più.
Fold the hand|Fai passare
Showdown.|Showdown.
{} picks the winner.|{} sceglie chi vince.
goes back to {}.|torna a {}.
who won? Tap two for a tie.|chi ha vinto? Toccane due se è pari.
Final score|Risultato finale
{} finishes on top|{} è in testa
{} finish on top|{} sono in testa
{} wins with {}|{} vince con {}
{} win with {}|{} vincono con {}
Pool {} shared by places: {}|Montepremi {} diviso per posizione: {}
Everyone is paid for the chips they hold.|Ognuno è pagato per le fiches che ha.
By chips|In base alle fiches
Prizes for places|Premi per posizione
The first places by chips left share everything paid in.|I primi per fiches rimaste si dividono tutto quello che è stato versato.
How many players are paid|Quanti giocatori sono premiati
Place #, %|Posto #, %
Share the money|Dividi i soldi
Every place needs a percentage|Ogni posto ha bisogno di una percentuale
Adds up to #%, needs 100%|Fa #%, serve 100%
Who pays whom|Chi paga chi
Poker: who pays whom|Poker: chi paga chi
Poker chips: who pays whom|Fiches: chi paga chi
{}: who pays whom|{}: chi paga chi
{} pays {} {}|{} dà a {} {}
pays|dà a
Nobody owes anything.|Nessuno deve niente.
New game, same players|Nuova partita, stessi giocatori
{} can start a new game.|{} può iniziare una nuova partita.
{} is the leader and can start a new game.|{} è il leader e può iniziare una nuova partita.
One chip is {}. The buy-in is {}. Blinds # and #. {}|Una fiche vale {}. Si parte con {}. Bui # e #. {}
Virtual cards.|Carte virtuali.
Real cards.|Carte vere.
Virtual cards. {}|Carte virtuali. {}
Real cards. {}|Carte vere. {}
Blinds double every # minutes. # seconds to act.|I bui raddoppiano ogni # minuti. # secondi per giocare.
Blinds double every # minutes.|I bui raddoppiano ogni # minuti.
# seconds to act.|# secondi per giocare.
The leader can change blinds and cards between hands.|Il leader può cambiare bui e carte tra una mano e l'altra.
Change the options|Cambia le opzioni
Rules changed, everyone is told|Regole cambiate, tutti sono avvisati
Rules changed: blinds # and #, {}|Regole cambiate: bui # e #, {}
cards on the phones|carte sui telefoni
Seats|Posti
Change seats|Cambia i posti
Put the names in the order you sit, going left.|Metti i nomi nell'ordine in cui siete seduti, verso sinistra.
Move {} up|Sposta {} su
Move {} down|Sposta {} giù
Before the flop|Prima del flop
small blind #|piccolo buio #
big blind #|grande buio #
calls #|vede #
bets #|punta #
checks|fa check
folds|passa
Record|Registro
Record of the hands|Registro delle mani
Record of the moves|Registro delle mosse
Tap a hand to see everything that happened.|Tocca una mano per vedere tutto quello che è successo.
{} won # ({})|{} vince # ({})
{} bought {} ({})|{} ha comprato {} ({})
No hands played yet.|Nessuna mano giocata.
Back to the record|Torna al registro
Only you see these cards|Queste carte le vedi solo tu
Scan to join|Inquadra per entrare
QR code to join the table|Codice QR per entrare
QR code to join the game|Codice QR per entrare
QR code to join|Codice QR per entrare
Send link|Invia il link
Choose a new leader|Scegli un nuovo leader
They take over at once. You become an ordinary player.|Lo diventa subito. Tu torni un giocatore normale.
{} is the leader now|Ora il leader è {}
This phone closed the 3D table. You are back in the normal view.|Il telefono ha chiuso il tavolo 3D. Sei tornato alla vista normale.
This phone cannot show the 3D table|Questo telefono non può mostrare il tavolo 3D
My character|Il mio personaggio
Skin|Pelle
Hair color|Colore dei capelli
Shirt|Maglia
Hair or hat|Capelli o cappello
Face|Viso
{}, previous|{}, precedente
{}, next|{}, successivo
Surprise me|Sorprendimi
3D table|Tavolo 3D
Normal view|Vista normale
Saved in the tally {}|Salvata nel conto {}
See the running tally|Vedi il conto generale
Use another tally|Usa un altro conto
Add to a running tally|Aggiungi a un conto generale
The leader can add this game to a running tally.|Il leader può aggiungere questa partita a un conto generale.
Running tally|Conto generale
It adds up who owes whom over many games. Every game of this table goes in, now and later.|Somma chi deve a chi in tante partite. Ci entrano tutte le partite di questo tavolo, ora e dopo.
New tally|Nuovo conto
Friends|Amici
Added to {}|Aggiunta a {}
The table moved to {}|Il tavolo si è spostato su {}
Waiting for the leader to start {}…|Aspetto che il leader apra {}…
Is nobody starting it?|Nessuno lo apre?
Start it on this phone|Aprilo su questo telefono
Waiting for the connection…|Aspetto la connessione…
Go to {}|Vai a {}
Stay here|Resta qui
Move to another game|Passa a un altro gioco
Move everyone to another game|Porta tutti a un altro gioco
Everyone is asked to follow. No new QR code needed.|Tutti ricevono l'invito a seguirti. Non serve un nuovo codice QR.
Moving to {}…|Ci spostiamo su {}…
Poker chips|Fiches
Poker|Poker
Waiting for {}'s phone to be ready|Aspetto che il telefono di {} sia pronto
The cards could not be dealt|Non sono riuscito a dare le carte
Table code|Codice del tavolo
Game code|Codice della partita
Update the game for everyone|Aggiorna il gioco per tutti
Getting the latest version…|Scarico l'ultima versione…
Leave this table?|Lasciare questo tavolo?
Leave this table|Lascia questo tavolo
Leave this game?|Lasciare questa partita?
Leave this game|Lascia questa partita
Your hand is folded. Another player becomes the leader. Your result stays in the final score.|La tua mano passa. Un altro giocatore diventa leader. Il tuo risultato resta nella classifica finale.
Your hand is folded. Your result stays in the final score.|La tua mano passa. Il tuo risultato resta nella classifica finale.
Another player becomes the leader. Your result stays in the final score.|Un altro giocatore diventa leader. Il tuo risultato resta nella classifica finale.
Your result stays in the final score.|Il tuo risultato resta nella classifica finale.
Another player, picked at random, becomes the leader. Your chips stay in the score table if you traded or bought any.|Un altro giocatore, scelto a caso, diventa leader. Le tue fiches restano in classifica se ne hai scambiate o comprate.
Your chips stay in the score table if you traded or bought any.|Le tue fiches restano in classifica se ne hai scambiate o comprate.
Undo the last action|Annulla l'ultima azione
Undone|Annullato
That raise is not possible|Questo rilancio non è possibile
End the game?|Finire la partita?
End the game|Finisci la partita
Everyone sees the final score and who pays whom.|Tutti vedono il risultato finale e chi paga chi.
Trading stops and everyone sees the final score.|Gli scambi si fermano e tutti vedono il risultato finale.
Start a new game?|Iniziare una nuova partita?
Start new game|Inizia nuova partita
Everyone goes back to the buy-in, and this score disappears from every phone.|Tutti tornano alle fiches iniziali e questo risultato sparisce da tutti i telefoni.
Everyone goes back to {}, and this score disappears from every phone.|Tutti tornano a {} e questo risultato sparisce da tutti i telefoni.
Are you {}?|Sei {}?
You continue in this seat on this phone. It stops working on the other one.|Continui da questo posto su questo telefono. L'altro smette di funzionare.
You continue with these chips on this phone. It stops working on the other one.|Continui con queste fiches su questo telefono. L'altro smette di funzionare.
Yes, that is me|Sì, sono io
Join my poker table|Entra nel mio tavolo da poker
Join my poker chips game|Entra nella mia partita con le fiches
Link copied|Link copiato
Type your name first|Prima scrivi il tuo nome
A code has 6 letters or numbers|Un codice ha 6 lettere o numeri
You can no longer join this table|Non puoi più entrare in questo tavolo
You can no longer join this game|Non puoi più entrare in questa partita
{} and {}|{} e {}
Least to ask for|Minimo da chiedere
Most to ask for|Massimo da chiedere
{} changed the rules: ask for {} at a time|{} ha cambiato le regole: chiedi {} alla volta
{} sent you {}|{} ti ha mandato {}
{} asks you back for {}|{} ti chiede in cambio {}
{} asks you for {}|{} ti chiede {}
{} said no to your request|{} ha detto no alla tua richiesta
# to {}|da # a {}
Use whole numbers up to 1000, with the least not above the most|Usa numeri interi fino a 1000, con il minimo non sopra il massimo
Use whole numbers up to #, with the least not above the most|Usa numeri interi fino a #, con il minimo non sopra il massimo
Create a game|Crea una partita
You get a QR code. Friends scan it and play from their own phone.|Avrai un codice QR. Gli amici lo inquadrano e giocano dal loro telefono.
Or type a game code|Oppure scrivi il codice di una partita
Find game|Trova la partita
Join the game|Entra nella partita
This game has already ended. You can join when the others start a new one.|Questa partita è già finita. Potrai entrare quando gli altri ne iniziano una nuova.
The game is full: # players are in.|La partita è piena: ci sono # giocatori.
, # of # players in.|, # giocatori su #.
# of # players in|# giocatori su #
The game is full|La partita è piena
# players got in before you. You will enter if someone leaves.|# giocatori sono entrati prima di te. Entrerai se qualcuno esce.
Your last moves|Le tue ultime mosse
You bought|Hai comprato
To {}|A {}
From {}|Da {}
# bought|# comprate
{} chips in the game, worth {}|{} fiches in gioco, valgono {}
# chips in the game|# fiches in gioco
Ask for {} at a time. Sending is free.|Chiedi {} alla volta. Inviare è libero.
Ask for {} at a time. A double can give twice as many. Sending is free.|Chiedi {} alla volta. Il doppio può darne due volte tante. Inviare è libero.
asks you for|ti chiede
asks you back for|ti chiede in cambio
You only have #.|Ne hai solo #.
You only have {}.|Hai solo {}.
Give #|Dai #
Ask back #|Chiedine # tu
Double: give #|Doppio: dai #
Players (#)|Giocatori (#)
No one else is here yet|Non c'è ancora nessun altro
you asked for #|hai chiesto #
You|Tu
Ask|Chiedi
Ask {} for chips|Chiedi fiches a {}
Send chips to {}|Invia fiches a {}
Let your friends scan the QR code to get in.|Fai inquadrare il codice QR ai tuoi amici per farli entrare.
You are the leader, so you decide when the game ends.|Sei il leader, quindi decidi tu quando finisce la partita.
{} is the leader and decides when the game ends.|{} è il leader e decide quando finisce la partita.
No chips have moved yet.|Nessuna fiche si è ancora mossa.
bought|ha comprato
{} bought|{} ha comprato
{} → {}|{} → {}
How many chips|Quante fiches
All|Tutte
You have # and will keep #.|Ne hai # e te ne restano #.
Send {}|Invia {}
You are waiting for {}. A new request replaces it.|Aspetti {}. Una nuova richiesta la sostituisce.
{} has to say yes first.|Prima {} deve dire di sì.
Cancel my request|Annulla la mia richiesta
Ask for {}|Chiedi {}
Ask {}|Chiedi {}
One chip is {}. Everyone buys in with {}.|Una fiche vale {}. Tutti partono con {}.
This limits asking only. A double can still give twice as many.|Vale solo per chiedere. Il doppio può sempre darne due volte tante.
Only the leader can change this.|Solo il leader può cambiarlo.
Buy # chips?|Comprare # fiches?
Buy # chips|Compra # fiches
Buy #|Compra #
The # chips cost {}. They are added now, and the purchase is shown in the final table.|Le # fiches costano {}. Le ricevi ora e l'acquisto si vede nella classifica finale.
You asked {} for {}|Hai chiesto {1} a {0}
That could not be asked|Non è stato possibile chiedere
Request cancelled|Richiesta annullata
You sent {} to {}|Hai mandato {} a {}
That could not be sent|Non è stato possibile inviare
This phone could not save it. Free some space and try again.|Il telefono non è riuscito a salvare. Libera spazio e riprova.
No tally on this phone yet.|Nessun conto su questo telefono.
To start one, finish a game of chips or poker. The leader taps "Add to a running tally" on the final score.|Per iniziarne uno, finite una partita con le fiches o a poker. Il leader tocca "Aggiungi a un conto generale" nel risultato finale.
Lost it? Open the backup link you sent on WhatsApp.|L'hai perso? Apri il link di backup che hai mandato su WhatsApp.
Games|Giochi
{} paid {} {}|{} ha pagato {} {}
{} is {}|{} è {}
Back up|Backup
Balances|Saldi
No games in it yet.|Ancora nessuna partita.
History|Storico
Nothing is ever deleted. You can undo every step.|Non si cancella mai niente. Puoi annullare ogni passo.
Other tallies|Altri conti
Paid|Pagato
Leave out|Escludi
Count it|Conta
Mark as paid?|Segnare come pagato?
Yes, paid|Sì, pagato
gave|ha dato a
Two names, same person|Due nomi, stessa persona
This name|Questo nome
is really|in realtà è
Put them together|Uniscili
Choose two different names|Scegli due nomi diversi
The whole tally is inside this link. Send it to your group: opening it puts the tally back on any phone.|Tutto il conto è dentro questo link. Mandalo al gruppo: aprendolo, il conto torna su qualsiasi telefono.
Anyone with the link can see the tally.|Chiunque abbia il link può vedere il conto.
{}, tally backup {}|{}, backup del conto {}
Copy the link|Copia il link
Could not copy. Use WhatsApp instead.|Non riesco a copiare. Usa WhatsApp.
The tally is on this phone|Il conto è su questo telefono
This backup link is not complete|Questo link di backup non è completo
Version|Versione
Original|Originale
Brutal Mode|Modalità Brutal
Vengeance, Brutal Mode|Vengeance, modalità Brutal
Scores can go below zero|I punti possono scendere sotto zero
Choose a game|Scegli un gioco
Flip 7 counter|Contapunti Flip 7
Flip 7 score counter|Contapunti Flip 7
Keep the score of your card game|Tieni i punti del gioco di carte
Texas Hold'em, with real or virtual cards|Texas Hold'em, con carte vere o virtuali
Back to live game {}|Torna alla partita {}
Back to round # on this phone|Torna al round # su questo telefono
One phone|Un telefono
Type each player's total after the round|Scrivi il totale di ognuno dopo ogni round
Everyone's phone|Il telefono di ognuno
Tap your cards, scores update live|Tocca le tue carte, i punti si aggiornano dal vivo
Join with a code|Entra con un codice
Who's playing?|Chi gioca?
Add player|Aggiungi giocatore
Start game|Inizia
Player #|Giocatore #
Name of player #|Nome del giocatore #
Remove player #|Togli il giocatore #
Start a live game|Inizia una partita dal vivo
Next you get a QR code. Friends scan it with their camera and they're in, with nothing to install.|Poi avrai un codice QR. Gli amici lo inquadrano con la fotocamera ed entrano, senza installare niente.
Create game|Crea la partita
Just show the scoreboard|Mostra solo il tabellone
Game|Partita
. Already in? Tap your name.|. Sei già dentro? Tocca il tuo nome.
, {}. Already in? Tap your name.|, {}. Sei già dentro? Tocca il tuo nome.
found, {}.|trovata, {}.
yet. Check the code, and keep the app open on the phone that started it.|. Controlla il codice e tieni l'app aperta sul telefono che l'ha iniziata.
Undo last score|Annulla l'ultimo punteggio
All rounds|Tutti i round
All rounds, change a score|Tutti i round, cambia un punteggio
Round #|Round #
Round #, # to go|Round #, ne mancano #
Bust|Sballato
{} this round|{} in questo round
Bust last round|Sballato nell'ultimo round
{} last round|{} nell'ultimo round
{}, {} points. Enter round #|{}, {} punti. Inserisci il round #
{}, {} points. Change round #|{}, {} punti. Cambia il round #
Nobody, I take +15|Nessuno, prendo io +15
Bust {}|Sballato {}
Leader|In testa
Tap to score|Tocca per i punti
Invite players|Invita giocatori
Connected|Connesso
Not connected|Non connesso
# still in|# in gioco
Reconnecting. Your taps are kept and sent as soon as you are back.|Mi ricollego. I tuoi tocchi sono salvati e partono appena torni.
Waiting for players to join.|Aspetto che entrino i giocatori.
Round|Round
Saved|Salvati
Stopped|Fermo
2nd|2ª
Your cards|Le tue carte
{}'s cards|Le carte di {}
Total typed by hand|Totale scritto a mano
Tap each card you draw|Tocca ogni carta che peschi
2nd chance|2ª chance
Unlucky 7|Unlucky 7
Type total|Scrivi totale
Type the round total instead|Scrivi invece il totale del round
# of 7 cards|# carte su 7
{} points. Type the round total instead|{} punti. Scrivi invece il totale del round
Back to your cards|Torna alle tue carte
Total set. Back in the round?|Totale scritto. Torni in gioco?
Busted. Back in the round?|Sballato. Torni in gioco?
Stop, keep {}|Stop, tieni {}
You got Flip 7! The others keep their points.|Hai fatto Flip 7! Gli altri tengono i loro punti.
You got Flip 7! {} loses 15.|Hai fatto Flip 7! {} perde 15.
{} got Flip 7! The others keep their points.|{} ha fatto Flip 7! Gli altri tengono i loro punti.
{} got Flip 7! {} loses 15.|{} ha fatto Flip 7! {} perde 15.
{} got Flip 7!|{} ha fatto Flip 7!
Change who loses 15|Cambia chi perde 15
Take 15 from someone instead|Togli invece 15 a qualcuno
Start round #|Inizia il round #
Next round|Prossimo round
See the winner|Vedi chi ha vinto
The most in one round is #|Il massimo in un round è #
The least in one round is {}|Il minimo in un round è {}
Total {}|Totale {}
Save, then {}|Salva, poi {}
Round # saved|Round # salvato
Send the link|Invia il link
Add someone without a phone|Aggiungi qualcuno senza telefono
# players in: {}|# giocatori: {}
# player in: {}|# giocatore: {}
Playing Flip 7, {}|Giochi a Flip 7, {}
Playing Flip 7: {}|Giochi a Flip 7: {}
End this round now?|Finire ora questo round?
End this round now|Finisci ora questo round
Go back to round #|Torna al round #
Play to # points|Si gioca fino a # punti
Remove {}?|Togliere {}?
Remove {}|Togli {}
New game or other version|Nuova partita o altra versione
Home, keep this game|Inizio, tieni questa partita
End this game?|Finire questa partita?
End this game|Finisci questa partita
End game|Finisci
Tap any score to change it.|Tocca un punteggio per cambiarlo.
{}, round #|{}, round #
Winner|Vincitore
Play another round|Gioca un altro round
New game|Nuova partita
Live games need an https address|Le partite dal vivo richiedono un indirizzo https
Could not start the connection|Non riesco ad avviare la connessione
Another #?|Un altro #?
Second chance used on the #|Seconda chance usata sul #
I have the Lucky 13, keep both|Ho il Lucky 13, tienili tutti e due
Yes, bust|Sì, sballato
No, my # is gone or was a mistake|No, il mio # non c'è più o era un errore
No, take my # back|No, togli il mio #
Tap "Back in the round" first|Prima tocca "Torni in gioco?"
Players still in keep the points they have.|Chi è ancora in gioco tiene i punti che ha.
Save and start round #|Salva e inizia il round #
Points to win|Punti per vincere
Their score disappears from the board.|Il suo punteggio sparisce dal tabellone.
Same players, and all scores go back to zero.|Stessi giocatori, e tutti i punti tornano a zero.
Who loses 15?|Chi perde 15?
Unlucky 7: only the 7 stays|Unlucky 7: resta solo il 7
Your score stays on the board. You can come back with the code.|Il tuo punteggio resta sul tabellone. Puoi tornare con il codice.
The scores are deleted from this phone.|I punti vengono cancellati da questo telefono.
Add a player|Aggiungi un giocatore
Tap their row on the scoreboard to enter their cards. Any phone can do it.|Tocca la sua riga sul tabellone per inserire le sue carte. Può farlo qualsiasi telefono.
Join our Flip 7 game, code {}|Entra nella nostra partita a Flip 7, codice {}
Replace the saved game?|Sostituire la partita salvata?
You have an unfinished game on this phone.|Hai una partita non finita su questo telefono.
Start new|Inizia nuova
The code has # letters and numbers|Il codice ha # lettere e numeri
{} at a time|{} alla volta
# chips|# fiches
# chip|# fiche
from # to {}|da # a {}
7 e ½, virtual cards on the phones|7 e ½, carte virtuali sui telefoni
The least and most to ask for are also the smallest and biggest bet.|Il minimo e il massimo da chiedere sono anche la puntata minima e massima.
R[coins] card|Carta R[coins]
Wild (matta)|Matta
Normal card|Carta normale
Seconds to play (0 = no limit)|Secondi per giocare (0 = nessun limite)
The seconds go from 0 to 600|I secondi vanno da 0 a 600
Between rounds you can also change the cards.|Tra un giro e l'altro puoi cambiare anche le carte.
7 e ½ with cards on the phones: 7½ is paid double and takes the bank. The bank wins ties.|7 e ½ con le carte sui telefoni: il 7½ è pagato doppio e prende il banco. A parità vince il banco.
⚠ 7 e ½ with cards on the phones: {} changed the rules|⚠ 7 e ½ con le carte sui telefoni: {} ha cambiato le regole
⚠ Back to real cards: {} changed the rules|⚠ Si torna alle carte vere: {} ha cambiato le regole
7 e ½ with cards on the phones: {} changed the rules|7 e ½ con le carte sui telefoni: {} ha cambiato le regole
Back to real cards: {} changed the rules|Si torna alle carte vere: {} ha cambiato le regole
You have the bank but no chips. Buy some, or give the bank to somebody else.|Hai il banco ma non hai fiches. Comprane un po' o cedi il banco a qualcun altro.
{} has the bank but no chips. They can buy some or give the bank away.|{} ha il banco ma non ha fiches. Può comprarne o cedere il banco.
{} has the bank and deals the next round.|{} ha il banco e dà le carte del prossimo giro.
You have the bank now|Ora il banco è tuo
{} has the bank now|{} ora ha il banco
You have the bank|Hai il banco
{} has the bank|{} ha il banco
You start with the bank|Inizi tu col banco
The bank can be given between rounds|Il banco si cede tra un giro e l'altro
The bank went bust|Il banco ha sballato
You made 7½ and take the bank!|Hai fatto 7½ e prendi il banco!
{} made 7½ and takes the bank|{} ha fatto 7½ e prende il banco
Give the bank|Cedi il banco
Choose who has the bank|Scegli chi ha il banco
They hold the bank from the next round.|Ha il banco dal prossimo giro.
You are the bank: {}|Sei il banco: {}
Your turn: {}|Tocca a te: {}
{}'s turn|Tocca a {}
Choose your bet meanwhile:|Intanto scegli la puntata:
Play for {}|Gioca per {}
Deal round # for {}|Dai le carte per {1} (giro {0})
Deal round #|Dai le carte, giro #
The other players have no chips left.|Gli altri giocatori non hanno più fiches.
You play from the next round.|Giochi dal prossimo giro.
Tap to see your cards|Tocca per vedere le tue carte
You have {}|Hai {}
You had {}|Avevi {}
had {}|aveva {}
You won {}|Hai vinto {}
You lost {}|Hai perso {}
You are even|Sei in pari
Nobody won|Nessuno ha vinto
waiting for the next round|aspetta il prossimo giro
no chips|senza fiches
playing|sta giocando
stays|sta
bust|sballato
out|fuori
bank|banco
Card|Carta
Stay|Sto
BANK|BANCO
BUST!|SBALLATO!
Scoreboard|Classifica
Turn sounds off|Spegni i suoni
Turn sounds on|Accendi i suoni
The evening|La serata
Real cards, or 7 e ½ with virtual cards|Carte vere, oppure 7 e ½ con carte virtuali
This table disappears from every phone.|Questo tavolo sparisce da tutti i telefoni.
🃏 Rounds played: #|🃏 Giri giocati: #
💰 Biggest win: {}, {} in round #|💰 Vincita più grande: {}, {} al giro #
✨ Most 7½: {}, #|✨ Più 7½: {}, #
😭 Most times bust: {}, #|😭 Più volte sballato: {}, #
🏦 Longest bank: {}, # rounds in a row|🏦 Banco più lungo: {}, # giri di fila
🃏 Hands played: #|🃏 Mani giocate: #
💰 Biggest win: {}, {} in hand #|💰 Vincita più grande: {}, {} alla mano #
🏆 Most hands won: {}, #|🏆 Più mani vinte: {}, #
✨ Best hand: {}, {}|✨ Mano migliore: {}, {}
😎 Biggest win without showing: {}, {}|😎 Vincita più grande senza mostrare: {}, {}
😭 Unluckiest: {}, lost with {}|😭 Più sfortunato: {}, ha perso con {}
Finish the round first|Prima finite il giro
Who gets them?|A chi?
Send chips|Manda fiches
You can send chips when you are not in a hand.|Puoi mandare fiches quando non sei in una mano.
You have # and will keep #. They arrive when this hand ends.|Ne hai # e te ne restano #. Arrivano alla fine di questa mano.
{} sent {} to {}|{} ha mandato {} a {}
Ace|Asso
Jack|Fante
Knight|Cavallo
King|Re
cups|coppe
coins|denari
swords|spade
clubs|bastoni
{} of {}|{} di {}
Everybody else folded|Gli altri hanno passato tutti
{} beats {}|{} batte {}
Same hand, the higher cards win: {}|Stesso punto, vincono le carte più alte: {}
Same hand, the higher kicker wins: {}|Stesso punto, vince il kicker più alto: {}
A tie: the pot is split|Pareggio: il piatto si divide
The leader chose the winner|Il leader ha scelto chi ha vinto
Side pots: an all-in player wins only what each other player matched|Piatti laterali: chi è all-in vince solo quanto ha coperto ogni altro giocatore
{} gets 1 chip back, nobody called it|{} riprende 1 fiche, nessuno l'ha chiamata
{} gets # chips back, nobody called them|{} riprende # fiches, nessuno le ha chiamate
The bank went over 7½: pays everyone still in|Il banco ha sballato: paga tutti quelli rimasti in gioco
Nobody stayed in: the bank did not need to draw|Non è rimasto nessuno in gioco: il banco non ha dovuto pescare
The bank made 7½: players pay only their normal bet|Il banco ha fatto 7½: si paga solo la puntata normale
The bank stopped at {}|Il banco si è fermato a {}
The bank wins with {}|Il banco vince con {}
Out of the round: no chips move|Fuori dal giro: nessuna fiche si muove
Over 7½: loses the bet at once|Sballa oltre 7½: perde subito la puntata
7½ is paid double|Il 7½ è pagato doppio
The bank went over 7½: wins the bet|Il banco ha sballato: vince la puntata
{} against the bank's {}: a tie goes to the bank|{} contro {} del banco: il pareggio va al banco
{} beats the bank's {}: wins the bet|{} batte {} del banco: vince la puntata
{} against the bank's {}: loses the bet|{} contro {} del banco: perde la puntata
The wild R[coins] counts as {}|Il R[coins] matto vale {}
Adds # points to this round.|Aggiunge # punti a questo round.
Takes # points off this round.|Toglie # punti a questo round.
Doubles the number cards.|Raddoppia le carte numero.
Halves the number cards.|Dimezza le carte numero.
Saves once from a repeated number.|Salva una volta da un numero doppio.
With the Lucky 13 a second 13 is allowed.|Con il 13 fortunato è permesso un secondo 13.
With The Zero there are no points without a Flip 7.|Con Lo Zero non si fanno punti senza un Flip 7.
Three cards have to be turned, one after the other.|Vanno girate tre carte, una dopo l'altra.
Four cards have to be turned, one after the other.|Vanno girate quattro carte, una dopo l'altra.
One more card, and then no more.|Ancora una carta, poi basta.
A card has to be taken from another player.|Va presa una carta a un altro giocatore.
The discarded card does not count any more.|La carta scartata non conta più.
The two cards change owner.|Le due carte cambiano proprietario.
There was already a #.|C'era già un {0}.
No points for the number cards this round.|Nessun punto per le carte numero in questo round.
The second chance and the new # are discarded.|La seconda chance e il nuovo {0} vengono scartati.
Unlucky 7 throws away all the other cards.|Il 7 sfortunato fa scartare tutte le altre carte.
Seven different numbers end the round at once.|Sette numeri diversi chiudono subito il round.
15 points to take, or to take away from somebody.|15 punti da prendere, oppure da togliere a qualcuno.
They are worth 15 points more.|Valgono 15 punti in più.
Points kept: #.|Punti tenuti: {0}.
Nobody can take it, so it is discarded.|Nessuno può prenderla, quindi si scarta.
The reward for the Flip 7.|Il premio per il Flip 7.
Instead of taking the 15 points of the Flip 7.|Invece di prendere i 15 punti del Flip 7.
The card moves to the one who stole it.|La carta passa a chi l'ha rubata.
Frozen: out of the round.|Congelato: fuori dal round.
Frozen: out of the round, points kept: #.|Congelato: fuori dal round, punti tenuti: {0}.
Bust: no points|Sballato: nessun punto
The Zero: no points|Lo Zero: nessun punto
Bust: the numbers count 0|Sballato: i numeri valgono 0
Never below zero: #|Mai sotto zero: {0}
Flip 7: the 15 points are taken from somebody else|Flip 7: i 15 punti vengono tolti a un altro
+15 Flip 7 = #|+15 Flip 7 = {0}
−15 Flip 7 = #|−15 Flip 7 = {0}
Said red: the card is red.|Ha detto rosso: la carta è rossa.
Said red: the card is black.|Ha detto rosso: la carta è nera.
Said black: the card is red.|Ha detto nero: la carta è rossa.
Said black: the card is black.|Ha detto nero: la carta è nera.
Said {}: the card is {}.|Ha detto {}: la carta è {}.
The same number is always wrong.|Lo stesso numero è sempre sbagliato.
Said higher: the {} is higher than the {}.|Ha detto più alta: {} è più alta di {}.
Said higher: the {} is lower than the {}.|Ha detto più alta: {} è più bassa di {}.
Said lower: the {} is higher than the {}.|Ha detto più bassa: {} è più alta di {}.
Said lower: the {} is lower than the {}.|Ha detto più bassa: {} è più bassa di {}.
Said inside: the {} is inside {} and {}.|Ha detto dentro: {} è dentro tra {} e {}.
Said inside: the {} is outside {} and {}.|Ha detto dentro: {} è fuori da {} e {}.
Said outside: the {} is inside {} and {}.|Ha detto fuori: {} è dentro tra {} e {}.
Said outside: the {} is outside {} and {}.|Ha detto fuori: {} è fuori da {} e {}.
A mistake on the bus costs 1 sip and starts again.|Sull'autobus ogni errore costa 1 sorso e si ricomincia.
Card # is worth # sip.|La carta {0} vale {1} sorso.
Card # is worth # sips.|La carta {0} vale {1} sorsi.
Matching cards: # × row # = # sip.|Carte uguali: {0} × fila {1} = {2} sorso.
Matching cards: # × row # = # sips.|Carte uguali: {0} × fila {1} = {2} sorsi.
Most cards left: #.|Più carte rimaste: {0}.
Most sips drunk: #.|Più sorsi bevuti: {0}.
Chosen by chance among equals.|A sorte tra i pari merito.
All the stops guessed in a row.|Tutte le fermate indovinate di fila.
The leader ended the ride early.|Il leader ha chiuso la corsa in anticipo.
First horse over the line.|Primo cavallo al traguardo.
Steps forward: #, steps back: #.|Passi avanti: {0}, passi indietro: {1}.
Bet # on the winner, times #.|Puntati {0} sul vincitore, per {1}.
The bet was on {}, which lost.|La puntata era su {}, che ha perso.
`;
const exact = new Map(), rules = [];
const rx = s => s.replace(/[.*+?^$()|[\]\\/]/g, '\\$&').replace(/\{\}/g, '(.+?)').replace(/#/g, '([−+-]?[\\d.,]+)');
const check = lang === 'check', on = check || lang === 'it'; // 'check' is for tests: stays English, reports untranslated phrases
// The table games bring their own words: "clubs" are bastoni in Briscola and fiori in poker.
const GAME = globalThis.document?.documentElement?.dataset?.game, OWN = on && ['scopa', 'briscola', 'scala', 'ruba', 'battleship', 'dice', 'memory'].includes(GAME) ? (await import(`./table/it/${GAME}.js`).catch(() => ({}))).default || '' : '';
if (on) for (const line of `${OWN}\n${IT}`.split('\n')) {
  const i = line.indexOf('|'); if (i < 0) continue; const en = line.slice(0, i), it = line.slice(i + 1);
  if (/\{\}|#/.test(en)) rules.push([new RegExp(`^${rx(en)}$`, 's'), it, en.replace(/\{\}|#/g, '').length]); else if (!exact.has(en)) exact.set(en, it);
}
rules.sort((a, b) => b[2] - a[2]); // the pattern with the most fixed text goes first, so {} is {} never takes a longer one
function find(t) {
  if (exact.has(t)) return exact.get(t);
  const up = t[0].toUpperCase() + t.slice(1); if (up !== t && exact.has(up)) return exact.get(up).toLowerCase();
  if (/(^| )· /.test(t)) return t.split(/(?<=^| )· /).map(p => (p.trim() ? p.replace(p.trim(), x => find(x) ?? x) : p)).join('· ');
  for (const [r, it] of rules) {
    const m = r.exec(t); if (!m) continue;
    let k = 0; return it.replace(/\{(\d?)\}|#/g, (all, n) => { const v = m[1 + (n ? +n : k++)]; return find(v) ?? v; });
  }
  return null;
}
/** A phrase in the chosen language; unknown ones stay as they are. */
export function tr(text) {
  if (!on || !/[A-Za-z]/.test(bare(text))) return text;
  const t = text.trim(), it = t && find(t.replace(/\s+/g, ' '));
  if (check && it == null) console.log('MISSING ' + t);
  if (it == null || check) return text;
  return text.replace(t, () => it);
}
export const langButton = (cls = '') => `<button type="button" class="btn ${cls}" data-lang="${lang === 'it' ? 'en' : 'it'}">${lang === 'it' ? 'English' : 'Italiano'}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) { try { localStorage.setItem('lang', b.dataset.lang); } catch {} location.reload(); } });

if (globalThis.MutationObserver) { // not in the tests
  if (on) document.documentElement.lang = 'it';
  const done = new WeakMap(), ATTR = ['aria-label', 'placeholder'];
  const own = e => e?.closest?.('[translate=no]'); // brings its own Italian
  // First the language, then the suits: those are drawn in English too, and also inside [translate=no].
  const node = n => { if (done.get(n) === n.data) return; const v = own(n.parentElement) ? n.data : tr(n.data); if (v !== n.data) n.data = v; for (const k of drawSuits(n, lang)) done.set(k, k.data); };
  const attrs = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v && e['tr' + a] !== v) { const w = suitWords(own(e) ? v : tr(v), lang); e['tr' + a] = w; if (w !== v) e.setAttribute(a, w); } } };
  const walk = r => {
    if (/^(STYLE|SCRIPT)$/.test(r.parentNode?.nodeName)) return; if (r.nodeType === 3) return node(r); if (r.nodeType !== 1 || r.tagName === 'SCRIPT' || r.tagName === 'STYLE') return;
    attrs(r); const w = document.createTreeWalker(r, 5), all = []; while (w.nextNode()) all.push(w.currentNode); // drawing a suit changes the tree
    for (const n of all) n.nodeType === 3 ? node(n) : attrs(n);
  };
  // Runs before the screen is drawn, so the English is never seen.
  if (globalThis.MutationObserver) new MutationObserver(list => { for (const m of list) m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'attributes' ? attrs(m.target) : node(m.target); })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  if (document.body) walk(document.body); document.title = tr(document.title);
}
