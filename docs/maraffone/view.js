// The screens of maraffone; what it shares with tressette is in docs/table/tricksview.js.
import { view } from '../table/tricksview.js';
export default view({
  game: 'maraffone', title: 'Maraffone', emblem: '🍇', about: 'Tressette with a briscola, a classic from Romagna.',
  how: ['With 4 or more even players two teams sit alternately. Everyone gets their cards; with 2 players ten each, then both draw after every trick.',
    'Whoever begins names the briscola and leads. In the first hand it is whoever holds the 4[coins].',
    'The others must play the suit led if they can. The highest briscola takes the trick, or without one the highest card of the suit led.',
    'From high to low: 3, 2, ace, R, C, F, 7, 6, 5, 4.',
    'Points: an ace is 1, each 2, 3 and figure is ⅓, the last trick is 1. Thirds left over do not count.',
    'Maraffa: the ace, 2 and 3 of briscola in one hand are 3 points, counted when you play your first card.',
    'In teams, whoever leads may tell the partner: Busso (play your best card of this suit and lead it back), Striscio (I still have low cards of it), Volo (I have no more).',
    'Scores add up. The first to reach the goal, and lead alone at the end of a hand, wins.'],
});
