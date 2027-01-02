// Before publishing: raises the version of whatever changed since the published site, and nothing else.
// node tools/release.mjs [what to compare with, origin/main if left out]. Running it twice changes nothing; run it again after a merge.
import { execFileSync } from 'node:child_process'; import { readFileSync, writeFileSync } from 'node:fs';
process.chdir(new URL('..', import.meta.url).pathname);
const from = process.argv[2] || 'origin/main', git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const old = f => { try { return execFileSync('git', ['show', `${from}:${f}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const { IDS } = await import('../docs/shared/games.js');
const changed = [...new Set([...git('diff', '--name-only', from, '--', 'docs').split('\n'), ...git('ls-files', '-o', '--exclude-standard', 'docs').split('\n')])].filter(Boolean).map(f => f.slice(5));
/** Sets the number that `find` captures in file f to one more than the published one, if it is not above it yet. */
function raise(f, find, what) {
  const was = find.exec(old(f)), text = readFileSync(f, 'utf8'), now = find.exec(text); if (!was || +now[1] > +was[1]) return console.log(`${what}: ${now[1]}`);
  writeFileSync(f, text.replace(now[0], now[0].replace(now[1], +was[1] + 1))); console.log(`${what}: ${was[1]} -> ${+was[1] + 1}`);
}
for (const id of IDS) if (changed.some(f => f.startsWith(id + '/'))) raise(`docs/${id}/about.js`, /version: (\d+)/, id);
if (changed.some(f => /^(shared|party|table|room3d|tally|fonts)\//.test(f) && f !== 'shared/games.js')) raise('docs/shared/version.js', /SHARED = (\d+)/, 'shared code, so every game');
// The counter and the start screen are kept on the phone: a new number in sw.js fetches them again.
const sw = readFileSync('docs/sw.js', 'utf8'), list = new Function(`${/const FILES = [^;]*;/.exec(sw)[0]} return FILES;`)();
const gone = (/IDS = \[([^\]]*)\]/.exec(old('docs/shared/games.js'))?.[1].match(/\w+/g) || []).some(id => !IDS.includes(id)); // a game taken off the start screen
if (gone || changed.some(f => f === 'index.html' || f === 'sw.js' || (list.includes(f) && f !== 'shared/games.js' && !f.endsWith('/about.js')))) raise('docs/sw.js', /counter-v(\d+)/, 'counter and start screen');
