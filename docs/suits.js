// Suits are always shown as symbols, never by name, with the number or figure right beside them: 7♥, K♠, 7[coins], R[coins].
// French suits are written as the characters ♠ ♥ ♦ ♣. Italian ones as [cups] [coins] [swords] [clubs], the same in both languages;
// the figures are F C R, as in the corner of the cards. lang.js calls drawSuits on every text that reaches the screen, so the
// games only write the text. Where a picture can't go (aria-label, <option>), suitWords spells it out; use it for WhatsApp too.
const KEYS = ['cups', 'coins', 'swords', 'clubs'], TOKEN = /([1-7FCR]?)\[(cups|coins|swords|clubs)\]/g, FRENCH = /([♠♥♦♣])(?!\uFE0E)/g;
const WORDS = { en: { of: 'of', suit: KEYS, 1: 'ace', F: 'jack', C: 'knight', R: 'king' }, it: { of: 'di', suit: ['coppe', 'denari', 'spade', 'bastoni'], 1: 'asso', F: 'fante', C: 'cavallo', R: 're' } };
/** An Italian card, 0 to 39, as text. */
export const italian = c => `${'1234567FCR'[c % 10]}[${KEYS[Math.floor(c / 10)]}]`;
/** The text without its suits and cards, to see if there is anything to translate. */
export const bare = t => t.replace(TOKEN, '');
export const suitWords = (t, lang) => t.replace(TOKEN, (all, n, k) => { const w = WORDS[lang === 'it' ? 'it' : 'en'], s = w.suit[KEYS.indexOf(k)]; return n ? `${w[n] || n} ${w.of} ${s}` : s; });
let styled = false;
function pictures() {
  if (styled) return; styled = true;
  const sheet = document.head.appendChild(document.createElement('style'));
  sheet.append('.su{white-space:nowrap}.su i{display:inline-block;width:1.15em;height:1.15em;margin:0 .04em;vertical-align:-.22em;background:center/contain no-repeat}');
  import('./chips/carte.js').then(({ SIGNS }) => SIGNS.forEach((draw, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 132; const x = c.getContext('2d'); x.translate(66, 66); draw(x);
    sheet.append(`.su-${KEYS[i]}{background-image:url(${c.toDataURL()})!important}`);
  })).catch(() => { styled = false; });
}
/** Puts the pictures into one piece of text on the page. Returns the new pieces of text, which need no translation. */
export function drawSuits(node, lang) {
  const t = node.data, french = t.replace(FRENCH, '$1\uFE0E');
  if (french !== t) node.data = french; // else some phones show an emoji
  if (!t.includes('[') || !node.parentNode) return [node];
  if (node.parentNode.nodeName === 'OPTION') { node.data = suitWords(french, lang); return [node]; }
  const parts = [], texts = []; let at = 0;
  for (const m of french.matchAll(TOKEN)) {
    const s = document.createElement('span'), i = document.createElement('i'), own = document.createTextNode(m[1]); s.className = 'su'; i.className = `su-${m[2]}`;
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', suitWords(m[0], lang)); s.setAttribute('translate', 'no'); s.append(own, i);
    if (m.index > at) texts.push(document.createTextNode(french.slice(at, m.index)));
    if (m.index > at) parts.push(texts.at(-1)); parts.push(s); at = m.index + m[0].length;
  }
  if (!parts.length) return [node];
  if (at < french.length) { texts.push(document.createTextNode(french.slice(at))); parts.push(texts.at(-1)); }
  pictures(); node.replaceWith(...parts); return texts;
}
