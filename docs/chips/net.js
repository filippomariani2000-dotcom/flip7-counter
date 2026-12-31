// Phone-to-phone sync without a server of our own.
// Every phone connects to several free public MQTT relays at once and publishes small
// encrypted documents (one for the room, one per player). Relays keep the latest copy for a
// day, so late joiners catch up at once, and any single relay may fail without anyone noticing.
const RELAYS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://mqtt.eclipseprojects.io:443/mqtt', // port 443 gets through strict Wi-Fi
];
const KEEP = 86400; // seconds a relay may keep a document
const te = new TextEncoder(), td = new TextDecoder();

const relays = () => { try { return JSON.parse(localStorage.getItem('chips.relays')) || RELAYS; } catch { return RELAYS; } };

// --- the few MQTT 5 packets we need ---
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) {
  const len = []; let n = body.length;
  do { let d = n % 128; n = n >> 7; len.push(n ? d | 128 : d); } while (n);
  const out = new Uint8Array(1 + len.length + body.length);
  out[0] = type; out.set(len, 1); out.set(body, 1 + len.length);
  return out;
}
function varint(b, i) {
  let v = 0, m = 1, d;
  do { if (i >= b.length) return null; d = b[i++]; v += (d & 127) * m; m *= 128; } while (d & 128);
  return [v, i];
}

class Relay {
  constructor(url, topic, on) {
    Object.assign(this, { url, topic, on, up: false, tries: 0, seen: new Map(), shut: false });
    this.open();
  }
  open() {
    if (this.shut) return;
    clearTimeout(this.retry); this.buf = new Uint8Array(0); this.rx = Date.now(); this.seen.clear();
    let ws;
    try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return this.later(); }
    ws.binaryType = 'arraybuffer';
    this.dead = setTimeout(() => this.drop(ws), 9000);
    ws.onopen = () => {
      const id = 'fg' + [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(36)).join('').slice(0, 16);
      ws.send(packet(0x10, [...str('MQTT'), 5, 2, 0, 45, 0, ...str(id)]));
    };
    ws.onmessage = e => { if (ws === this.ws) this.feed(new Uint8Array(e.data)); };
    ws.onclose = ws.onerror = () => this.drop(ws);
  }
  drop(ws) {
    if (ws !== this.ws) return;
    this.ws = null; clearTimeout(this.dead); clearInterval(this.beat);
    ws.onclose = ws.onerror = ws.onmessage = ws.onopen = null; try { ws.close(); } catch {}
    if (this.up) { this.up = false; this.on.status(); }
    this.later();
  }
  later() {
    if (this.shut) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.open(), Math.min(30000, 700 * 2 ** this.tries++) * (.7 + Math.random() * .6));
  }
  feed(chunk) {
    this.rx = Date.now();
    const b = new Uint8Array(this.buf.length + chunk.length);
    b.set(this.buf); b.set(chunk, this.buf.length);
    let i = 0;
    while (i < b.length) {
      const v = varint(b, i + 1);
      if (!v || v[1] + v[0] > b.length) break;
      this.packet(b[i], b.subarray(v[1], v[1] + v[0]));
      i = v[1] + v[0];
    }
    this.buf = b.slice(i);
  }
  packet(head, b) {
    const type = head >> 4;
    if (type === 2) {
      if (b[1]) return this.drop(this.ws);
      this.ws.send(packet(0x82, [0, 1, 0, ...str(this.topic + '/#'), 0]));
    } else if (type === 9) {
      clearTimeout(this.dead); this.up = true; this.tries = 0;
      this.beat = setInterval(() => this.ping(9000), 20000);
      this.on.status(); this.on.ready(this);
    } else if (type === 3) {
      const n = b[0] << 8 | b[1], name = td.decode(b.subarray(2, 2 + n));
      const p = varint(b, 2 + n);
      if (p) this.on.message(this, name.slice(this.topic.length + 1), b.slice(p[1] + p[0]));
    }
  }
  ping(wait) {
    const ws = this.ws; if (!ws || !this.up) return;
    const sent = Date.now(); this.raw(packet(0xC0, []));
    setTimeout(() => { if (ws === this.ws && this.rx < sent) { this.drop(ws); this.wake(); } }, wait);
  }
  raw(p) { try { if (this.ws?.readyState === 1) this.ws.send(p); } catch {} }
  send(sub, bytes, keep) {
    if (!this.up) return;
    const props = keep ? [5, 2, KEEP >> 24 & 255, KEEP >> 16 & 255, KEEP >> 8 & 255, KEEP & 255] : [0];
    this.raw(packet(keep ? 0x31 : 0x30, [...str(this.topic + '/' + sub), ...props, ...bytes]));
  }
  wake() { this.tries = 0; if (this.up) this.ping(2500); else if (!this.ws) this.open(); }
  close() { this.shut = true; clearTimeout(this.retry); const ws = this.ws; if (ws) { this.raw(packet(0xE0, [])); this.drop(ws); } }
}

async function secrets(code) {
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('poker-chips-v1'), iterations: 150000 }, base, 384));
  return {
    topic: 'pokerchips/' + [...bits.slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join(''),
    key: await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']),
  };
}

/**
 * Joins the room for `code`. docs() lists the documents this phone holds ({id,rev,...});
 * onDoc(doc) gets every document that arrives; onStatus(n) the number of relays connected.
 */
export async function joinRoom(code, { docs, onDoc, onStatus, onBeat }) {
  if (!globalThis.crypto?.subtle) throw new Error('insecure');
  const { topic, key } = await secrets(code), dev = Math.random().toString(36).slice(2, 10);
  const seal = async o => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
  };
  const unseal = async b => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))));

  // Re-send whatever this relay has not echoed back yet: that makes every tap arrive eventually.
  async function sync(r) {
    for (const d of docs()) if (r.up && (r.seen.get(d.id) || 0) < d.rev) r.send(d.id, await seal(d), true);
  }
  const on = {
    status: () => onStatus(list.filter(r => r.up).length),
    // Let the relay hand over its kept copies first, then tell the others what we still lack.
    ready(r) {
      setTimeout(async () => r.send('hi', await seal({ hi: dev, have: Object.fromEntries(docs().map(d => [d.id, d.rev])) })), 700);
      setTimeout(() => sync(r), 900);
    },
    async message(r, sub, bytes) {
      if (bytes.length < 29 || bytes.length > 60000) return;
      let o; try { o = await unseal(bytes); } catch { return; }
      if (sub === 'hi') {
        // A newcomer: repeat only what it lacks, unless another phone does it first.
        if (o.hi === dev) return;
        const lacks = docs().filter(d => !((o.have?.[d.id] || 0) >= d.rev));
        for (const d of lacks) r.seen.delete(d.id);
        if (lacks.length) setTimeout(() => sync(r), 200 + Math.random() * 1000);
      } else if (sub === 'beat') {
        onBeat(o);
      } else if (o?.id === sub) {
        r.seen.set(sub, Math.max(r.seen.get(sub) || 0, +o.rev || 0));
        onDoc(o);
      }
    },
  };
  const list = [];
  for (const u of relays()) list.push(new Relay(u, topic, on));
  const tick = setInterval(() => list.forEach(sync), 5000);
  const wake = () => { if (document.visibilityState === 'visible') list.forEach(r => r.wake()); };
  document.addEventListener('visibilitychange', wake);
  addEventListener('online', wake); addEventListener('pageshow', wake);
  return {
    async beat(o) { const b = await seal(o); list.forEach(r => r.send('beat', b, false)); },
    /** True once a relay has this document or a newer one. */
    sent: d => list.some(r => r.up && (r.seen.get(d.id) || 0) >= d.rev),
    async publish(doc) { const b = await seal(doc); list.forEach(r => r.send(doc.id, b, true)); },
    close() {
      clearInterval(tick); list.forEach(r => r.close());
      document.removeEventListener('visibilitychange', wake);
      removeEventListener('online', wake); removeEventListener('pageshow', wake);
    },
  };
}
