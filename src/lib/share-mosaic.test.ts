import { describe, expect, it } from 'bun:test';
import { buildOrder, easeOutBack, tilesForShares, traceEdges } from './share-mosaic';

describe('buildOrder', () => {
  it('places every tile once, starting at the ground', () => {
    const order = buildOrder(12, 8);
    expect(new Set(order.map((t) => `${t.col}:${t.row}`)).size).toBe(96);
    expect(order[0]!.row).toBeGreaterThanOrEqual(5);
    expect(order.at(-1)!.row).toBeLessThanOrEqual(2);
    expect(buildOrder(12, 8)).toEqual(order);
  });
});

describe('tilesForShares', () => {
  it('is proportional to the shares sold', () => {
    expect(tilesForShares(6_500, 10_000, 200)).toBe(130);
  });

  it('shows a single share, and never a full house before the last share', () => {
    expect(tilesForShares(1, 10_000, 200)).toBe(1);
    expect(tilesForShares(9_999, 10_000, 200)).toBe(199);
    expect(tilesForShares(10_000, 10_000, 200)).toBe(200);
    expect(tilesForShares(0, 10_000, 200)).toBe(0);
  });
});

describe('easeOutBack', () => {
  it('starts at 0, overshoots and lands on 1', () => {
    expect(easeOutBack(0)).toBeCloseTo(0);
    expect(easeOutBack(0.7)).toBeGreaterThan(1);
    expect(easeOutBack(1)).toBe(1);
  });
});

describe('traceEdges', () => {
  it('draws a line where dark meets light and nothing on flat areas', () => {
    const [w, h] = [8, 5];
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) rgba.fill(i % w < 4 ? 0 : 255, i * 4, i * 4 + 4);
    const edges = traceEdges(rgba, w, h);
    expect(edges[2 * w + 4]).toBeGreaterThan(200);
    expect(edges[2 * w + 1]).toBe(0);
    expect(edges[2 * w + 6]).toBe(0);
  });
});
