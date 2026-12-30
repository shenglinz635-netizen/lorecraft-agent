/**
 * Vercel Serverless Function alternative for the Rate-Limited LLM Proxy.
 * Set env vars in Vercel Project Settings:
 *   LLM_API_KEY, LLM_BASE_URL, LLM_MODEL, ALLOWED_ORIGIN
 */
export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || '*';
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Missing LLM_API_KEY' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const body = (await req.json()) as {
    messages?: unknown[];
    temperature?: number;
    max_tokens?: number;
    model?: string;
  };
  const base = (process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const resp = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.LLM_MODEL || body.model || 'deepseek-chat',
      temperature: typeof body.temperature === 'number' ? Math.min(0.8, Math.max(0, body.temperature)) : 0.2,
      max_tokens: Math.min(2400, Number(body.max_tokens) || 1800),
      messages: Array.isArray(body.messages) ? body.messages.slice(0, 6) : [],
    }),
  });

  return new Response(await resp.text(), {
    status: resp.status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
