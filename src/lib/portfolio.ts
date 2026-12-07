import type { Property } from '@/shared';

export interface Holding {
  property: Property;
  /** Shares held (the share token has no decimals). */
  shares: bigint;
  valueUsdCents: number;
  annualYieldUsdCents: number;
}

export interface PortfolioSummary {
  holdings: Holding[];
  totalValueUsdCents: number;
  totalAnnualYieldUsdCents: number;
}

/**
 * Turns token balances into holdings with value and expected yield, dropping
 * zero balances and sorting by value (largest first).
 */
export function summarizePortfolio(
  balances: { property: Property; shares: bigint }[],
): PortfolioSummary {
  const holdings = balances
    .filter(({ shares }) => shares > 0n)
    .map(({ property, shares }) => {
      const valueUsdCents = Number(shares) * property.sharePriceUsdCents;
      return {
        property,
        shares,
        valueUsdCents,
        annualYieldUsdCents: Math.round((valueUsdCents * property.expectedYieldBps) / 10_000),
      };
    })
    .sort((a, b) => b.valueUsdCents - a.valueUsdCents);

  return {
    holdings,
    totalValueUsdCents: holdings.reduce((sum, h) => sum + h.valueUsdCents, 0),
    totalAnnualYieldUsdCents: holdings.reduce((sum, h) => sum + h.annualYieldUsdCents, 0),
  };
}
