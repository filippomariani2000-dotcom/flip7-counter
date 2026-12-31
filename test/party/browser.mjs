// The six party games on four phones. Needs docs/ on port 8080 and brokers on 9001 and 9002.
// node test/party/browser.mjs [game…] ; one phone runs with lang=check and lists phrases without Italian.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], missing = new Set();
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
const NAMES = ['Annaqq', 'Beaqq', 'Carloqq', 'Dinoqq'];
async function phone(lang) {
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('MISSING')) missing.add(m.text().slice(8)); else if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); return p;
}
// Two quick taps count as a slip, so the test taps at the pace of a person.
const tap = async (p, act, arg) => { await p.waitForTimeout(360); return p.locator(`[data-do=${act}]${arg != null ? `[data-arg="${arg}"]` : ''}:enabled`).last().click(); };
const shot = (p, n) => p.screenshot({ path: `/tmp/shots/${n}.png` });
const text = (p, q = '#app') => p.locator(q).textContent();
const all = (ps, f, m) => until(async () => (await Promise.all(ps.map(f))).every(Boolean)).then(v => ok(v, m));
const sees = (ps, t, m = `everyone sees "${t}"`) => all(ps, async p => (await text(p)).toLowerCase().includes(t.toLowerCase()), m);
const state = p => p.evaluate(() => { for (const k in localStorage) if (/^(bus|horses|likely|impostor|werewolf|forehead)\.game$/.test(k)) return JSON.parse(localStorage[k]); });
async function table(game, opts = {}, n = 4) {
  console.log(`--- ${game}`);
  const a = await phone('check'); await a.goto(`http://localhost:8080/${game}/`); await a.fill('#me', NAMES[0]); for (const [k, v] of Object.entries(opts)) await a.selectOption('#o-' + k, String(v)); await shot(a, `${game}-home`);
  await a.click('form[data-form=create] button.btn'); await a.locator('.qr svg').waitFor(); const link = a.url();
  const rest = await Promise.all(NAMES.slice(1, n).map(async (name, i) => { const p = await phone(i ? 'en' : 'check'); await p.goto(link); await p.fill('#me', name); await p.locator('#joinb:enabled').click(); await p.locator('#players').waitFor(); return p; }));
  await tap(a, 'close'); const ps = [a, ...rest]; await all(ps, async p => (await p.locator('#players li').count()) === n, `${n} phones are seated`); await tap(a, 'begin'); return ps;
}
const undoWorks = async (ps, p, was, m) => { await p.locator('[data-do=undo]').click(); await all(ps, async q => JSON.stringify((await state(q)).table.st) === JSON.stringify(was), m); };
const close = async (ps, game) => {
  const a = ps[0]; await tap(a, 'menu'); await tap(a, 'record'); await a.waitForTimeout(150); ok((await a.locator('#rec li').count()) > 0, 'the record has lines'); await tap(a, 'close');
  await tap(a, 'menu'); await tap(a, 'askend'); await tap(a, 'end'); await all(ps, async p => /Final score/.test(await text(p)), 'the final score on every phone'); await shot(ps[1], `${game}-end`); await Promise.all(ps.map(p => p.context().close()));
};
const G = {
  async bus() {
    const ps = await table('bus', { stops: 3 }), a = ps[0], turnOf = async () => { const s = await state(a), st = s.table.st, id = st.ph === 'guess' ? st.order[st.i] : st.rider; return ps[NAMES.indexOf(s.players[id].name)]; };
    await a.waitForTimeout(400); const first = await turnOf(), was = (await state(a)).table.st; await shot(first, 'bus-turn'); await first.locator('#actions [data-do=guess]').first().click();
    await all(ps, async p => (await state(p)).table.st.i === 1, 'a guess reaches everyone'); await undoWorks(ps, first, was, 'whoever guessed can take it back'); await first.waitForTimeout(400);
    const seat = s => s.table.st.ph + s.table.st.q + s.table.st.i;
    for (let i = 0; i < 16; i++) { const p = await turnOf(), k = seat(await state(a)); if (i === 9) await shot(p, 'bus-mid'); await p.locator('#actions [data-do=guess]').first().click(); await until(async () => seat(await state(a)) !== k); await p.waitForTimeout(120); }
    await sees(ps, 'The pyramid'); for (let i = 0; i < 10; i++) { await tap(a, 'flip'); await a.waitForTimeout(400); if (i === 6) await shot(a, 'bus-pyramid'); } await tap(a, 'board');
    await all(ps, async p => (await state(p)).table.st.ph === 'bus', 'somebody rides the bus'); await a.waitForTimeout(400); let guard = 80; const r = await turnOf(); await shot(r, 'bus-ride');
    while (guard-- && (await state(r)).table.st.ph === 'bus') { await r.locator('#actions [data-do=guess]').first().click().catch(() => {}); await r.waitForTimeout(370); }
    if ((await state(a)).table.st.ph === 'bus') { if (r === a) await a.evaluate(() => 0); else { await tap(a, 'actfor'); await tap(a, 'mercy'); } } await sees(ps, 'off the bus'); await shot(ps[2], 'bus-over'); await close(ps, 'bus');
  },
  async horses() {
    const ps = await table('horses', { len: 4 }), a = ps[0]; ok(await a.locator('[data-do=go]').isDisabled(), 'no race without bets');
    for (const [i, p] of ps.entries()) { await tap(p, 'horse', i); if (i) await tap(p, 'more', 1); } await sees(ps.slice(0, 1), '(4 of 4 have bet)', 'all bets arrive'); await tap(ps[1], 'horse', 0); await until(async () => (await text(ps[2], '#players')).match(/♠/g)?.length === 2); await shot(ps[1], 'horses-bet');
    await tap(a, 'go'); await all(ps, async p => (await state(p)).table.st.ph === 'race', 'the race starts'); const was = (await state(a)).table.st; await tap(a, 'step'); await all(ps, async p => (await state(p)).table.st.drawn.length === 1, 'a card moves a horse everywhere'); await undoWorks(ps, a, was, 'a card can be taken back');
    await a.waitForTimeout(400); await tap(a, 'auto'); await a.waitForTimeout(9000); await shot(ps[2], 'horses-race'); ok(await until(async () => (await state(a)).table.st.ph === 'over', 90000), 'the race runs by itself to the end'); await sees(ps, 'wins the race'); await shot(ps[1], 'horses-over'); await close(ps, 'horses');
  },
  async likely() {
    const ps = await table('likely', { sips: 2 }), a = ps[0]; await a.locator('[data-do=vote]').first().waitFor(); await shot(ps[1], 'likely-vote');
    for (const [i, p] of ps.entries()) await p.locator('[data-do=vote]').nth(i ? 0 : 1).click(); await sees([a], '(4 of 4 have voted)', 'votes arrive'); const was = (await state(a)).table.st; await tap(a, 'show'); await all(ps, async p => (await p.locator('.votes li').count()) === 2, 'the result on every phone'); await shot(ps[1], 'likely-show');
    await undoWorks(ps, a, was, 'back to the vote'); await tap(ps[1], 'vote', (await state(a)).table.st.q && await ps[1].locator('[data-do=vote]').nth(2).getAttribute('data-arg')); await a.waitForTimeout(400); await tap(a, 'show'); await all(ps, async p => (await p.locator('.votes li').count()) === 3, 'a changed vote counts'); await tap(a, 'begin'); await all(ps, async p => (await p.locator('[data-do=vote][aria-pressed=true]').count()) === 0 && await p.locator('[data-do=vote]').count() === 4, 'next question, no old votes'); await close(ps, 'likely');
  },
  async impostor() {
    const ps = await table('impostor'), a = ps[0], seen = []; for (const p of ps) { await tap(p, 'peek'); await p.locator('.secret.open').waitFor(); seen.push(await text(p, '.secret')); }
    const bad = seen.findIndex(t => t.includes('You are the impostor')), rest = seen.filter((_, i) => i !== bad); ok(bad >= 0 && new Set(rest).size === 1, 'one impostor, the others share a word'); await shot(ps[bad], 'impostor-bad'); await shot(ps[(bad + 1) % 4], 'impostor-word');
    await tap(a, 'tovote'); await all(ps, async p => (await p.locator('[data-do=vote]').count()) === 3, 'the vote opens'); for (const [i, p] of ps.entries()) await p.locator('[data-do=vote]', { hasText: NAMES[i === bad ? (bad + 1) % 4 : bad] }).click(); await sees([a], '(4 of 4 have voted)', 'votes arrive');
    const was = (await state(a)).table.st; await tap(a, 'closevote'); await sees(ps, 'Last chance'); await shot(a, 'impostor-last'); await undoWorks(ps, a, was, 'back to the vote'); await a.waitForTimeout(400); await tap(a, 'closevote'); await tap(a, 'last', 0); await sees(ps, 'The impostor loses'); await shot(ps[1], 'impostor-over'); await tap(a, 'begin'); await all(ps, async p => /Tap to see your word/.test(await text(p)), 'a new word starts face down'); await close(ps, 'impostor');
  },
  async werewolf() {
    const ps = await table('werewolf', { nar: 0 }), a = ps[0], role = []; for (const p of ps) { await tap(p, 'peek'); await p.locator('.secret.open').waitFor(); role.push(await text(p, '.secret b')); } await shot(ps[0], 'werewolf-role'); console.log('     ' + role.join());
    ok(role.filter(r => r === 'Werewolf').length === 1 && role.includes('Seer') && role.includes('Doctor'), 'one werewolf, a seer, a doctor'); for (const p of ps) await tap(p, 'target', 'ok'); await sees([a], '4 of 4 ready', 'everyone knows their role'); await tap(a, 'night'); await sees(ps, 'Night 1');
    const w = role.indexOf('Werewolf'), v = role.indexOf('Villager'), d = role.indexOf('Doctor'), se = role.indexOf('Seer'); const at = (p, i) => p.locator('[data-do=target]', { hasText: NAMES[i] }).click();
    await at(ps[w], v); await at(ps[d], d); await at(ps[v], w); await at(ps[se], w); await tap(ps[se], 'check'); await sees([ps[se]], 'is a werewolf!', 'the seer finds the werewolf'); await shot(ps[se], 'werewolf-seer'); await shot(ps[w], 'werewolf-night'); await sees([a], '4 of 4 ready', 'the night is over'); const was = (await state(a)).table.st;
    await tap(a, 'dawn'); await sees(ps, `${NAMES[v]} did not survive the night`); await undoWorks(ps, a, was, 'the morning can be taken back'); await a.waitForTimeout(400); await tap(a, 'dawn'); await tap(a, 'tovote'); await sees(ps, 'Who is a werewolf?'); await shot(ps[v], 'werewolf-dead');
    for (const i of [d, se]) await at(ps[i], w); await tap(ps[w], 'target', 'none'); await sees([a], '3 of 3 have voted', 'the living vote'); await tap(a, 'closevote'); await sees(ps, 'The village wins'); await shot(ps[1], 'werewolf-over'); await close(ps, 'werewolf');
  },
  async forehead() {
    const ps = await table('forehead', { secs: 30 }, 3), [a, z, c] = ps; await sees([z], 'You will see the word'); await tap(a, 'go'); await all([a], async p => (await p.locator('#full').count()) === 1, 'the word fills the phone of the guesser'); await a.waitForTimeout(3400);
    const w = await z.locator('[data-word]').first().textContent(); await a.waitForTimeout(300); ok((await text(a, '#full b')) === w && w !== 'Get ready…', `the forehead shows what the friends see (${w})`); await shot(a, 'forehead-full'); await shot(z, 'forehead-friend');
    await tap(z, 'mark', 1); await all(ps, async p => (await state(p)).table.st.got.length === 1, 'got it'); await c.waitForTimeout(400); const was = (await state(c)).table.st; await tap(c, 'mark', 0); await all(ps, async p => (await state(p)).table.st.got.length === 2, 'skipped'); await undoWorks(ps, c, was, 'a wrong tap can be taken back'); await c.waitForTimeout(400); await tap(c, 'mark', 1);
    ok(await until(async () => (await state(a)).table.st.ph === 'sum', 40000), 'the time ends the turn'); await sees(ps, 'guessed 2', 'the count on every phone'); await shot(a, 'forehead-sum'); await tap(a, 'flipword', 0); await sees(ps, 'guessed 1', 'the leader corrects a word'); await a.waitForTimeout(300); await tap(a, 'done'); ok(await until(async () => (await text(z)).includes('It is your turn') !== (await text(c)).includes('It is your turn')), 'the next player is asked'); await close(ps, 'forehead');
  },
};
for (const g of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(G)) await G[g]().catch(e => { ok(false, `${g}: ${e.message.slice(0, 300)}`); });
for (const m of missing) console.log('MISSING ' + m.replace(/Annaqq|Beaqq|Carloqq|Dinoqq/g, 'NAME'));
ok(!errs.length, 'no script errors ' + [...new Set(errs)].join('; ').slice(0, 600)); await b.close();
