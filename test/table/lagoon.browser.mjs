// Lagoon Mystery on three phones: moving, undo, asking, showing, the notebook, boats, a wrong and a right accusation.
// Then two phones with the caretaker, and six phones with long names.
// Needs docs/ on port 8080 and brokers on 9001 and 9002. Phones with lang=check list phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 60)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq'], LONG = ['Massimilianoqq', 'Bartolomeaqqqq', 'Francescangelo', 'Mariagraziaqqq', 'Sebastianoqqqq', 'Wilhelminawwqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
const tap = async (p, act, arg) => { await p.waitForTimeout(370); await p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
/** No sideways overflow, in the page and in an open sheet; no place on the map cut off. */
async function fits(p, n) {
  const bad = await p.evaluate(() => {
    const out = [], d = document.querySelector('#dlg');
    if (document.documentElement.scrollWidth > innerWidth) out.push(`page ${document.documentElement.scrollWidth}>${innerWidth}`);
    if (d.open && d.scrollWidth > d.clientWidth) out.push(`sheet ${d.scrollWidth}>${d.clientWidth}`);
    const isle = document.querySelector('.isle')?.getBoundingClientRect();
    if (isle) for (const e of document.querySelectorAll('.spot b, .spot .disc')) { const r = e.getBoundingClientRect(); if (r.left < isle.left - 1 || r.right > isle.right + 1 || r.bottom > isle.bottom + 1) out.push('cut on the map: ' + e.textContent); }
    return out.join(', ');
  });
  ok(!bad, `${n} fits${bad ? ': ' + bad : ''}`);
}
const seenSmall = new Set();
async function shot(p, n, full = false) {
  await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/shots/lagoon-${n}.png`, fullPage: full }); await fits(p, n);
  if (seenSmall.has(n)) return; seenSmall.add(n);
  await p.setViewportSize({ width: 360, height: 640 }); await p.waitForTimeout(150); await fits(p, n + ' at 360x640');
  if (n === 'go') await p.screenshot({ path: '/tmp/shots/lagoon-small-go.png' });
  await p.setViewportSize({ width: 390, height: 780 });
}
const state = p => p.evaluate(() => JSON.parse(localStorage['lagoon.game']));
const table_ = async p => (await state(p)).table;
let ps = [], ids = [];
const same = () => until(async () => { const r = (await Promise.all(ps.map(table_))).map(t => t.rev); return r.every(x => x === r[0]); });
const phoneOf = id => ps[ids.indexOf(id)];
const st_ = async () => (await table_(ps[0])).st;
const changed = async (rev, what) => { if (!await until(async () => (await table_(ps[0])).rev !== rev, 6000)) throw Error(what + ' did not arrive'); await same(); };
const act = async (p, name, arg) => { await same(); const rev = (await table_(ps[0])).rev; await tap(p, name, arg); await changed(rev, name); };
/** What only a phone can work out: the hands and the solution. */
const secrets = p => p.evaluate(async () => { const G = await import('./game.js'), s = JSON.parse(localStorage['lagoon.game']), st = s.table.st; return { hands: st.teams.map((_, i) => G.hand(s, st, i)), sol: G.truth(s, st), cards: G.CARDS, reach: st.teams.map((_, i) => G.reach(st, i)) }; });
async function setup(n, langs, names = NAMES, opts = {}) {
  const a = await phone(langs[0]); await a.goto('http://localhost:8080/lagoon/'); await a.fill('#me', names[0]);
  for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v));
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url(); ps = [a];
  for (const [i, name] of names.slice(1, n).entries()) { const p = await phone(langs[i + 1]); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); ps.push(p); }
  await tap(a, 'close'); await until(async () => (await Promise.all(ps.map(p => p.locator('#players li').count()))).every(c => c === n));
  ids = await Promise.all(ps.map(async p => (await state(p)).me));
}
/** Each phone tells the story and shows its cards once a round. */
const story = async name => { await Promise.all(ps.map(p => p.locator('dialog .story').waitFor())); if (name) { await ps[0].waitForTimeout(900); await shot(ps[0], name); } await Promise.all(ps.map(p => tap(p, 'close'))); };
const begin = async () => { await tap(ps[0], 'begin'); await Promise.all(ps.map(p => p.locator('.isle').waitFor())); await story(); await same(); };
/** A question where team `j` is the first to hold one of the three, asked from where team `i` stands. */
function question(h, i, j, place) {
  const n = h.length, before = []; for (let k = 1; (i + k) % n !== j; k++) before.push(...h[(i + k) % n]);
  const c = 14 + place; if (before.includes(c)) return null;
  const free = from => Array.from({ length: 7 }, (_, k) => from + k).filter(x => !before.includes(x));
  for (const x of free(0)) for (const y of free(7)) if ([x, y, c].some(v => h[j].includes(v))) return [x, y];
  return null;
}
async function askWith(p, [x, y]) { await tap(p, 'who', x); await tap(p, 'what', y); await act(p, 'askit'); }
async function accuse(p, three, name) {
  await tap(p, 'accuse'); await p.locator('#acc [data-do=pickacc]').first().waitFor();
  for (const c of three) await tap(p, 'pickacc', c);
  if (name) await shot(p, name);
  await act(p, 'accusego');
}
const cell = (p, c, j) => p.locator(`.book [data-arg="${c}.${j}"]`);
const look = async l => ({ t: (await l.textContent()).trim(), sure: await l.evaluate(e => e.classList.contains('sure')) });

async function main() {
  await setup(3, ['check', 'check', 'it']); const [a] = ps;
  await shot(a, 'lobby'); await begin();
  let st = await st_(); const i = st.turn, p = phoneOf(st.teams[i][0]);
  await shot(p, 'go');
  const foot = +await p.locator('.spot.foot').first().getAttribute('data-arg');
  await act(p, 'go', foot); ok((await st_()).pos[i] === foot, 'a tap on a place walks there');
  await act(p, 'undo'); ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => t.st.ph === 'go' && t.st.pos[i] === 0)), 'undo takes the move back on every phone');
  await act(p, 'go', foot);
  await p.locator('.pick').first().waitFor(); await shot(p, 'ask'); await shot(p, 'ask-full', true);
  // ask so that the next one has to answer
  const j = (i + 1) % 3, z = phoneOf((await st_()).teams[j][0]), other = phoneOf((await st_()).teams[(i + 2) % 3][0]);
  let h = (await secrets(a)).hands; const q = question(h, i, j, foot);
  ok(!!q, 'there is a question for the next player'); await askWith(p, q);
  st = await st_(); ok(st.ph === 'show' && st.q.by === j, 'the next player who has a card answers');
  await z.locator('[data-do=pickshow]').first().waitFor();
  const offered = (await z.locator('[data-do=pickshow]').evaluateAll(l => l.map(e => +e.dataset.arg))).sort((x, y) => x - y), match = h[j].filter(c => st.q.c.includes(c));
  ok(JSON.stringify(offered) === JSON.stringify(match), `only the matching cards are offered (${offered} / ${match})`);
  ok(await p.locator('[data-do=pickshow]').count() === 0 && await other.locator('[data-do=pickshow]').count() === 0, 'only the answering phone offers cards');
  await shot(z, 'show');
  const shown = offered[0]; await tap(z, 'pickshow', shown); await act(z, 'showit'); await p.locator('.reveal .kard').first().waitFor();  await p.waitForTimeout(800);
  const name = (await secrets(a)).cards[shown];
  const by = x => x.locator('#body .talk').first().evaluate(e => ({ li: e.querySelector('li.by').textContent, mini: e.querySelectorAll('.mini,.reveal .kard').length, seen: e.querySelectorAll('.seen').length }));
  const asker = await by(p), third = await by(other), giver = await by(z);
  ok(asker.mini === 1 && asker.seen === 1 && (await p.locator('.reveal .kard svg').first().count()) === 1, `the asker sees which card (${asker.li})`);
  ok(third.mini === 0 && third.seen === 0 && !third.li.includes(name) && /showed a card|mostrato una carta/.test(third.li), `the third phone only hears that a card was shown (${third.li})`);
  ok(giver.mini === 1, `the one who showed sees what (${giver.li})`);
  await shot(p, 'seen');
  // notebook
  await tap(p, 'tab', 'book'); await p.locator('.book').waitFor();
  let c = await look(cell(p, shown, j)); ok(c.t === '✓' && c.sure, 'the shown card is ✓ and sure in the notebook');
  await shot(p, 'book', true);
  const free = await p.locator('.book td button:not(.sure)').evaluateAll(l => l.find(e => !e.textContent)?.dataset.arg);
  const fc = p.locator(`.book [data-arg="${free}"]`), cycle = [];
  await tap(p, 'mark', free); await p.waitForTimeout(200); cycle.push((await fc.textContent()).trim());
  await p.reload(); await p.locator('[data-do=tab]').first().waitFor(); await tap(p, 'tab', 'book'); await fc.waitFor(); ok((await fc.textContent()).trim() === '×', 'a mark survives a reload');
  for (let k = 0; k < 3; k++) { await tap(p, 'mark', free); await p.waitForTimeout(200); cycle.push((await fc.textContent()).trim()); }
  ok(cycle.join('|') === '×|✓|?|', `a free cell cycles × ✓ ? empty (${cycle.join('|')})`);
  await tap(p, 'mark', `${shown}.${j}`); await p.waitForTimeout(200); c = await look(cell(p, shown, j)); ok(c.t === '✓' && c.sure, 'a sure cell does not change');
  await tap(p, 'tab', 'cards'); await p.locator('.hand').first().waitFor(); ok(await p.locator('.hand').first().locator('.kard').count() === h[i].length && await p.locator('.hand').count() === 2, 'own cards and the one shown are on the cards tab'); await shot(p, 'cards');
  await same(); await act(p, 'pass'); st = await st_(); ok(st.turn === j && st.ph === 'go', 'End turn passes the turn');
  // boat
  await z.locator('.spot.boat').first().waitFor();
  const far = +await z.locator('.spot.boat').first().getAttribute('data-arg'), tickets = st.boats[j];
  await act(z, 'go', far); st = await st_(); ok(st.pos[j] === far && st.boats[j] === tickets - 1, 'a boat move uses a ticket');
  // wrong accusation
  let sec = await secrets(a); const wrong = [...sec.sol]; wrong[0] = (wrong[0] + 1) % 7;
  await accuse(z, wrong, 'accuse'); st = await st_(); ok(st.out.includes(j) && st.ph === 'go' && st.turn === (i + 2) % 3, 'a wrong accusation puts the player out');
  await z.waitForTimeout(400); await shot(z, 'out'); ok(await z.locator('li.pl.me.out').count() === 1, 'the list marks them out');
  // they still answer
  const m = st.turn, r = sec.reach[m], place = [...r.walk, ...r.boat].find(x => question(sec.hands, m, j, x));
  ok(place != null, 'there is a question for the player who is out'); await act(other, 'go', place); await askWith(other, question(sec.hands, m, j, place));
  st = await st_(); ok(st.ph === 'show' && st.q.by === j, 'the player who is out is asked');
  await z.locator('[data-do=pickshow]').first().waitFor(); await tap(z, 'pickshow', +await z.locator('[data-do=pickshow]').first().getAttribute('data-arg')); await act(z, 'showit'); ok((await st_()).ph === 'done', 'and still answers');
  await act(other, 'pass'); st = await st_(); ok(st.turn === i && st.ph === 'go', 'the player who is out is skipped');
  await accuse(p, sec.sol);
  ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => t.st.ph === 'over')), 'a right accusation ends the round');
  let t = await table_(a); ok(t.st.won === i && t.score[t.st.teams[i][0]] === 1 && Object.values(t.score).reduce((x, y) => x + y, 0) === 1, 'the winner gets 1 point');
  ok(await until(async () => (await Promise.all(ps.map(x => x.locator('.hand.sol .kard').count()))).every(n => n === 3)), 'the solution is on all phones');
  for (const x of ps.slice(0, 2)) ok(JSON.stringify(await x.locator('.hand.sol b').allTextContents()) === JSON.stringify(sec.sol.map(c => sec.cards[c])), 'and it is the right one');
  await a.waitForTimeout(3600); await shot(p, 'over', true);
  await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(200); ok((await a.locator('#rec li').count()) >= 5, 'the record opens with its lines'); await shot(a, 'record'); await tap(a, 'close');
  await tap(a, 'begin'); ok(await until(async () => (await Promise.all(ps.map(table_))).every(t => t.st.ph === 'go' && t.st.r === 2)), 'the next round starts'); await story('story');
  await Promise.all(ps.map(p => p.context().close()));
}
async function two() {
  await setup(2, ['check', 'check']); await begin();
  let st = await st_(); ok(st.teams.length === 3 && !st.teams[2].length, 'with two players there is a caretaker');
  const i = st.turn, p = phoneOf(st.teams[i][0]), sec = await secrets(ps[0]);
  const foot = +await p.locator('.spot.foot').first().getAttribute('data-arg'), j = (i + 1) % 3;
  await act(p, 'go', foot);
  // ask the caretaker: it answers by itself
  const q = question(sec.hands, i, 2, foot) || question(sec.hands, i, j, foot) || [0, 7];
  await askWith(p, q); st = await st_();
  if (st.ph === 'show') { const z = phoneOf(st.teams[st.q.by][0]); await tap(z, 'pickshow', +await z.locator('[data-do=pickshow]').first().getAttribute('data-arg')); await act(z, 'showit'); st = await st_(); }
  ok(st.ph === 'done', `the first answer (from team ${st.q.by}${st.q.by === 2 ? ', the caretaker' : ''})`);
  await p.locator('.talk li.by').first().waitFor(); await shot(p, 'two');
  await Promise.all(ps.map(p => p.context().close()));
}
async function six() {
  await setup(6, ['check', 'it', 'check', 'it', 'check', 'it'], LONG); await begin();
  const st = await st_(), p = phoneOf(st.teams[st.turn][0]);
  await shot(p, 'six-go');
  await tap(p, 'tab', 'book'); await p.locator('.book').waitFor(); await shot(p, 'six-book', true);
  await tap(p, 'tab', 'map'); await tap(p, 'accuse'); await p.locator('#acc [data-do=pickacc]').first().waitFor(); await shot(p, 'six-accuse'); await tap(p, 'close');
  await Promise.all(ps.map(p => p.context().close()));
}
async function dice() {
  await setup(3, ['check', 'check', 'it'], NAMES, { walk: 3, open: 2, wrong: 1 }); await begin();
  let paths = 0, arrived = 0, boat = 0;
  for (let k = 0; k < 14 && !(paths && arrived && boat && k > 7); k++) {
    let st = await st_(); const p = phoneOf(st.teams[st.turn][0]), i = st.turn;
    if (!k) { await shot(p, 'dice-roll'); ok(await p.locator('.spot .far').count() === 2, 'the steps to the next places are shown'); }
    if (k === 3) { await p.locator('.spot.boat').first().click(); await p.locator('dialog [data-do=go]').waitFor(); await act(p, 'go'); st = await st_(); boat++; ok(st.boats[i] === 0 && st.ph === 'ask', 'by boat instead of rolling'); await act(p, 'pass'); continue; }
    await act(p, 'roll'); st = await st_(); const sum = st.roll[0] + st.roll[1]; await p.waitForTimeout(600); if (k < 2) await shot(p, 'dice-go' + k);
    ok((await Promise.all(ps.map(q => q.locator('.rolled b').textContent()))).every(t => +t === sum), 'everybody sees the roll');
    const l = p.locator('.spot.toward'), far = await l.count(), b = far && !paths ? l.first() : p.locator('.spot.foot, .spot.toward').first(), to = +await b.getAttribute('data-arg');
    await act(p, 'go', to); st = await st_();
    if (st.ph === 'done') { ok(Array.isArray(st.pos[i]), 'stops on the path'); ok(await p.locator('.walker').first().waitFor({ timeout: 3000 }).then(() => true, () => false), 'the pawn is on the path'); if (!paths++) await shot(p, 'dice-path', true); } else { ok(st.pos[i] === to, 'arrives'); arrived++; }
    await act(p, 'pass');
  }
  ok(paths && arrived && boat, 'paths, places and boat all played'); await shot(ps[2], 'dice-it', true);
  await Promise.all(ps.map(p => p.context().close()));
}
const what = process.argv.slice(2);
for (const [k, f] of Object.entries({ main, two, six, dice })) if (!what.length || what.includes(k)) await f().catch(e => ok(false, e.stack.slice(0, 1500)));
for (const m of missing) console.log('MISSING ' + m.replace(new RegExp([...NAMES, ...LONG].join('|'), 'g'), 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
