// Keeps labels and chips off the cards. Boxes are { x0, y0, x1, y1 } in screen pixels. No DOM.
export const box = (x, y, w, h) => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 });
/** The area two boxes share. */
export const shared = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
export const covers = (a, list) => list.reduce((n, b) => n + shared(a, b), 0);
// Places to try around the wanted one, the nearest first; below counts as a little nearer than above.
const STEP = 7, AROUND = [];
for (let i = -26; i <= 26; i++) for (let j = -26; j <= 26; j++) AROUND.push([i * STEP, j * STEP, Math.hypot(i * STEP, j * STEP * (j < 0 ? 1.15 : 1))]);
AROUND.sort((a, b) => a[2] - b[2]);
/** A centre near (x, y) where a w × h label covers none of `blocked` and stays inside `area`: { x, y, dx, dy }.
    `last` is what it returned before: kept while it is still free and about as near, so that labels don't jitter. */
export function place(x, y, w, h, blocked, area, last = null) {
  const within = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));
  x = within(x, area.x0 + w / 2, area.x1 - w / 2); y = within(y, area.y0 + h / 2, area.y1 - h / 2);
  const at = (dx, dy) => box(x + dx, y + dy, w, h), inside = b => b.x0 >= area.x0 - 0.5 && b.x1 <= area.x1 + 0.5 && b.y0 >= area.y0 - 0.5 && b.y1 <= area.y1 + 0.5;
  const out = (dx, dy) => ({ x: x + dx, y: y + dy, dx, dy });
  if (!covers(at(0, 0), blocked)) return out(0, 0);
  let best = null, least = Infinity;
  for (const [dx, dy, far] of AROUND) {
    const b = at(dx, dy); if (!inside(b)) continue;
    const n = covers(b, blocked);
    if (!n) { if (last && Math.hypot(last.dx, last.dy) <= far + 2 * STEP && inside(at(last.dx, last.dy)) && !covers(at(last.dx, last.dy), blocked)) return out(last.dx, last.dy); return out(dx, dy); }
    if (n < least) { least = n; best = [dx, dy]; }
  }
  return out(...(best || [0, 0]));
}
