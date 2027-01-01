// Tressette: no briscola, good cards are declared. The rules are shared with maraffone, in docs/table/tricks.js.
import { deal } from '../table/tricks.js';
export * from '../table/tricks.js';
export const SUGGESTED = [2, 4];
export const OPTS = {
  goal: { label: 'Points to win', def: 21, vals: [[11, '11 points'], [21, '21 points'], [31, '31 points'], [51, '51 points']] },
  teams: { label: 'Teams', def: 1, vals: [[1, 'Two teams when even'], [0, 'Everyone alone']] },
  claim: { label: 'Calling out', def: 1, vals: [[1, 'Yes, a wrong call loses'], [0, 'No, count at the end']] },
  capot: { label: 'Cappotto and stramazzo', def: 1, vals: [[1, 'Win the game'], [0, 'No bonus']] },
  signals: { label: 'Signals to the partner', def: 1, vals: [[1, 'Busso, striscio, volo'], [0, 'None']] },
};
export const start = s => deal(s, 0);
