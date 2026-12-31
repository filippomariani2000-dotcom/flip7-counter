import { mission, MISSIONS } from './missions.js';
import { dare, isDry, setDry } from '../party/dares.js';
import { mine, first, finish, swap, takeBack, retarget, settle, hits, events } from './game.js';
let open = false, sig = '', told = null;
const stars = n => '★'.repeat(n);
const old = x => x.load('old') || [];
const say = (x, v) => { if (!v) return false; const o = old(x).filter(i => i !== v.m); x.save('old', [...o, v.m].slice(-Math.floor(MISSIONS.length * 0.7))); return x.say(v); };
const keyOf = e => e[2] + e[0], fresh = x => { const seen = x.load('ack') || []; return hits(x.s, x.me).filter(e => !seen.includes(keyOf(e))); };
const text = (x, m, id) => `<span translate="no">${x.esc(mission(m, x.whoText(id)))}</span>`;
const price = (x, id, n, key) => { // what somebody has to do now
  const dry = mine(x.s, id)?.dry, me = id === x.me;
  return dry ? `<p class="big">${me ? 'No alcohol: do a dare' : `${x.who(id)} does a dare`}</p><p translate="no">${x.esc(dare(key))}</p>` : `<p class="big">${me ? `You drink ${x.sips(n)}!` : `${x.who(id)} drinks ${x.sips(n)}`}</p>`;
};
const hit = (x, e) => `<div class="say bad"><p>${x.who(e[2])} got you!</p><p>${text(x, e[3], x.me)}</p>${price(x, x.me, e[5], keyOf(e))}${x.btn('ack', 'OK', 'dark', keyOf(e))}</div>`;
const line = (x, [k, id, m, who, lv, to]) => (k === 'done' ? `<b>${x.who(id)} got ${x.who(who)}</b> <i class="stars">${stars(lv)}</i><br>${text(x, m, who)}` : `<b>${who ? `${x.who(who)} caught ${x.who(id)}` : `${x.who(id)} was caught`}</b> <i class="stars">${stars(lv)}</i><br>${text(x, m, to)}`);
export default {
  title: 'Secret missions', emblem: '🤫', unit: 'points', begin: 'Give out the missions', about: 'A silly mission each. Do it without being caught.',
  how: ['Your phone gives you a secret mission about another player. Tap the card to read it, and keep it to yourself.', 'Done without being noticed? Tap Done, show them the mission, and they drink.', 'If somebody notices, they say so out loud: you are caught and you drink. Whoever caught you gets a point.', 'More stars are harder and worth more: one sip and one point for each star.', 'You get a new mission straight away. Everybody plays at the same time, all evening.', 'No alcohol? Tap the button under the card: you do a small dare instead.'],
  once: ['done', 'caughtby', 'swap', 'takeback'],
  head(x) {
    settle(x.s); const v = mine(x.s); if (!v) return '<h1>Your mission is on its way…</h1>';
    return `<p class="where">Mission ${v.n + 1} · ${x.points(v.lv)}</p><h1>Do not get caught</h1>`;
  },
  body(x) {
    const v = mine(x.s); if (!v) return '';
    const last = events(x.s).slice(-3).reverse();
    return `${fresh(x).slice(0, 3).map(e => hit(x, e)).join('')}<button type="button" class="secret mission ${open ? 'open' : ''}" data-do="peek">${open ? `<b>${text(x, v.m, v.to)}</b><i class="stars">${stars(v.lv)}</i>` : '<b>🤫</b><span>Tap to read your mission</span>'}</button>
      ${v.back ? `<button type="button" class="dry" data-do="takeback">↶ Take back the last one</button>` : ''}
      <button type="button" class="dry" data-do="dry" aria-pressed="${!!v.dry}">${v.dry ? '🥤 No alcohol: on' : '🥤 No alcohol: off'}</button>
      ${last.length ? `<h2>Latest</h2><ul class="moves">${last.map(e => `<li><span>${line(x, e.slice(1))}</span></li>`).join('')}</ul>` : ''}`;
  },
  bar(x) {
    const v = mine(x.s); if (!v) return '';
    return `<div class="two">${x.btn('askdone', 'Done!')}${x.btn('askcaught', 'I was caught', 'dark')}</div>${open ? x.btn('askswap', v.sw ? 'Change mission (1 sip)' : 'Change mission (free)', 'soft') : ''}`;
  },
  note(x, id) {
    const ev = mine(x.s, id)?.ev || [], d = ev.filter(e => e[1] === 'done').length, c = ev.length - d;
    return { text: [d && `${d} done`, c && `caught ${c}`].filter(Boolean).join(' · ') };
  },
  line,
  hear(x, a, b) { if (b && a?.k !== b.k) { open = false; x.sound('deal'); } },
  tick(x) {
    const s = x.s, now = s.table.rev + Object.values(s.players).map(p => p.id + p.rev).join(); if (now === sig) return; sig = now;
    if (!mine(s)) return say(x, first(s, isDry(), old(x)));
    const v = retarget(s); if (v) { x.say(v); if (open) x.toast('Your target left: here is another one'); }
    if (settle(s)) x.draw();
    const n = fresh(x).length; if (told !== null && n > told) x.sound('shout'); told = n;
  },
  act: {
    peek(x) { open = !open; x.draw(); },
    ack(x, k) { x.save('ack', [...(x.load('ack') || []), k].slice(-200)); x.draw(); },
    askdone(x) { const v = mine(x.s); x.sheet('Mission done?', `<p>${text(x, v.m, v.to)}</p><p class="note">Nobody noticed, and it really happened.</p>${x.btn('done', 'Yes, done')}${x.btn('close', 'Not yet', 'soft')}`); },
    done(x) {
      const v = mine(x.s), d = finish(x.s, 'done', '', old(x)); if (!say(x, d)) return; open = false; x.sound('win');
      x.sheet(`+${x.points(v.lv)}`, `<p>${text(x, v.m, v.to)}</p><p>Show this to ${x.who(v.to)}:</p>${price(x, v.to, v.lv, x.me + d.ev.at(-1)[0])}${x.btn('close', 'Next mission')}`);
    },
    askcaught(x) { x.sheet('Who caught you?', `<p class="note">They get 1 point and you drink.</p>${x.names('caughtby', x.C.seats(x.s).map(p => p.id).filter(id => id !== x.me))}${x.btn('caughtby', 'Everybody noticed', 'soft', 'all')}${x.btn('close', 'Cancel', 'soft')}`); },
    caughtby(x, id) {
      const v = mine(x.s), d = finish(x.s, 'caught', x.C.here(x.s, id) ? id : '', old(x)); if (!say(x, d)) return; open = false; x.sound('lose');
      x.sheet('Caught!', `<p>${text(x, v.m, v.to)}</p>${price(x, x.me, v.lv, x.me + d.ev.at(-1)[0])}${x.btn('close', 'Next mission')}`);
    },
    askswap(x) { const paid = mine(x.s).sw; x.confirm('Change mission?', paid ? 'You get another one of the same level. You already changed this one, so it costs you.' : 'You get another one of the same level. The first change is free, the next ones cost a sip.', 'swap', 'Change mission'); },
    swap(x) { const v = mine(x.s); x.closeSheet(); if (!say(x, swap(x.s, old(x)))) return; open = true; x.draw(); if (v.sw) x.sheet('Change mission', `${price(x, x.me, 1, x.me + v.n + v.sw)}${x.btn('close', 'OK')}`); },
    takeback(x) { if (x.say(takeBack(x.s))) { open = false; x.toast('Undone'); } },
    dry(x) { setDry(!isDry()); x.say({ ...mine(x.s), dry: isDry() ? 1 : 0 }); },
  },
};
