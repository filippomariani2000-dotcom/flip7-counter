// How a bot plays briscola.
import { turn, auto } from './game.js';
export const bot = (s, id, level) => (turn(s) === id ? auto(s) : null);
