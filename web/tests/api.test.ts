import { describe, expect, it, vi } from 'vitest';
import { POST as analyzePost } from '../src/app/api/analyze/route';
import { GET as adminSummaryGet } from '../src/app/api/admin/summary/route';
import { withNetworkBlocked } from '../src/lib/network-guard';
import { analyzeInput } from '@phishshield/analyzer';

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));

describe('PhishShield Web API & No-Network Guard', () => {
  it('blocks outbound fetch during analysis and returns externalRequests: 0', () => {
    const guarded = withNetworkBlocked(() =>
      analyzeInput('URGENT: Verify password at http://evil.example.test/login')
    );
    expect(guarded.externalRequests).toBe(0);
    expect(guarded.result.riskBand).toBe('high');

    expect(() =>
      withNetworkBlocked(() => {
        // Attempted fetch inside analyzer boundary must throw
        void fetch('https://example.test');
      })
    ).toThrow(/forbidden/i);
  });

  it('validates /api/analyze input with zod and rejects empty or oversized payloads', async () => {
    const emptyReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: '   ' }),
    });
    const emptyRes = await analyzePost(emptyReq);
    expect(emptyRes.status).toBe(400);

    const bigReq = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'a'.repeat(5001) }),
    });
    const bigRes = await analyzePost(bigReq);
    expect(bigRes.status).toBe(400);
  });

  it('runs full /api/analyze flow with zero outbound network calls', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const req = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '127.0.0.99' },
      body: JSON.stringify({
        input: 'URGENT: Verify your password: secret123 at http://secure-login.univ-portal.example.test/verify',
        learnerGuess: 'phishing',
      }),
    });

    const res = await analyzePost(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.analysis.externalRequests).toBe(0);
    expect(data.analysis.riskBand).toBe('high');
    expect(data.analysis.hadRedactions).toBe(true);
    expect(data.analysis.redactedText).not.toContain('secret123');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('rejects unauthenticated requests to /api/admin/summary with 401', async () => {
    const res = await adminSummaryGet();
    expect(res.status).toBe(401);
  });
});
