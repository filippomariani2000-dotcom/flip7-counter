// Each game stands alone: its own folder with everything in it, and nothing taken from another game.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'; import path from 'node:path';
Object.assign(globalThis, { document: { addEventListener() {}, documentElement: {}, title: '' } });
const root = new URL('../docs/', import.meta.url).pathname, read = f => readFileSync(root + f, 'utf8');
const { GAMES, IDS } = await import('../docs/shared/games.js');
const files = readdirSync(root, { recursive: true }).filter(f => /\.(js|css|html)$/.test(f) && !/three-r180|qrcode/.test(f));
/** The files that f asks for, as paths in docs/. */
function asks(f) {
  const t = read(f), rx = f.endsWith('.js') ? /(?:from |import |import\()'(\.[^']+)'/g : f.endsWith('.css') ? /url\(([\w./-]+)\)/g : /(?:href|src)="([\w./-]+\.\w+)"/g;
  return [...t.matchAll(rx)].map(m => path.posix.join(path.posix.dirname(f), m[1]));
}
test('the list and the folders agree', () => {
  assert.equal(new Set(IDS).size, IDS.length); assert.deepEqual(Object.keys(GAMES), IDS, 'every about.js loads');
  assert.deepEqual(readdirSync(root).filter(d => existsSync(`${root}${d}/about.js`)).sort(), [...IDS].sort());
  for (const k of ['name', 'color']) { const all = IDS.map(id => GAMES[id][k]).filter((v, i) => !(k === 'color' && ['flip7', 'flip'].includes(IDS[i]))); assert.equal(new Set(all).size, all.length, `two games with the same ${k}`); }
});
for (const id of IDS) test(id, async () => {
  const g = GAMES[id]; assert.ok(Number.isInteger(g.version) && g.version > 0); assert.ok(['cards', 'italian', 'table', 'party'].includes(g.group)); assert.match(g.color, /^#[0-9a-f]{6}$/);
  for (const v of [g.name, g.text, g.icon, g.it.name, g.it.text]) assert.ok(v && typeof v === 'string');
  const it = `\n${(await import(`../docs/${id}/it.js`)).default}\n${read('shared/lang.js')}`;
  for (const m of [g, ...Object.values(g.modes || {})]) { assert.ok(m.players[0] <= m.players[1] && m.more.length); for (const l of m.more) assert.ok(it.includes(`\n${l}|`), `no Italian for "${l}"`); }
  assert.ok(existsSync(`${root}${id}/rules.js`));
  const page = id === 'flip7' ? 'index.html' : `${id}/index.html`, html = read(page); assert.match(html, new RegExp(`<html lang="en" data-game="${id}"`));
  if (!['flip7', 'flip'].includes(id)) assert.ok(html.includes(`theme-color" content="${g.color}"`), 'the color of the page is the one in about.js');
});
test('no game asks for a file of another game, and shared code for none', () => {
  for (const f of files) {
    if (f === 'party/race3d.js' || f === 'index.html') continue; // the first only for phones still open on an old version
    const own = f.split('/')[0]; for (const a of asks(f)) { const other = a.split('/')[0]; assert.ok(other === own || !IDS.includes(other) , `${f} asks for ${a}`); }
  }
});
test('every file that is asked for exists', () => { for (const f of files) for (const a of asks(f)) assert.ok(existsSync(root + a) && statSync(root + a).isFile(), `${f} asks for ${a}`); });
test('the counter has all its files offline', () => {
  const list = new Function(`${/const FILES = [^;]*;/.exec(read('sw.js'))[0]} return FILES;`)(), seen = new Set();
  const walk = f => { if (seen.has(f)) return; seen.add(f); if (/\.(js|css|html)$/.test(f) && !/qrcode/.test(f)) asks(f).forEach(walk); };
  walk('index.html'); seen.delete('index.html'); for (const f of seen) assert.ok(list.includes(f) || /icon-180/.test(f), `sw.js misses ${f}`); for (const f of list.slice(1)) assert.ok(existsSync(root + f), f);
});
