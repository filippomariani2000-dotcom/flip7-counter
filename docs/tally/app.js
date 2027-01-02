import { tr, langButton } from '../shared/lang.js';
import * as T from './tally.js';

const $ = q => document.querySelector(q), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const euro = c => `€${(Math.abs(c) / 100).toFixed(2)}`;
const gain = c => `<em class="${c > 0 ? 'plus' : c < 0 ? 'minus' : ''}">${c > 0 ? '+' : c < 0 ? '−' : ''}${euro(c)}</em>`;
const btn = (act, label, cls = '', arg = '') => `<button type="button" class="btn ${cls}" data-do="${act}" data-arg="${esc(arg)}">${label}</button>`;
const day = t => (t > 1e6 ? new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '');
let id = '', room = null, open = 0;

let tt;
function toast(t) { const e = $('#toast'); e.textContent = t; (dlg.open ? dlg : document.body).append(e); e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500); }
function sheet(title, html) {
  document.body.append($('#toast'));
  dlg.innerHTML = `<div class="stack"><div class="head"><h2>${title}</h2><button data-do="close" aria-label="Close">×</button></div>${html}</div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
const closeSheet = () => { if (dlg.open) dlg.close(); };
dlg.addEventListener('close', () => document.body.append($('#toast')));
dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });

async function add(d) {
  const f = T.store(id, [d])[0];
  if (!f) toast('This phone could not save it. Free some space and try again.'); else (await room)?.publish(f);
  draw();
}
function choose() {
  const all = T.list();
  app.innerHTML = `<div class="felt"><div class="wrap"><h1>Running tally</h1></div></div><div class="wrap stack sec">
    ${all.length ? all.map(v => btn('open', esc(v.name), 'soft', v.id)).join('') : '<p>No tally on this phone yet.</p>'}
    <p class="note">To start one, finish a game of chips or poker. The leader taps "Add to a running tally" on the final score.</p>
    <p class="note">Lost it? Open the backup link you sent on WhatsApp.</p><p class="note"><a href="../">Games</a></p></div>`;
}
function draw() {
  const v = T.get(id); if (!v) return choose();
  const bs = T.balances(v.docs), pay = T.settle(v.docs), notes = Object.values(v.docs).filter(d => d.k !== 'skip').sort((a, b) => b.t - a.t);
  const line = d => {
    if (d.k === 'game') {
      const out = T.skipped(v.docs, d.id);
      return `<li class="${out ? 'off' : ''}"><span>${d.game === 'poker' ? 'Poker' : 'Poker chips'}<small>${day(d.t)}</small><small>${d.rows.filter(r => r[1]).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${esc(n)} ${c > 0 ? '+' : '−'}${euro(c)}`).join(', ')}</small></span>${out ? btn_('undo', 'Count it', out.id) : btn_('skip', 'Leave out', d.id)}</li>`;
    }
    return `<li class="${d.off ? 'off' : ''}"><span>${d.k === 'paid' ? `${esc(d.from)} paid ${esc(d.to)} ${euro(d.cents)}` : `${esc(d.from)} is ${esc(d.to)}`}<small>${day(d.t)}</small></span>${btn_('undo', d.off ? 'Redo' : 'Undo', d.id)}</li>`;
  };
  app.innerHTML = `<div class="felt"><div class="wrap"><div class="top"><b>Running tally</b><button data-do="backup">Back up</button></div><h1>${esc(v.name)}</h1></div></div>
    <div class="wrap sec tallies"><div><h2>Balances</h2>${bs.length ? `<ul class="moves bal">${bs.map(b => `<li><span>${esc(b.name)}</span>${gain(b.cents)}</li>`).join('')}</ul>` : '<p class="note">No games in it yet.</p>'}
    ${bs.length ? `<h2 class="pay-t">Who pays whom</h2>${pay.length ? `<ul class="moves pay">${pay.map((p, i) => `<li><span><b>${esc(p.from)}</b> pays <b>${esc(p.to)}</b> ${euro(p.cents)}</span>${btn_('askpaid', 'Paid', i)}</li>`).join('')}</ul><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent([`${v.name}: who pays whom`, ...pay.map(p => `${p.from} pays ${p.to} ${euro(p.cents)}`)].map(tr).join('\n'))}">Send on WhatsApp</a>` : '<p>Nobody owes anything.</p>'}` : ''}
    </div><div>${notes.length ? `<h2 class="pay-t">History</h2><p class="note">Nothing is ever deleted. You can undo every step.</p><ul class="moves">${notes.map(line).join('')}</ul>` : ''}
    <div class="stack actions">${bs.length > 1 ? btn('names', 'Two names, same person', 'soft') : ''}${btn('list', 'Other tallies', 'soft')}${langButton('soft')}<p class="note"><a href="../">Games</a></p></div></div></div>`;
}
const btn_ = (act, label, arg) => `<button type="button" data-do="${act}" data-arg="${esc(arg)}">${label}</button>`;
function show(next) {
  id = next; const n = ++open; room?.then(r => r?.close()); room = null;
  history.replaceState(null, '', id ? '#' + id : location.pathname);
  if (id) room = T.connect(id, () => { if (n === open) draw(); }).then(r => (n === open ? r : (r.close(), null))).catch(() => null);
  if (id) draw(); else choose(); scrollTo(0, 0);
}
let asked = null;
const act = {
  close: closeSheet, open: show, list: () => show(''),
  askpaid(i) {
    asked = T.settle(T.get(id).docs)[+i];
    if (asked) sheet('Mark as paid?', `<p><b>${esc(asked.from)}</b> gave <b>${esc(asked.to)}</b> ${euro(asked.cents)}.</p>${btn('paid', 'Yes, paid')}${btn('close', 'Cancel', 'soft')}`);
  },
  paid() { closeSheet(); if (asked) add(T.note('paid', asked)); asked = null; },
  skip: ref => add(T.note('skip', { ref })),
  undo(n) { const d = T.get(id).docs[n]; if (d) add(T.toggled(d)); },
  names() {
    const o = T.balances(T.get(id).docs).map(b => `<option>${esc(b.name)}</option>`).join('');
    sheet('Two names, same person', `<label>This name<select id="from">${o}</select></label><label>is really<select id="to">${o}</select></label>${btn('join', 'Put them together')}`);
    $('#to').selectedIndex = 1; // not the same name twice to begin with
  },
  join() { const from = $('#from').value, to = $('#to').value; if (T.keyOf(from) === T.keyOf(to)) return toast('Choose two different names'); closeSheet(); add(T.note('same', { from, to })); },
  async backup() {
    const v = T.get(id), url = new URL('index.html', import.meta.url).href + '#b' + await T.pack(v);
    sheet('Back up', `<p>The whole tally is inside this link. Send it to your group: opening it puts the tally back on any phone.</p><p class="note">Anyone with the link can see the tally.</p><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${tr(`${v.name}, tally backup ${new Date().toLocaleDateString()}`)}\n${url}`)}">Send on WhatsApp</a>${btn('copy', 'Copy the link', 'soft', url)}`);
  },
  async copy(t) { try { await navigator.clipboard.writeText(t); toast('Link copied'); } catch { toast('Could not copy. Use WhatsApp instead.'); } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) act[b.dataset.do]?.(b.dataset.arg); });
async function boot() {
  const h = location.hash.slice(1), all = T.list();
  if (h.length > 20 && /^b[zj]/.test(h)) { const v = await T.unpack(h.slice(1)); show(v?.id || ''); return toast(v ? 'The tally is on this phone' : 'This backup link is not complete'); }
  show(T.get(h) ? h : all.length === 1 ? all[0].id : '');
}
addEventListener('hashchange', () => boot());
boot();
