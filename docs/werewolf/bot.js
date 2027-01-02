// How a bot plays werewolf: it can't talk, it only taps. It knows its own role, the other wolves if it is one, the
// roles of the dead when they are shown, the last vote and, as the seer, only the players it has checked itself.
// Easy: mostly by chance. Normal: wolves agree on a victim, the seer remembers, the village follows what is public.
import * as C from '../party/core.js';
import { role, alive, isAlive, choice, canPick } from './game.js';
export const NOTE = "Bots don't talk: they only choose and vote.";
const seen = new Map(); // on the leader's phone: what each bot seer has checked, by game and seat
const memory = (s, id) => {
  const key = `${s.code} ${s.table.log.findLast(e => e[1] === 'start')?.[0]} ${id}`;
  if (!seen.has(key)) { if (seen.size > 100) seen.clear(); seen.set(key, new Map()); } // night → player
  return seen.get(key);
};
// The same for every bot, from public things only: so that they can pile on one name without talking.
const order = (st, id) => { let h = 2166136261; for (const c of `${id} ${st.day} ${st.in.join('')}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const top = (st, list, score) => [...list].sort((a, b) => score(b) - score(a) || order(st, a) - order(st, b))[0];
/** How much the last vote says against a player: what anybody at the table can work out. */
function suspicion(s, id, me) {
  const st = s.table.st, by = st.by || {}; let v = 0;
  const shown = p => (s.table.opts.show && p && p !== 'none' && st.dead.includes(p) ? role(s, p) : null);
  const mine = shown(by[id]); if (mine) v += mine === 'w' ? -4 : 2; // voted for a wolf, or against a friend
  for (const [from, to] of Object.entries(by)) {
    if (to !== id) continue;
    const r = shown(from); if (r) v += r === 's' ? 6 : r === 'w' ? -2 : 1; // what the dead were after
    else if (st.dead.includes(from)) v += 1;
    if (from === me) v += 0.5;
  }
  if (by[id] === me) v += 1;
  return v;
}
function pick(s, id, level) {
  const st = s.table.st, r = role(s, id), vote = st.ph === 'vote';
  const ids = alive(s).filter(v => v !== id && canPick(s, id, v));
  const nights = r === 's' ? memory(s, id) : null; // at night only the earlier ones count: asking twice changes nothing
  const checked = nights && new Set([...nights].filter(([day]) => vote || day < st.day).map(e => e[1]));
  if (!vote) {
    if (r === 's') {
      const fresh = ids.filter(v => !checked.has(v)), list = fresh.length ? fresh : ids;
      const v = level === 1 ? C.oneOf(list) : top(st, list, p => suspicion(s, p, id) + C.rand(3));
      nights.set(st.day, v); return v;
    }
    if (r === 'w') {
      if (level === 1) return C.oneOf(ids);
      const pack = alive(s).filter(w => w !== id && role(s, w) === 'w');
      const said = pack.sort((a, b) => !!C.isBot(s, a) - !!C.isBot(s, b)).map(w => choice(s, w)).find(v => v && ids.includes(v)); // a person first
      // else whoever was after a wolf; the same answer for every wolf
      return said || top(st, ids, p => (role(s, st.by?.[p]) === 'w' ? 1 : 0));
    }
    if (r === 'd') { // the doctor may protect themself
      const all = alive(s).filter(v => canPick(s, id, v));
      if (level === 1) return C.oneOf(all);
      const hunter = ids.find(p => s.table.opts.show && st.dead.includes(st.by?.[p]) && role(s, st.by[p]) === 'w');
      return hunter || (all.includes(id) && C.rand(2) ? id : C.oneOf(all));
    }
    return C.oneOf(ids);
  }
  if (level === 1) {
    const wolf = checked && [...checked].find(v => ids.includes(v) && role(s, v) === 'w');
    if (wolf && !C.rand(3)) return wolf;
    return C.rand(6) ? C.oneOf(ids) : 'none';
  }
  let list = r === 'w' ? ids.filter(v => role(s, v) !== 'w') : ids;
  if (checked) {
    const wolf = [...checked].find(v => ids.includes(v) && role(s, v) === 'w'); if (wolf) return wolf;
    const unsure = list.filter(v => !checked.has(v)); if (unsure.length) list = unsure;
  }
  if (!list.length) list = ids;
  return C.rand(8) ? top(st, list, p => suspicion(s, p, id)) : C.oneOf(list);
}
export function bot(s, id, level) {
  const st = s.table?.st; if (!['cards', 'night', 'vote'].includes(st?.ph) || !isAlive(s, id) || choice(s, id)) return null;
  return C.putBot(s, id, st.ph === 'cards' ? 'ok' : pick(s, id, level));
}
