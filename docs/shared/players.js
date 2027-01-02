// How many players each game is best with, and what happens at a bigger table. The numbers and texts are in the about.js
// of each game, and must say what its rules really do. No DOM, no network.
import { GAMES } from './games.js';
const INFO = Object.assign({}, GAMES, ...Object.values(GAMES).map(g => g.modes)), BEST = Object.fromEntries(Object.entries(INFO).map(([id, g]) => [id, g.players]));
export const best = g => `Best with ${BEST[g][0]} to ${BEST[g][1]} players`;
// Only so that a table still fits through the relays. A game whose table stays small may set its own `most` in about.js.
export const MOST = GAMES[globalThis.document?.documentElement?.dataset?.game]?.most || 60;
/** For the menus where a game is chosen. */
export const count = g => `<small class="many">${[...new Set(BEST[g])].join('–')} players</small>`;
export const isOver = (g, n) => n > BEST[g][1];
/** What the info button opens: a title and the text. */
export const more = g => [`More than ${BEST[g][1]} players`, `<p>There is no need to stop at ${BEST[g][1]}. This is how the game handles more:</p><ul class="how">${INFO[g].more.map(l => `<li>${l}</li>`).join('')}</ul>`];
/** The line under a title. The info button appears once the table is bigger than suggested; without a count it is always there. */
export const badge = (g, n = Infinity) => `<p class="best">${best(g)}${(n === Infinity ? BEST[g][1] < (INFO[g].most || 60) : isOver(g, n)) ? ` <button type="button" class="info" data-do="bigtable" data-arg="${g}" aria-label="How more players are handled">i</button>` : ''}</p>`;
