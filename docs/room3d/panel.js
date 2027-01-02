// What poker and 7 e 1/2 share around the 3D room: opening and closing it, characters, reactions, bubbles.
export const FILES = ['../room3d/panel.js', '../room3d/room.js', '../room3d/clear.js', '../room3d/three-r180.js', '../room3d/room.css', '../shared/sound.js'];
const EMOJI = ['😂', '😎', '😱', '😭', '😡', '🤔', '👏', '🍀', '🐟', '💸', '🔥', '❤️'];

// One character for each phone: kept on it for good, and the same in every game.
const MAX = [5, 6, 8, 8, 6], valid = l => Array.isArray(l) && l.length === MAX.length && l.every(v => Number.isInteger(v) && v >= 0 && v < 100);
const readLook = () => { try { const l = JSON.parse(localStorage.getItem('look')); return valid(l) ? l : null; } catch { return null; } };
const keepLook = l => { try { localStorage.setItem('look', JSON.stringify(l)); } catch {} };
export function phoneLook(had) { // a character chosen before this was shared is kept
  let l = readLook(); if (l) return l;
  l = valid(had) ? [...had] : MAX.map(n => Math.floor(Math.random() * n)); keepLook(l);
  if (!/firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to tidy it away (Firefox would show a question)
  return l;
}
/** `x` lends the helpers of the game: app, dlg, load, save, sheet, btn, toast, draw, room (settings for the 3D room),
    player() (me), saveLook(look), send(emoji), tap(). */
export function panel(x) {
  let on = !!x.load('view3d'), room = null, opening = false, watch = null, look = null, face = null, parts = [];
  const $ = q => document.querySelector(q);
  const drop = () => { watch?.disconnect(); watch = null; room?.dispose(); room = null; };
  function flat(why) { drop(); on = false; if (why) x.toast(why); x.draw(); }
  async function open(box) {
    opening = true;
    try {
      const set = await x.room(), m = set.module || await import('./room.js'); await document.fonts?.load('900 100px Nunito').catch(() => {});
      if (on && box.isConnected && !room) {
        room = m.create(box, { ...set, onTap: x.tap, onLost: () => flat('This phone closed the 3D table. You are back in the normal view.') });
        // The room keeps clear of the buttons, whatever they are at the moment.
        const fit = () => { const d = $('.dock'), side = d?.offsetWidth < innerWidth * 0.9 && innerHeight < 500; room?.inset(side ? 6 : Math.round($('.hud')?.offsetHeight || 0), side ? 18 : Math.round(d?.offsetHeight || 0)); };
        watch = new ResizeObserver(fit); watch.observe($('.dock')); watch.observe($('.hud')); fit();
      }
    } catch { flat('This phone cannot show the 3D table'); }
    opening = false; x.draw();
  }
  function place(id) { const row = document.querySelector(`[data-id="${id}"]`); return row?.getBoundingClientRect(); }
  function pop(id, cls, html, ms) { // the same things in the normal view, on the player's own line
    const b = place(id); if (!b) return; const el = document.createElement('div'); el.className = cls + ' flat'; el.innerHTML = html;
    el.style.cssText = `left:${Math.max(90, Math.min(innerWidth - 90, b.left + b.width * 0.55))}px;top:${Math.max(60, Math.min(innerHeight - 60, b.top + b.height / 2))}px`; document.body.append(el); setTimeout(() => el.remove(), ms);
  }
  setInterval(() => { // the game learns the character of this phone
    if (!x.playing()) return; const p = x.player(); if (!p) return; const l = phoneLook(p.look); if (String(p.look) !== String(l)) x.saveLook([...l]);
  }, 700);
  const lastEmo = new Map();
  function emote(id, e) {
    if (!EMOJI.includes(e) || !x.playing() || Date.now() - (lastEmo.get(id) || 0) < 600) return;
    lastEmo.set(id, Date.now()); room ? room.emoji(id, e) : pop(id, 'emo3', `<span>${e}</span>`, 2600);
  }
  x.dlg.addEventListener('close', () => { face?.dispose(); face = null; });
  const step = (n, i) => `<div class="seat"><button data-do="lookstep" data-arg="${i} -1" aria-label="${n}, previous">‹</button><span>${n}</span><button data-do="lookstep" data-arg="${i} 1" aria-label="${n}, next">›</button></div>`;
  return {
    get on() { return on; }, drop, emote,
    shout(id, words) { const html = `<span>${words}</span>`; room ? room.shout(id, html) : pop(id, 'boom', html, 2600); },
    /** The full screen of the 3D view; `dock` is what goes at the bottom. */
    screen: dock => `<div id="t3"></div><div class="hud"><div class="hud-l"><div id="count" class="pill3"></div><div id="where" class="pill3"></div></div><div class="hud-r"><button data-do="menu">Menu</button><button data-do="scores" aria-label="Scoreboard">🏆</button><button data-do="emojis" aria-label="Send a reaction">😀</button><button data-do="view" aria-label="Normal view">2D</button></div></div><div class="dock">${dock}</div>`,
    update(state) { const box = $('#t3'); if (!box) return; if (!room) { if (!opening) open(box); return; } room.update(state); },
    tools: () => `<button type="button" data-do="emojis" aria-label="Send a reaction">😀</button><button type="button" data-do="view">3D table</button>`,
    act: {
      view() { on = !on; x.save('view3d', on); x.closeSheet(); x.draw(); },
      async look() {
        const m = await import('./room.js').catch(() => null); if (!m) return x.toast('This phone cannot show the 3D table');
        look = m.lookOf(x.player()); parts = m.PARTS;
        x.sheet('My character', `<canvas id="face3"></canvas>${['Skin', 'Hair color', 'Shirt', 'Hair or hat', 'Face'].map(step).join('')}${x.btn('lookrandom', 'Surprise me', 'soft')}${x.btn('looksave', 'Done')}`);
        try { face = m.portrait($('#face3'), look); } catch { x.closeSheet(); x.toast('This phone cannot show the 3D table'); }
      },
      lookstep(a) { const [i, d] = a.split(' ').map(Number); look[i] = (look[i] + d + parts[i]) % parts[i]; face?.set(look); },
      lookrandom() { look = parts.map(n => Math.floor(Math.random() * n)); face?.set(look); },
      looksave() { x.closeSheet(); keepLook(look); x.saveLook([...look]); },
      emojis: () => x.sheet('Send a reaction', `<div class="emos">${EMOJI.map(e => `<button data-do="emoji" data-arg="${e}">${e}</button>`).join('')}</div>`),
      emoji(e) { x.closeSheet(); emote(x.player().id, e); x.send(e); },
    },
  };
}
/** Marks the one player with the most chips and the one who has lost the most. */
export function moods(seats, money) {
  const by = (v, sign) => { const top = Math.max(...seats.map(p => v(p) * sign)), who = seats.filter(p => v(p) * sign === top); return top > 0 && who.length === 1 ? who[0].id : null; };
  const all = new Set(seats.map(p => p.chips)); return { cool: all.size > 1 ? by(p => p.chips, 1) : null, sweat: by(p => money(p.id), -1) };
}
const VALUES = [[1000, '#e0a100', '1K'], [500, '#6b3fa0'], [100, '#1b1b1f'], [25, '#1e8a50'], [5, '#d63b2f'], [1, '#e9e6dc']];
/** The same chips as on the 3D table, in one small line: how many of each colour. */
export function chipRow(n) {
  const out = []; for (const [v, c, t] of VALUES) { const k = Math.floor(n / v); if (k > 0) { out.push(`<i class="${v === 1 ? 'pale' : ''}" style="--c:${c}" data-v="${t || v}">${k > 1 ? `×${k}` : ''}</i>`); n -= k * v; } }
  return out.length ? `<span class="mini" aria-hidden="true">${out.join('')}</span>` : '';
}
