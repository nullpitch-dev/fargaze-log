// The line charts' curve (9 Dec): no loops beside long gaps; evenly spaced points unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smoothPath } from '@/app/insights/_components/charts/css-chart-components';

const segs = (d: string) => [...d.matchAll(/C ([-\d.e]+),[-\d.e]+ ([-\d.e]+),[-\d.e]+ ([-\d.e]+),[-\d.e]+/g)].map(m => m.slice(1, 4).map(Number));

test('a short section beside a long gap stays inside its own x range (no loop)', () => {
  // Hyoje's 달리기: 2021 points, then 2026 a month apart.
  const pts = [{ x: 1, y: 55 }, { x: 17, y: 30 }, { x: 18, y: 4 }, { x: 19.5, y: 72 }, { x: 92, y: 62 }, { x: 93, y: 55 }, { x: 98, y: 58 }];
  const d = smoothPath(pts)!;
  let x0 = pts[0].x;
  for (const [c1, c2, x] of segs(d)) {
    assert.ok(x0 <= c1 && c1 <= c2 && c2 <= x, `controls ${c1}, ${c2} inside ${x0}…${x}`);
    x0 = x;
  }
});

test('evenly spaced points: the same path as the old formula (tension 0.2)', () => {
  const pts = Array.from({ length: 8 }, (_, i) => ({ x: 5 + i * 12, y: 50 + 30 * Math.sin(i) }));
  const t = 0.2;
  let old = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? pts[i + 1];
    old += ` C ${p1.x + (p2.x - p0.x) * t},${p1.y + (p2.y - p0.y) * t} ${p2.x - (p3.x - p1.x) * t},${p2.y - (p3.y - p1.y) * t} ${p2.x},${p2.y}`;
  }
  assert.equal(smoothPath(pts), old);
});

test('two points: a straight line; one point: nothing', () => {
  assert.equal(smoothPath([{ x: 0, y: 1 }, { x: 10, y: 2 }]), 'M 0,1 L 10,2');
  assert.equal(smoothPath([{ x: 0, y: 1 }]), null);
});
