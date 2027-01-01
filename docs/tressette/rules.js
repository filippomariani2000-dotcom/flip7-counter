export default {
  en: {
    goal: "Follow suit, take the tricks that hold aces, twos, threes and figures, and declare your good cards. Play alone or in two teams.",
    parts: [
      ["Setup", [
        "2 or more players. The suits are [cups] cups, [coins] coins, [swords] swords and [clubs] clubs. The figures are F (Jack), C (Knight) and R (King).",
        "2 players: 10 cards each, the rest is the stock. 3: one 4 is left out, 13 each, everyone alone. 4: 10 each. 5: 8 each, everyone alone.",
        "6 or more: more packs, leaving out some 4s (then 5s) so that all cards are dealt evenly. The 4[coins] always stays. With 4, 6 or more even players two teams sit alternately.",
        "In the first hand the app picks who begins. Then the start passes to the next player each hand."
      ]],
      ["A trick", [
        "Everyone plays one card in turn. You must follow the suit led. If you have none of it, play any card.",
        "The highest card of the suit led wins. There is no briscola (trump).",
        "From high to low: three, two, ace, R, C, F, 7, 6, 5, 4. Of two identical cards, the first one played wins.",
        "The winner starts the next trick.",
        "2 players: after each trick both draw one card, the winner first. Both drawn cards are shown to both. You still follow suit."
      ]],
      ["What you declare", [
        "Napoletana: ace, two and three of one suit, 3 points.",
        "Three or four aces, twos or threes (even more with more packs): as many points as cards. One card can count in both kinds.",
        "The app declares for you. The cards are shown at the end of the first trick.",
        "2 players: they are shown right after the deal, and again when a drawn card makes a new one. A fourth ace drawn after declaring three makes a new declaration of 4 points; the same for twos and threes."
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
        "Declared points are added. Both partners get the team's points, and scores add up hand after hand.",
        "If nobody has called out, the game ends after a hand in which someone has reached the goal: the highest score wins. If the top is equal, play another hand."
      ]],
      ["Taking everything", [
        "With two sides, these win the game at once. The number says how many games they are worth, if you keep count.",
        "Cappotto, 2 games: one side takes every trick. Stramazzo, 3 games: one side takes all the points but not every trick, and the others have less than 1 point, not counting the last trick.",
        "In teams, cappottone, 6 games: one player alone takes every trick. Stramazzone, 8 games: one player alone takes all the points, and the other players together have less than 1 point, not counting the last trick."
      ]],
      ["Calling out", [
        "During a hand, whoever has the turn can say that their side has reached the goal. The button appears only when it could be true.",
        "Old score, whole points of the cards taken so far and declared points all count. Cards still on the table do not, nor does the last trick, which has not been played.",
        "If it is true, that side wins at once. If it is false, the other side wins. So keep count: the app never shows the points taken.",
        "It works with two sides: two players or two teams."
      ]],
      ["Options", [
        "Points to win: 11, 21, 31 or 51.",
        "Cappotto and stramazzo: Win the game or No bonus.",
        "Calling out: on, or count only at the end of a hand.",
        "Teams: Two teams when even or Everyone alone.",
        "Signals to the partner: Busso, striscio, volo or None."
      ]]
    ],
    doubts: [
      ["Must I follow suit?", "Yes, if you can. If you cannot, play any card: it will not win the trick."],
      ["Must I play a higher card if I have one?", "No. You can play any card of the suit led."],
      ["Can I hide a declaration?", "No. The app finds it and shows it."],
      ["Why do the thirds disappear, and why is the total 11?", "One pack holds 10 points and two thirds, plus 1 for the last trick: 11 and two thirds. Only whole points count, so two sides always make 11 between them. With more sides it can be less."],
      ["Both sides pass the goal in the same hand. Who wins?", "If nobody called out during the hand, the higher score. If the scores are equal, play another hand."],
      ["Can I say volo when it is not true?", "No. The app only lets you say it with your last card of that suit."],
      ["Can I give a signal when I am not starting the trick?", "No. Only whoever starts the trick can speak."],
      ["Who begins the next hand?", "The player after the one who began this hand."],
      ["Can I see how many points we have during the hand?", "No. You only see the tricks taken. Points are counted at the end."],
      ["Does a cappotto, taking every trick, give extra points?", "Yes, with two sides it wins the game at once. The leader can turn this off, and then only the usual points count."],
      ["Two identical cards are the highest. Which one wins?", "The first one played. It can happen with 6 or more players."],
      ["2 players: can my opponent see the card I draw?", "Yes. Both drawn cards are shown to both players."]
    ]
  },
  it: {
    goal: "Rispondi al seme, prendi le carte che contano (assi, due, tre e figure) e accusa il buon gioco. Si gioca ognuno per sé o a due squadre.",
    parts: [
      ["Preparazione", [
        "Si gioca in 2 o più. I semi sono [cups] coppe, [coins] denari, [swords] spade e [clubs] bastoni. Le figure sono F (Fante), C (Cavallo) e R (Re).",
        "In 2: 10 carte a testa, il resto è il mazzo. In 3: si toglie un 4, 13 a testa, ognuno per sé. In 4: 10 a testa. In 5: 8 a testa, ognuno per sé.",
        "In 6 o più: più mazzi, togliendo alcuni 4 (poi dei 5) per dare tutte le carte in parti uguali. Il 4[coins] resta sempre. In 4, 6 o più in numero pari si gioca a due squadre, seduti alternati.",
        "Nella prima mano l'app sceglie chi comincia. Poi a ogni mano tocca al giocatore successivo."
      ]],
      ["La presa", [
        "A turno ognuno gioca una carta. Si deve rispondere al seme di uscita. Se non ne hai, giochi quello che vuoi.",
        "Prende la carta più alta del seme di uscita. Non c'è briscola.",
        "Dalla più forte: tre, due, asso, R, C, F, 7, 6, 5, 4. Tra due carte uguali vince la prima giocata.",
        "Chi prende apre la presa successiva.",
        "In 2: dopo ogni presa si pesca una carta a testa, prima chi ha preso. Le carte pescate le vedono tutti e due. Al seme si risponde sempre."
      ]],
      ["Cosa si accusa", [
        "Napoletana: asso, due e tre dello stesso seme, 3 punti.",
        "Tre o quattro assi, due o tre (anche di più con più mazzi): tanti punti quante sono le carte. Una carta può valere per tutti e due gli accusi.",
        "Accusa l'app per te. Le carte si scoprono alla fine della prima presa.",
        "In 2: si scoprono subito dopo aver dato le carte, e di nuovo quando una carta pescata fa un nuovo accuso. Un quarto asso pescato dopo averne accusati tre fa un nuovo accuso da 4 punti; lo stesso con i due e i tre."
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
        "Si aggiungono i punti accusati. I punti della squadra vanno a tutti e due i compagni e si sommano mano dopo mano.",
        "Se nessuno si è chiamato fuori, la partita finisce dopo la mano in cui qualcuno è arrivato al punteggio: vince chi ha di più. Se in testa sono pari, si gioca un'altra mano."
      ]],
      ["Prendere tutto", [
        "Quando le parti sono due, fanno vincere subito la partita. Il numero dice quante partite valgono, se tenete il conto.",
        "Cappotto, 2 partite: una parte fa tutte le prese. Stramazzo, 3 partite: una parte prende tutti i punti ma non tutte le prese, e agli altri resta meno di 1 punto, senza contare l'ultima presa.",
        "A squadre, cappottone, 6 partite: un giocatore da solo fa tutte le prese. Stramazzone, 8 partite: un giocatore da solo prende tutti i punti, e gli altri insieme hanno meno di 1 punto, senza contare l'ultima presa."
      ]],
      ["Chiamarsi fuori", [
        "Durante la mano, chi è di turno può dire che la sua parte è arrivata al punteggio. Il bottone appare solo quando può essere vero.",
        "Contano il punteggio di prima, i punti interi delle carte già prese e quelli accusati. Non contano le carte ancora in tavola né l'ultima presa, che non si è ancora giocata.",
        "Se è vero, quella parte vince subito. Se non è vero, vincono gli altri. Quindi tieni il conto: l'app non mostra mai i punti presi.",
        "Vale quando le parti sono due: due giocatori o due squadre."
      ]],
      ["Opzioni", [
        "Punti per vincere: 11, 21, 31 o 51.",
        "Cappotto e stramazzo: Vincono la partita oppure Niente in più.",
        "Chiamarsi fuori: sì, oppure si conta solo a fine mano.",
        "Squadre: Due squadre se pari oppure Ognuno per sé.",
        "Segnali al compagno: Busso, striscio, volo oppure Nessuno."
      ]]
    ],
    doubts: [
      ["Devo rispondere al seme?", "Sì, se puoi. Se non ne hai, giochi la carta che vuoi: non prenderà."],
      ["Se ho una carta più alta, devo metterla?", "No. Puoi giocare qualsiasi carta del seme di uscita."],
      ["Posso non accusare e tenere nascoste le carte?", "No. L'app trova l'accuso e lo mostra."],
      ["Perché i terzi spariscono e il totale è 11?", "In un mazzo ci sono 10 punti e due terzi, più 1 dell'ultima presa: 11 e due terzi. Valgono solo i punti interi, quindi in due parti si fa sempre 11 in tutto. Con più parti può essere meno."],
      ["Tutte e due le squadre superano il punteggio nella stessa mano. Chi vince?", "Se nessuno si è chiamato fuori durante la mano, chi ha di più. Se sono pari, si gioca un'altra mano."],
      ["Posso dire volo anche se non è vero?", "No. L'app te lo lascia dire solo con l'ultima carta di quel seme."],
      ["Posso fare un segnale quando non apro io la presa?", "No. Parla solo chi apre la presa."],
      ["Chi comincia la mano dopo?", "Il giocatore dopo quello che ha cominciato questa."],
      ["Durante la mano posso vedere quanti punti abbiamo fatto?", "No. Vedi solo le prese fatte. I punti si contano alla fine."],
      ["Il cappotto, cioè tutte le prese, dà punti in più?", "Sì, quando le parti sono due fa vincere subito la partita. Il leader può toglierlo: allora valgono solo i punti normali."],
      ["Due carte uguali sono le più alte. Quale prende?", "La prima giocata. Può succedere in 6 o più."],
      ["In 2: l'avversario vede la carta che pesco?", "Sì. Le due carte pescate si mostrano a tutti e due."]
    ]
  }
};
