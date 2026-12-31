// Moving between games when things go wrong. Needs docs/ on port 8080 and brokers on 9001 and 9002.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f().catch(() => 0)) return true; await new Promise(r => setTimeout(r, 150)); } return false; };
const phone = async () => { const c = await b.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: 'block' }), net = { drop: false };
  await c.addInitScript(() => { if (location.protocol === 'http:') for (const k of ['chips.relays', 'f7.relays']) localStorage.setItem(k, '["ws://localhost:9001/mqtt","ws://localhost:9002/mqtt"]'); });
  await c.routeWebSocket(/:900[12]/, ws => { const srv = ws.connectToServer(); ws.onMessage(m => { if (!net.drop) srv.send(m); }); });
  const p = await c.newPage(); p.net = net; p.on('pageerror', e => errs.push(e.message)); return p; };
const tap = (p, act, arg) => p.locator(`[data-do=${act}]${arg ? `[data-arg="${arg}"]` : ''}`).last().click({ timeout: 8000 });
const create = p => p.click('form[data-form=create] button.btn');
const at = (p, g) => (g === 'flip7' ? /8080\/(index\.html)?#/.test(p.url()) : p.url().includes(`/${g}/`));
const people = p => p.locator('#players li, .board .pl').count();
const move = async (p, to) => { await tap(p, 'menu'); await tap(p, 'newgame'); await tap(p, 'hop', to); };
async function table(g) {
  const a = await phone(), z = await phone();
  await a.goto(`http://localhost:8080/${g === 'flip7' ? '' : g + '/'}index.html`);
  if (g === 'flip7') { const code = 'ABC' + Array.from({ length: 3 }, () => 'DEFGHJKM'[Math.random() * 8 | 0]).join(''); // as if it came from another game
    await a.evaluate(code => localStorage.setItem('hop.in', JSON.stringify({ to: 'flip7', code, name: 'Anna', lead: true, n: 1, t: Date.now() })), code);
    await a.goto('about:blank'); await a.goto(`http://localhost:8080/index.html#${code}`); await create(a); }
  else { await a.fill('#me', 'Anna'); await create(a); await a.locator('.qr svg').waitFor(); await tap(a, 'close'); }
  await z.goto(a.url()); await z.fill('#me', 'Bea'); await z.click('#joinb:enabled');
  if (!await until(async () => await people(a) === 2 && await people(z) === 2)) throw new Error('no table in ' + g);
  return [a, z];
}
const together = (a, z) => until(async () => await people(a) === 2 && await people(z) === 2, 25000);

async function pair(from, to, trouble = '') {
  const [a, z] = await table(from), name = `${from} -> ${to}${trouble && ', ' + trouble}: `;
  if (trouble === 'message lost') a.net.drop = true;
  await move(a, to);
  let asked = false; const end = Date.now() + 4000;
  while (Date.now() < end && !at(a, to)) { asked ||= await a.locator('[data-do=follow]').count().catch(() => 0) > 0; await a.waitForTimeout(100).catch(() => {}); }
  ok(!asked, name + 'the leader is not asked to follow');
  if (trouble === 'message lost') { ok(at(a, from), name + 'the leader waits for the connection'); a.net.drop = false; }
  ok(await until(async () => at(a, to) && await a.locator('form[data-form=create]').count() > 0), name + 'the leader gets the options');
  ok(await until(async () => at(z, to)), name + 'the guest follows by itself');
  if (trouble === 'reload') { await z.waitForURL(u => u.pathname.includes(to)); await a.reload(); await z.reload(); }
  if (trouble === 'slow leader') {
    ok(await until(async () => (await z.textContent('#found')).includes('Waiting for the leader')), name + 'the other phone says what it waits for');
    await a.waitForTimeout(10000);
  }
  if (trouble === 'no leader' || trouble === 'both start') {
    if (trouble === 'no leader') await a.goto('about:blank');
    await z.locator('[data-do=starthere]').click({ timeout: 15000 }); await z.locator('form[data-form=create]').waitFor(); await create(z);
    if (trouble === 'both start') await create(a);
    else { ok(await until(async () => await people(z) === 1), name + 'the other phone can start it'); await a.context().close(); await z.context().close(); return; }
  } else await create(a);
  ok(await together(a, z), name + 'both are at the new table');
  ok(new URL(a.url()).hash === new URL(z.url()).hash, name + 'same code');
  await a.context().close(); await z.context().close();
}
const jobs = [['ruba', 'scopa'], ['ruba', 'scopa', 'message lost'], ['scopa', 'dice', 'reload'], ['chips', 'briscola', 'slow leader'], ['poker', 'chips'], ['flip7', 'poker'], ['flip7', 'ruba', 'message lost'], ['chips', 'flip7', 'both start'],
  ['chips', 'poker', 'message lost'], ['poker', 'ruba', 'message lost'], ['memory', 'poker', 'no leader'], ['bus', 'chips', 'both start'], ['ruba', 'poker', 'both start'], ['poker', 'scopa', 'both start'], ['ruba', 'flip7', 'no leader'], ['flip', 'horses']];
if (process.argv[2]) jobs.splice(0, jobs.length, ...jobs.filter(j => j.join(' ').includes(process.argv[2]))); // only the named ones
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await pair(...j).catch(e => ok(false, j.join(' ') + ': ' + e.message.split('\n')[0])); }));
ok(!errs.length, 'no script errors ' + errs.join('; ')); await b.close();
