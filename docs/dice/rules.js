export default {
  en: {
    goal: 'Bid on all the hidden dice, bluff, and be the last player with a die.',
    parts: [
      ['Setup', [
        'At least 2 players. Everyone gets the same number of dice: 3, 4 or 5.',
        'You see only your own dice. The first player is random in the first game.',
      ]],
      ['A turn', [
        'Bid how many dice of one face there are on the whole table, for example "four 5s".',
        'The next bid must be higher: more dice of any face, or the same number of a higher face.',
        'Instead of bidding you can tap Liar! against the last bid.',
        '1s count as any number, unless the leader has chosen 1s are just 1s in the options. A bid on 1s counts only 1s.',
      ]],
      ['After Liar!', [
        'All dice are shown.',
        'If there are at least as many as bid, the caller loses one die. Otherwise the bidder loses one.',
        'The loser starts the next roll with Roll again. If they have no dice left, the next player starts.',
      ]],
      ['End of the game', [
        'With no dice left you are out.',
        'The last player with dice wins 1 point. The leader can start a New game.',
      ]],
    ],
    doubts: [
      ['I see only two 3s on the table. Why does the game count five?', 'Because the 1s count too: two 3s and three 1s make five 3s. The 1s are red, and the dice that count turn yellow or get a yellow edge. The leader can turn this off in the options.'],
      ['The bid is four 5s and there are exactly four. Who loses?', 'The player who called Liar!. "At least as many" means the bid is true.'],
      ['After "four 5s", can I bid "five 2s"?', 'Yes, more dice can be of any face.'],
      ['After "four 5s", can I bid "four 6s" or "four 3s"?', 'Four 6s yes, because the face is higher. Four 3s no.'],
      ['Are there special rules for bidding on ones, like halving the number?', 'No. One is simply the lowest face, so after another face you need more dice to bid ones.'],
      ['Can I call Liar! when it is not my turn?', 'No, only the player whose turn it is, against the bid just before.'],
      ['Nobody can raise any more. What now?', 'A bid cannot exceed the number of dice on the table. The next player must call Liar!.'],
      ['Someone leaves in the middle of a roll. Do their dice still count?', 'Yes, until that roll ends. From the next roll they are gone.'],
      ['Someone joins in the middle of a game. Can they play?', 'From the next game.'],
      ['Someone is away but has not left. What do we do?', 'The leader can tap Play for them, and the phone bids or calls.'],
      ['Can a bid or a Liar! be undone?', 'Yes, the leader or whoever made the move can tap Undo, and the dice stay the same. After the dice have been shown, do it only if everyone agrees.'],
    ],
  },
  it: {
    goal: 'Punta su tutti i dadi nascosti, bluffa e resta l\'ultimo ad avere dadi.',
    parts: [
      ['Preparazione', [
        'Almeno 2 giocatori. Tutti hanno lo stesso numero di dadi: 3, 4 o 5.',
        'Vedi solo i tuoi dadi. Nella prima partita chi inizia è scelto a caso.',
      ]],
      ['Un turno', [
        'Dichiara quanti dadi di una faccia ci sono su tutto il tavolo, per esempio "quattro 5".',
        'La puntata dopo deve essere più alta: più dadi di una faccia qualsiasi, oppure lo stesso numero di una faccia più alta.',
        'Invece di puntare puoi toccare Bugiardo! contro l\'ultima puntata.',
        'Gli 1 valgono come qualsiasi numero, se il leader non ha scelto Gli 1 valgono solo 1 nelle opzioni. Una puntata sugli 1 conta solo gli 1.',
      ]],
      ['Dopo Bugiardo!', [
        'Si scoprono tutti i dadi.',
        'Se ce ne sono almeno quanti dichiarati, chi ha dubitato perde un dado. Altrimenti lo perde chi ha puntato.',
        'Chi perde apre il giro dopo con Tira di nuovo. Se non ha più dadi, inizia il giocatore successivo.',
      ]],
      ['Fine della partita', [
        'Senza più dadi sei fuori.',
        'L\'ultimo che ha dadi vince 1 punto. Il leader può iniziare una Nuova partita.',
      ]],
    ],
    doubts: [
      ['Sul tavolo vedo solo due 3. Perché il gioco ne conta cinque?', 'Perché contano anche gli 1: due 3 e tre 1 fanno cinque 3. Gli 1 sono rossi, e i dadi che contano diventano gialli o hanno il bordo giallo. Il leader può toglierlo nelle opzioni.'],
      ['La puntata è quattro 5 e ce ne sono esattamente quattro. Chi perde?', 'Chi ha detto Bugiardo!. "Almeno quanti dichiarati" vuol dire che la puntata è vera.'],
      ['Dopo "quattro 5" posso puntare "cinque 2"?', 'Sì, con più dadi la faccia è libera.'],
      ['Dopo "quattro 5" posso puntare "quattro 6" o "quattro 3"?', 'Quattro 6 sì, perché la faccia è più alta. Quattro 3 no.'],
      ['Ci sono regole speciali per puntare sugli uno, come dimezzare il numero?', 'No. L\'uno è semplicemente la faccia più bassa: dopo un\'altra faccia servono più dadi per puntare sugli uno.'],
      ['Posso dire Bugiardo! quando non è il mio turno?', 'No, solo chi è di turno, contro la puntata appena fatta.'],
      ['Nessuno può più rilanciare. E adesso?', 'Una puntata non può superare i dadi sul tavolo. Il giocatore successivo deve dire Bugiardo!.'],
      ['Qualcuno esce a metà giro. I suoi dadi contano ancora?', 'Sì, fino alla fine di quel giro. Dal giro dopo non ci sono più.'],
      ['Qualcuno entra a partita iniziata. Può giocare?', 'Dalla prossima partita.'],
      ['Qualcuno è assente ma non è uscito. Cosa facciamo?', 'Il leader può toccare Gioca per quel giocatore, e il telefono punta o dubita.'],
      ['Si può annullare una puntata o un Bugiardo!?', 'Sì, il leader o chi ha fatto la mossa può toccare Annulla, e i dadi restano gli stessi. Se i dadi si sono già visti, fatelo solo se siete tutti d\'accordo.'],
    ],
  },
};
