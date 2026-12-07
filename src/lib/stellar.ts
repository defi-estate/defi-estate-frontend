/**
 * Pure Stellar helpers with no SDK or wallet imports, so they are cheap to use
 * anywhere (server, client, tests).
 */
import { getNetworkConfig, type NetworkConfig, type StellarNetwork } from '@/shared/contracts';

/** Soroban token amounts use 7 decimal places (like stroops). */
export const TOKEN_DECIMALS = 7;

/**
 * The network the app is configured for. Contract IDs are only recorded for
 * testnet and mainnet, so anything else falls back to testnet.
 */
export function getActiveNetwork(
  value: string | undefined = process.env.NEXT_PUBLIC_STELLAR_NETWORK,
): StellarNetwork {
  return value === 'mainnet' ? 'mainnet' : 'testnet';
}

export function getActiveNetworkConfig(): NetworkConfig {
  return getNetworkConfig(getActiveNetwork());
}

/** stellar.expert link for a transaction on the given network. */
export function getExplorerTxUrl(hash: string, network: StellarNetwork = getActiveNetwork()) {
  const segment = network === 'mainnet' ? 'public' : 'testnet';
  return `https://stellar.expert/explorer/${segment}/tx/${encodeURIComponent(hash)}`;
}

/**
 * Formats a base-unit token amount (e.g. 12_500_000n) as a decimal string
 * ("1.25") without going through floating point.
 */
export function formatTokenAmount(amount: bigint, decimals: number = TOKEN_DECIMALS): string {
  const negative = amount < 0n;
  const abs = negative ? -amount : amount;
  const divisor = 10n ** BigInt(decimals);
  const whole = abs / divisor;
  const fraction = abs % divisor;
  const wholeStr = whole.toLocaleString('en-US');
  const fractionStr =
    fraction === 0n ? '' : `.${fraction.toString().padStart(decimals, '0').replace(/0+$/, '')}`;
  return `${negative ? '-' : ''}${wholeStr}${fractionStr}`;
}

/** Percentage of max supply already minted, 0–100 with two decimals of precision. */
export function percentFunded(totalSupply: bigint, maxSupply: bigint): number {
  if (maxSupply <= 0n || totalSupply <= 0n) return 0;
  if (totalSupply >= maxSupply) return 100;
  return Number((totalSupply * 10_000n) / maxSupply) / 100;
}

/** Converts a value returned by scValToNative into a bigint. */
export function toBigInt(value: unknown): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return BigInt(Math.trunc(value));
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return BigInt(value.trim());
  throw new TypeError(`Expected an integer contract value, got ${typeof value}`);
}

export type TxErrorKind =
  | 'not-funded'
  | 'simulation'
  | 'signature-rejected'
  | 'signature-failed'
  | 'submission'
  | 'confirmation'
  | 'unknown';

/** Error raised by the signing flow, tagged so the UI can explain what happened. */
export class TxError extends Error {
  readonly kind: TxErrorKind;

  constructor(kind: TxErrorKind, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'TxError';
    this.kind = kind;
  }
}

/** True when a wallet error message means the user declined to sign. */
export function isUserRejection(message: string): boolean {
  return /reject|denied|declined|cancel/i.test(message);
}
