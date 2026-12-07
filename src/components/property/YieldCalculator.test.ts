import { describe, expect, it } from 'bun:test';
import { parseShares } from './YieldCalculator';

describe('parseShares', () => {
  it('accepts whole numbers within range', () => {
    expect(parseShares('1', 10)).toBe(1);
    expect(parseShares(' 10 ', 10)).toBe(10);
  });

  it('rejects out-of-range, fractional and non-numeric input', () => {
    expect(parseShares('0', 10)).toBeNull();
    expect(parseShares('11', 10)).toBeNull();
    expect(parseShares('1.5', 10)).toBeNull();
    expect(parseShares('1e2', 1000)).toBeNull();
    expect(parseShares('', 10)).toBeNull();
    expect(parseShares('-1', 10)).toBeNull();
  });
});
