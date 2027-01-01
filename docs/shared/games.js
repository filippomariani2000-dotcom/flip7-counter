// The list of games, in the order of the start screen. To add one: a folder with its files, and its id here.
// Everything else about a game is in its own folder; about.js there holds its name, color, icon, player counts and version. No DOM.
export const IDS = ['flip7', 'flip', 'chips', 'poker', 'scopa', 'briscola', 'tressette', 'maraffone', 'scala', 'ruba', 'battleship', 'lagoon', 'fever', 'dice', 'memory', 'dama', 'reversi', 'code', 'gin', 'malga', 'sky', 'ripalta',
  'bus', 'horses', 'likely', 'impostor', 'werewolf', 'forehead', 'majority', 'missions', 'drinks'];
// A game whose about.js does not load is left out, and the others go on.
const all = await Promise.all(IDS.map(id => import(`../${id}/about.js`).then(m => [id, m.default], () => null)));
/** { id: what its about.js says } */
export const GAMES = Object.fromEntries(all.filter(Boolean));
