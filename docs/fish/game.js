// Rules of the fish game, no DOM and no network.
// Each phone writes only its own player's document, and every number in it only grows
// (bought, sent to each player). A balance is worked out from all documents, so fishes
// can't be lost or doubled, whatever order the messages arrive in.
export const START = 20, MAX_PLAYERS = 20;

const ID = /^[a-z2-7]{8}$/;
const int = v => (Number.isSafeInteger(v) && v > 0 ? v : 0);
export const cleanName = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);

export const roomDoc = (g = 1, end = 0) => ({ id: 'room', g, end, rev: g * 2 + end });
export const newState = code => ({ code, me: null, room: null, players: {} });

/** Turns a document from the network into a safe one, or null. */
export function clean(d) {
  if (d?.id === 'room') return int(d.g) ? roomDoc(d.g, d.end ? 1 : 0) : null;
  if (!ID.test(d?.id) || !int(d.rev) || !int(d.g)) return null;
  const sent = {};
  for (const [k, v] of Object.entries(d.sent || {})) if (ID.test(k) && k !== d.id && int(v)) sent[k] = v;
  return { id: d.id, rev: d.rev, g: d.g, dev: String(d.dev).slice(0, 12), name: cleanName(d.name) || 'Player',
    at: int(d.at), bought: int(d.bought), sent, lead: Math.min(int(d.lead), 1e6), left: d.left ? 1 : 0 };
}

/** Merges a clean document into the state. Returns false when it held nothing new. */
export function receive(s, d) {
  if (d.id === 'room') {
    if (s.room && s.room.rev >= d.rev) return false;
    s.room = d; return true;
  }
  if (s.room && d.g > s.room.g) s.room = roomDoc(d.g);
  const old = s.players[d.id];
  if (!old) { s.players[d.id] = d; return true; }
  const wins = d.rev > old.rev || (d.rev === old.rev && d.dev > old.dev);
  const top = wins ? d : old, low = wins ? old : d, out = structuredClone(top);
  if (low.g === top.g) {
    out.bought = Math.max(top.bought, low.bought);
    for (const k in low.sent) out.sent[k] = Math.max(out.sent[k] || 0, low.sent[k]);
  }
  if (JSON.stringify(out) === JSON.stringify(old)) return false;
  s.players[d.id] = out; return true;
}

// A document from an earlier game counts as a fresh start.
const now = (s, p) => (p.g === s.room?.g ? p : { ...p, bought: 0, sent: {} });
const all = s => Object.values(s.players).map(p => now(s, p)).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

/** Players holding one of the 20 places. */
export const active = s => all(s).filter(p => !p.left).slice(0, MAX_PLAYERS);
export const received = (s, id) => all(s).reduce((n, p) => n + (p.sent[id] || 0), 0);
export const given = p => Object.values(p.sent).reduce((a, b) => a + b, 0);
export function fishes(s, id) {
  const p = s.players[id]; if (!p) return 0;
  const c = now(s, p); return START + c.bought + received(s, id) - given(c);
}
export const bought = (s, id) => (s.players[id] ? now(s, s.players[id]).bought : 0);

/* The leader is the player in the game with the highest `lead`. When the leader leaves, a random
   other player follows: every phone draws the same lots, so all agree without asking around. */
const lot = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const topLead = s => Math.max(0, ...Object.values(s.players).map(p => p.lead));
export function successor(s, among = active(s)) {
  const t = topLead(s), w = p => lot(p.id + t);
  return [...among].sort((a, b) => w(a) - w(b) || (a.id < b.id ? -1 : 1))[0]?.id || null;
}
export const hasLeader = s => active(s).some(p => p.lead);
export function leader(s) {
  const l = active(s).filter(p => p.lead).sort((a, b) => b.lead - a.lead || (a.id < b.id ? -1 : 1))[0];
  return l ? l.id : successor(s);
}
export const isLeader = s => !!s.me && leader(s) === s.me;
export const canAct = s => !!s.room && !s.room.end && active(s).some(p => p.id === s.me);

/** Final table: everyone in the game, plus people who left after trading or buying. */
export function table(s) {
  const in_ = new Set(active(s).map(p => p.id));
  const rows = all(s).filter(p => in_.has(p.id) || (p.left && (p.bought || given(p) || received(s, p.id))))
    .map(p => ({ id: p.id, name: p.name, left: !in_.has(p.id), fishes: fishes(s, p.id), bought: p.bought }))
    .sort((a, b) => b.fishes - a.fishes || a.name.localeCompare(b.name));
  for (const r of rows) r.rank = 1 + rows.filter(o => o.fishes > r.fishes).length;
  return rows;
}

/* Changes to one's own document. Each returns the document to publish, or null if not allowed. */
function mine(s, dev, fn) {
  const p = s.players[s.me]; if (!p) return null;
  if (p.g !== s.room.g) Object.assign(p, { g: s.room.g, bought: 0, sent: {} });
  fn(p); p.dev = dev; p.rev++; return p;
}
export function join(s, id, name, dev, time) {
  if (!s.room || s.room.end || active(s).length >= MAX_PLAYERS) return null;
  // Always after everyone known, so a phone with a slow clock can't take someone's place.
  const at = Math.max(time, 1 + Math.max(0, ...Object.values(s.players).map(p => p.at)));
  s.me = id;
  return s.players[id] = { id, rev: 1, g: s.room.g, dev, name: cleanName(name) || 'Player', at, bought: 0, sent: {}, lead: 0, left: 0 };
}
export const takeOver = (s, id, dev) => { s.me = id; return mine(s, dev, p => { if (p.left) p.left = p.lead = 0; }); };
export const leave = (s, dev) => mine(s, dev, p => { p.left = 1; })
export const claim = (s, dev) => mine(s, dev, p => { p.lead = topLead(s) + 1; });
export const buy = (s, n, dev) => (canAct(s) && (n === 10 || n === 20) ? mine(s, dev, p => { p.bought += n; }) : null);
export function send(s, to, n, dev) {
  if (!canAct(s) || to === s.me || !int(n) || n > fishes(s, s.me) || !active(s).some(p => p.id === to)) return null;
  return mine(s, dev, p => { p.sent[to] = (p.sent[to] || 0) + n; });
}
export const finish = s => (canAct(s) && isLeader(s) ? (s.room = roomDoc(s.room.g, 1)) : null);
export const again = s => (s.room?.end && isLeader(s) ? (s.room = roomDoc(s.room.g + 1)) : null);
