// One page for every game played elsewhere: ?g=<id>. It draws a QR code of the official page, or of the table link pasted here.
import { lang, langButton } from '../shared/lang.js';
import { qrcode } from '../shared/qrcode.js';
import { ELSEWHERE, tableLink } from './list.js';

const id = new URLSearchParams(location.search).get('g'), g = Object.hasOwn(ELSEWHERE, id) ? ELSEWHERE[id] : null;
if (!g) location.replace('../');
const T = lang === 'it' ? {
  back: '← Giochi', bga: 'Si gioca su Board Game Arena, il sito ufficiale, non qui.', app: m => `Si gioca nell’app ufficiale di ${m}, non qui.`,
  page: 'Questo QR apre la pagina del gioco. Incolla qui sotto il link del tuo tavolo per mostrare quello.', table: 'Questo QR porta al tuo tavolo.',
  get: 'Questo QR apre la pagina ufficiale da cui scaricare l’app.', paste: 'Link del tuo tavolo', show: 'Mostra il QR del tavolo', clear: 'Togli il link del tavolo',
  bad: 'Non è un link di Board Game Arena.', open: 'Apri Board Game Arena', openApp: 'Apri la pagina ufficiale', send: 'Invia il link', copied: 'Link copiato', how: 'Come si fa',
  steps: ['Ognuno si registra gratis su Board Game Arena. Conviene farlo prima della serata.', 'Crea un tavolo lì. Per alcuni giochi chi apre il tavolo deve avere l’abbonamento Premium.', 'Copia il link del tavolo e incollalo qui.', 'Gli amici inquadrano il QR, accedono e si siedono.'],
  appSteps: ['Ognuno inquadra il QR e scarica l’app, che è a pagamento.', 'Uno crea una partita privata nell’app.', 'Per far entrare gli altri, seguite le istruzioni dell’app.'],
  passwordSteps: ['Ognuno inquadra il QR e scarica l’app, che è a pagamento.', 'Uno crea una partita online con password.', 'Gli altri la trovano tra le partite online ed entrano con la password.'],
} : {
  back: '← Games', bga: 'Played on Board Game Arena, the official site, not here.', app: m => `Played in ${m}’s official app, not here.`,
  page: 'This QR opens the game’s page. Paste your table link below to show your table instead.', table: 'This QR takes your friends to your table.',
  get: 'This QR opens the official page to get the app.', paste: 'Your table link', show: 'Show the table’s QR', clear: 'Remove the table link',
  bad: 'That is not a Board Game Arena link.', open: 'Open Board Game Arena', openApp: 'Open the official page', send: 'Send link', copied: 'Link copied', how: 'How it works',
  steps: ['Everyone registers for free on Board Game Arena. Best done before the evening.', 'Create a table there. For some games whoever opens the table needs a Premium membership.', 'Copy the table link and paste it here.', 'Friends scan the QR, sign in and take a seat.'],
  appSteps: ['Everyone scans the QR and gets the app, which is paid.', 'One of you creates a private game in the app.', 'Follow what the app shows to bring the others in.'],
  passwordSteps: ['Everyone scans the QR and gets the app, which is paid.', 'One of you creates an online match with a password.', 'The others find it among the online matches and join with the password.'],
};

function qr(link) {
  const q = qrcode(0, 'M'); q.addData(link); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return `<div class="qr"><svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path d="${d}" fill="#102a3a"/></svg></div>`;
}
let toasted;
const toast = text => { const t = document.getElementById('toast'); t.textContent = text; t.className = 'on'; clearTimeout(toasted); toasted = setTimeout(() => { t.className = ''; }, 2500); };

// The table link stays through a reload: the phone may drop this page while you are on the other site.
const KEY = `elsewhere.${id}`, load = () => { try { return tableLink(sessionStorage.getItem(KEY) || ''); } catch { return null; } };
const save = v => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch {} };
let table = g?.bga ? load() : null;

function draw() {
  document.title = g.name; document.documentElement.style.setProperty('--felt', g.color);
  document.getElementById('app').innerHTML = `<div class="page"><header class="felt"><div class="wrap"><a href="../">${T.back}</a><h1>${g.icon} ${g.name}</h1><p>${g.bga ? T.bga : T.app(g.maker)}</p></div></header>
    <div class="wrap stack">${qr(table || g.url)}<p class="note">${table ? T.table : g.bga ? T.page : T.get}</p>
    ${g.bga ? `<form class="stack" style="padding:0"><label for="link">${T.paste}</label><input id="link" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://boardgamearena.com/…"><button class="btn">${T.show}</button></form>${table ? `<button class="btn soft" data-do="clear">${T.clear}</button>` : ''}` : ''}
    <a class="btn${table ? ' soft' : ''}" href="${(table || g.url).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener">${g.bga ? T.open : T.openApp}</a>
    <button class="btn soft" data-do="send">${T.send}</button>
    <h2>${T.how}</h2><ol class="how">${(g.bga ? T.steps : g.password ? T.passwordSteps : T.appSteps).map(s => `<li>${s}</li>`).join('')}</ol>${langButton('soft')}</div></div>`;
}

if (g) {
  draw();
  document.addEventListener('submit', e => {
    e.preventDefault();
    const link = tableLink(document.getElementById('link').value); if (!link) return toast(T.bad);
    table = link; save(link); draw(); scrollTo(0, 0);
  });
  document.addEventListener('click', async e => {
    const what = e.target.closest('[data-do]')?.dataset.do, link = table || g.url;
    if (what === 'clear') { table = null; save(null); draw(); }
    if (what !== 'send') return;
    try { if (navigator.share) await navigator.share({ title: g.name, url: link }); else { await navigator.clipboard.writeText(link); toast(T.copied); } } catch {}
  });
}
