// A bot picks either side by chance: skill means nothing here.
import * as C from '../party/core.js';
import { vote } from './game.js';
export const bot = (s, id) => (s.table?.st?.ph !== 'vote' || vote(s, id) != null ? null : C.putBot(s, id, Math.floor(Math.random() * 2)));
