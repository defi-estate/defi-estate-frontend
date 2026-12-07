import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { MOCK_PROPERTIES } from './mock-data';
import { filterProperties, getProperty, listProperties, request } from './api';

const realFetch = globalThis.fetch;

function respondWith(body: unknown, init: ResponseInit = {}) {
  const fetchMock = mock(async () =>
    typeof body === 'string' ? new Response(body, init) : Response.json(body, init),
  );
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.NEXT_PUBLIC_USE_MOCK_API;
});

describe('request', () => {
  it('unwraps a success envelope', async () => {
    respondWith({ success: true, data: { id: '1' } });
    expect(await request('/x')).toEqual({ ok: true, data: { id: '1' } });
  });

  it('returns the API error message and status', async () => {
    respondWith(
      { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } },
      { status: 404 },
    );
    expect(await request('/x')).toEqual({ ok: false, message: 'Nope', status: 404 });
  });

  it('handles non-JSON error bodies', async () => {
    respondWith('<html>Bad gateway</html>', { status: 502 });
    expect(await request('/x')).toEqual({
      ok: false,
      message: 'Request failed (502)',
      status: 502,
    });
  });

  it('handles network failures', async () => {
    globalThis.fetch = mock(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect(await request('/x')).toEqual({ ok: false, message: 'offline' });
  });

  it('sends JSON content type only with a body', async () => {
    const fetchMock = respondWith({ success: true, data: null });
    await request('/x', { method: 'POST', body: '{}' });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });
});

describe('listProperties', () => {
  it('builds the query string from filters', async () => {
    const fetchMock = respondWith({
      success: true,
      data: { items: [], page: 2, pageSize: 12, total: 0 },
    });
    await listProperties({ page: 2, city: 'Lisbon', type: 'land', minYieldBps: 500 });
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toBe(
      'http://api.test/properties?page=2&pageSize=12&city=Lisbon&type=land&minYieldBps=500',
    );
  });

  describe('with the mock API', () => {
    beforeEach(() => {
      process.env.NEXT_PUBLIC_USE_MOCK_API = 'true';
    });

    it('filters and paginates fixtures without fetching', async () => {
      const fetchMock = respondWith({});
      const result = await listProperties({ pageSize: 2 });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(result.ok && result.data.items.length).toBe(2);
      expect(result.ok && result.data.total).toBe(MOCK_PROPERTIES.length);
    });

    it('returns a 404 result for unknown ids', async () => {
      expect(await getProperty('missing')).toEqual({
        ok: false,
        message: 'Property not found',
        status: 404,
      });
    });
  });
});

describe('filterProperties', () => {
  it('matches city case-insensitively and partially', () => {
    expect(filterProperties(MOCK_PROPERTIES, { city: 'lis' }).map((p) => p.id)).toEqual([
      'sunset-apartments',
    ]);
  });

  it('filters by type and minimum yield', () => {
    expect(filterProperties(MOCK_PROPERTIES, { type: 'commercial' })).toHaveLength(1);
    expect(
      filterProperties(MOCK_PROPERTIES, { minYieldBps: 600 }).every(
        (p) => p.expectedYieldBps >= 600,
      ),
    ).toBe(true);
  });
});
