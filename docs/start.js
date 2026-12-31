// The start screen: a tile for each game of shared/games.js, from its about.js.
import { GAMES } from './shared/games.js';
import { count } from './shared/players.js';
import { langButton } from './shared/lang.js';
const GROUPS = [['cards', 'Cards and chips'], ['italian', 'Italian cards and rummy'], ['table', 'Table games'], ['party', 'Party games']];
const inside = (id, g) => `${g.icon.startsWith('<') ? g.icon : `<i aria-hidden="true">${g.icon}</i>`}<b>${g.tile || g.name}</b>${g.text}${count(id)}`;
// The counter is this same page, so its tile is a button.
const tile = ([id, g]) => (id === 'flip7' ? `<button class="mode" data-do="home">${inside(id, g)}</button>` : `<a class="mode ${id}" style="background:${g.color}" href="${id}/">${inside(id, g)}</a>`);
export const startScreen = () => `<div class="page"><div class="choose"><h1>Choose a game</h1>${GROUPS.map(([k, title]) => `<h2>${title}</h2><div class="games">${Object.entries(GAMES).filter(([, g]) => g.group === k).map(tile).join('')}</div>`).join('')}
    <a class="btn alt" href="tally/index.html">Running tally</a>${langButton('alt')}</div></div>`;
