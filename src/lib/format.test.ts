import { describe, expect, it } from 'bun:test';
import {
  dollarsToCents,
  formatBps,
  formatCountryName,
  formatDateTime,
  formatNumber,
  formatUsdCents,
  shortenAddress,
} from './format';

describe('format helpers', () => {
  it('formats USD cents', () => {
    expect(formatUsdCents(500_000)).toBe('$5,000.00');
    expect(formatUsdCents(0)).toBe('$0.00');
  });

  it('formats USD cents for other locales', () => {
    expect(formatUsdCents(500_000, 'es')).toContain('5000,00');
  });

  it('formats basis points as a percentage', () => {
    expect(formatBps(750)).toBe('7.50%');
    expect(formatBps(0)).toBe('0.00%');
  });

  it('formats plain numbers and bigints with grouping', () => {
    expect(formatNumber(1234567)).toBe('1,234,567');
    expect(formatNumber(10_000n)).toBe('10,000');
  });

  it('formats valid timestamps and passes invalid ones through', () => {
    expect(formatDateTime('2026-03-01T09:30:00.000Z')).toContain('2026');
    expect(formatDateTime('not a date')).toBe('not a date');
  });

  it('converts dollars to cents without float drift', () => {
    expect(dollarsToCents(19.99)).toBe(1999);
    expect(dollarsToCents('0.1')).toBe(10);
    expect(dollarsToCents('abc')).toBeNaN();
  });

  it('shows country codes as names in the current language', () => {
    expect(formatCountryName('NG')).toBe('Nigeria');
    expect(formatCountryName('PT')).toBe('Portugal');
    expect(formatCountryName('ES', 'es')).toBe('España');
    expect(formatCountryName('PT', 'es')).toBe('Portugal');
    expect(formatCountryName('pt')).toBe('Portugal');
  });

  it('passes unknown or malformed country codes through unchanged', () => {
    expect(formatCountryName('XX')).toBe('XX');
    expect(formatCountryName('Portugal')).toBe('Portugal');
  });

  it('shortens Stellar addresses', () => {
    const address = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H';
    expect(shortenAddress(address)).toBe('GBRP...OX2H');
    expect(shortenAddress('GABC')).toBe('GABC');
  });
});
