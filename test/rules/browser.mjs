// Opens Menu > Rules in every game, in Italian and English. Needs docs/ on port 8080; no brokers.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const PARTY = ['flip', 'bus', 'horses', 'likely', 'impostor', 'werewolf', 'forehead', 'scopa', 'briscola', 'tressette', 'maraffone', 'scala', 'ruba', 'battleship', 'lagoon', 'dice', 'memory'];
for (const lang of ['it', 'en']) for (const game of ['flip7', 'chips', 'sette', 'poker', ...PARTY]) {
  const c = await b.newContext({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(l => { localStorage.setItem('chips.relays', '["ws://localhost:9001/mqtt"]'); localStorage.setItem('lang', l); }, lang);
  const p = await c.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
  try {
    await p.goto(`http://localhost:8080/${game === 'flip7' ? '' : game === 'sette' ? 'chips/' : game + '/'}`);
    if (game === 'flip7') {
      await p.click('.choose [data-do=home]'); await p.click('[data-do=setup]'); await p.fill('#n0', 'Anna'); await p.fill('#n1', 'Bea'); await p.fill('#n2', 'Leo'); await p.click('form .btn:not(.alt)');
    } else {
      await p.fill('#me', 'Anna'); if (game === 'sette') await p.selectOption('#r-cards', '1');
      await p.click('form[data-form=create] button.btn:not([data-do])'); await p.locator('.qr svg').waitFor(); await p.locator('[data-do=close]').last().click();
    }
    await p.locator('[data-do=menu]').last().click(); await p.locator(`#dlg [data-do=${['chips', 'sette', 'poker'].includes(game) ? 'howto' : 'rules'}]`).click();
    const want = (await import(`../../docs/${game === 'sette' ? 'chips/sette-rules' : `${game}/rules`}.js`)).default[lang], got = await p.locator('.rulebook').innerHTML();
    const texts = await p.locator('.rulebook').evaluate(e => [...e.querySelectorAll('b,h3,li,summary,p')].map(x => x.textContent));
    const plain = t => t.replace(/\[\w+\]|\uFE0E/g, ''); ok([want.goal, ...want.parts.flat(2), ...want.doubts.flat()].every(t => texts.map(plain).includes(plain(t))), `${lang} ${game}: the whole text, unchanged`);
    ok(await p.locator('#dlg').evaluate(e => e.scrollWidth <= e.clientWidth + 1), `${lang} ${game}: fits the phone`);
    await p.locator('.rulebook summary').first().click(); ok(await p.locator('.rulebook details[open] p').isVisible(), `${lang} ${game}: a doubt opens`);
    if (lang === 'it') await p.screenshot({ path: `/tmp/shots/rules-${game}.png` });
  } catch (e) { ok(false, `${lang} ${game}: ${e.message.split('\n')[0]}`); await p.screenshot({ path: `/tmp/shots/fail-${game}.png` }); }
  ok(!errs.length, `${lang} ${game}: no errors ${errs}`); await c.close();
}
await b.close();
