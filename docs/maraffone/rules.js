export default {
  en: {
    goal: "The card game of Romagna, also called marafone or beccaccino: tressette with a briscola (trump) that one player names. Take the tricks that hold aces, twos, threes and figures.",
    parts: [
      ["Setup", [
        "Best with 4, in two teams sitting alternately. The suits are [cups] cups, [coins] coins, [swords] swords and [clubs] clubs. The figures are F (Jack), C (Knight) and R (King).",
        "2 players: 10 cards each, the rest is the stock. 3: one 4 is left out, 13 each, everyone alone. 4: 10 each. 5: 8 each, everyone alone.",
        "6 or more: more packs, leaving out some 4s (then 5s) so that all cards are dealt evenly. The 4[coins] always stays. With 6 or more even players there are still two teams.",
        "In the first hand whoever holds the 4[coins] begins (if nobody holds it, the app picks someone). Then the start passes to the next player each hand."
      ]],
      ["The briscola and the maraffa", [
        "Whoever begins looks at their cards, names the briscola and leads the first trick.",
        "Maraffa: ace, two and three of briscola in one hand, 3 points. The app announces it when its holder plays their first card.",
        "With the option Only leading the ace, it counts only if whoever begins has it and leads the ace of briscola first."
      ]],
      ["A trick", [
        "Everyone plays one card in turn. You must follow the suit led. If you have none of it, play any card, briscola or not.",
        "The highest briscola wins. Without briscola, the highest card of the suit led wins.",
        "From high to low: three, two, ace, R, C, F, 7, 6, 5, 4. Of two identical cards, the first one played wins.",
        "The winner starts the next trick.",
        "2 players: after each trick both draw one card, the winner first. Both drawn cards are shown to both. You still follow suit."
      ]],
      ["Signals", [
        "Only in team games, and only when you start a trick, you may add one word. Everyone sees it.",
        "Busso: partner, play your best card of this suit and, if you win, lead the suit back.",
        "Striscio: I still have low cards of this suit (R or lower).",
        "Volo: this was my last card of this suit. The app accepts striscio and volo only if they are true."
      ]],
      ["Scoring", [
        "Each ace is worth 1 point. Each three, two, R, C and F is worth one third. The last trick is worth 1 point. The other cards are worth nothing.",
        "At the end of the hand each side counts its whole points and drops the leftover thirds. With one pack and two sides that makes 11 points.",
        "The maraffa is added. Both partners get the team's points, and scores add up hand after hand.",
        "If nobody has called out, the game ends after a hand in which someone has reached the goal: the highest score wins. If the top is equal, play another hand."
      ]],
      ["Calling out", [
        "During a hand, whoever has the turn can say that their side has reached the goal. The button appears only when it could be true.",
        "Old score, whole points of the cards taken so far and declared points all count. Cards still on the table do not, nor does the last trick, which has not been played.",
        "If it is true, that side wins at once. If it is false, the other side wins. So keep count: the app never shows the points taken.",
        "It works with two sides: two players or two teams."
      ]],
      ["Options", [
        "Points to win: 21, 31 or 41.",
        "Calling out: on, or count only at the end of a hand.",
        "Maraffa, 3 points: Whoever holds it or Only leading the ace.",
        "Teams: Two teams when even or Everyone alone. Signals to the partner: Busso, striscio, volo or None."
      ]]
    ],
    doubts: [
      ["Must I follow suit? Must I play a briscola?", "You must follow the suit led if you can. If you cannot, you are free: you do not have to play a briscola."],
      ["Can my partner help me choose the briscola?", "No. Whoever begins decides alone."],
      ["I hold the maraffa but I do not begin. Does it count?", "Yes, with Whoever holds it: it is announced when you play your first card. With Only leading the ace it does not count."],
      ["Only leading the ace: I play the ace of briscola later. Does it count?", "No. It must be the very first card of the hand, led by whoever begins."],
      ["Can I hide the maraffa?", "No. If it counts, the app announces it."],
      ["Why do the thirds disappear, and why is the total 11?", "One pack holds 10 points and two thirds, plus 1 for the last trick: 11 and two thirds. Only whole points count, so two sides always make 11 between them, plus the maraffa."],
      ["Both sides pass the goal in the same hand. Who wins?", "If nobody called out during the hand, the higher score. If the scores are equal, play another hand."],
      ["Can I say volo when it is not true?", "No. The app only lets you say it with your last card of that suit."],
      ["Can I give a signal when I am not starting the trick?", "No. Only whoever starts the trick can speak."],
      ["Can I see how many points we have during the hand?", "No. You only see the tricks taken. Points are counted at the end."],
      ["Does a cappotto, taking every trick, give extra points?", "No. You get the points of the cards, the last trick and the maraffa."],
      ["2 players: I draw the card that completes the maraffa. Does it count?", "No. Only the cards dealt at the start count. Both drawn cards are shown to both players anyway."]
    ]
  },
  it: {
    goal: "Il gioco di carte della Romagna, detto anche marafone o beccaccino: un tressette con la briscola, che chiama un giocatore. Prendi le carte che contano: assi, due, tre e figure.",
    parts: [
      ["Preparazione", [
        "Il meglio è in 4, a coppie, seduti alternati. I semi sono [cups] coppe, [coins] denari, [swords] spade e [clubs] bastoni. Le figure sono F (Fante), C (Cavallo) e R (Re).",
        "In 2: 10 carte a testa, il resto è il mazzo. In 3: si toglie un 4, 13 a testa, ognuno per sé. In 4: 10 a testa. In 5: 8 a testa, ognuno per sé.",
        "In 6 o più: più mazzi, togliendo alcuni 4 (poi dei 5) per dare tutte le carte in parti uguali. Il 4[coins] resta sempre. In 6 o più in numero pari le squadre sono sempre due.",
        "Nella prima mano comincia chi ha il 4[coins] (se non l'ha nessuno, sceglie l'app). Poi a ogni mano tocca al giocatore successivo."
      ]],
      ["Briscola e maraffa", [
        "Chi comincia guarda le sue carte, chiama la briscola ed esce per primo.",
        "Maraffa: asso, due e tre di briscola nella stessa mano, 3 punti. L'app la annuncia quando chi ce l'ha gioca la sua prima carta.",
        "Con l'opzione Solo uscendo con l'asso vale solo se ce l'ha chi comincia ed esce subito con l'asso di briscola."
      ]],
      ["La presa", [
        "A turno ognuno gioca una carta. Si deve rispondere al seme di uscita. Se non ne hai, giochi quello che vuoi, briscola o no.",
        "Prende la briscola più alta. Senza briscole, prende la carta più alta del seme di uscita.",
        "Dalla più forte: tre, due, asso, R, C, F, 7, 6, 5, 4. Tra due carte uguali vince la prima giocata.",
        "Chi prende apre la presa successiva.",
        "In 2: dopo ogni presa si pesca una carta a testa, prima chi ha preso. Le carte pescate le vedono tutti e due. Al seme si risponde sempre."
      ]],
      ["Segnali", [
        "Solo a squadre, e solo quando apri la presa, puoi dire una parola. La vedono tutti.",
        "Busso: compagno, gioca la carta più forte che hai a questo seme e, se prendi, torna nel seme.",
        "Striscio: di questo seme ho ancora carte basse (dal R in giù).",
        "Volo: era la mia ultima carta di questo seme. L'app accetta striscio e volo solo se sono veri."
      ]],
      ["Punti", [
        "Ogni asso vale 1 punto. Ogni tre, due, R, C e F vale un terzo. L'ultima presa vale 1 punto. Le altre carte non contano.",
        "A fine mano ogni parte conta i punti interi e i terzi avanzati si perdono. Con un mazzo e due parti in tutto fanno 11 punti.",
        "Si aggiunge la maraffa. I punti della squadra vanno a tutti e due i compagni e si sommano mano dopo mano.",
        "Se nessuno si è chiamato fuori, la partita finisce dopo la mano in cui qualcuno è arrivato al punteggio: vince chi ha di più. Se in testa sono pari, si gioca un'altra mano."
      ]],
      ["Chiamarsi fuori", [
        "Durante la mano, chi è di turno può dire che la sua parte è arrivata al punteggio. Il bottone appare solo quando può essere vero.",
        "Contano il punteggio di prima, i punti interi delle carte già prese e quelli accusati. Non contano le carte ancora in tavola né l'ultima presa, che non si è ancora giocata.",
        "Se è vero, quella parte vince subito. Se non è vero, vincono gli altri. Quindi tieni il conto: l'app non mostra mai i punti presi.",
        "Vale quando le parti sono due: due giocatori o due squadre."
      ]],
      ["Opzioni", [
        "Punti per vincere: 21, 31 o 41.",
        "Chiamarsi fuori: sì, oppure si conta solo a fine mano.",
        "Maraffa, 3 punti: Chi ce l'ha oppure Solo uscendo con l'asso.",
        "Squadre: Due squadre se pari oppure Ognuno per sé. Segnali al compagno: Busso, striscio, volo oppure Nessuno."
      ]]
    ],
    doubts: [
      ["Devo rispondere al seme? Devo tagliare?", "Al seme di uscita devi rispondere, se puoi. Se non ne hai sei libero: non sei obbligato a tagliare con la briscola."],
      ["Il compagno può consigliarmi sulla briscola?", "No. Decide da solo chi comincia."],
      ["Ho la maraffa ma non comincio io. Vale?", "Sì, con Chi ce l'ha: viene annunciata quando giochi la tua prima carta. Con Solo uscendo con l'asso non vale."],
      ["Solo uscendo con l'asso: se gioco l'asso di briscola più tardi, vale?", "No. Deve essere la primissima carta della mano, giocata da chi comincia."],
      ["Posso tenere nascosta la maraffa?", "No. Se vale, l'app la annuncia."],
      ["Perché i terzi spariscono e il totale è 11?", "In un mazzo ci sono 10 punti e due terzi, più 1 dell'ultima presa: 11 e due terzi. Valgono solo i punti interi, quindi in due parti si fa sempre 11 in tutto, più la maraffa."],
      ["Tutte e due le squadre superano il punteggio nella stessa mano. Chi vince?", "Se nessuno si è chiamato fuori durante la mano, chi ha di più. Se sono pari, si gioca un'altra mano."],
      ["Posso dire volo anche se non è vero?", "No. L'app te lo lascia dire solo con l'ultima carta di quel seme."],
      ["Posso fare un segnale quando non apro io la presa?", "No. Parla solo chi apre la presa."],
      ["Durante la mano posso vedere quanti punti abbiamo fatto?", "No. Vedi solo le prese fatte. I punti si contano alla fine."],
      ["Il cappotto, cioè tutte le prese, dà punti in più?", "No. Prendi i punti delle carte, dell'ultima presa e della maraffa."],
      ["In 2: pesco la carta che completa la maraffa. Vale?", "No. Contano solo le carte date all'inizio. Le carte pescate comunque le vedono tutti e due."]
    ]
  }
};
