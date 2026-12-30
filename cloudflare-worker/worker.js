/**
 * LoreCraft Studio — Rate-Limited Serverless LLM Proxy (Cloudflare Worker)
 *
 * Keeps your LLM API key 100% server-side so static GitHub Pages users (e.g. client reviewers)
 * can experience full LLM work analysis, custom theme design, and free-form local patching
 * without ever entering an API key.
 *
 * Deploy in 2 minutes:
 *   1. Create a free Cloudflare Worker and paste this file.
 *   2. Add Worker Secrets / Environment Variables:
 *        LLM_API_KEY       = sk-xxxx
 *        LLM_BASE_URL      = https://api.deepseek.com/v1   (or OpenAI / OpenRouter / SiliconFlow)
 *        LLM_MODEL         = deepseek-chat
 *        ALLOWED_ORIGIN    = https://shenglinz635-netizen.github.io
 *   3. Build frontend with: VITE_LLM_PROXY_URL=https://<your-worker>.workers.dev/api/llm npm run build
 */

const ipWindow = new Map();
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQ_PER_WINDOW = 30;

function checkRateLimit(ip) {
  const now = Date.now();
  const list = (ipWindow.get(ip) || []).filter((ts) => now - ts < WINDOW_MS);
  if (list.length >= MAX_REQ_PER_WINDOW) {
    return false;
  }
  list.push(now);
  ipWindow.set(ip, list);
  return true;
}

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!checkRateLimit(clientIp)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Try again later.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!env.LLM_API_KEY) {
      return new Response(JSON.stringify({ error: 'Server LLM_API_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    try {
      const body = await request.json();
      const messages = Array.isArray(body.messages) ? body.messages.slice(0, 6) : [];
      if (messages.length === 0) {
        return new Response(JSON.stringify({ error: 'Missing messages' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const upstreamBase = (env.LLM_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
      const upstreamResp = await fetch(`${upstreamBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.LLM_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.LLM_MODEL || body.model || 'deepseek-chat',
          temperature: typeof body.temperature === 'number' ? Math.min(0.8, Math.max(0, body.temperature)) : 0.2,
          max_tokens: Math.min(2400, Number(body.max_tokens) || 1800),
          messages,
        }),
      });

      const text = await upstreamResp.text();
      return new Response(text, {
        status: upstreamResp.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: String(err) }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  },
};
