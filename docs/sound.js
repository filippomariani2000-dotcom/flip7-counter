// Short sounds made on the spot, so there is nothing to download. Off by a tap, and silent until the first touch.
let ctx = null, on = (() => { try { return localStorage.getItem('sound') !== 'off'; } catch { return true; } })(), noise = null, last = {};
const wake = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {} };
for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, wake, { passive: true });
function tone(f, at, len, vol, type = 'sine', to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
function hiss(at, len, vol, f, to) {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = noise; b.type = 'bandpass'; b.Q.value = 0.9; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(ctx.destination); s.start(t); s.stop(t + len);
}
const clink = (at, v = 0.05) => { tone(2300 + Math.random() * 500, at, 0.06, v, 'triangle'); tone(3700 + Math.random() * 600, at, 0.04, v * 0.6); };
const SOUNDS = {
  card: () => hiss(0, 0.11, 0.3, 1500, 4200), deal: () => [0, 0.1, 0.2].forEach(t => hiss(t, 0.09, 0.26, 1500, 4200)), chips: () => [0, 0.05, 0.11].forEach(t => clink(t)),
  turn: () => { tone(660, 0, 0.16, 0.09); tone(990, 0.12, 0.26, 0.09); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.26, 0.09, 'triangle')),
  lose: () => { tone(330, 0, 0.2, 0.08, 'triangle', 262); tone(247, 0.18, 0.34, 0.08, 'triangle', 175); }, shout: () => { tone(196, 0, 0.12, 0.09, 'sawtooth', 392); [0.1, 0.16, 0.22, 0.28].forEach(t => clink(t, 0.06)); },
};
export function play(name) {
  if (!on || !ctx || ctx.state !== 'running' || document.visibilityState !== 'visible' || performance.now() - (last[name] || -1e4) < 90) return;
  last[name] = performance.now(); try { SOUNDS[name](); } catch {}
}
export const soundButton = (cls = '') => `<button type="button" class="btn ${cls}" data-sound>${on ? 'Turn sounds off' : 'Turn sounds on'}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-sound]'); if (!b) return; on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch {} b.textContent = on ? 'Turn sounds off' : 'Turn sounds on'; if (on) { wake(); play('turn'); } });
