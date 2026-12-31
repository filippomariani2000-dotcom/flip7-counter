// Updates of a table that is open: each phone tells the others its version, and older ones are offered the newer page.
// The version of a game is the number in its about.js plus the one of the shared code, so a release of one game asks nothing of the others.
import { GAMES } from './games.js';
import { SHARED } from './version.js';
const GAME = document.documentElement.dataset.game, here = location.pathname, COPY = `(/[0-9a-f]{40}/docs)?/${GAME}/(index\\.html)?$`;
const PAGE = new RegExp('^' + COPY), base = here.replace(new RegExp(COPY), '');
export const VERSION = GAMES[GAME].version + SHARED, URL_ = location.origin + here;
/** Only ever another copy of this same game, never an address from anywhere else. */
export function isCopy(url) {
  try { const u = new URL(url); return u.origin === location.origin && u.pathname.startsWith(base) && PAGE.test(u.pathname.slice(base.length)) && !u.search && !u.hash; } catch { return false; }
}
let offered = VERSION;
/** True once for each newer version heard from another phone. */
export function isNewer(o) { if (!(o?.v > offered) || !isCopy(o.url)) return false; offered = o.v; return true; }
/** Fetch every file this page has loaded again, so that a reload cannot pick up an old copy kept by the browser. `more` are those it loads later. */
export async function reloadFresh(more = []) {
  const files = new Set([here, ...more].map(f => new URL(f, location.href).href));
  for (const { name } of performance.getEntriesByType('resource')) if (name.startsWith(location.origin + '/') && !name.endsWith('.woff2')) files.add(name);
  await Promise.all([...files].map(f => fetch(f, { cache: 'reload' }).catch(() => {}))); location.reload();
}
/** Go on at the newer address, with the same table. */
export const update = (url, code, more) => { if (isCopy(url)) url === URL_ ? reloadFresh(more) : location.assign(`${url}#${code}`); };
