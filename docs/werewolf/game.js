// Werewolf. The phones deal the roles and take the choices of the night; the leader runs the village,
// either as a narrator who sees everything or as an ordinary player who only taps "next".
import * as C from '../party/core.js';
/** 2 at a normal table of 8 to 15, then one more for every 4 above 15. about.js tells the players. */
export const wolves = n => (n < 8 ? 1 : n <= 15 ? 2 : 2 + Math.ceil((n - 15) / 4));
export const MIN = 4;
export const OPTS = {
  nar: { label: 'The leader', def: 1, vals: [[1, 'Narrates and sees everything'], [0, 'Plays too']] },
  wolves: { label: 'Werewolves', def: 0, vals: [[0, 'Automatic'], [1, '1'], [2, '2'], [3, '3'], [4, '4']] },
  seer: { label: 'Seer', def: 1, vals: [[1, 'Yes'], [0, 'No']] },
  doctor: { label: 'Doctor', def: 1, vals: [[1, 'Yes'], [0, 'No']] },
  show: { label: 'Role of the dead', def: 1, vals: [[1, 'Shown'], [0, 'Secret']] },
};
export const ROLES = { w: 'Werewolf', s: 'Seer', d: 'Doctor', v: 'Villager' };
/** As many werewolves as the rules suggest, and always fewer than half. */
export const wolfCount = (n, want) => Math.max(1, Math.min(want || wolves(n), Math.floor((n - 1) / 2)));
export const players = s => C.seats(s).map(p => p.id).filter(id => !(s.table.opts.nar && id === C.leader(s)));
export function start(s) {
  const ids = players(s); if (!C.isLeader(s) || ids.length < MIN) return null;
  return C.change(s, t => {
    const o = t.opts, deck = [...Array(wolfCount(ids.length, o.wolves)).fill('w'), ...(o.seer ? ['s'] : []), ...(o.doctor ? ['d'] : [])];
    while (deck.length < ids.length) deck.push('v');
    const cards = C.shuffle(deck);
    t.st = C.ask({ ph: 'cards', day: 0, in: ids, x: C.hide(s, Object.fromEntries(ids.map((id, i) => [id, cards[i]]))), dead: [], nar: o.nar ? s.me : null, wolves: deck.filter(r => r === 'w').length });
    C.note(t, 'start', ids.length, t.st.wolves);
  });
}
export const roles = s => C.peek(s, s.table?.st?.x) || {};
export const role = (s, id) => roles(s)[id] || null;
/** Alive and still at the table. */
export const alive = s => { const st = s.table?.st; return st?.in ? st.in.filter(id => !st.dead.includes(id) && C.here(s, id)) : []; };
export const isAlive = (s, id) => alive(s).includes(id);
/** What a player chose tonight, or their vote; 'none' is a vote for nobody. */
export function choice(s, id) {
  const v = C.answer(s, id), st = s.table?.st; if (!isAlive(s, id) || typeof v !== 'string') return null;
  if (st.ph === 'cards') return v === 'ok' ? v : null;
  if (st.ph === 'vote' && v === 'none') return v;
  return isAlive(s, v) && canPick(s, id, v) ? v : null;
}
export function canPick(s, id, v) {
  const st = s.table.st, r = role(s, id); if (!isAlive(s, v)) return false;
  if (st.ph === 'vote') return v !== id;
  if (r === 'w') return role(s, v) !== 'w';
  if (r === 'd') return v !== st.guard; // not the same person two nights in a row
  return v !== id;
}
export const waiting = s => alive(s).filter(id => !choice(s, id));
function check(s, t) { // has one side won?
  const st = t.st, r = roles(s), up = st.in.filter(id => !st.dead.includes(id) && C.here(s, id)), w = up.filter(id => r[id] === 'w').length;
  const win = !w ? 'v' : w * 2 >= up.length ? 'w' : null; if (!win) return false;
  st.ph = 'over'; st.win = win; st.roles = r; delete st.k; C.note(t, 'win', win);
  for (const id of st.in) if ((r[id] === 'w') === (win === 'w')) C.add(t, id, 1);
  return true;
}
export const night = s => (C.isLeader(s) && ['cards', 'dusk'].includes(s.table.st?.ph) ? C.change(s, t => { if (check(s, t)) return; const st = C.ask(t.st); st.ph = 'night'; st.day++; st.out = null; }) : null);
export function dawn(s) {
  if (!C.isLeader(s) || s.table.st?.ph !== 'night') return null;
  return C.change(s, t => {
    const st = t.st, up = alive(s), r = roles(s), wolf = C.count(up.filter(id => r[id] === 'w').map(id => choice(s, id))).top;
    const prey = wolf.length ? C.oneOf(wolf) : null, doc = up.find(id => r[id] === 'd'), guard = doc ? choice(s, doc) : null;
    st.guard = guard; st.out = prey && prey !== guard ? prey : null; st.ph = 'dawn'; delete st.k;
    if (st.out) { st.dead.push(st.out); C.note(t, 'killed', st.out, st.day, t.opts.show ? r[st.out] : ''); } else C.note(t, 'quiet', st.day);
    check(s, t);
  });
}
export const openVote = s => (C.isLeader(s) && s.table.st?.ph === 'dawn' ? C.change(s, t => { if (check(s, t)) return; C.ask(t.st).ph = 'vote'; }) : null);
export function closeVote(s) {
  if (!C.isLeader(s) || s.table.st?.ph !== 'vote') return null;
  return C.change(s, t => {
    const st = t.st, r = roles(s), by = Object.fromEntries(alive(s).map(id => [id, choice(s, id)]).filter(e => e[1])), { list, top } = C.count(Object.values(by));
    st.by = by; st.list = list; st.out = top.length === 1 && top[0] !== 'none' ? top[0] : null; st.ph = 'dusk'; delete st.k;
    if (st.out) { st.dead.push(st.out); C.note(t, 'voted', st.out, st.day, t.opts.show ? r[st.out] : ''); } else C.note(t, 'nobody', st.day);
    check(s, t);
  });
}
