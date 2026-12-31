// French cards: names, suits and pictures. A card is 0..51: rank = c >> 2 (0 is a two, 12 an ace), suit = c & 3.
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUITS = ['♠', '♥', '♦', '♣'];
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
