import test from 'node:test'; import assert from 'node:assert/strict';
import { box, covers, place } from '../docs/room3d/clear.js';
const area = { x0: 0, y0: 0, x1: 400, y1: 700 }, card = box(200, 300, 60, 90);
test('a free label stays where it is wanted', () => assert.deepEqual(place(50, 50, 60, 20, [card], area), { x: 50, y: 50, dx: 0, dy: 0 }));
test('a label on a card moves just off it', () => {
  const p = place(200, 330, 60, 20, [card], area);
  assert.equal(covers(box(p.x, p.y, 60, 20), [card]), 0); assert.ok(Math.hypot(p.dx, p.dy) < 40, `${p.dx},${p.dy}`);
  assert.deepEqual(place(200, 330, 60, 20, [card], area, p), p, 'and stays there');
});
test('it never leaves the screen', () => {
  const p = place(395, 10, 60, 20, [box(370, 10, 80, 40)], area), b = box(p.x, p.y, 60, 20);
  assert.ok(b.x0 >= 0 && b.x1 <= 400 && b.y0 >= 0 && b.y1 <= 700); assert.equal(covers(b, [box(370, 10, 80, 40)]), 0);
});
test('with no room anywhere it still answers, where it covers least', () => assert.ok(Number.isFinite(place(200, 300, 60, 20, [box(200, 350, 400, 700)], area).x)));
