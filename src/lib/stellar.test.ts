import { describe, expect, it } from 'bun:test';
import {
  TxError,
  formatTokenAmount,
  getActiveNetwork,
  getExplorerTxUrl,
  isUserRejection,
  percentFunded,
  toBigInt,
} from './stellar';

describe('getActiveNetwork', () => {
  it('returns mainnet only when configured', () => {
    expect(getActiveNetwork('mainnet')).toBe('mainnet');
    expect(getActiveNetwork('testnet')).toBe('testnet');
  });

  it('falls back to testnet for networks without recorded contracts', () => {
    expect(getActiveNetwork('futurenet')).toBe('testnet');
    expect(getActiveNetwork(undefined)).toBe('testnet');
  });
});

describe('getExplorerTxUrl', () => {
  it('links to the matching stellar.expert network', () => {
    expect(getExplorerTxUrl('abc', 'testnet')).toBe(
      'https://stellar.expert/explorer/testnet/tx/abc',
    );
    expect(getExplorerTxUrl('abc', 'mainnet')).toBe(
      'https://stellar.expert/explorer/public/tx/abc',
    );
  });
});

describe('formatTokenAmount', () => {
  it('formats whole and fractional 7-decimal amounts', () => {
    expect(formatTokenAmount(0n)).toBe('0');
    expect(formatTokenAmount(10_000_000n)).toBe('1');
    expect(formatTokenAmount(12_500_000n)).toBe('1.25');
    expect(formatTokenAmount(1n)).toBe('0.0000001');
  });

  it('groups thousands and keeps the sign', () => {
    expect(formatTokenAmount(12_345_670_000_000n)).toBe('1,234,567');
    expect(formatTokenAmount(-5_000_000n)).toBe('-0.5');
  });

  it('supports other decimal counts', () => {
    expect(formatTokenAmount(150n, 2)).toBe('1.5');
  });
});

describe('percentFunded', () => {
  it('computes a two-decimal percentage', () => {
    expect(percentFunded(1n, 3n)).toBe(33.33);
    expect(percentFunded(50n, 200n)).toBe(25);
  });

  it('clamps to 0 and 100', () => {
    expect(percentFunded(0n, 100n)).toBe(0);
    expect(percentFunded(5n, 0n)).toBe(0);
    expect(percentFunded(150n, 100n)).toBe(100);
  });
});

describe('toBigInt', () => {
  it('accepts bigint, integer numbers and integer strings', () => {
    expect(toBigInt(7n)).toBe(7n);
    expect(toBigInt(7)).toBe(7n);
    expect(toBigInt(' 42 ')).toBe(42n);
  });

  it('rejects anything else', () => {
    expect(() => toBigInt('1.5')).toThrow(TypeError);
    expect(() => toBigInt(null)).toThrow(TypeError);
    expect(() => toBigInt(Number.NaN)).toThrow(TypeError);
  });
});

describe('isUserRejection', () => {
  it('recognises wallet rejection messages', () => {
    expect(isUserRejection('User declined access')).toBe(true);
    expect(isUserRejection('Request was REJECTED')).toBe(true);
    expect(isUserRejection('network timeout')).toBe(false);
  });
});

describe('TxError', () => {
  it('carries a kind and the original cause', () => {
    const cause = new Error('boom');
    const err = new TxError('submission', 'failed', { cause });
    expect(err.kind).toBe('submission');
    expect(err.cause).toBe(cause);
    expect(err).toBeInstanceOf(Error);
  });
});
