export default {
  en: {
    goal: 'Find and sink the other fleets. The last fleet afloat wins the round and gets 1 point.',
    parts: [
      ['Setup', [
        'At least 2 players. Each one has their own sea and fleet.',
        'Sea: Classic 10x10 or Quick 8x8.',
        'The ships are: carrier (5 cells), battleship (4), cruiser (3), submarine (3) and destroyer (2). The 8x8 sea has no carrier.',
        'Your ships start at random places. Drag to move, tap to turn, or tap Shuffle. Then tap Ready.',
        'Ships never overlap or go diagonal. With May not touch they cannot touch, not even at a corner.',
      ]],
      ['A turn', [
        'Choose whose sea (with 3 or more players), tap a cell, then tap Fire.',
        'Everyone sees the answer: Hit, Miss or Sunk with the ship. A sunk ship is shown.',
        'With The turn passes you fire one shot. With Shoot again you fire again after every hit.',
        'You cannot fire at a cell that anyone has already tried.',
      ]],
      ['End of the round', [
        'A player with no ships left is out and watches.',
        'The last fleet afloat wins 1 point.',
        'The leader taps Next round. The points add up until the leader ends the game.',
      ]],
    ],
    doubts: [
      ['Can two ships touch?', 'Yes with May touch, the normal setting. No with May not touch, not even at a corner.'],
      ['I hit a ship with Shoot again. Must I fire at the same sea?', 'No, you can choose any sea that is still afloat.'],
      ['Can I change my ships after tapping Ready?', 'Yes with Change my ships, until the battle starts. Never after that.'],
      ['Someone is not ready. Do we have to wait?', 'The leader can tap Start without the others. Late players get a random fleet.'],
      ['I sank the last ship of the player who started. Do they get one last shot?', 'No. The round ends at once when only one fleet is left.'],
      ['Someone leaves during the battle. What happens?', 'Their fleet is out for that round. If only one fleet is left, it wins.'],
      ['Someone joins during a round. Can they play?', 'From the next round.'],
      ['Someone is away but has not left. What do we do?', 'The leader can tap Play for them, and the phone fires a shot.'],
      ['Can a shot be undone?', 'Yes, the leader or whoever fired can tap Undo. Since the result has been seen, use it only if everyone agrees.'],
      ['Can we change the options during a round?', 'The leader can, but they count from the next round.'],
    ],
  },
  it: {
    goal: 'Trova e affonda le flotte degli altri. L\'ultima flotta a galla vince il round e prende 1 punto.',
    parts: [
      ['Preparazione', [
        'Almeno 2 giocatori. Ognuno ha il suo mare e la sua flotta.',
        'Mare: Classico 10x10 o Veloce 8x8.',
        'Le navi sono: portaerei (5 caselle), corazzata (4), incrociatore (3), sottomarino (3) e cacciatorpediniere (2). Il mare 8x8 non ha la portaerei.',
        'Le navi partono in posti a caso. Trascina per spostare, tocca per girare, oppure tocca Mescola. Poi tocca Pronto.',
        'Le navi non si sovrappongono e non stanno in diagonale. Con Non possono toccarsi non si toccano neanche per un angolo.',
      ]],
      ['Un turno', [
        'Scegli il mare (con 3 o più giocatori), tocca una casella, poi spara.',
        'Tutti vedono la risposta: Colpito, Acqua o Affondato con il nome della nave. Una nave affondata si vede.',
        'Con Passa il turno spari un colpo solo. Con Si spara ancora spari di nuovo dopo ogni colpo a segno.',
        'Non puoi sparare in una casella già provata da qualcuno.',
      ]],
      ['Fine del round', [
        'Chi resta senza navi è fuori e guarda.',
        'L\'ultima flotta a galla vince 1 punto.',
        'Il leader tocca Prossimo round. I punti si sommano finché il leader non finisce la partita.',
      ]],
    ],
    doubts: [
      ['Due navi possono toccarsi?', 'Sì con Possono toccarsi, l\'impostazione normale. No con Non possono toccarsi, neanche per un angolo.'],
      ['Colpisco una nave con Si spara ancora. Devo sparare nello stesso mare?', 'No, puoi scegliere qualsiasi mare ancora in gioco.'],
      ['Posso cambiare le navi dopo aver toccato Pronto?', 'Sì con Cambia le mie navi, finché la battaglia non inizia. Dopo mai.'],
      ['Qualcuno non è pronto. Dobbiamo aspettare?', 'Il leader può toccare Inizia senza gli altri. Chi è in ritardo riceve una flotta a caso.'],
      ['Ho affondato l\'ultima nave di chi aveva iniziato. Ha diritto a un ultimo colpo?', 'No. Il round finisce subito quando resta una sola flotta.'],
      ['Qualcuno esce durante la battaglia. Cosa succede?', 'La sua flotta è fuori per quel round. Se ne resta una sola, vince.'],
      ['Qualcuno entra durante un round. Può giocare?', 'Dal round successivo.'],
      ['Qualcuno è assente ma non è uscito. Cosa facciamo?', 'Il leader può toccare Gioca per quel giocatore, e il telefono spara un colpo.'],
      ['Si può annullare un colpo?', 'Sì, il leader o chi ha sparato può toccare Annulla. Il risultato però si è già visto: usalo solo se siete tutti d\'accordo.'],
      ['Si possono cambiare le opzioni durante un round?', 'Il leader può, ma valgono dal round successivo.'],
    ],
  },
};
