// Calfa site worker: serves static files from web/ and the voice endpoints of the help bot.
// /api/stt: speech to text with Whisper Large v3 Turbo (MIT) on Cloudflare Workers AI.
// /api/tts: text to speech with OpenAI tts-1 through Workers AI (paid per character).
const MAX_AUDIO = 1_100_000; // about 34 s of 16 kHz 16-bit mono WAV
const MAX_TEXT = 600;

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

// Bot sesi: OpenAI tts-1 (Workers AI üzerinden, karakter başına ücretli). Ses MP3 olarak döner.
async function tts(request, env) {
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: 'bad_json' }, 400); }
  const text = String((body && body.text) || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
  if (!text) return json({ error: 'empty' }, 400);
  const r = await env.AI.run('openai/tts-1', { text, voice: 'nova', response_format: 'mp3', speed: 1.05 });
  if (r instanceof ReadableStream || r instanceof ArrayBuffer || r instanceof Uint8Array) {
    return new Response(r, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
  }
  const audio = r && (r.result && r.result.audio || r.audio);
  if (!audio) throw new Error('no audio: ' + JSON.stringify(r).slice(0, 150));
  if (/^https:\/\//.test(audio)) {
    const a = await fetch(audio);
    if (!a.ok) throw new Error('audio fetch ' + a.status);
    return new Response(a.body, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
  }
  const bin = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
  return new Response(bin, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/stt' || url.pathname === '/api/tts') {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      if (!sameSite(request, url)) return json({ error: 'forbidden' }, 403);
      try {
        return url.pathname === '/api/stt' ? await stt(request, env) : await tts(request, env);
      } catch (e) {
        console.log('voice error', String((e && e.message) || e));
        return json({ error: 'failed', detail: String((e && e.message) || e).slice(0, 200) }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
