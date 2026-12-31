export default {
  en: {
    goal: `Bet sips on the winning horse. If it wins you give sips out, if not you drink them.`,
    parts: [
      [`Bets`, [
        `The four horses are the four aces: spades, hearts, diamonds and clubs.`,
        `The leader opens the bets. Choose one horse and from 1 to 10 sips.`,
        `You can change your bet until the leader starts the race.`,
        `The track is 4, 6 or 8 cards long, with one face-down card beside each step.`,
      ]],
      [`The race`, [
        `The leader draws cards one by one, or lets the race run by itself.`,
        `Each card moves the horse of its suit one step forward.`,
        `When all four horses have reached a face-down card's step, that card is turned over.`,
        `The horse of its suit goes one step back. Each side card is turned only once.`,
      ]],
      [`Finish`, [
        `The first horse to go past the last step crosses the line and wins.`,
        `If you bet on it, you give out your bet, or double your bet if that option is chosen.`,
        `Everyone else who bet drinks what they bet.`,
        `The scoreboard counts only the sips drunk for lost bets. The leader taps "Next race" to bet again.`,
      ]],
    ],
    doubts: [
      [`Can two players bet on the same horse?`, `Yes, any number of players can. Each one wins or drinks according to their own bet.`],
      [`Can a horse go back behind the start?`, `No. A side card turns only when all horses have moved far enough, so no horse ever goes below the start.`],
      [`A horse steps back. Does the same side card turn again when it moves up?`, `No. A card that has been turned stays turned.`],
      [`Can two horses finish together?`, `No. One card moves only one horse, so there is always a single winner.`],
      [`Nobody bet on the winning horse.`, `Nobody gives out sips, and everyone who bet drinks their own bet.`],
      [`I did not bet, or I joined during the race.`, `You just watch this race and bet from the next one.`],
      [`Someone leaves during the race.`, `Their bet still stands and is counted at the finish.`],
      [`Can I change my bet after the start?`, `No. The leader can use "Undo" to go back, but agree to use it only for mistakes, because the next cards drawn will be new.`],
      [`The cards run out before the finish.`, `The drawn cards are shuffled again and the race goes on. The side cards stay out.`],
    ],
  },
  it: {
    goal: `Punta sorsi sul cavallo vincente. Se vince li distribuisci, se perde li bevi.`,
    parts: [
      [`Le puntate`, [
        `I quattro cavalli sono i quattro assi: picche, cuori, quadri e fiori.`,
        `Il leader apre le puntate. Scegli un cavallo e da 1 a 10 sorsi.`,
        `Puoi cambiare puntata finché il leader non fa partire la corsa.`,
        `La pista è lunga 4, 6 o 8 carte, con una carta coperta accanto a ogni passo.`,
      ]],
      [`La corsa`, [
        `Il leader pesca le carte una alla volta, oppure fa andare la corsa in automatico.`,
        `Ogni carta fa avanzare di un passo il cavallo del suo seme.`,
        `Quando tutti e quattro i cavalli hanno raggiunto il passo di una carta coperta, quella carta si gira.`,
        `Il cavallo del suo seme torna indietro di un passo. Ogni carta a bordo pista si gira una sola volta.`,
      ]],
      [`Il traguardo`, [
        `Vince il primo cavallo che va oltre l'ultimo passo e taglia il traguardo.`,
        `Se ci hai puntato, distribuisci la tua puntata, o il doppio se è scelta quell'opzione.`,
        `Tutti gli altri che hanno puntato bevono la loro puntata.`,
        `La classifica conta solo i sorsi bevuti per le puntate perse. Il leader tocca "Prossima corsa" per puntare di nuovo.`,
      ]],
    ],
    doubts: [
      [`Due giocatori possono puntare sullo stesso cavallo?`, `Sì, quanti vogliono. Ognuno vince o beve in base alla sua puntata.`],
      [`Un cavallo può tornare dietro la partenza?`, `No. Una carta si gira solo quando tutti i cavalli sono andati abbastanza avanti, quindi nessuno scende mai sotto la partenza.`],
      [`Un cavallo torna indietro. La stessa carta si rigira quando ripassa?`, `No. Una carta girata resta girata.`],
      [`Possono arrivare due cavalli insieme?`, `No. Una carta muove un solo cavallo, quindi c'è sempre un solo vincitore.`],
      [`Nessuno ha puntato sul cavallo vincente.`, `Nessuno distribuisce sorsi, e ognuno di chi ha puntato beve la sua puntata.`],
      [`Non ho puntato, o sono entrato durante la corsa.`, `Guardi questa corsa e punti dalla prossima.`],
      [`Qualcuno esce durante la corsa.`, `La sua puntata resta e si conta al traguardo.`],
      [`Posso cambiare puntata dopo la partenza?`, `No. Il leader può tornare indietro con "Annulla", ma usatelo solo per gli errori, perché le carte pescate dopo saranno nuove.`],
      [`Le carte finiscono prima del traguardo.`, `Le carte pescate si rimescolano e la corsa continua. Quelle a bordo pista restano fuori.`],
    ],
  },
};
