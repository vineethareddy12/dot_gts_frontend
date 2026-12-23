// Retry only safe reads when a sleeping or briefly unavailable upstream gateway
// returns a transient error. Never retry a mutation or an authentication denial.
const RETRYABLE = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [2000, 4000, 8000, 12000, 15000, 15000, 15000, 15000, 15000];
const TOTAL_TIMEOUT_MS = 120_000;
const ATTEMPT_TIMEOUT_MS = 45_000;

export async function readUpstream(url: string, init: RequestInit = {}) {
  if (init.method && init.method !== 'GET') throw new Error('Retry is limited to GET');
  const deadline = Date.now() + TOTAL_TIMEOUT_MS;
  for (let attempt = 0; ; attempt++) {
    const remaining = Math.max(1, deadline - Date.now());
    const timeout = AbortSignal.timeout(Math.min(remaining, ATTEMPT_TIMEOUT_MS));
    const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
    const delay = RETRY_DELAYS_MS[attempt];
    const mayRetry = () => delay !== undefined && !init.signal?.aborted && Date.now() + delay + 1000 < deadline;
    let response: Response;
    try {
      response = await fetch(url, { ...init, method: 'GET', signal });
    } catch (error) {
      if (!mayRetry()) throw error;
      await new Promise<void>(resolve => setTimeout(resolve, delay));
      continue;
    }
    if (!RETRYABLE.has(response.status) || !mayRetry()) return response;
    // Release the failed response before issuing another fetch.
    void response.body?.cancel().catch(() => {});
    await new Promise<void>(resolve => setTimeout(resolve, delay));
  }
}
