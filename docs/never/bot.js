// A bot has done nothing in its life: it answers by chance, so that the game can be tried alone.
import * as C from '../party/core.js';
import { vote } from './game.js';
export const NOTE = 'Bots make their answers up by chance. Good for trying the game, not for a real round.';
export const bot = (s, id) => (s.table?.st?.ph !== 'vote' || vote(s, id) ? null : C.putBot(s, id, { c: Math.floor(Math.random() * 2), dry: 0 }));
