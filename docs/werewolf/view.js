import { secretCard, paint, SIGNS } from '../party/cards.js';
import { ROLES, role, roles, alive, isAlive, choice, canPick, waiting } from './game.js';
const ICON = { w: '🐺', s: '🔮', d: '💊', v: '🧑‍🌾' }, COLOR = { w: '#54278f', s: '#0b6f7c', d: '#0b6b45', v: '#8a5a2b' };
const DUTY = { w: 'Every night, choose a victim with the other werewolves.', s: 'Every night, find out if one player is a werewolf.', d: 'Every night, protect one player, even yourself. Not the same one twice in a row.', v: 'You have no special power. Find the werewolves by talking.' };
let open = false, seen = '';
const narrates = x => x.st.nar === x.me, named = r => `${ICON[r]} ${ROLES[r]}`;
const buddies = x => Object.entries(roles(x.s)).filter(([id, r]) => r === 'w' && id !== x.me).map(([id]) => x.who(id)).join(', ');
const roleCard = x => { const r = role(x.s, x.me); return secretCard(open, `<span class="icon">${ICON[r]}</span><b>${ROLES[r]}</b><span>${DUTY[r]}</span>${r === 'w' && buddies(x) ? `<span>With you: ${buddies(x)}</span>` : ''}`, 'Tap to see your role'); };
const everyone = x => `<ul class="moves">${x.st.in.map(id => { const r = role(x.s, id), c = choice(x.s, id); return `<li><span>${x.who(id)}<small> · ${named(r)}${x.st.dead.includes(id) ? ' · dead' : ''}</small></span><b>${x.st.ph === 'night' && c ? `→ ${x.who(c)}` : x.st.ph === 'cards' && c ? '✓' : ''}</b></li>`; }).join('')}</ul>`;
const SCRIPT = ['Read out: everyone, close your eyes. Werewolves, wake up and choose a victim.', 'Then the seer and the doctor.', 'Everyone taps a name on their phone, so nobody can hear who is awake.'];
function night(x) {
  const r = role(x.s, x.me), mine = choice(x.s, x.me), ids = alive(x.s), found = r === 's' && mine;
  const title = { w: 'Choose a victim', s: found ? (role(x.s, mine) === 'w' ? `${x.who(mine)} is a werewolf!` : `${x.who(mine)} is not a werewolf`) : 'Whose role do you want to see?', d: 'Who do you protect?', v: 'Who do you suspect?' }[r];
  const picks = r === 'w' ? Object.fromEntries(ids.filter(id => id !== x.me && role(x.s, id) === 'w').map(id => [id, choice(x.s, id)])) : {};
  // No icons, colours or faded names here: from a distance every phone looks the same.
  return `<p class="big">${title}</p>${x.names('target', ids.filter(id => canPick(x.s, x.me, id) || (r === 'd' && id === x.st.guard)), { on: mine, off: id => !found && !canPick(x.s, x.me, id), note: id => Object.entries(picks).filter(e => e[1] === id).map(e => x.who(e[0])).join(', ') })}<p class="note">${r === 'v' ? 'This does nothing: it only hides who is awake.' : r === 's' ? (found ? 'Keep it to yourself, or not.' : 'One player each night.') : r === 'w' ? 'You can change until the night ends. If you disagree, chance decides.' : 'You can change until the night ends.'}</p>`;
}
const died = (x, id) => `${id === x.me ? 'It is you.' : ''} ${x.t.opts.show ? (role(x.s, id) === 'w' ? 'They were a werewolf!' : `They were: ${ROLES[role(x.s, id)].toLowerCase()}`) : ''}`;
export default {
  title: 'Werewolf', emblem: '🐺', unit: 'points', begin: 'Deal the roles', about: 'Secret roles on every phone. Find the werewolves before they eat you all.',
  how: ['Every phone gets a secret role: werewolf, seer, doctor or villager.', 'At night the werewolves choose a victim, the seer checks one player and the doctor protects one. Everyone taps a name, so nobody can tell who is awake.', 'In the morning you find out who died. Talk, then vote: the player with the most votes is out. A tie saves everyone.', 'The village wins when no werewolf is left. The werewolves win when they are as many as the others.', 'The leader can narrate and see everything, or play too: choose it in the options.'],
  once: ['night', 'dawn', 'tovote', 'closevote'],
  head(x) {
    const st = x.st; if (seen !== st.x) { seen = st.x; open = false; }
    const out = st.out && x.who(st.out);
    return { cards: '<h1>Look at your role</h1><p class="where">Do not show it to anyone</p>', night: `<h1>🌙 Night ${st.day}</h1><p class="where">Everyone taps a name</p>`,
      dawn: `<p class="where">Morning ${st.day}</p><h1>${out ? `${out} did not survive the night` : 'Nobody died tonight'}</h1><p class="where">${out ? died(x, st.out) : ''}</p>`, vote: '<h1>Who is a werewolf?</h1><p class="where">Vote for someone to send away</p>',
      dusk: `<h1>${out ? `${out} is sent away` : 'Nobody is sent away'}</h1><p class="where">${out ? died(x, st.out) : ''}</p>`, over: `<h1>${st.win === 'w' ? '🐺 The werewolves win' : 'The village wins'}</h1><p class="where">${out ? `${out} was the last to go` : ''}</p>` }[st.ph];
  },
  body(x) {
    const st = x.st, on = st.in.includes(x.me), up = isAlive(x.s, x.me);
    if (st.ph === 'over') return everyone(x);
    const votes = st.ph === 'dusk' && st.list?.length ? `<ul class="votes hide3">${st.list.map(([id, n]) => `<li style="--w:${100 * n / st.list[0][1]}%"><span>${id === 'none' ? '<span>Nobody</span>' : x.who(id)}<small>${Object.entries(st.by).filter(e => e[1] === id).map(e => x.who(e[0])).join(', ')}</small></span><b>${n}</b></li>`).join('')}</ul>` : '';
    if (narrates(x)) return `${st.ph === 'night' ? `<div class="say">${SCRIPT.map(l => `<p>${l}</p>`).join('')}</div>` : ''}${votes}<h2>What only you see</h2>${everyone(x)}`;
    if (!on) return `<p>You join from the next game.</p>${votes}`;
    if (!up) return `<div class="say">You are out. Watch, and do not tell what you know.</div>${votes}`;
    const mine = choice(x.s, x.me);
    if (st.ph === 'cards') return `${roleCard(x)}${mine ? '<p class="big">Ready. Wait for the others.</p>' : x.btn('target', 'I know my role', '', 'ok')}`;
    if (st.ph === 'night') return night(x);
    if (st.ph === 'vote') return `${x.names('target', alive(x.s).filter(id => id !== x.me), { on: mine })}<button type="button" class="btn ${mine === 'none' ? '' : 'soft'}" data-do="target" data-arg="none">Nobody</button><p class="note">You can change your vote until it closes.</p>`;
    return `${st.ph === 'dawn' ? '<p class="big">Talk about it: who is a werewolf?</p>' : votes}${roleCard(x)}`;
  },
  bar(x) {
    const st = x.st, tapHint = !x.flat && isAlive(x.s, x.me) && st.ph !== 'over' ? (open ? `<p>${DUTY[role(x.s, x.me)]}</p>${role(x.s, x.me) === 'w' && buddies(x) ? `<p>With you: ${buddies(x)}</p>` : ''}` : '<p>Tap the table to see your role</p>') : ''; if (!x.boss) return tapHint;
    const all = alive(x.s).length, n = all - waiting(x.s).length;
    return tapHint + { cards: x.btn('night', `Start the night (${n} of ${all} ready)`), night: x.btn('dawn', `Wake up the village (${n} of ${all} ready)`, n < all ? 'soft' : ''), dawn: x.btn('tovote', 'Start the vote'), vote: x.btn('closevote', `Close the vote (${n} of ${all} have voted)`, n < all ? 'soft' : ''), dusk: x.btn('night', 'Start the night'), over: x.btn('begin', 'Next game') }[st.ph];
  },
  hud(x) { const st = x.st, out = st.out && x.who(st.out); return [{ cards: 'Look at your role', night: `🌙 Night ${st.day}`, dawn: `Morning ${st.day}`, vote: 'Who is a werewolf?', dusk: `Evening ${st.day}`, over: st.win === 'w' ? 'The werewolves win' : 'The village wins' }[st.ph], st.ph === 'dawn' ? (out ? `${out} did not survive the night` : 'Nobody died tonight') : st.ph === 'dusk' ? (out ? `${out} is sent away` : 'Nobody is sent away') : '']; },
  note(x, id) {
    const st = x.st, dead = st.in.includes(id) && !isAlive(x.s, id), ready = isAlive(x.s, id) && choice(x.s, id);
    return { out: dead, text: id === st.nar ? 'narrator' : !st.in.includes(id) ? 'waiting for the next game' : dead ? ['dead', (x.t.opts.show || st.ph === 'over') && ROLES[role(x.s, id)].toLowerCase()].filter(Boolean).join(' · ') : ['cards', 'night'].includes(st.ph) ? (ready ? 'ready' : 'is thinking') : st.ph === 'vote' ? (ready ? 'has voted' : 'is thinking') : '' };
  },
  line(x, [k, a, n, r]) {
    const was = r && ROLES[r] ? ` · ${ROLES[r].toLowerCase()}` : '';
    return { start: () => `New game: ${a} players, ${n} ${n === 1 ? 'werewolf' : 'werewolves'}`, killed: () => `Night ${n} · ${x.who(a)} did not survive the night${was}`, quiet: () => `Night ${a} · Nobody died tonight`, voted: () => `Day ${n} · ${x.who(a)} is sent away${was}`, nobody: () => `Day ${a} · Nobody is sent away`, win: () => (a === 'w' ? 'The werewolves win' : 'The village wins') }[k]?.();
  },
  hear(x, a, b) { if (!b || a?.ph === b.ph) return; if (b.ph === 'cards') x.sound('deal'); else if (b.ph === 'over') x.sound((role(x.s, x.me) === 'w') === (b.win === 'w') ? 'win' : 'lose'); else if (b.out) x.sound('lose'); else x.sound('turn'); },
  act: {
    peek(x) { open = !open; x.draw(); }, night: x => x.push(x.G.night(x.s)), dawn: x => x.push(x.G.dawn(x.s)), tovote: x => x.push(x.G.openVote(x.s)), closevote: x => x.push(x.G.closeVote(x.s)),
    target(x, id) { // the seer's choice can't be taken back, so it is confirmed
      if (x.st.ph === 'cards') open = false;
      if (x.st.ph === 'night' && role(x.s, x.me) === 's') return choice(x.s, x.me) ? null : x.confirm(`Check ${x.who(id)}?`, '<span data-stale>You can check only one player each night.</span>', 'check', 'Check', '', id);
      x.say(id);
    },
    check(x, id) { x.closeSheet(); if (x.st.ph === 'night' && !choice(x.s, x.me)) x.say(id); },
  },
  three: {
    people: true, tap(x) { if (isAlive(x.s, x.me) && x.st.ph !== 'over') { open = !open; x.draw(); } },
    room: () => ({ game: 'werewolf', ratio: 1.4, paint, signs: SIGNS }),
    state(x) {
      const st = x.st, over = st.ph === 'over', tell = id => { const r = role(x.s, id); return `${ICON[r]}|${ROLES[r]}|${COLOR[r]}`; };
      return { me: x.me, hand: st.x.slice(0, 40), live: true, show: true, night: st.ph === 'night', pot: 0, board: [], won: over ? { key: st.x.slice(0, 20) + st.day, by: Object.fromEntries(st.in.map(id => [id, (role(x.s, id) === 'w') === (st.win === 'w') ? 1 : 0])), plain: 1 } : null,
        seats: x.C.seats(x.s).map(p => { const on = st.in.includes(p.id), up = isAlive(x.s, p.id), n = st.ph === 'dusk' && st.list?.find(e => e[0] === p.id)?.[1]; return { id: p.id, ko: on && !up ? 'OUT' : '', html: x.esc(p.name), look: p.look, chips: 0, label: p.id === st.nar ? 'narrator' : on && !up ? 'dead' : '', bet: 0, folded: on && !up, away: !on, turn: ['dawn', 'dusk'].includes(st.ph) && st.out === p.id, cool: false, sweat: false,
          state: n ? `${n} ${n === 1 ? 'vote' : 'votes'}` : ['cards', 'night', 'vote'].includes(st.ph) && up && choice(x.s, p.id) ? '<span class="up">ready</span>' : '', cards: !on ? null : over || (on && !up && x.t.opts.show) || (p.id === x.me && open) ? [tell(p.id)] : [null] }; }) };
    },
  },
};
