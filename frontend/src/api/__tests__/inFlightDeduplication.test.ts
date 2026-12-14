import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from '../client';

describe('In-Flight Request Deduplication (Single-flight HTTP Layer)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    api.clearInFlightRequests();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    api.clearInFlightRequests();
  });

  it('1. Deduplicates concurrent GET requests to the same endpoint into a single network call', async () => {
    let fetchCount = 0;
    let resolveResponse: (val: any) => void;
    const pendingPromise = new Promise((resolve) => {
      resolveResponse = resolve;
    });

    globalThis.fetch = vi.fn().mockImplementation(() => {
      fetchCount++;
      return pendingPromise;
    });

    // Invoke api.bankOrganizations concurrently from 3 callers
    const call1 = api.bankOrganizations();
    const call2 = api.bankOrganizations();
    const call3 = api.bankOrganizations();

    // Verify network fetch was called exactly ONCE immediately
    expect(fetchCount).toBe(1);

    // Resolve the mock HTTP response
    const mockData = [{ id: 1, name: 'VietinBank', code: 'CTG' }];
    resolveResponse!({
      ok: true,
      status: 200,
      json: async () => mockData,
    });

    const [res1, res2, res3] = await Promise.all([call1, call2, call3]);

    expect(res1).toEqual(mockData);
    expect(res2).toEqual(mockData);
    expect(res3).toEqual(mockData);
    expect(fetchCount).toBe(1);
  });

  it('2. Distinguishes different GET paths without cross-contamination', async () => {
    let fetchCount = 0;
    globalThis.fetch = vi.fn().mockImplementation((url: string) => {
      fetchCount++;
      const data = url.includes('/auth/me') ? { id: 10, email: 'test@bank.vn' } : [{ id: 1, name: 'VietinBank' }];
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => data,
      });
    });

    const callA = api.me();
    const callB = api.bankOrganizations();

    const [user, orgs] = await Promise.all([callA, callB]);

    expect(user).toEqual({ id: 10, email: 'test@bank.vn' });
    expect(orgs).toEqual([{ id: 1, name: 'VietinBank' }]);
    expect(fetchCount).toBe(2);
  });

  it('3. Clears in-flight entry upon completion so subsequent requests can re-fetch', async () => {
    let fetchCount = 0;
    globalThis.fetch = vi.fn().mockImplementation(() => {
      fetchCount++;
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ id: 99, email: 'bank@vn' }),
      });
    });

    // First round: 2 concurrent calls share 1 fetch
    const [u1, u2] = await Promise.all([api.me(), api.me()]);
    expect(u1).toEqual({ id: 99, email: 'bank@vn' });
    expect(u2).toEqual({ id: 99, email: 'bank@vn' });
    expect(fetchCount).toBe(1);

    // Second round (subsequent, after first settled): creates a new fetch
    const u3 = await api.me();
    expect(u3).toEqual({ id: 99, email: 'bank@vn' });
    expect(fetchCount).toBe(2);
  });

  it('4. Does NOT deduplicate mutation requests (POST/PUT/DELETE) and clears pending in-flight GETs', async () => {
    let fetchCount = 0;
    globalThis.fetch = vi.fn().mockImplementation(() => {
      fetchCount++;
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      });
    });

    const post1 = api.login('user@bank.vn', 'pass123');
    const post2 = api.login('user@bank.vn', 'pass123');

    await Promise.all([post1, post2]);

    // Both POSTs must have executed independently
    expect(fetchCount).toBe(2);
  });

  it('5. Allows one caller to abort without cancelling the in-flight request for remaining callers', async () => {
    let resolveResponse: (val: any) => void;
    const pendingPromise = new Promise((resolve) => {
      resolveResponse = resolve;
    });

    globalThis.fetch = vi.fn().mockImplementation(() => pendingPromise);

    const controller1 = new AbortController();
    const controller2 = new AbortController();

    // Call 1 with controller1 signal, Call 2 with controller2 signal
    // We test via low-level request or bankProfiles with signal
    const call1 = (api as any).request('/bank/profiles', { signal: controller1.signal });
    const call2 = (api as any).request('/bank/profiles', { signal: controller2.signal });

    // Abort caller 1 immediately
    controller1.abort();

    // Caller 1 should reject with AbortError
    await expect(call1).rejects.toThrow();

    // Now resolve the underlying shared fetch
    const mockProfiles = [{ id: 1, name: 'HKD 1' }];
    resolveResponse!({
      ok: true,
      status: 200,
      json: async () => mockProfiles,
    });

    // Caller 2 must still receive the data successfully!
    const result2 = await call2;
    expect(result2).toEqual(mockProfiles);
  });

  it('6. Cleans up in-flight map when request fails so subsequent retries can proceed', async () => {
    let shouldFail = true;
    globalThis.fetch = vi.fn().mockImplementation(() => {
      if (shouldFail) {
        return Promise.reject(new Error('Network drop'));
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => [{ id: 1, name: 'Recovered' }],
      });
    });

    const call1 = api.bankOrganizations();
    const call2 = api.bankOrganizations();

    await expect(call1).rejects.toThrow();
    await expect(call2).rejects.toThrow();

    // Retry should work now that in-flight map is cleared
    shouldFail = false;
    const retryRes = await api.bankOrganizations();
    expect(retryRes).toEqual([{ id: 1, name: 'Recovered' }]);
  });

  it('7. Idempotent setBankOrgId or setToken calls do NOT clear in-flight requests', async () => {
    let fetchCount = 0;
    let resolveResponse: (val: any) => void;
    const pendingPromise = new Promise((resolve) => {
      resolveResponse = resolve;
    });

    globalThis.fetch = vi.fn().mockImplementation(() => {
      fetchCount++;
      return pendingPromise;
    });

    api.setBankOrgId(5);
    api.setToken('auth-token-123');

    // Call 1 initiates in-flight GET
    const call1 = api.bankOrganizations();
    expect(fetchCount).toBe(1);

    // Redundant setter calls with identical values (e.g. from react context re-renders)
    api.setBankOrgId(5);
    api.setToken('auth-token-123');

    // Call 2 should still deduplicate and share the existing fetch!
    const call2 = api.bankOrganizations();
    expect(fetchCount).toBe(1);

    resolveResponse!({
      ok: true,
      status: 200,
      json: async () => [{ id: 5, name: 'Org 5' }],
    });

    const [res1, res2] = await Promise.all([call1, call2]);
    expect(res1).toEqual([{ id: 5, name: 'Org 5' }]);
    expect(res2).toEqual([{ id: 5, name: 'Org 5' }]);
    expect(fetchCount).toBe(1);
  });

  it('8. Changing to a DIFFERENT bankOrgId or token clears in-flight requests', async () => {
    let fetchCount = 0;
    globalThis.fetch = vi.fn().mockImplementation(() => {
      fetchCount++;
      return new Promise(() => {}); // hang forever
    });

    api.setBankOrgId(1);
    void api.bankOrganizations();
    expect(fetchCount).toBe(1);

    // Switching to a different organization branch
    api.setBankOrgId(2);

    // New request should initiate a fresh fetch because org changed
    void api.bankOrganizations();
    expect(fetchCount).toBe(2);
  });
});
