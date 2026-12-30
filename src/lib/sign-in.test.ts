import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';

const signMessage = mock(async (): Promise<unknown> => ({ signedMessage: 'c2ln' }));
mock.module('@stellar/freighter-api', () => ({ signMessage }));

const { signIn } = await import('./sign-in');
const { clearSession, readSession, writeSession } = await import('./session');
const { getCurrentUser, reviewKyc } = await import('@/services/api');

const KEY = 'GAURABYA4OISM4SHGJHIA63ZHLJPANL7GQ556C7YQ4YFR4XFVDWUDAIL';
const FUTURE = '2999-01-01T00:00:00.000Z';
const realFetch = globalThis.fetch;
let calls: { url: string; init: RequestInit }[] = [];

beforeEach(() => {
  const store = new Map<string, string>();
  globalThis.sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as Storage;
  calls = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const data = url.endsWith('/auth/challenge')
      ? { nonce: 'nonce-1', expiresAt: FUTURE }
      : { token: 'jwt', publicKey: KEY, role: 'operator', expiresAt: FUTURE };
    return Response.json({ success: true, data });
  }) as unknown as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('signIn', () => {
  it('signs the nonce, stores the session and authorizes later requests', async () => {
    expect(await signIn(KEY)).toEqual({ ok: true, data: { publicKey: KEY, role: 'operator' } });
    expect(JSON.parse(String(calls[1]?.init.body))).toEqual({
      publicKey: KEY,
      nonce: 'nonce-1',
      signature: 'c2ln',
    });

    await getCurrentUser();
    expect((calls[2]?.init.headers as Record<string, string>).Authorization).toBe('Bearer jwt');
  });

  it('encodes the raw bytes older Freighter versions return', async () => {
    signMessage.mockResolvedValueOnce({ signedMessage: new Uint8Array([115, 105, 103]) });
    await signIn(KEY);
    expect(JSON.parse(String(calls[1]?.init.body)).signature).toBe('c2ln');
  });

  it('reports a declined signature and stores nothing', async () => {
    signMessage.mockResolvedValueOnce({ signedMessage: null, error: { message: 'Declined' } });
    expect(await signIn(KEY)).toEqual({ ok: false, message: 'Declined' });
    expect(readSession()).toBeNull();
  });
});

describe('session', () => {
  it('ignores expired sessions and clears on demand', () => {
    writeSession({ token: 'jwt', publicKey: KEY, expiresAt: '2020-01-01T00:00:00.000Z' });
    expect(readSession()).toBeNull();
    writeSession({ token: 'jwt', publicKey: KEY, expiresAt: FUTURE });
    expect(readSession()?.token).toBe('jwt');
    clearSession();
    expect(readSession()).toBeNull();
  });
});

describe('reviewKyc', () => {
  it('uses the backend review route and body', async () => {
    await reviewKyc('id-1', 'approved');
    expect(calls[0]?.url).toBe('http://api.test/kyc/id-1/review');
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({ status: 'approved', notes: null });
  });
});
