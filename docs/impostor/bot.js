// Bots in impostor only vote, by chance: clues are spoken. They never look at the word or at who the impostor is.
import * as C from '../party/core.js';
import { plays, crew, vote } from './game.js';
export const NOTE = "Bots can't give clues: they only vote. Good for trying the game, not for a real round.";
export function bot(s, id) {
  if (s.table?.st?.ph !== 'vote' || !plays(s, id) || vote(s, id)) return null;
  const others = crew(s).filter(o => o !== id);
  return others.length ? C.putBot(s, id, C.oneOf(others)) : null;
}
