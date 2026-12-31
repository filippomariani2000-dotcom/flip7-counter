// The rule book of a game, opened from its menu. The texts are in rules/<game>.js, already in both languages,
// so translate="no" keeps lang.js away from them.
import { lang } from './lang.js';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function rulebook(texts) {
  const it = lang === 'it', { goal, parts, doubts } = texts[it ? 'it' : 'en'];
  return `<div class="rulebook" translate="no"><p><b>${esc(goal)}</b></p>${parts.map(([title, lines]) => `<h3>${esc(title)}</h3><ul>${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`).join('')}
    <h3>${it ? 'Dubbi frequenti' : 'Common doubts'}</h3>${doubts.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
}
