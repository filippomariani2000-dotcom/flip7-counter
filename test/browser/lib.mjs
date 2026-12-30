import { chromium } from 'playwright-core';
export const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
export const errs = [];
export async function phone(w = 390, h = 664, relays = ['ws://localhost:9001/mqtt', 'ws://localhost:9002/mqtt']) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await c.addInitScript(r => localStorage.setItem('f7.relays', JSON.stringify(r)), relays);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  // The site opens on the choice of games: go on to Flip 7.
  const goto = p.goto.bind(p);
  p.goto = async (u, o) => { const r = await goto(u, o); await p.waitForSelector('#app > *'); if (await p.locator('.choose').count()) await p.click('.choose [data-do=home]'); return r; };
  return p;
}
export const shot = (p, n) => p.screenshot({ path: `/tmp/shots/${n}.png` });
