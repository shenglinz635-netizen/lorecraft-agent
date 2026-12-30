import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS Cloudflare Worker module
import worker from '../cloudflare-worker/worker.js';

describe('5. Cloudflare Worker rate-limited LLM proxy', () => {
  it('handles CORS OPTIONS preflight and rejects non-POST methods', async () => {
    const optRes = await worker.fetch(new Request('https://proxy.test/api/llm', { method: 'OPTIONS' }), {
      ALLOWED_ORIGIN: 'https://shenglinz635-netizen.github.io',
    });
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get('Access-Control-Allow-Origin')).toBe('https://shenglinz635-netizen.github.io');

    const getRes = await worker.fetch(new Request('https://proxy.test/api/llm', { method: 'GET' }), {});
    expect(getRes.status).toBe(405);
  });

  it('returns 500 when server LLM_API_KEY is missing and enforces per-IP rate limit (429 on 31st call)', async () => {
    const makeReq = (ip: string) =>
      new Request('https://proxy.test/api/llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      });

    const missingKeyRes = await worker.fetch(makeReq('10.0.0.1'), {});
    expect(missingKeyRes.status).toBe(500);

    // Exhaust 30 requests from a distinct IP -> 31st must hit 429 rate limit
    let lastStatus = 0;
    for (let i = 0; i < 31; i++) {
      const res = await worker.fetch(makeReq('10.0.0.99'), {});
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
