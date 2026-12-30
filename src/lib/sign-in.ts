'use client';

/**
 * Wallet sign-in: request a nonce, sign it in Freighter (SEP-53) and exchange
 * the signature for a bearer token.
 */
import { signMessage } from '@stellar/freighter-api';
import { requestChallenge, verifyChallenge, type CurrentUser, type Result } from '@/services/api';
import { writeSession } from './session';

export async function signIn(publicKey: string): Promise<Result<CurrentUser>> {
  const challenge = await requestChallenge(publicKey);
  if (!challenge.ok) return challenge;

  let signature: string;
  try {
    const signed = await signMessage(challenge.data.nonce, { address: publicKey });
    if (signed.error || !signed.signedMessage) {
      return { ok: false, message: signed.error?.message ?? 'The wallet did not sign the message' };
    }
    // Freighter returns base64 from v4 on, and raw bytes before that.
    signature =
      typeof signed.signedMessage === 'string'
        ? signed.signedMessage
        : btoa(String.fromCharCode(...new Uint8Array(signed.signedMessage)));
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Signing failed' };
  }

  const session = await verifyChallenge({ publicKey, nonce: challenge.data.nonce, signature });
  if (!session.ok) return session;
  writeSession(session.data);
  return { ok: true, data: { publicKey: session.data.publicKey, role: session.data.role } };
}
