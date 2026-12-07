import { describe, expect, it } from 'bun:test';
import { MOCK_PROPERTIES } from '@/services/mock-data';
import { summarizePortfolio } from './portfolio';

const [a, b] = MOCK_PROPERTIES;

describe('summarizePortfolio', () => {
  it('returns an empty summary for no balances', () => {
    expect(summarizePortfolio([])).toEqual({
      holdings: [],
      totalValueUsdCents: 0,
      totalAnnualYieldUsdCents: 0,
    });
  });

  it('drops zero balances', () => {
    expect(summarizePortfolio([{ property: a, shares: 0n }]).holdings).toHaveLength(0);
  });

  it('values holdings at share price and applies the expected yield', () => {
    const { holdings, totalValueUsdCents, totalAnnualYieldUsdCents } = summarizePortfolio([
      { property: a, shares: 4n },
    ]);
    const value = 4 * a.sharePriceUsdCents;
    expect(holdings[0].valueUsdCents).toBe(value);
    expect(totalValueUsdCents).toBe(value);
    expect(totalAnnualYieldUsdCents).toBe(Math.round((value * a.expectedYieldBps) / 10_000));
  });

  it('sorts holdings by value, largest first', () => {
    const { holdings } = summarizePortfolio([
      { property: a, shares: 1n },
      { property: b, shares: 100n },
    ]);
    expect(holdings.map((h) => h.property.id)).toEqual([b.id, a.id]);
  });
});
