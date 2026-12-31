import test from 'node:test'; import assert from 'node:assert/strict';
const el = { nodeType: 3, data: '' };
Object.assign(globalThis, { localStorage: { getItem: () => 'it' }, document: { addEventListener() {}, documentElement: {}, body: el, title: 'Horse race' }, MutationObserver: class { observe() {} } });
const { tr, learn } = await import('../../docs/shared/lang.js'), { NAMES } = await import('../../docs/shared/hop.js');
// the games whose phrases are checked here
for (const g of ['bus', 'horses', 'likely', 'impostor', 'werewolf', 'forehead', 'chips', 'poker']) learn((await import(`../../docs/${g}/it.js`)).default);
const { ROLES } = await import('../../docs/werewolf/game.js');
const same = list => { for (const [en, it] of list) assert.equal(tr(en), it); };
const has = t => assert.ok(!/[A-Za-z]/.test(t) || t === 'No' || tr(t) !== t, `no Italian for "${t}"`);

test('the shell', () => {
  assert.equal(document.title, 'Corsa dei cavalli');
  same([['You need at least 3 players.', 'Servono almeno 3 giocatori.'], ['↶ Undo', '↶ Annulla'], ['Table 4ULE54', 'Tavolo 4ULE54'], ['The table moved to Werewolf', 'Il tavolo si è spostato su Lupo mannaro'], ['Moving to Horse race…', 'Ci spostiamo su Corsa dei cavalli…'],
    ['Anna Rosa drank the most', 'Anna Rosa ha bevuto di più'], ['Anna and Bea drank the most', 'Anna e Bea hanno bevuto di più'], ['Anna and Bea and Leo win', 'Anna e Bea e Leo vincono'], ['Anna wins', 'Anna vince'], ['Anna · leader', 'Anna · leader'], ['1. Anna 12', '1. Anna 12'],
    ['Another player becomes the leader. You can come back by scanning the QR code.', 'Un altro giocatore diventa leader. Puoi tornare inquadrando il codice QR.']]);
});
test('ride the bus and horse race', () => same([
  ['Card 2 of 4', 'Carta 2 di 4'], ["Anna Rosa's turn", 'Tocca a Anna Rosa'], ['Leo: higher or lower?', 'Leo: più alta o più bassa?'], ['Right! Give out 1 sip', 'Giusto! Distribuisci 1 sorso'], ['Wrong! Drink 3 sips', 'Sbagliato! Bevi 3 sorsi'],
  ['Anna Rosa is right and gives out 2 sips', 'Anna Rosa indovina e distribuisce 2 sorsi'], ['Leo is wrong and drinks 1 sip (K♠)', 'Leo sbaglia e beve 1 sorso (K♠)'], ['Leo gives out 6 sips (10♥)', 'Leo distribuisce 6 sorsi (10♥)'], ['gives out 4', 'distribuisce 4'], ['drinks 2', 'beve 2'],
  ['Leo rides the bus', "Leo sale sull'autobus"], ['Leo got off the bus after 1 try', "Leo scende dall'autobus dopo 1 tentativo"], ['Leo got off the bus after 17 tries', "Leo scende dall'autobus dopo 17 tentativi"], ['Turn a card, worth 1 sip', 'Gira una carta, vale 1 sorso'],
  ['You bet 2 sips on ♣. You can change it until the start.', 'Hai puntato 2 sorsi su ♣. Puoi cambiare fino alla partenza.'], ['You bet 1 sip on ♥. You can change it until the start.', 'Hai puntato 1 sorso su ♥. Puoi cambiare fino alla partenza.'], ['Your horse: ♠, 3 sips', 'Il tuo cavallo: ♠, 3 sorsi'], ['♣, 2 sips', '♣, 2 sorsi'],
  ['Start the race (3 of 4 have bet)', 'Via alla corsa (puntate: 3 su 4)'], ['The race starts with 1 bet', 'Si parte con 1 puntata'], ['The race starts with 4 bets', 'Si parte con 4 puntate'], ['♣ wins the race!', '♣ vince la corsa!'], ['♦ steps back', '♦ torna indietro']]));
test('most likely to, impostor, werewolf, word on your forehead', () => same([
  ['Who is most likely to…', 'Chi potrebbe…'], ['You drink 2 sips!', 'Bevi 2 sorsi!'], ['Anna Rosa drinks 1 sip', 'Anna Rosa beve 1 sorso'], ['Show the result (2 of 4 have voted)', 'Mostra il risultato (voti: 2 su 4)'],
  ['Leo is the impostor', "L'impostore è Leo"], ['The impostors were Leo, Anna Rosa', 'Gli impostori erano Leo, Anna Rosa'], [' · Leo was caught', ' · Hanno scoperto Leo'], ['Leo +1 was caught but guessed the word', 'Hanno scoperto Leo +1, ma la parola è stata indovinata'], ['2 (from 5 players)', '2 (da 5 giocatori in su)'], ['Anna Rosa starts', 'Inizia Anna Rosa'],
  ['Leo is a werewolf!', 'Leo è un lupo mannaro!'], ['Leo is not a werewolf', 'Leo non è un lupo mannaro'], ['They were: villager', 'Era: contadino'], ['It is you. They were a werewolf!', 'Sei tu. Eri un lupo mannaro!'], ['Night 2 · Anna Rosa did not survive the night · seer', 'Notte 2 · Anna Rosa non ha superato la notte · veggente'], ['Day 1 · Leo is sent away · werewolf', 'Giorno 1 · Il villaggio caccia Leo · lupo mannaro'],
  ['New game: 4 players, 1 werewolf', 'Nuova partita: 4 giocatori, 1 lupo mannaro'], ['New game: 9 players, 2 werewolves', 'Nuova partita: 9 giocatori, 2 lupi mannari'], ['Wake up the village (3 of 5 ready)', 'Sveglia il villaggio (pronti: 3 su 5)'], ['1 vote', '1 voto'], ['dead · doctor', 'fuori gioco · medico'],
  ['Give clues to Anna Rosa', 'Dai indizi a Anna Rosa'], ['You guessed 1', 'Ne hai indovinata 1'], ['Leo guessed 1', 'Leo ne ha indovinata 1'], ['Leo guessed 12', 'Leo ne ha indovinate 12'], ['Words guessed: 0', 'Parole indovinate: 0']]));
test('phrases of the other games keep their Italian', () => same([
  ['clubs', 'bastoni'], ['King of coins', 'Re di denari'], ['Leo starts with the bank', 'Leo inizia col banco'], ['Leo is the leader now', 'Ora il leader è Leo'], ['Leo is +3', 'Leo è +3'], ['Leo won 6 chips with three of a kind', 'Leo vince 6 fiches con tris'], ['Leo and Bea', 'Leo e Bea'], ['Leo is the leader and can start a new game.', 'Leo è il leader e può iniziare una nuova partita.'], ['You have 5 and will keep 3.', 'Ne hai 5 e te ne restano 3.'], ['Table', 'Tavolo']]));
for (const game of ['bus', 'horses', 'likely', 'impostor', 'werewolf', 'forehead']) test(`every fixed text of ${game}`, async () => {
  const { OPTS } = await import(`../../docs/${game}/game.js`), { default: v } = await import(`../../docs/${game}/view.js`);
  for (const t of [NAMES[game], v.title, v.about, v.begin, ...v.how, ...Object.values(OPTS).flatMap(o => [o.label, ...o.vals.map(e => e[1])])]) has(t);
});
test('roles', () => Object.values(ROLES).forEach(has));
