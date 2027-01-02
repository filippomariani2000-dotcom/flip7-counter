// The start screen: a tile for each game of shared/games.js, from its about.js.
import { GAMES } from './shared/games.js';
import { count } from './shared/players.js';
import { lock, side } from './shared/hop.js';
import { lang, langButton } from './shared/lang.js';
import { ELSEWHERE } from './elsewhere/list.js';
const GROUPS = [['cards', 'Cards and chips'], ['italian', 'Italian cards and rummy'], ['table', 'Table games'], ['party', 'Party games']];
const inside = (id, g) => `${g.icon.startsWith('<') ? g.icon : `<i aria-hidden="true">${g.icon}</i>`}<b>${g.tile || g.name}</b><span>${g.text}</span>${count(id)}`;
// The counter is this same page, so its tile is a button.
const tile = ([id, g]) => (id === 'flip7' ? `<button class="mode" data-do="home">${inside(id, g)}</button>` : `<a class="mode ${id}" style="background:${g.color}" href="${id}/">${inside(id, g)}</a>`);
// Games played on another site or app: a page with a QR code, not a game of ours.
const elsewhere = () => `<h2>${lang === 'it' ? 'Si gioca altrove' : 'Play elsewhere'}</h2><div class="games">${Object.entries(ELSEWHERE).map(([id, g]) => `<a class="mode" style="background:${g.color}" href="elsewhere/index.html?g=${id}"><i aria-hidden="true">${g.icon}</i><b translate="no">${g.name}</b><span>${g.bga ? 'Board Game Arena' : lang === 'it' ? 'App ufficiale' : 'Official app'}</span></a>`).join('')}</div>`;
/** A guest in a game sees the way back to the table, and only the games that run beside it. */
const held = l => `<div class="page"><div class="choose held"><h1>You are playing ${l.name}</h1><p>Only the leader changes game or table. To go somewhere else, leave this table first.</p>
    <a class="btn" href="${l.url}">Back to the table</a><button class="btn alt" data-do="quittable">Leave this table</button>
    <h2>Beside the game</h2><div class="games">${Object.entries(GAMES).filter(([id]) => side(id)).map(tile).join('')}</div>${langButton('alt')}</div></div>`;
export const startScreen = (l = lock()) => l ? held(l) : `<div class="page"><div class="choose"><h1>Choose a game</h1>${GROUPS.map(([k, title]) => `<h2>${title}</h2><div class="games">${Object.entries(GAMES).filter(([, g]) => g.group === k).map(tile).join('')}</div>`).join('')}${elsewhere()}
    <a class="btn alt" href="tally/index.html">Running tally</a>${langButton('alt')}</div></div>`;
