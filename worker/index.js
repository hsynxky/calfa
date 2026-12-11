// Calfa site worker: serves static files from web/ and the voice endpoints of the help bot.
// /api/stt: speech to text with Whisper Large v3 Turbo (MIT) on Cloudflare Workers AI.
// /api/fx: TCMB günlük döviz kurları (herkese açık veri, 1 saat önbellek).
// /api/scene: Stüdyo için AI sahne arka planı (FLUX.1 schnell, Workers AI ücretsiz kotası içinde; giriş ve günlük sınır gerekir).
const MAX_AUDIO = 1_100_000; // about 34 s of 16 kHz 16-bit mono WAV

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Only the site's own pages may call the endpoints.
function sameSite(request, url) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = request.headers.get('origin');
  return !origin || origin === url.origin;
}

function b64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function stt(request, env) {
  const len = +request.headers.get('content-length') || 0;
  if (len > MAX_AUDIO) return json({ error: 'too_long' }, 413);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_AUDIO) return json({ error: 'bad_audio' }, 400);
  const r = await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
    audio: b64(buf),
    language: 'tr',
    task: 'transcribe',
    vad_filter: true,
    initial_prompt: 'Calfa, Trendyol, Hepsiburada, kâr, KDV, buybox, stüdyo, panel.',
  });
  return json({ text: String((r && r.text) || '').trim() });
}

const SB = 'https://kzoeppzgjjutfthitnjp.supabase.co';
const SB_KEY = 'sb_publishable_AUjSb4CqwKMlvAmb_QdoEA_W-hXJQNw';

async function fx() {
  const r = await fetch('https://www.tcmb.gov.tr/kurlar/today.xml', { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!r.ok) return json({ error: 'tcmb_' + r.status }, 502);
  const x = await r.text(), out = {};
  const date = (x.match(/Tarih="([\d.]+)"/) || [])[1] || null;
  for (const m of x.matchAll(/<Currency[^>]*CurrencyCode="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g)) {
    const g = (t) => { const v = (m[2].match(new RegExp('<' + t + '>([\\d.]+)</' + t + '>')) || [])[1]; return v ? +v : null; };
    const unit = g('Unit') || 1, sell = g('ForexSelling'), buy = g('ForexBuying');
    if (sell || buy) out[m[1]] = { buy: buy && buy / unit, sell: sell && sell / unit };
  }
  if (!out.USD) return json({ error: 'parse' }, 502);
  return new Response(JSON.stringify({ date, rates: out }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=1800' } });
}

const SCENES = {
  salon: 'a bright modern living room with a light oak sideboard, soft daylight from a window, plants, neutral beige tones',
  mutfak: 'a clean modern kitchen countertop of white marble, soft morning light, blurred kitchen in the background',
  yatak: 'a cozy bedroom with linen bedding and warm soft lamp light, calm neutral colors',
  doga: 'an outdoor garden scene with green grass and soft sunlight, shallow depth of field',
  plaj: 'a sunny sandy beach with calm turquoise sea in the background, summer light',
  ahsap: 'a rustic wooden table top in a cafe, warm light, blurred background',
  studyo: 'a minimal photo studio with a seamless pastel backdrop and a round podium, soft even lighting',
  kis: 'a cozy winter interior with a knitted blanket, warm fairy lights, snow visible through the window',
};
async function scene(request, env) {
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return json({ error: 'login' }, 401);
  const u = await fetch(SB + '/auth/v1/user', { headers: { apikey: SB_KEY, authorization: 'Bearer ' + tok } });
  if (!u.ok) return json({ error: 'login' }, 401);
  let b = {}; try { b = await request.json(); } catch (_) { /* boş */ }
  const base = SCENES[b.scene]; if (!base) return json({ error: 'scene' }, 400);
  const q = await fetch(SB + '/rest/v1/rpc/use_quota', { method: 'POST', headers: { apikey: SB_KEY, authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify({ p_kind: 'ai_scene', p_user_limit: 10, p_total_limit: 120 }) });
  if (!q.ok || (await q.json()) !== true) return json({ error: 'quota' }, 429);
  const extra = String(b.note || '').replace(/[^\p{L}\p{N} ,.-]/gu, '').slice(0, 120);
  const r = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', {
    prompt: `Empty product photography background: ${base}${extra ? ', ' + extra : ''}. Empty space in the center foreground for a product, no products, no people, no text, no logos, photorealistic, high quality.`,
    steps: 4,
  });
  if (!r || !r.image) return json({ error: 'failed' }, 502);
  return json({ image: 'data:image/jpeg;base64,' + r.image });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/stt') {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      if (!sameSite(request, url)) return json({ error: 'forbidden' }, 403);
      try {
        return await stt(request, env);
      } catch (e) {
        console.log('voice error', String((e && e.message) || e));
        return json({ error: 'failed', detail: String((e && e.message) || e).slice(0, 200) }, 502);
      }
    }
    if (url.pathname === '/api/fx') {
      try { return await fx(); } catch (e) { return json({ error: 'failed' }, 502); }
    }
    if (url.pathname === '/api/scene') {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      if (!sameSite(request, url)) return json({ error: 'forbidden' }, 403);
      try { return await scene(request, env); } catch (e) {
        console.log('scene error', String((e && e.message) || e));
        return json({ error: 'failed' }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
