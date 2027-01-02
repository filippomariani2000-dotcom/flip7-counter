export default {
  en: {
    goal: 'Win chips from the pot by taking tricks. Knock only if you can take at least one, or you are bestia and pay.',
    parts: [
      ['Setup', [
        '3 or more players. Everyone gets 3 cards and one more is turned up: its suit is briscola (trump). The suits are [cups] cups, [coins] coins, [swords] swords and [clubs] clubs. The figures are F (Jack), C (Knight) and R (King).',
        'The dealer puts the stake in the pot (or everyone does, see Options). The pot is counted in play chips: your score is what you have won or lost.',
        'The player after the dealer speaks first. The deal moves on by one player every hand.',
      ]],
      ['Knock or pass', [
        'In turn, each player knocks or passes. Who passes is out of the hand and pays nothing more.',
        'Who knocks may first change cards: they throw up to 3 away and get as many new ones. Then they must play.',
        'If only one player knocks, that player takes the whole pot without playing. If nobody knocks, the pot stays for the next hand.',
      ]],
      ['The three tricks', [
        'The first of those who knocked leads. Whoever takes a trick leads the next one.',
        'You must follow the suit led. If you have none, you must play a briscola. If you have neither, play any card.',
        'You must beat the card that is winning the trick, if you can do it with a card you are allowed to play.',
        'Who leads and holds the ace of briscola must play it. After the first trick, who leads and has a briscola must play one.',
        'The highest briscola wins the trick. Without briscola, the highest card of the suit led. From high to low: ace, three, King, Knight, Jack, 7, 6, 5, 4, 2. Of two identical cards, the first one played wins.',
      ]],
      ['Pot and bestia', [
        'Each trick wins one third of the pot.',
        'Who knocked and takes no trick is bestia: they pay as much as the whole pot, and those chips make the pot of the next hand. With two bestie the next pot is twice as big, plus the new stake.',
        'The leader ends the game from the menu. Chips still in the pot then belong to nobody.',
      ]],
      ['Options', [
        'Stake (chips): 3, 6, 9, 15 or 30.',
        'Who pays the stake: The dealer or Everyone.',
        'Changing cards: Up to 3, Only 1 or Not allowed.',
        'Beat the card if you can: Compulsory or Free. Leading the briscola: Compulsory or Free.',
        'After a hand with no bestia: Knock or pass, or Everybody must play (nobody can pass in that hand).',
        'Most a bestia pays: The whole pot, or a limit of 30, 60 or 150 chips.',
      ]],
    ],
    doubts: [
      ['I knocked and then changed cards: can I still pass?', 'No. Changing cards means you are in.'],
      ['Must I beat the card of another suit with a briscola?', 'Only if you cannot follow the suit led. If you can follow, you follow.'],
      ['A briscola is already on the table and I cannot follow. Must I play a higher one?', 'Yes, if you have one. If all yours are lower you still play a briscola.'],
      ['I have the ace of briscola but it is not my turn to lead. Must I play it?', 'No. It is compulsory only when you lead.'],
      ['Why is a card greyed out?', 'The rules do not allow it now. The line under your cards says why.'],
      ['What if the pack runs out while changing cards?', 'The discarded cards are shuffled and used again.'],
      ['Do card points count?', 'No. Only tricks count: the strength of a card decides who takes the trick.'],
      ['Can my chips go below zero?', 'Yes. The score is what you have won or lost, so it can be negative.'],
    ],
  },
  it: {
    goal: 'Vinci gettoni dal piatto facendo prese. Bussa solo se puoi farne almeno una, altrimenti vai in bestia e paghi.',
    parts: [
      ['Preparazione', [
        '3 o più giocatori. Ognuno riceve 3 carte e una si gira: il suo seme è la briscola. I semi sono [cups] coppe, [coins] denari, [swords] spade e [clubs] bastoni. Le figure sono F (fante), C (cavallo) e R (re).',
        'Il mazziere mette la posta nel piatto (o tutti, vedi Opzioni). Il piatto è in gettoni finti: il tuo punteggio è quanto hai vinto o perso.',
        'Parla per primo il giocatore dopo il mazziere. Il mazzo passa al successivo a ogni mano.',
      ]],
      ['Bussare o passare', [
        'A turno ognuno bussa o passa. Chi passa è fuori dalla mano e non paga altro.',
        'Chi bussa può prima cambiare le carte: ne scarta fino a 3 e ne riceve altrettante. Poi deve giocare.',
        'Se bussa uno solo, prende tutto il piatto senza giocare. Se non bussa nessuno, il piatto resta per la mano dopo.',
      ]],
      ['Le tre prese', [
        'Esce per primo il primo di chi ha bussato. Chi prende, esce alla presa dopo.',
        'Devi rispondere al seme di uscita. Se non ce l’hai, devi giocare una briscola. Se non hai né l’uno né l’altra, giochi quello che vuoi.',
        'Devi superare la carta che sta vincendo la presa, se puoi farlo con una carta che ti è permessa.',
        'Chi è di uscita e ha l’asso di briscola deve giocarlo. Dopo la prima presa, chi è di uscita e ha una briscola deve giocarne una.',
        'Prende la briscola più alta. Senza briscole, la carta più alta del seme di uscita. Dalla più alta: asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2. Tra due carte uguali vince la prima giocata.',
      ]],
      ['Piatto e bestia', [
        'Ogni presa vince un terzo del piatto.',
        'Chi ha bussato e non fa nessuna presa va in bestia: paga quanto tutto il piatto, e quei gettoni formano il piatto della mano dopo. Con due bestie il piatto successivo è il doppio, più la nuova posta.',
        'Il leader chiude la partita dal menu. I gettoni rimasti nel piatto non vanno a nessuno.',
      ]],
      ['Opzioni', [
        'Posta (gettoni): 3, 6, 9, 15 o 30.',
        'Chi paga la posta: Il mazziere o Tutti.',
        'Cambio carte: Fino a 3, Solo 1 o Vietato.',
        'Superare se si può: Obbligatorio o Libero. Uscire di briscola: Obbligatorio o Libero.',
        'Dopo una mano senza bestie: Bussare o passare, oppure Giocano tutti (in quella mano non si può passare).',
        'Massimo che paga una bestia: Tutto il piatto, o un tetto di 30, 60 o 150 gettoni.',
      ]],
    ],
    doubts: [
      ['Ho bussato e cambiato le carte: posso ancora passare?', 'No. Chi cambia le carte è dentro.'],
      ['Devo prendere con la briscola una carta di un altro seme?', 'Solo se non puoi rispondere al seme di uscita. Se puoi rispondere, rispondi.'],
      ['C’è già una briscola sul tavolo e non posso rispondere. Devo metterne una più alta?', 'Sì, se ce l’hai. Se le tue sono tutte più basse giochi comunque una briscola.'],
      ['Ho l’asso di briscola ma non sono di uscita. Devo giocarlo?', 'No. È obbligatorio solo quando esci.'],
      ['Perché una carta è grigia?', 'Le regole non la permettono adesso. La riga sotto le carte dice perché.'],
      ['E se il mazzo finisce mentre si cambiano le carte?', 'Gli scarti si rimescolano e si riusano.'],
      ['I punti delle carte contano?', 'No. Contano solo le prese: la forza della carta decide chi prende.'],
      ['I miei gettoni possono andare sotto zero?', 'Sì. Il punteggio è quanto hai vinto o perso, quindi può essere negativo.'],
    ],
  },
};
