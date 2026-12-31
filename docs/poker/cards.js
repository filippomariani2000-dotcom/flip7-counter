// Cards on the phones. A card is 0..51: rank = c >> 2 (0 is a two, 12 an ace), suit = c & 3.
// The dealing phone shuffles and locks each player's two cards with that player's own public key,
// so the other phones can't read them. A big table uses more than one pack, so the same card can come out twice.
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUITS = ['♠', '♥', '♦', '♣'];
const NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush', 'Five of a kind'];

export function shuffle(packs = 1) {
  const d = Array.from({ length: 52 * packs }, (_, i) => i % 52), r = new Uint32Array(1);
  for (let i = d.length - 1; i > 0; i--) {
    const limit = 2 ** 32 - (2 ** 32 % (i + 1)); // no card is favoured
    do crypto.getRandomValues(r); while (r[0] >= limit);
    const j = r[0] % (i + 1); [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
function five(cards) {
  const ranks = cards.map(c => c >> 2).sort((a, b) => b - a);
  const flush = cards.every(c => (c & 3) === (cards[0] & 3));
  const count = {}; for (const r of ranks) count[r] = (count[r] || 0) + 1;
  const groups = Object.entries(count).map(([r, n]) => [n, +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const wheel = ranks.join() === '12,3,2,1,0'; // ace to five
  const straight = groups.length === 5 && (ranks[0] - ranks[4] === 4 || wheel);
  const cat = groups[0][0] === 5 ? 9 : straight && flush ? 8 : groups[0][0] === 4 ? 7 : groups[0][0] === 3 && groups[1][0] === 2 ? 6 : flush ? 5 : straight ? 4
    : groups[0][0] === 3 ? 3 : groups[0][0] === 2 && groups[1][0] === 2 ? 2 : groups[0][0] === 2 ? 1 : 0;
  const kick = straight ? [wheel ? 3 : ranks[0]] : cat === 5 ? ranks : groups.map(g => g[1]); // a flush with a pair in it still goes by the highest cards
  return [0, 1, 2, 3, 4].reduce((v, i) => v * 15 + (kick[i] ?? 0), cat);
}
/** Strength of the best five out of five to seven cards: higher wins. */
export function score(cards) {
  if (cards.length === 5) return five(cards);
  return Math.max(...cards.map((_, i) => score(cards.filter((__, j) => j !== i))));
}
export const handName = v => NAMES[Math.floor(v / 15 ** 5)];

/* ---------- locking a player's cards ---------- */
const P = { name: 'ECDH', namedCurve: 'P-256' };
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export async function newKey() {
  const k = await crypto.subtle.generateKey(P, true, ['deriveKey']);
  return { priv: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) };
}
const shared = async (priv, pub, use) => crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', un64(pub), P, false, []) }, priv, { name: 'AES-GCM', length: 256 }, false, [use]);
export async function lock(pub, cards) {
  const once = await crypto.subtle.generateKey(P, true, ['deriveKey']), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await shared(once.privateKey, pub, 'encrypt'), new Uint8Array(cards));
  return [b64(await crypto.subtle.exportKey('raw', once.publicKey)), b64(iv), b64(ct)].join('.');
}
export async function unlock(priv, box) {
  try {
    const [pub, iv, ct] = box.split('.'), key = await crypto.subtle.importKey('jwk', priv, P, false, ['deriveKey']);
    const out = [...new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(iv) }, await shared(key, pub, 'decrypt'), un64(ct)))];
    return out.length === 2 && out.every(c => c < 52) ? out : null;
  } catch { return null; }
}

/** Pictures for the 3D room: a card (null is the back) and the four suits for the walls. */
export function paint(c) {
  const e = document.createElement('canvas'); e.width = 200; e.height = 280; const x = e.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 200, 280); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (c == null) {
    x.fillStyle = '#d63b2f'; x.beginPath(); x.roundRect(12, 12, 176, 256, 12); x.fill(); x.clip(); x.strokeStyle = '#f2958c'; x.lineWidth = 5; x.beginPath();
    for (let i = -280; i < 480; i += 28) { x.moveTo(i, 0); x.lineTo(i + 280, 280); x.moveTo(i, 280); x.lineTo(i + 280, 0); } x.stroke(); return e;
  }
  x.fillStyle = [1, 2].includes(c & 3) ? '#d63b2f' : '#102a3a'; x.font = '900 118px Nunito,system-ui,sans-serif'; x.fillText(RANKS[c >> 2], 100, 84, 180); x.font = '130px system-ui,sans-serif'; x.fillText(SUITS[c & 3] + '\uFE0E', 100, 204); return e;
}
export const SIGNS = SUITS.map((t, i) => x => { x.fillStyle = [1, 2].includes(i) ? '#d63b2f' : '#102a3a'; x.font = '120px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t + '\uFE0E', 0, 6); });
