// Italian. The games are written in English; this file swaps every phrase just before it is drawn,
// so the games themselves need no changes. It also draws the suits: see suits.js. {} stands for anything (a name, an amount), # for a number.
// Here are the shared phrases; each game's own are in docs/<game>/it.js.
import { bare, drawSuits, suitWords } from './suits.js';
import { GAMES } from './games.js';
const saved = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })();
export const lang = saved || ((navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en');

const IT = `
#–# players|#–# giocatori
Italian cards and rummy|Carte italiane e Scala 40
Table games|Giochi da tavolo
Virtual cards|Carte virtuali
No cards needed: the phones deal, in 2D or 3D|Senza carte vere: le danno i telefoni, in 2D o 3D
With a Vengeance|With a Vengeance
Swap|Scambia
Steal|Ruba
Discard|Scarta
The Zero|Lo Zero
Lucky 13|13 fortunato
Flip 7!|Flip 7!
yourself|tu
themselves|sé
deals|mazziere
# this round|# in questo round
# now|# adesso
total #|totale #
Total|Totale
Turn a card|Gira una carta
Round #, {} deals|Round #, dà le carte {}
Round # is over|Il round # è finito
{} deals the next round.|{} dà le carte per il prossimo round.
{} wins the game!|{} vince la partita!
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
Party games
Party games|Giochi da festa
Cards and chips|Carte e fiches
This game needs JavaScript.|Questo gioco ha bisogno di JavaScript.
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
# sip|# sorso
# sips|# sorsi
# point|# punto
# points|# punti
# vote|# voto
# votes|# voti
# cards|# carte
# seconds|# secondi
# minutes|# minuti
You give out {}!|Distribuisci {}!
{} gives out {} ({})|{} distribuisce {} ({})
{} gives out {}|{} distribuisce {}
gives out #|distribuisce #
You drink {}!|Bevi {}!
You drink {}|Bevi {}
{} drinks {}|{} beve {}
drinks #|beve #
Deal|Dai le carte
Card # of #|Carta # di #
Card #|Carta #
Try #|Tentativo #
Draw a card|Pesca una carta
has voted|ha votato
is thinking|ci sta pensando
Shown|Visibile
Secret|Segreto
You start|Inizi tu
{} starts|Inizia {}
You can change your vote until it closes.|Puoi cambiare voto finché la votazione è aperta.
Vote|Si vota
Close the vote (# of # have voted)|Chiudi la votazione (voti: # su #)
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
# (from # players)|# (da # giocatori in su)
Nothing|Niente
Doctor|Medico
Night #|Notte #
Nobody|Nessuno
narrator|narra la storia
2D|2D
With more than two|Se siete più di due
Two teams|Due squadre
Winner stays on|Chi vince resta
plays next|gioca dopo
waiting|in attesa
waiting for the next game|aspetta la prossima partita
dead|fuori gioco
ready|ha fatto
Check {}?|Controllare {}?
Automatic|Automatico
Start|Inizia
{} guessed #|{} ne ha indovinate #
Skip|Salta
The leader|Il leader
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
3D|3D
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
Update now|Aggiorna ora
Value of a chip, in cents|Valore di una fiche, in centesimi
Chips to buy in|Fiches iniziali
Cards|Carte
Real cards on the table|Carte vere sul tavolo
Your name|Il tuo nome
Poker table|Tavolo da poker
Rules|Regole
Create a table|Crea un tavolo
Or type a table code|Oppure scrivi il codice di un tavolo
Find table|Trova il tavolo
Other games|Altri giochi
Start a different table|Apri un altro tavolo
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
Playing on another phone|Stai giocando da un altro telefono
{} is now being played from another phone or browser.|Ora {} gioca da un altro telefono o browser.
Play on this phone|Gioca su questo telefono
Reconnecting. Your moves are sent when you are back online.|Mi ricollego. Le tue mosse partono appena torni online.
chips|fiches
chip|fiche
{} won|{} vinti
{} lost|{} persi
{} even|{} pari
Hand #|Mano #
virtual cards|carte virtuali
real cards|carte vere
Turn|Turn
River|River
Pot #|Piatto #
Pot|Piatto
Pot #:|Piatto #:
Your cards, tap to hide or show|Le tue carte, tocca per nasconderle o mostrarle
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
You bought in {} more|Hai ricomprato {}
You bought in {}|Hai ricomprato {}
{} bought in {} more|{} ha ricomprato {}
{} bought in {}|{} ha ricomprato {}
Show QR code|Mostra il codice QR
Bots|Bot
Play with bots|Gioca con i bot
Add an easy bot|Aggiungi un bot facile
Add a normal bot|Aggiungi un bot normale
Add a bot|Aggiungi un bot
Normal|Normale
easy bot|bot facile
normal bot|bot normale
Remove {}|Togli {}
They fill empty seats, so you can also play alone. They only know what a player in their seat can see.|Occupano i posti vuoti, così puoi giocare anche da solo. Sanno solo quello che vedrebbe un giocatore al loro posto.
A bot that comes in during a round plays from the next one.|Un bot che entra a mano iniziata gioca dalla successiva.
Your turn|Tocca a te
Pair|Coppia
Straight|Scala
Time was up|Tempo scaduto
Call #|Vedi #
Check|Check
Bet|Punta
Bet #|Punta #
Min|Min
One less|Uno in meno
One more|Uno in più
Between # and #|Tra # e #
Use this only if they can't use their phone.|Usalo solo se non può usare il suo telefono.
{} with {}|{} con {}
goes back to {}.|torna a {}.
Final score|Risultato finale
Who pays whom|Chi paga chi
{}: who pays whom|{}: chi paga chi
{} pays {} {}|{} dà a {} {}
pays|dà a
Nobody owes anything.|Nessuno deve niente.
New game, same players|Nuova partita, stessi giocatori
{} can start a new game.|{} può iniziare una nuova partita.
Change the options|Cambia le opzioni
Rules changed, everyone is told|Regole cambiate, tutti sono avvisati
cards on the phones|carte sui telefoni
Seats|Posti
Change seats|Cambia i posti
Put the names in the order you sit, going left.|Metti i nomi nell'ordine in cui siete seduti, verso sinistra.
Move {} up|Sposta {} su
Move {} down|Sposta {} giù
calls #|vede #
bets #|punta #
checks|fa check
folds|passa
Record|Registro
{} won # ({})|{} vince # ({})
{} bought {} ({})|{} ha comprato {} ({})
Back to the record|Torna al registro
Scan to join|Inquadra per entrare
QR code to join the table|Codice QR per entrare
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
Everyone is asked to follow. No new QR code needed.|Tutti ricevono l'invito a seguirti. Non serve un nuovo codice QR.
Moving to {}…|Ci spostiamo su {}…
Table code|Codice del tavolo
Game code|Codice della partita
Update the game for everyone|Aggiorna il gioco per tutti
Getting the latest version…|Scarico l'ultima versione…
Everyone comes along. No new QR code needed.|Vengono tutti con te. Non serve un nuovo codice QR.
You are still at this table|Sei ancora a questo tavolo
Only the leader changes game or table. To go somewhere else, leave this table first.|Solo il leader cambia gioco o tavolo. Per andare altrove, lascia prima questo tavolo.
You are playing {}|Stai giocando a {}
Back to the table|Torna al tavolo
Back to {}|Torna a {}
Beside the game|Insieme al gioco
Leave this table?|Lasciare questo tavolo?
Leave this table|Lascia questo tavolo
Leave this game?|Lasciare questa partita?
Leave this game|Lascia questa partita
Undo the last action|Annulla l'ultima azione
Undone|Annullato
End the game?|Finire la partita?
End the game|Finisci la partita
Start a new game?|Iniziare una nuova partita?
Start new game|Inizia nuova partita
Are you {}?|Sei {}?
You continue in this seat on this phone. It stops working on the other one.|Continui da questo posto su questo telefono. L'altro smette di funzionare.
Yes, that is me|Sì, sono io
Link copied|Link copiato
Type your name first|Prima scrivi il tuo nome
A code has 6 letters or numbers|Un codice ha 6 lettere o numeri
You can no longer join this table|Non puoi più entrare in questo tavolo
{} and {}|{} e {}
{} sent you {}|{} ti ha mandato {}
# to {}|da # a {}
Find game|Trova la partita
Join the game|Entra nella partita
, # of # players in.|, # giocatori su #.
# of # players in|# giocatori su #
You bought|Hai comprato
To {}|A {}
From {}|Da {}
# bought|# comprate
You only have #.|Ne hai solo #.
You only have {}.|Hai solo {}.
Give #|Dai #
You|Tu
Ask|Chiedi
Send chips to {}|Invia fiches a {}
bought|ha comprato
{} bought|{} ha comprato
{} → {}|{} → {}
How many chips|Quante fiches
All|Tutte
You have # and will keep #.|Ne hai # e te ne restano #.
Send {}|Invia {}
Ask {}|Chiedi {}
Buy # chips|Compra # fiches
Buy #|Compra #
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
Flip 7 score counter|Contapunti Flip 7
One phone|Un telefono
Type each player's total after the round|Scrivi il totale di ognuno dopo ogni round
Everyone's phone|Il telefono di ognuno
Tap your cards, scores update live|Tocca le tue carte, i punti si aggiornano dal vivo
Player #|Giocatore #
Game|Partita
found, {}.|trovata, {}.
Round #|Round #
Round #, # to go|Round #, ne mancano #
Bust|Sballato
{} this round|{} in questo round
Bust {}|Sballato {}
Leader|In testa
Connected|Connesso
# still in|# in gioco
Round|Round
Saved|Salvati
Your cards|Le tue carte
Unlucky 7|Unlucky 7
# of 7 cards|# carte su 7
Start round #|Inizia il round #
Next round|Prossimo round
See the winner|Vedi chi ha vinto
Total {}|Totale {}
Round # saved|Round # salvato
# players in: {}|# giocatori: {}
# player in: {}|# giocatore: {}
{}, round #|{}, round #
Winner|Vincitore
New game|Nuova partita
Another #?|Un altro #?
Points to win|Punti per vincere
Start new|Inizia nuova
{} at a time|{} alla volta
# chips|# fiches
# chip|# fiche
from # to {}|da # a {}
Your turn: {}|Tocca a te: {}
{}'s turn|Tocca a {}
Play for {}|Gioca per {}
Deal round # for {}|Dai le carte per {1} (giro {0})
Deal round #|Dai le carte, giro #
You play from the next round.|Giochi dal prossimo giro.
You have {}|Hai {}
had {}|aveva {}
waiting for the next round|aspetta il prossimo giro
playing|sta giocando
stays|sta
bust|sballato
out|fuori
bank|banco
Card|Carta
Stay|Sto
BUST!|SBALLATO!
Scoreboard|Classifica
Turn sounds off|Spegni i suoni
Turn sounds on|Accendi i suoni
The evening|La serata
Send chips|Manda fiches
{} sent {} to {}|{} ha mandato {} a {}
Ace|Asso
Jack|Fante
King|Re
cups|coppe
coins|denari
swords|spade
clubs|bastoni
{} of {}|{} di {}
{} beats {}|{} batte {}
The Zero: no points|Lo Zero: nessun punto
+15 Flip 7 = #|+15 Flip 7 = {0}
`;
const exact = new Map(), rules = [];
const rx = s => s.replace(/[.*+?^$()|[\]\\/]/g, '\\$&').replace(/\{\}/g, '(.+?)').replace(/#/g, '([−+-]?[\\d.,]+)');
/** Adds `English|Italian` lines. The first line learned for a phrase wins. */
export function learn(lines) {
  for (const line of lines.split('\n')) {
    const i = line.indexOf('|'); if (i < 0) continue; const en = line.slice(0, i), it = line.slice(i + 1);
    if (/\{\}|#/.test(en)) rules.push([new RegExp(`^${rx(en)}$`, 's'), it, en.replace(/\{\}|#/g, '').length]); else if (!exact.has(en)) exact.set(en, it);
  }
  rules.sort((a, b) => b[2] - a[2]); // the pattern with the most fixed text goes first, so {} is {} never takes a longer one
}
const check = lang === 'check', on = check || lang === 'it'; // 'check' is for tests: stays English, reports untranslated phrases
// Each game brings its own words, learned first so they win: "clubs" are bastoni in Briscola and fiori in poker.
const GAME = globalThis.document?.documentElement?.dataset?.game;
if (on) {
  if (GAME) learn((await import(`../${GAME}/it.js`).catch(() => ({}))).default || '');
  learn(Object.values(GAMES).filter(g => g.it).map(g => ['name', 'tile', 'text'].filter(k => g[k]).map(k => `${g[k]}|${g.it[k]}`).join('\n')).join('\n'));
  learn(IT);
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
