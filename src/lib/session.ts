/**
 * The backend session: a bearer token issued by `POST /auth/verify`. Kept in
 * sessionStorage so it is dropped when the tab closes.
 */
export interface Session {
  token: string;
  publicKey: string;
  /** ISO 8601 expiry of the token. */
  expiresAt: string;
}

const KEY = 'auth:session';

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.token === 'string' &&
    typeof s.publicKey === 'string' &&
    typeof s.expiresAt === 'string'
  );
}

/** The current session, or null when signed out, expired or on the server. */
export function readSession(now: number = Date.now()): Session | null {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return isSession(parsed) && Date.parse(parsed.expiresAt) > now ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSession({ token, publicKey, expiresAt }: Session): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ token, publicKey, expiresAt }));
  } catch {
    // Storage may be unavailable; the user then has to sign in again.
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
}
