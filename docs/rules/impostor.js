export default {
  en: {
    goal: `Everyone knows a secret word except the impostor. Find the impostor, or if you are the impostor, do not get caught.`,
    parts: [
      [`Setup`, [
        `You need at least 3 players. The leader deals the words.`,
        `Tap your card to see the secret word, or to learn that you are the impostor.`,
        `The impostor sees the category or nothing, as chosen in the options.`,
        `With more players there can be 2 or 3 impostors. They do not know each other.`,
      ]],
      [`Clues`, [
        `The phones say who starts. In turn, each player says one word about the secret word, out loud.`,
        `Do not say the secret word, a part of it or its translation.`,
        `The leader can tap "More clues" for another round, or "Change the word" to deal again.`,
      ]],
      [`Vote`, [
        `The leader taps "Vote". Everyone votes for one other player.`,
        `You can change your vote until the leader closes it.`,
        `If one impostor gets more votes than anyone else, that impostor is caught.`,
        `A tie, or an innocent player with the most votes, means the impostors win.`,
      ]],
      [`Last chance and points`, [
        `The caught impostor guesses the word out loud. The leader taps "Yes" or "No".`,
        `Impostor not caught: each impostor gets 3 points.`,
        `Caught but guesses the word: each impostor gets 2 points.`,
        `Caught and wrong: every player who is not an impostor gets 1 point, plus 1 if they voted for an impostor.`,
      ]],
    ],
    doubts: [
      [`The vote is tied. What happens?`, `The impostors win, even if an impostor is among the tied players. There is no second vote.`],
      [`Can I vote for myself?`, `No.`],
      [`With several impostors, do we have to catch them all?`, `No. Catching one is enough, and if that one misses the word, all impostors lose.`],
      [`With several impostors, can I vote for more than one?`, `No. Everyone has one vote.`],
      [`What clue is allowed?`, `Usually one single word, not the secret word or part of it, and not a word already used. The table settles doubtful cases.`],
      [`How close must the impostor's guess be?`, `Usually it must be that word, with small differences like a plural allowed. The table decides and the leader taps the answer.`],
      [`Do the impostors vote too?`, `Yes, everyone in the round can vote.`],
      [`Does everyone have to vote?`, `No. The leader can close the vote once there is at least one vote.`],
      [`An impostor leaves before the vote is closed.`, `If another impostor is still there, play goes on. If none is left, the round ends with no points.`],
      [`Someone joins or leaves during a round.`, `Newcomers play from the next round. A player who left cannot vote, and votes for them are not counted.`],
      [`We closed the vote by mistake.`, `The leader can use "Undo" to go back to the vote.`],
    ],
  },
  it: {
    goal: `Tutti sanno una parola segreta tranne l'impostore. Scopri l'impostore, o se l'impostore sei tu, non farti scoprire.`,
    parts: [
      [`Preparazione`, [
        `Servono almeno 3 giocatori. Il leader distribuisce le parole.`,
        `Tocca la tua carta per vedere la parola segreta, o per scoprire che l'impostore sei tu.`,
        `L'impostore vede la categoria o niente, secondo le opzioni.`,
        `Con più giocatori ci possono essere 2 o 3 impostori. Non si conoscono tra loro.`,
      ]],
      [`Gli indizi`, [
        `I telefoni dicono chi inizia. A turno, ognuno dice ad alta voce una parola che c'entra con quella segreta.`,
        `Non dire la parola segreta, una sua parte o la sua traduzione.`,
        `Il leader può toccare "Altri indizi" per un altro giro, o "Cambia parola" per ridistribuire.`,
      ]],
      [`La votazione`, [
        `Il leader tocca "Si vota". Ognuno vota un'altra persona.`,
        `Puoi cambiare voto finché il leader non chiude la votazione.`,
        `Se un impostore prende più voti di tutti, è scoperto.`,
        `Con un pareggio, o con un innocente in testa, vincono gli impostori.`,
      ]],
      [`Ultima possibilità e punti`, [
        `L'impostore scoperto prova a dire la parola ad alta voce. Il leader tocca "Sì" o "No".`,
        `Impostore non scoperto: ogni impostore prende 3 punti.`,
        `Scoperto ma indovina la parola: ogni impostore prende 2 punti.`,
        `Scoperto e sbaglia: chi non è impostore prende 1 punto, più 1 se ha votato un impostore.`,
      ]],
    ],
    doubts: [
      [`La votazione finisce in pareggio. Cosa succede?`, `Vincono gli impostori, anche se tra i pari merito c'è un impostore. Non si rivota.`],
      [`Posso votare me stesso?`, `No.`],
      [`Con più impostori, bisogna scoprirli tutti?`, `No. Ne basta uno, e se sbaglia la parola perdono tutti gli impostori.`],
      [`Con più impostori, posso votarne più di uno?`, `No. Ognuno ha un voto.`],
      [`Che indizio si può dare?`, `Di solito una sola parola, che non sia quella segreta o una sua parte, e non già detta. Nei casi dubbi decide il tavolo.`],
      [`Quanto deve essere precisa la risposta dell'impostore?`, `Di solito deve essere quella parola, con piccole differenze come il plurale. Decide il tavolo e il leader tocca la risposta.`],
      [`Votano anche gli impostori?`, `Sì, vota chiunque sia nel giro.`],
      [`Devono votare tutti?`, `No. Il leader può chiudere la votazione quando c'è almeno un voto.`],
      [`Un impostore esce prima che la votazione sia chiusa.`, `Se resta un altro impostore, si continua. Se non ne resta nessuno, il giro finisce senza punti.`],
      [`Qualcuno entra o esce durante un giro.`, `Chi entra gioca dal prossimo giro. Chi è uscito non può votare, e i voti dati a quella persona non contano.`],
      [`Abbiamo chiuso la votazione per sbaglio.`, `Il leader può tornare alla votazione con "Annulla".`],
    ],
  },
};
