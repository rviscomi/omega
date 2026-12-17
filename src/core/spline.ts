import { Vec2, dist, lerp } from './math';

/**
 * Resamples a raw user-drawn polyline into evenly spaced points,
 * then applies a lightweight Chaikin corner-smoothing pass so
 * squadron flight paths feel sleek and organic on touchscreens.
 */
export function resamplePath(raw: Vec2[], spacing = 20, maxPoints = 64): Vec2[] {
  if (raw.length === 0) return [];
  if (raw.length === 1) return [{ ...raw[0] }];

  // First pass: remove near-duplicate points
  const cleaned: Vec2[] = [{ ...raw[0] }];
  for (let i = 1; i < raw.length; i++) {
    if (dist(cleaned[cleaned.length - 1], raw[i]) >= 4) {
      cleaned.push({ ...raw[i] });
    }
  }
  if (cleaned.length === 1) return cleaned;

  // Chaikin smoothing (1 pass) preserving start & end
  const smoothed: Vec2[] = [cleaned[0]];
  for (let i = 0; i < cleaned.length - 1; i++) {
    const p0 = cleaned[i];
    const p1 = cleaned[i + 1];
    smoothed.push({ x: lerp(p0.x, p1.x, 0.25), y: lerp(p0.y, p1.y, 0.25) });
    smoothed.push({ x: lerp(p0.x, p1.x, 0.75), y: lerp(p0.y, p1.y, 0.75) });
  }
  smoothed.push(cleaned[cleaned.length - 1]);

  // Uniform arc-length resampling
  const result: Vec2[] = [{ ...smoothed[0] }];
  let carry = 0;
  for (let i = 1; i < smoothed.length; i++) {
    let prev = smoothed[i - 1];
    const curr = smoothed[i];
    let segLen = dist(prev, curr);

    while (carry + segLen >= spacing && result.length < maxPoints - 1) {
      const t = (spacing - carry) / segLen;
      const nx = lerp(prev.x, curr.x, t);
      const ny = lerp(prev.y, curr.y, t);
      const pt = { x: nx, y: ny };
      result.push(pt);
      prev = pt;
      segLen = dist(prev, curr);
      carry = 0;
    }
    carry += segLen;
  }

  const last = smoothed[smoothed.length - 1];
  if (dist(result[result.length - 1], last) > 4) {
    result.push({ ...last });
  }

  return result;
}

export function pathLength(points: Vec2[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += dist(points[i - 1], points[i]);
  }
  return total;
}

export function samplePointAlongPath(points: Vec2[], tNorm: number): Vec2 {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return { ...points[0] };
  const total = pathLength(points);
  if (total < 1e-6) return { ...points[0] };
  const targetDist = Math.max(0, Math.min(1, tNorm)) * total;
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    const seg = dist(points[i - 1], points[i]);
    if (acc + seg >= targetDist) {
      const localT = seg > 1e-6 ? (targetDist - acc) / seg : 0;
      return {
        x: lerp(points[i - 1].x, points[i].x, localT),
        y: lerp(points[i - 1].y, points[i].y, localT),
      };
    }
    acc += seg;
  }
  return { ...points[points.length - 1] };
}
