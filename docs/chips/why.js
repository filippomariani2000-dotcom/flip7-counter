// Why the chips of a finished round of 7 e 1/2 moved, worked out from its page in the record. No screen here.
import * as S from './sette.js';

const cardsOf = (r, id) => r?.cards?.[id] || [];
const valueOf = (r, id) => S.value(cardsOf(r, id), r.wild);
/** What the wild king of coins counts as in these cards, or 0 when it is not playing as wild. */
export function wildAs(cards, wild) {
  if (!wild || cards.length < 2 || !cards.includes(S.WILD)) return 0;
  const i = cards.indexOf(S.WILD);
  return S.value(cards, wild) - cards.reduce((n, c, k) => n + (k === i ? 0 : S.points(c)), 0);
}
const nobodyStood = r => !Object.keys(r.cards || {}).some(id => id !== r.bank && ['stay', 'mezzo'].includes(r.done?.[id]));
/** One short sentence for this player, or '' when the page can't tell. */
export function reason(r, id) {
  if (!cardsOf(r, id).length || !cardsOf(r, r.bank).length) return '';
  const how = r.done?.[id], bankBust = r.done?.[r.bank] === 'bust', b = valueOf(r, r.bank), v = valueOf(r, id);
  if (id === r.bank) {
    if (bankBust) return 'The bank went over 7½: pays everyone still in';
    if (nobodyStood(r)) return 'Nobody stayed in: the bank did not need to draw';
    return b === 7.5 ? 'The bank made 7½: players pay only their normal bet' : `The bank stopped at ${S.say(b)}`;
  }
  if (how === 'out') return 'Out of the round: no chips move';
  if (how === 'bust') return 'Over 7½: loses the bet at once';
  if (how === 'mezzo' && (bankBust || v > b)) return '7½ is paid double';
  if (bankBust) return 'The bank went over 7½: wins the bet';
  if (v === b) return `${S.say(v)} against the bank's ${S.say(b)}: a tie goes to the bank`;
  return v > b ? `${S.say(v)} beats the bank's ${S.say(b)}: wins the bet` : `${S.say(v)} against the bank's ${S.say(b)}: loses the bet`;
}
export function wildNote(r, id) {
  const n = wildAs(cardsOf(r, id), r?.wild);
  return n ? `The wild king of [coins] counts as ${S.say(n)}` : '';
}
/** The line of the record list: whose cards to show, and why. The biggest winner, unless the bank did something bigger. */
export function summary(r) {
  const won = r?.won || {}, id = Object.keys(won).filter(i => won[i] > 0).sort((a, b) => won[b] - won[a])[0];
  if (!id) return { id: r?.bank, text: reason(r || {}, r?.bank) };
  if (id !== r.bank || !reason(r, id)) return { id, text: reason(r, id) };
  const b = valueOf(r, id);
  if (nobodyStood(r)) return { id, text: reason(r, id) };
  return { id, text: b === 7.5 ? reason(r, id) : `The bank wins with ${S.say(b)}` };
}
