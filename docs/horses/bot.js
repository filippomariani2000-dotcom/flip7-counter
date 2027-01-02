// A bot bets on any horse, 1 to 5 sips: skill means nothing here.
import * as C from '../party/core.js';
import { bet } from './game.js';
export const bot = (s, id) => (s.table?.st?.ph !== 'bet' || bet(s, id) ? null : C.putBot(s, id, { h: Math.floor(Math.random() * 4), n: 1 + Math.floor(Math.random() * 5) }));
