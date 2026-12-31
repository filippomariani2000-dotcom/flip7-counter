// The running tally: what everybody owes across many games. Nothing is ever deleted. It is a pile
// of small notes (a game, a payment, a correction); a correction can be switched off again.
// Every phone in the group keeps the whole pile, and phones that meet swap what the other lacks.
import { joinRoom } from '../shared/net.js';

const ID = /^[a-z2-7]{20}$/, NOTE = /^[A-Za-z0-9.-]{4,40}$/;
const pick = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
const nat = v => Number.isSafeInteger(v) && v > 0;
const name_ = (v, n = 14) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const keyOf = n => name_(n).toLowerCase();
export const cleanLink = l => (l && ID.test(l.id) && name_(l.name, 24) ? { id: l.id, name: name_(l.name, 24) } : null);

/** A note from another phone made safe, or null. */
export function clean(d) {
  if (typeof d?.id !== 'string' || !NOTE.test(d.id) || !nat(d.rev) || !nat(d.t)) return null;
  const base = { id: d.id, rev: d.rev, k: d.k, t: d.t };
  if (d.k === 'game') {
    const rows = (Array.isArray(d.rows) ? d.rows : []).slice(0, 60).map(r => [name_(r?.[0]), r?.[1]]);
    if (!rows.length || rows.some(([n, c]) => !n || !Number.isSafeInteger(c)) || rows.reduce((a, r) => a + r[1], 0) !== 0) return null;
    return { ...base, game: d.game === 'chips' ? 'chips' : 'poker', rows };
  }
  const off = d.off ? 1 : 0;
  if (d.k === 'paid') return name_(d.from) && name_(d.to) && nat(d.cents) ? { ...base, from: name_(d.from), to: name_(d.to), cents: d.cents, off } : null;
  if (d.k === 'same') return name_(d.from) && name_(d.to) && keyOf(d.from) !== keyOf(d.to) ? { ...base, from: name_(d.from), to: name_(d.to), off } : null;
  if (d.k === 'skip') return typeof d.ref === 'string' && NOTE.test(d.ref) ? { ...base, ref: d.ref, off } : null;
  return null;
}
/** Adds a note to a pile {id: note}; false when it held nothing new. */
export function merge(docs, d) {
  const old = Object.hasOwn(docs, d.id) ? docs[d.id] : null;
  if (old && (old.rev > d.rev || (old.rev === d.rev && JSON.stringify(old) >= JSON.stringify(d)))) return false;
  docs[d.id] = d; return true;
}
/** One game as a note, the same on every phone, or null while the numbers don't add up yet. */
export function gameNote(id, rev, t, game, rows) {
  const used = new Set(), named = [...rows].sort((a, b) => (a.id < b.id ? -1 : 1)).map(r => {
    let n = r.name; for (let i = 2; used.has(keyOf(n)); i++) n = `${r.name.slice(0, 11)} ${i}`; // two players with one name
    used.add(keyOf(n)); return [n, r.money];
  });
  return clean({ id, rev, k: 'game', t, game, rows: named });
}
const live = (docs, k) => Object.values(docs).filter(d => d.k === k && !d.off).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
export const skipped = (docs, id) => live(docs, 'skip').find(d => d.ref === id) || null;
/** Everyone's balance in cents, best first. */
export function balances(docs) {
  const same = new Map(live(docs, 'same').map(d => [keyOf(d.from), keyOf(d.to)]));
  const real = k => { for (let i = 0; i < 20 && same.has(k); i++) k = same.get(k); return k; };
  const names = new Map(), sum = new Map();
  const add = (n, c) => { const k = real(keyOf(n)); if (k === keyOf(n) || !names.has(k)) names.set(k, n); sum.set(k, (sum.get(k) || 0) + c); };
  for (const g of live(docs, 'game')) if (!skipped(docs, g.id)) for (const [n, c] of g.rows) add(n, c);
  for (const p of live(docs, 'paid')) { add(p.from, p.cents); add(p.to, -p.cents); }
  for (const d of live(docs, 'same')) if (names.has(keyOf(d.to))) names.set(keyOf(d.to), d.to);
  return [...sum].map(([key, cents]) => ({ key, name: names.get(key), cents })).sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name));
}
/** The fewest practical payments that bring everybody to zero. */
export function settle(docs) {
  const open = balances(docs).map(b => ({ ...b })), out = [];
  const most = sign => open.filter(o => o.cents * sign > 0).sort((a, b) => (b.cents - a.cents) * sign || (a.key < b.key ? -1 : 1))[0];
  for (let from, to; (from = most(-1)) && (to = most(1));) {
    const c = Math.min(-from.cents, to.cents); from.cents += c; to.cents -= c;
    out.push({ from: from.name, to: to.name, cents: c });
  }
  return out;
}

/* ---------- what this phone keeps ---------- */
const read = id => { try { const v = JSON.parse(localStorage.getItem('tally.' + id)); return v?.id === id && v.docs ? v : null; } catch { return null; } };
const write = v => { try { localStorage.setItem('tally.' + v.id, JSON.stringify(v)); return true; } catch { return false; } };
export const get = id => (ID.test(id) ? read(id) : null);
export const list = () => { try { return Object.keys(localStorage).filter(k => k.startsWith('tally.')).map(k => read(k.slice(6))).filter(Boolean).sort((a, b) => (b.used || 0) - (a.used || 0)); } catch { return []; } };
/** Makes sure this phone has the tally, and asks the browser not to clear it. */
export function adopt(link) {
  const l = cleanLink(link); if (!l) return null;
  const v = read(l.id); if (v) return v;
  try { navigator.storage?.persist?.(); } catch {}
  const made = { ...l, used: Date.now(), docs: {} }; return write(made) ? made : null;
}
export const create = name => adopt({ id: pick(20), name });
/** Stores notes; returns the ones that were new. Always re-reads first, so two open pages can't undo each other. */
export function store(id, notes) {
  const v = read(id); if (!v) return [];
  const fresh = notes.map(clean).filter(d => d && merge(v.docs, d));
  if (fresh.length) { v.used = Date.now(); if (!write(v)) return []; }
  return fresh;
}
export const note = (k, rest) => ({ id: `${k}.${pick(12)}`, rev: Date.now(), k, t: Date.now(), ...rest });
export const toggled = d => ({ ...d, off: d.off ? 0 : 1, rev: Math.max(d.rev + 1, Date.now()) });
/** Swaps notes with the other phones that have this tally open. */
export async function connect(id, onChange = () => {}) {
  return joinRoom('TALLY-' + id, {
    docs: () => Object.values(read(id)?.docs || {}),
    onDoc: d => { if (store(id, [d]).length) onChange(); }, onBeat() {}, onStatus: onChange,
  });
}

/* ---------- backup: the whole tally inside a link ---------- */
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export async function pack(v) {
  const raw = new TextEncoder().encode(JSON.stringify({ id: v.id, name: v.name, docs: Object.values(v.docs) }));
  return globalThis.CompressionStream ? 'z' + b64(await pipe(raw, new CompressionStream('deflate-raw'))) : 'j' + b64(raw);
}
/** Adds a backup to what the phone has; it never replaces anything newer. Returns the tally, or null. */
export async function unpack(text) {
  try {
    let u = Uint8Array.from(atob(text.slice(1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    if (text[0] === 'z') u = await pipe(u, new DecompressionStream('deflate-raw'));
    const o = JSON.parse(new TextDecoder().decode(u)); if (!adopt(o)) return null;
    store(o.id, o.docs); return get(o.id);
  } catch { return null; }
}

/* ---------- inside a game ---------- */
const remembered = code => { try { return cleanLink(JSON.parse(localStorage.getItem('hop.tally.' + code))); } catch { return null; } };
/** Called often by a game: keeps the phone's copy, records a finished game once, stays in touch with the others. */
export function watcher() {
  let id = '', room = null, sent = '';
  return {
    remembered,
    tick(code, link, entry) {
      if (!link || !adopt(link)) return;
      if (id !== link.id) {
        id = link.id; sent = ''; room?.then(r => r?.close());
        const mine = id; room = connect(id).then(r => (mine === id ? r : (r.close(), null))).catch(() => null);
        try { localStorage.setItem('hop.tally.' + code, JSON.stringify(link)); } catch {}
      }
      const k = entry ? entry.id + entry.rev : '';
      if (k && k !== sent) { sent = k; const d = store(id, [entry])[0]; if (d) room.then(r => r?.publish(d)); }
    },
    async add(d) { const f = store(id, [d])[0]; if (f) (await room)?.publish(f); },
  };
}
