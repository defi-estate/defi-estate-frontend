import { describe, it, expect } from 'bun:test';
import { validateEnv } from './env';

describe('validateEnv', () => {
  it('accepts valid environment variables', () => {
    const result = validateEnv({
      NEXT_PUBLIC_API_URL: 'https://api.example.com',
      NEXT_PUBLIC_STELLAR_NETWORK: 'testnet',
    });

    expect(result).toEqual({
      NEXT_PUBLIC_API_URL: 'https://api.example.com',
      NEXT_PUBLIC_STELLAR_NETWORK: 'testnet',
    });
  });

  it('accepts mainnet and futurenet networks', () => {
    expect(
      validateEnv({
        NEXT_PUBLIC_API_URL: 'https://api.example.com',
        NEXT_PUBLIC_STELLAR_NETWORK: 'mainnet',
      }).NEXT_PUBLIC_STELLAR_NETWORK,
    ).toBe('mainnet');

    expect(
      validateEnv({
        NEXT_PUBLIC_API_URL: 'https://api.example.com',
        NEXT_PUBLIC_STELLAR_NETWORK: 'futurenet',
      }).NEXT_PUBLIC_STELLAR_NETWORK,
    ).toBe('futurenet');
  });

  it('throws a readable error when NEXT_PUBLIC_API_URL is missing', () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_STELLAR_NETWORK: 'testnet',
      }),
    ).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it('throws a readable error when NEXT_PUBLIC_API_URL is not a valid URL', () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_API_URL: 'not-a-url',
        NEXT_PUBLIC_STELLAR_NETWORK: 'testnet',
      }),
    ).toThrow(/NEXT_PUBLIC_API_URL must be a valid URL/);
  });

  it('throws a readable error when NEXT_PUBLIC_STELLAR_NETWORK is invalid', () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_API_URL: 'https://api.example.com',
        NEXT_PUBLIC_STELLAR_NETWORK: 'devnet',
      }),
    ).toThrow(/NEXT_PUBLIC_STELLAR_NETWORK/);
  });

  it('throws a readable error when NEXT_PUBLIC_STELLAR_NETWORK is missing', () => {
    expect(() =>
      validateEnv({
        NEXT_PUBLIC_API_URL: 'https://api.example.com',
      }),
    ).toThrow(/NEXT_PUBLIC_STELLAR_NETWORK/);
  });
});
