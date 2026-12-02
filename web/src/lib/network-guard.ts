export interface GuardedOutput<T> {
  result: T;
  externalRequests: 0;
}

/**
 * Runs a synchronous function while temporarily blocking globalThis.fetch.
 * Guarantees 0 outbound fetch calls during static analysis.
 */
export function withNetworkBlocked<T>(fn: () => T): GuardedOutput<T> {
  const originalFetch = globalThis.fetch;
  let blockedAttempts = 0;

  globalThis.fetch = (() => {
    blockedAttempts += 1;
    throw new Error('Outbound network requests are strictly forbidden during analysis.');
  }) as typeof fetch;

  try {
    const result = fn();
    if (blockedAttempts > 0) {
      throw new Error(`Analysis attempted ${blockedAttempts} outbound request(s).`);
    }
    return { result, externalRequests: 0 };
  } finally {
    globalThis.fetch = originalFetch;
  }
}
