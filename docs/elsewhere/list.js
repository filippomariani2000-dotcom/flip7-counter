// Games sold by others, played on their official site or app. We only link there and draw a QR code: no logos, art or rules. No DOM.
const BGA = 'https://en.boardgamearena.com/gamepanel?game=';
export const ELSEWHERE = {
  wonders: { name: '7 Wonders', icon: '🏛️', color: '#7a5c12', url: `${BGA}sevenwonders`, bga: true },
  agricola: { name: 'Agricola', icon: '🌾', color: '#3f6212', url: `${BGA}agricola`, bga: true },
  pandemic: { name: 'Pandemic', icon: '🌍', color: '#155e75', url: `${BGA}pandemic`, bga: true },
  viticulture: { name: 'Viticulture', icon: '🍇', color: '#701a75', url: `${BGA}viticulture`, bga: true },
  loveletter: { name: 'Love Letter', icon: '💌', color: '#be123c', url: `${BGA}loveletter`, bga: true },
  cluedo: { name: 'Cluedo', icon: '🔍', color: '#312e81', url: 'https://www.marmaladegamestudio.com/games/clue', maker: 'Marmalade' }, // not on Board Game Arena: its own app
  catan: { name: 'Catan', icon: '🐑', color: '#9a3412', url: `${BGA}catan`, bga: true },
  root: { name: 'Root', icon: '🦊', color: '#166534', url: 'https://www.direwolfdigital.com/root/', maker: 'Dire Wolf', password: true }, // its own app
};
/** The Board Game Arena link inside what was pasted (a share message may have words around it), or null. */
export function tableLink(text) {
  for (const [found] of String(text).matchAll(/(?:https?:\/\/|(?<![\w.@-])(?=(?:[a-z]+\.)?boardgamearena\.com\/))[^\s<>"]+/gi)) {
    try {
      const u = new URL(/^http/i.test(found) ? found : `https://${found}`);
      if (/(^|\.)boardgamearena\.com$/.test(u.hostname) && !u.username && !u.port && u.pathname.length > 1) { u.protocol = 'https:'; return u.href; }
    } catch {}
  }
  return null;
}
