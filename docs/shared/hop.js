// Moving the whole table from one game to another without scanning again: every game keeps the
// same table code, the leader leaves a note saying where to go, and each phone follows by itself.
// Until the game ends or they leave the table, only the leader changes game: a guest who opens another one is brought back.
import { GAMES } from './games.js';
export const NAMES = Object.fromEntries(Object.entries(GAMES).map(([id, g]) => [id, g.name]));
export const cleanGo = g => (g && Object.hasOwn(NAMES, g.to) && Number.isSafeInteger(g.n) && g.n > 0 ? { to: g.to, n: g.n } : null);
const get = k => { try { return JSON.parse(localStorage.getItem('hop.' + k)); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem('hop.' + k, JSON.stringify(v)); } catch {} };
const drop = k => { try { localStorage.removeItem('hop.' + k); } catch {} };
/** True for a move this phone has not made yet. */
export const isNew = (code, go, here) => !!go && go.to !== here && go.n > (get('n.' + code) || 0);
const address = (to, code) => new URL(to === 'flip7' ? 'index.html' : `${to}/index.html`, new URL('..', import.meta.url)).href + '#' + code;
export function goTo(to, code, name, lead, n) {
  going = true; drop('lock');
  set('n.' + code, n); set('in', { to, code, name, lead, n, t: Date.now() });
  location.assign(address(to, code));
}
const SINCE = Date.UTC(2026, 11, 31, 19, 20); // moves made before this rule could be refused, and those tables may still be playing
/** True if this phone follows without being asked. */
export const follows = (here, go, leads) => !leads && !side(here) && go.n > SINCE;

/* ---------- a guest stays at the table ---------- */
/** A game that runs all evening beside the others: it never holds anybody. */
export const side = id => !!GAMES[id]?.side;
const REACH = 30e3, HOURS = 6 * 36e5;
let going = false, up = Date.now();
/** Called all the time by an open table: holds this phone there while it is a guest's, and lets go when the game ends, the seat is left or no relay answers. */
export function hold(here, code, sits, guest, links) {
  if (going) return;
  const now = Date.now(), seen = document.visibilityState === 'visible', a = get('in'), l = get('lock'), own = l?.to === here && l.code === code;
  if (links || !seen) up = now;
  if (sits && a && !a.lead && a.to === here && a.code === code) landed();
  if (sits && guest && !side(here) && now - up < REACH) { if (seen && !(own && now - l.t < 60e3)) set('lock', { to: here, code, t: now }); } else if (own) drop('lock');
}
/** The table that holds this phone, { to, code, name, url }, or null. */
export function lock() {
  const fine = (l, most) => l && Object.hasOwn(NAMES, l.to) && !side(l.to) && Date.now() - l.t < most;
  let l = get('lock'), g = null;
  try { g = l && JSON.parse(localStorage.getItem(l.to === 'flip7' ? 'f7.live' : l.to + '.game')); } catch {}
  if (!fine(l, HOURS) || g?.code !== l.code || !g.me) { l = get('in'); if (!fine(l, 6e5) || l.lead) return null; } // or on the way there, waiting for the leader
  return { to: l.to, code: l.code, name: NAMES[l.to], url: address(l.to, l.code) };
}
const away = (l, want) => { try { sessionStorage.setItem('hop.want', want); } catch {} going = new URL(l.url).pathname !== location.pathname; location.replace(l.url); };
/** On opening a page: true if this phone is being brought back to its table. */
export function guard(here, code) {
  const l = lock(); if (!l || side(here) || (l.to === here && (!code || l.code === code)) || arrival(here, code)) return false;
  away(l, location.href); return true;
}
/** From the start screen to the table, to leave it there. */
export const quit = () => { const l = lock(); if (l) away(l, location.href.split('#')[0]); else location.reload(); };
let want = '';
/** True once, when this phone was brought back. */
export function returned() { if (going) return false; try { want = sessionStorage.getItem('hop.want') || ''; sessionStorage.removeItem('hop.want'); } catch {} return !!want; }
/** Where it wanted to go, once the others have been told that the seat is free. */
export const onward = () => { if (want) setTimeout(() => location.assign(want), 1600); };
export const STILL = ['You are still at this table', 'Only the leader changes game or table. To go somewhere else, leave this table first.'];
globalThis.addEventListener?.('pageshow', e => { if (e.persisted) location.reload(); }); // the Back button may show a page as it was, without opening it
/** Leaves only once a relay has confirmed the note for the others: a phone that has gone cannot send it again. */
let leaving = 0;
export async function depart(sent, waiting, go) {
  const mine = ++leaving, t = Date.now(); let told = false;
  for (;;) {
    await new Promise(r => setTimeout(r, 200)); if (mine !== leaving) return; // another game was chosen meanwhile
    const d = Date.now() - t; if (d > 20000 || (d > 1200 && sent())) return go();
    if (d > 4000 && !told) { told = true; waiting(); }
  }
}
/** What this phone was doing when it landed here. Kept until landed(), so a reload in between loses nothing. */
export function arrival(here, code) {
  const a = get('in');
  if (!a || a.to !== here || a.code !== code || Date.now() - a.t > 6e5) return null;
  return a;
}
export const landed = () => drop('in');
