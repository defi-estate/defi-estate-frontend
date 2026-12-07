'use client';

/**
 * Investor-signed yield claims. Builds `claim(holder)`, lets the RPC prepare it
 * (footprint, resource fees, auth), asks Freighter to sign, submits and waits
 * for confirmation. Every failure is a TxError with a kind the UI can explain.
 */
import { Contract, TransactionBuilder, rpc, type Transaction } from '@stellar/stellar-sdk';
import { signTransaction } from '@stellar/freighter-api';
import { addressArg, createRpcServer } from './soroban';
import { TxError, getActiveNetworkConfig, getExplorerTxUrl, isUserRejection } from './stellar';

export interface ClaimYieldResult {
  txHash: string;
  explorerUrl: string;
}

const POLL_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 1000;

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

async function buildClaim(server: rpc.Server, distributorId: string, holder: string) {
  const { networkPassphrase } = getActiveNetworkConfig();
  let account;
  try {
    account = await server.getAccount(holder);
  } catch (err) {
    throw new TxError(
      'not-funded',
      'Could not load your account. Make sure it is funded on this network.',
      { cause: err },
    );
  }

  const tx = new TransactionBuilder(account, { fee: '100000', networkPassphrase })
    .addOperation(new Contract(distributorId).call('claim', addressArg(holder)))
    .setTimeout(300)
    .build();

  try {
    return await server.prepareTransaction(tx);
  } catch (err) {
    throw new TxError('simulation', `Claim simulation failed: ${messageOf(err)}`, { cause: err });
  }
}

async function sign(tx: Transaction, holder: string): Promise<string> {
  const { networkPassphrase } = getActiveNetworkConfig();
  let result;
  try {
    result = await signTransaction(tx.toXDR(), { networkPassphrase, address: holder });
  } catch (err) {
    const message = messageOf(err);
    throw new TxError(
      isUserRejection(message) ? 'signature-rejected' : 'signature-failed',
      message,
      {
        cause: err,
      },
    );
  }
  if (result.error) {
    const { message } = result.error;
    throw new TxError(
      isUserRejection(message) ? 'signature-rejected' : 'signature-failed',
      message,
    );
  }
  return result.signedTxXdr;
}

async function waitForConfirmation(server: rpc.Server, hash: string) {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
    const response = await server.getTransaction(hash);
    if (response.status === rpc.Api.GetTransactionStatus.SUCCESS) return;
    if (response.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new TxError('confirmation', 'The claim transaction failed on-chain.');
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new TxError('confirmation', 'Timed out waiting for the claim to confirm.');
}

export async function claimYield(distributorId: string, holder: string): Promise<ClaimYieldResult> {
  const server = createRpcServer();
  const { networkPassphrase } = getActiveNetworkConfig();

  const prepared = await buildClaim(server, distributorId, holder);
  const signedXdr = await sign(prepared, holder);
  const signed = TransactionBuilder.fromXDR(signedXdr, networkPassphrase);

  let sent;
  try {
    sent = await server.sendTransaction(signed);
  } catch (err) {
    throw new TxError('submission', `Could not submit the claim: ${messageOf(err)}`, {
      cause: err,
    });
  }
  if (sent.status === 'ERROR' || sent.status === 'TRY_AGAIN_LATER') {
    throw new TxError('submission', `The network did not accept the claim (${sent.status}).`);
  }

  await waitForConfirmation(server, sent.hash);
  return { txHash: sent.hash, explorerUrl: getExplorerTxUrl(sent.hash) };
}
