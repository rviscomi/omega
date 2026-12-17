import { describe, expect, it } from 'vitest';
import { pathLength, resamplePath, samplePointAlongPath } from '../src/core/spline';

describe('spline utilities', () => {
  it('resamples and smooths a raw flight path at uniform spacing', () => {
    const raw = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
    ];
    const resampled = resamplePath(raw, 20);
    expect(resampled.length).toBeGreaterThan(5);
    expect(resampled[0]).toEqual({ x: 0, y: 0 });
    expect(resampled[resampled.length - 1]).toEqual({ x: 100, y: 100 });
  });

  it('calculates total length and samples midpoint accurately', () => {
    const line = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(pathLength(line)).toBeCloseTo(100, 4);
    const mid = samplePointAlongPath(line, 0.5);
    expect(mid.x).toBeCloseTo(50, 4);
    expect(mid.y).toBeCloseTo(0, 4);
  });
});
