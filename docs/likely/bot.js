// A bot votes for anybody at the table, itself too: skill means nothing here.
import * as C from '../party/core.js';
import { vote } from './game.js';
export function bot(s, id) {
  if (s.table?.st?.ph !== 'vote' || vote(s, id)) return null;
  const ps = C.seats(s); return C.putBot(s, id, ps[Math.floor(Math.random() * ps.length)].id);
}
