export default {
  en: {
    goal: `Vote for the player who fits the question best. Whoever gets the most votes drinks.`,
    parts: [
      [`Setup`, [
        `You need at least 3 players.`,
        `The leader chooses the questions: for everyone, spicy, or both.`,
        `The leader also chooses one sip or one sip for every vote, and whether the votes are shown or secret.`,
      ]],
      [`A question`, [
        `A question appears on every phone: who is most likely to do it?`,
        `Everyone taps one name. You may choose yourself.`,
        `You can change your vote until the result is shown.`,
        `The leader can tap "Another question" to skip a question.`,
      ]],
      [`The result`, [
        `The leader taps "Show the result". Not everybody needs to have voted.`,
        `The player with the most votes drinks.`,
        `The leader taps "Next question" to go on.`,
      ]],
      [`End of the game`, [
        `There is no fixed end: the leader ends the game from the menu.`,
        `The final score shows who drank the most.`,
      ]],
    ],
    doubts: [
      [`Two or more players tie for the most votes. Who drinks?`, `All of them drink.`],
      [`Can I vote for myself?`, `Yes.`],
      [`With "One sip for every vote", how much do tied players drink?`, `Each one drinks as many sips as the votes they got.`],
      [`Do I have to vote?`, `No. The leader can show the result with only some votes, but needs at least one.`],
      [`Can I change my vote?`, `Yes, as often as you like until the result is shown.`],
      [`Are secret votes really secret?`, `The result shows how many votes each player got, but not who gave them.`],
      [`Someone leaves during a vote.`, `Their vote is not counted, and votes for them are not counted either.`],
      [`Someone joins during a vote.`, `They can vote and be voted for right away.`],
      [`Someone tapped "Show the result" too early.`, `"Undo" goes back to the vote. The votes already cast are still there.`],
    ],
  },
  it: {
    goal: `Vota la persona a cui la domanda calza meglio. Chi prende più voti beve.`,
    parts: [
      [`Preparazione`, [
        `Servono almeno 3 giocatori.`,
        `Il leader sceglie le domande: "Per tutti", "Piccanti" o "Tutte e due".`,
        `Sceglie anche "Un sorso" o "Un sorso per ogni voto", e se i voti sono visibili o segreti.`,
      ]],
      [`Una domanda`, [
        `Su ogni telefono appare una domanda: chi potrebbe farlo più degli altri?`,
        `Ognuno tocca un nome. Puoi scegliere anche te.`,
        `Puoi cambiare voto finché non esce il risultato.`,
        `Il leader può toccare "Un'altra domanda" per saltarne una.`,
      ]],
      [`Il risultato`, [
        `Il leader tocca "Mostra il risultato". Non serve che abbiano votato tutti.`,
        `Chi ha più voti beve.`,
        `Il leader tocca "Prossima domanda" per andare avanti.`,
      ]],
      [`Fine della partita`, [
        `Non c'è una fine fissa: il leader chiude la partita dal menu.`,
        `Il risultato finale mostra chi ha bevuto di più.`,
      ]],
    ],
    doubts: [
      [`Due o più giocatori sono in parità in testa. Chi beve?`, `Bevono tutti.`],
      [`Posso votare me stesso?`, `Sì.`],
      [`Con "Un sorso per ogni voto", quanto beve chi è in parità?`, `Ognuno beve tanti sorsi quanti sono i voti che ha preso.`],
      [`Devo per forza votare?`, `No. Il leader può mostrare il risultato anche con pochi voti, ma ne serve almeno uno.`],
      [`Posso cambiare voto?`, `Sì, quante volte vuoi finché non esce il risultato.`],
      [`I voti segreti sono davvero segreti?`, `Il risultato mostra quanti voti ha preso ogni giocatore, ma non chi li ha dati.`],
      [`Qualcuno esce durante una votazione.`, `Il suo voto non conta, e non contano nemmeno i voti dati a quella persona.`],
      [`Qualcuno entra durante una votazione.`, `Può votare ed essere votato subito.`],
      [`Qualcuno ha toccato "Mostra il risultato" troppo presto.`, `"Annulla" riporta alla votazione. I voti già dati ci sono ancora.`],
    ],
  },
};
