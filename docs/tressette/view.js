// The screens of tressette; what it shares with maraffone is in docs/table/tricksview.js.
import { view } from '../table/tricksview.js';
export default view({
  game: 'tressette', title: 'Tressette', emblem: '3️⃣', about: 'Follow suit, and the three is the highest card.',
  how: ['With 4 or more even players two teams sit alternately. Everyone gets their cards; with 2 players ten each, then both draw after every trick.',
    'Whoever leads plays any card. The others must play the same suit if they can. The highest card of that suit takes the trick and leads next.',
    'From high to low: 3, 2, ace, R, C, F, 7, 6, 5, 4.',
    'Points: an ace is 1, each 2, 3 and figure is ⅓, the last trick is 1. Thirds left over do not count.',
    'Declarations count by themselves: 3, 2 and ace of one suit (napoletana) 3 points; three or four aces, 2s or 3s a point for each card.',
    'In teams, whoever leads may tell the partner: Busso (play your best card of this suit and lead it back), Striscio (I still have low cards of it), Volo (I have no more).',
    'Scores add up. The first to reach the goal, and lead alone at the end of a hand, wins.'],
});
