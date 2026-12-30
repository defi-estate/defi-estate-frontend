/**
 * Typed client for defi-estate-backend. Every call resolves to a Result instead
 * of throwing, so pages can render an error state without try/catch.
 */
import type {
  ApiResponse,
  CreatePropertyInput,
  KycDecision,
  KycSubmission,
  Paginated,
  Property,
  PropertyType,
  TransactionHistoryItem,
} from '@/shared';
import { env } from '@/lib/env';
import { readSession } from '@/lib/session';
import { MOCK_HISTORY, MOCK_PROPERTIES } from './mock-data';

export type Result<T> = { ok: true; data: T } | { ok: false; message: string; status?: number };

export const DEFAULT_PAGE_SIZE = 12;

function isMockApi(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCK_API === 'true' || process.env.LHCI_MOCK_API === 'true';
}

function apiUrl(path: string): string {
  return `${env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')}${path}`;
}

function isApiResponse<T>(body: unknown): body is ApiResponse<T> {
  return typeof body === 'object' && body !== null && 'success' in body;
}

/**
 * Fetches a backend endpoint and unwraps the `{ success, data | error }`
 * envelope. Non-JSON bodies and HTTP errors become `{ ok: false }` results.
 */
export async function request<T>(path: string, init: RequestInit = {}): Promise<Result<T>> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      cache: 'no-store',
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Network error' };
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Fall through: handled below as an unexpected response.
  }

  if (isApiResponse<T>(body)) {
    return body.success
      ? { ok: true, data: body.data }
      : { ok: false, message: body.error.message, status: res.status };
  }
  return {
    ok: false,
    status: res.status,
    message: res.ok ? 'Unexpected response from the server' : `Request failed (${res.status})`,
  };
}

/** `request` with the signed-in user's bearer token. */
function authorizedRequest<T>(path: string, init: RequestInit = {}): Promise<Result<T>> {
  const session = readSession();
  return request(path, {
    ...init,
    headers: session ? { ...init.headers, Authorization: `Bearer ${session.token}` } : init.headers,
  });
}

function paginate<T>(items: T[], page: number, pageSize: number): Paginated<T> {
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page, pageSize, total: items.length };
}

// ---------------------------------------------------------------- properties

export interface ListPropertiesOptions {
  page?: number;
  pageSize?: number;
  city?: string;
  type?: PropertyType;
  /** Minimum expected yield in basis points (650 = 6.50%). */
  minYieldBps?: number;
}

export function filterProperties(
  properties: Property[],
  { city, type, minYieldBps }: ListPropertiesOptions,
): Property[] {
  const cityQuery = city?.trim().toLowerCase();
  return properties.filter(
    (p) =>
      (!cityQuery || p.location.city.toLowerCase().includes(cityQuery)) &&
      (!type || p.type === type) &&
      (minYieldBps === undefined || p.expectedYieldBps >= minYieldBps),
  );
}

export async function listProperties(
  options: ListPropertiesOptions = {},
): Promise<Result<Paginated<Property>>> {
  const { page = 1, pageSize = DEFAULT_PAGE_SIZE, city, type, minYieldBps } = options;
  if (isMockApi()) {
    return { ok: true, data: paginate(filterProperties(MOCK_PROPERTIES, options), page, pageSize) };
  }

  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (city) params.set('city', city);
  if (type) params.set('type', type);
  if (minYieldBps !== undefined) params.set('minYield', String(minYieldBps));
  return request(`/properties?${params.toString()}`);
}

export async function getProperty(id: string): Promise<Result<Property>> {
  if (isMockApi()) {
    const property = MOCK_PROPERTIES.find((p) => p.id === id);
    return property
      ? { ok: true, data: property }
      : { ok: false, message: 'Property not found', status: 404 };
  }
  return request(`/properties/${encodeURIComponent(id)}`);
}

/** Operator only. */
export function createProperty(input: CreatePropertyInput): Promise<Result<Property>> {
  return authorizedRequest('/properties', { method: 'POST', body: JSON.stringify(input) });
}

// ----------------------------------------------------------------- portfolio

/**
 * The wallet's share transfers, mints and yield claims from the backend
 * indexer. Until the indexer exists this could be derived from Soroban
 * `getEvents`; that fallback belongs here so callers keep the same shape.
 */
export async function getTransactionHistory(
  walletAddress: string,
  { page = 1, pageSize = 50 }: { page?: number; pageSize?: number } = {},
): Promise<Result<Paginated<TransactionHistoryItem>>> {
  if (isMockApi()) {
    return { ok: true, data: paginate(MOCK_HISTORY, page, pageSize) };
  }
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return request(`/portfolio/${encodeURIComponent(walletAddress)}/history?${params.toString()}`);
}

// ---------------------------------------------------------------------- auth

export interface CurrentUser {
  publicKey: string;
  role: 'investor' | 'operator';
}

export function requestChallenge(
  publicKey: string,
): Promise<Result<{ nonce: string; expiresAt: string }>> {
  return request('/auth/challenge', { method: 'POST', body: JSON.stringify({ publicKey }) });
}

export function verifyChallenge(input: {
  publicKey: string;
  nonce: string;
  signature: string;
}): Promise<Result<CurrentUser & { token: string; expiresAt: string }>> {
  return request('/auth/verify', { method: 'POST', body: JSON.stringify(input) });
}

export function getCurrentUser(): Promise<Result<CurrentUser>> {
  return authorizedRequest('/auth/me');
}

// ------------------------------------------------------------------ operator

export function listPendingKyc(): Promise<Result<KycSubmission[]>> {
  return authorizedRequest('/kyc?status=pending');
}

export function reviewKyc(
  id: string,
  status: KycDecision,
  notes?: string,
): Promise<Result<KycSubmission>> {
  return authorizedRequest(`/kyc/${encodeURIComponent(id)}/review`, {
    method: 'POST',
    body: JSON.stringify({ status, notes: notes ?? null }),
  });
}
