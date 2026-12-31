// Italian. The games are written in English; this file swaps every phrase just before it is drawn,
// so the games themselves need no changes. {} stands for anything (a name, an amount), # for a number.
const saved = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })();
export const lang = saved || ((navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en');

const IT = `
Flip 7 virtual|Flip 7 virtuale
Original or Vengeance, cards on the phones|Originale o Vengeance, carte sui telefoni
Virtual cards|Carte virtuali
No cards needed: the phones deal, in 2D or 3D|Senza carte vere: le danno i telefoni, in 2D o 3D
Flip 7, virtual cards|Flip 7, carte virtuali
Flip 7, virtual cards: Final score|Flip 7, carte virtuali: punteggio finale
Flip 7 counter|Segnapunti Flip 7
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
OK|OK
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
Change the rules|Cambia le regole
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
Trade chips with up to 20 phones|Scambia fiches con fino a 20 telefoni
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
Stopped with {}. Back in the round?|Fermo con {}. Torni in gioco?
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
King of coins|Re di denari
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
{} starts with the bank|{} inizia col banco
The bank can be given between rounds|Il banco si cede tra un giro e l'altro
The bank went bust|Il banco ha sballato
You made 7½ and take the bank!|Hai fatto 7½ e prendi il banco!
{} made 7½ and takes the bank|{} ha fatto 7½ e prende il banco
{} took the bank with 7½|{} ha preso il banco con 7½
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
Bust with {}|Sballato con {}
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
`;
const exact = new Map(), rules = [];
const rx = s => s.replace(/[.*+?^$()|[\]\\/]/g, '\\$&').replace(/\{\}/g, '(.+?)').replace(/#/g, '([−+-]?[\\d.,]+)');
const check = lang === 'check', on = check || lang === 'it'; // 'check' is for tests: stays English, reports untranslated phrases
if (on) for (const line of IT.split('\n')) {
  const i = line.indexOf('|'); if (i < 0) continue; const en = line.slice(0, i), it = line.slice(i + 1);
  if (/\{\}|#/.test(en)) rules.push([new RegExp(`^${rx(en)}$`, 's'), it]); else exact.set(en, it);
}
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
  if (!on || !/[A-Za-z]/.test(text)) return text;
  const t = text.trim(), it = t && find(t.replace(/\s+/g, ' '));
  if (check && it == null) console.log('MISSING ' + t);
  if (it == null || check) return text;
  return text.replace(t, () => it);
}
export const langButton = (cls = '') => `<button type="button" class="btn ${cls}" data-lang="${lang === 'it' ? 'en' : 'it'}">${lang === 'it' ? 'English' : 'Italiano'}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) { try { localStorage.setItem('lang', b.dataset.lang); } catch {} location.reload(); } });

if (on) {
  document.documentElement.lang = 'it';
  const done = new WeakMap(), ATTR = ['aria-label', 'placeholder'];
  const node = n => { if (done.get(n) === n.data) return; const v = tr(n.data); done.set(n, v); if (v !== n.data) n.data = v; };
  const attrs = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v && e['tr' + a] !== v) { const w = tr(v); e['tr' + a] = w; if (w !== v) e.setAttribute(a, w); } } };
  const walk = r => {
    if (/^(STYLE|SCRIPT)$/.test(r.parentNode?.nodeName)) return; if (r.nodeType === 3) return node(r); if (r.nodeType !== 1 || r.tagName === 'SCRIPT' || r.tagName === 'STYLE') return;
    attrs(r); const w = document.createTreeWalker(r, 5); while (w.nextNode()) w.currentNode.nodeType === 3 ? node(w.currentNode) : attrs(w.currentNode);
  };
  // Runs before the screen is drawn, so the English is never seen.
  new MutationObserver(list => { for (const m of list) m.type === 'childList' ? m.addedNodes.forEach(walk) : m.type === 'attributes' ? attrs(m.target) : node(m.target); })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  walk(document.body); document.title = tr(document.title);
}
