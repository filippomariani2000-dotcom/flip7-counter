// Maraffone (marafone, beccaccino), from Romagna: tressette with a briscola. The rules are shared, in docs/table/tricks.js.
import { deal } from '../table/tricks.js';
export * from '../table/tricks.js';
export const SUGGESTED = [4, 4];
export const OPTS = {
  goal: { label: 'Points to win', def: 41, vals: [[21, '21 points'], [31, '31 points'], [41, '41 points']] },
  maraffa: { label: 'Maraffa, 3 points', def: 0, vals: [[0, 'Whoever holds it'], [1, 'Only leading the ace']] },
  teams: { label: 'Teams', def: 1, vals: [[1, 'Two teams when even'], [0, 'Everyone alone']] },
  claim: { label: 'Calling out', def: 1, vals: [[1, 'Yes, a wrong call loses'], [0, 'No, count at the end']] },
  signals: { label: 'Signals to the partner', def: 1, vals: [[1, 'Busso, striscio, volo'], [0, 'None']] },
};
export const start = s => deal(s, 1);
