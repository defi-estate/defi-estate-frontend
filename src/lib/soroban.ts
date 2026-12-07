/**
 * Read-only Soroban helpers. Safe to call from server components: nothing
 * here touches the wallet. Every function throws on RPC failure so callers can
 * degrade gracefully (show "unavailable" instead of crashing the page).
 */
import {
  Account,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  type xdr,
} from '@stellar/stellar-sdk';
import { getActiveNetworkConfig, percentFunded, toBigInt } from './stellar';

export interface TokenSupply {
  /** Shares minted so far (`total_supply`). */
  totalSupply: bigint;
  /** Maximum shares that can exist (`max_supply`). */
  maxSupply: bigint;
  /** Share of max supply already minted, 0–100. */
  percentFunded: number;
}

/**
 * Simulations do not need a real, funded source account, so read calls use a
 * fixed placeholder (the all-zero public key).
 */
const SIMULATION_SOURCE = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

export function createRpcServer(): rpc.Server {
  const { rpcUrl } = getActiveNetworkConfig();
  return new rpc.Server(rpcUrl, { allowHttp: rpcUrl.startsWith('http://') });
}

/** Simulates a read-only contract call and returns the decoded native value. */
export async function simulateRead(
  contractId: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<unknown> {
  const { networkPassphrase } = getActiveNetworkConfig();
  const transaction = new TransactionBuilder(new Account(SIMULATION_SOURCE, '0'), {
    fee: BASE_FEE,
    networkPassphrase,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();

  const response = await createRpcServer().simulateTransaction(transaction);

  if (rpc.Api.isSimulationError(response)) {
    throw new Error(`Simulation of ${method} failed: ${response.error}`);
  }
  if (!response.result) {
    throw new Error(`Simulation of ${method} returned no result`);
  }
  return scValToNative(response.result.retval);
}

export function addressArg(address: string): xdr.ScVal {
  return nativeToScVal(address, { type: 'address' });
}

/** Reads `total_supply` and `max_supply` from a property share token. */
export async function getTokenSupply(contractId: string): Promise<TokenSupply> {
  if (!contractId) throw new Error('Missing property token contract id');

  const [totalRaw, maxRaw] = await Promise.all([
    simulateRead(contractId, 'total_supply'),
    simulateRead(contractId, 'max_supply'),
  ]);
  const totalSupply = toBigInt(totalRaw);
  const maxSupply = toBigInt(maxRaw);

  return { totalSupply, maxSupply, percentFunded: percentFunded(totalSupply, maxSupply) };
}

/** Reads `balance(holder)` from a property share token. */
export async function getTokenBalance(contractId: string, holder: string): Promise<bigint> {
  if (!contractId) throw new Error('Missing property token contract id');
  if (!holder) throw new Error('Missing holder address');
  return toBigInt(await simulateRead(contractId, 'balance', [addressArg(holder)]));
}

/** Reads `claimable(holder)` from a yield distributor. */
export async function getClaimableAmount(distributorId: string, holder: string): Promise<bigint> {
  if (!distributorId) throw new Error('Missing yield distributor contract id');
  if (!holder) throw new Error('Missing holder address');
  return toBigInt(await simulateRead(distributorId, 'claimable', [addressArg(holder)]));
}
