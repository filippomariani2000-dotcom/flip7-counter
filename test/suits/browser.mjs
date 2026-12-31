// The suit symbols on a real page, in both languages. Needs docs/ on port 8080; no brokers.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
for (const lang of ['it', 'en']) {
  const c = await b.newContext({ viewport: { width: 360, height: 700 }, serviceWorkers: 'block' }); await c.addInitScript(l => localStorage.setItem('lang', l), lang);
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8080/chips/'); await p.waitForSelector('#me');
  const r = await p.evaluate(async () => {
    const d = document.body.appendChild(document.createElement('div')); d.id = 'probe'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff;font-size:22px;padding:12px';
    d.innerHTML = '<p>R[coins] card</p><p>7[coins], C[swords], 1[cups], F[clubs]</p><p translate="no">Il 7[coins] e le [coins]</p><p id="fr">K♠ 7♥</p><i aria-label="R[coins]"></i><select><option>7[cups]</option></select>';
    await new Promise(r => setTimeout(r, 600)); const e = d.querySelector('.su i');
    return { text: d.children[0].textContent, label: d.querySelector('.su').getAttribute('aria-label'), n: d.querySelectorAll('.su').length, pic: getComputedStyle(e).backgroundImage.slice(0, 22), w: e.getBoundingClientRect().width, aria: d.querySelector('i[aria-label]').getAttribute('aria-label'), opt: d.querySelector('option').text, own: d.children[2].textContent, raw: d.innerHTML.includes('[c') };
  });
  await p.screenshot({ path: `/tmp/shots/suits-${lang}.png` }); console.log(JSON.stringify(r));
  const it = lang === 'it'; ok(r.text === (it ? 'Carta R' : 'R card'), `${lang}: the words around are translated`); ok(r.label === (it ? 're di denari' : 'king of coins') && r.aria === r.label, `${lang}: screen readers get the name`);
  ok(r.n === 7 && r.pic.startsWith('url("data:image/png') && r.w > 15 && !r.raw, `${lang}: every symbol is drawn`); ok(r.opt === (it ? '7 di coppe' : '7 of cups') && r.own === 'Il 7 e le ', `${lang}: options in words, own texts untouched`); ok(!errs.length, `${lang}: no errors ${errs}`); await c.close();
}
await b.close();
