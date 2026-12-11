// Calfa site worker: serves static files from web/ and proxies the in-browser
// voice models (/m/...) from Hugging Face so they load same-origin (Hugging Face sends
// no CORS header for this site). Only pinned, allow-listed model repos are served.
const MODELS = {
  'onnx-community/whisper-base': '27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c',
  'onnx-community/Kokoro-82M-v1.0-ONNX': '1939ad2a8e416c0acfeecc08a694d14ef25f2231',
};
const FILE_RE = /^[A-Za-z0-9_\-./]+$/;

async function model(request, url, ctx) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('method', { status: 405 });
  const m = url.pathname.match(/^\/m\/([^/]+\/[^/]+)\/resolve\/([^/]+)\/(.+)$/);
  if (!m) return new Response('not found', { status: 404 });
  const repo = m[1], rev = m[2], file = m[3];
  const sha = MODELS[repo];
  if (!sha || (rev !== 'main' && rev !== sha) || !FILE_RE.test(file) || file.includes('..')) {
    return new Response('not found', { status: 404 });
  }
  const up = await fetch('https://huggingface.co/' + repo + '/resolve/' + sha + '/' + file, { redirect: 'follow' });
  if (up.status === 404) return new Response('not found', { status: 404, headers: { 'cache-control': 'public, max-age=3600' } });
  if (!up.ok) return new Response('upstream ' + up.status, { status: 502 });
  const h = new Headers();
  h.set('content-type', up.headers.get('content-type') || 'application/octet-stream');
  const len = up.headers.get('content-length');
  if (len) h.set('content-length', len);
  // Files are pinned to a commit, so browsers may keep them for a year.
  h.set('cache-control', 'public, max-age=31536000, immutable');
  h.set('x-content-type-options', 'nosniff');
  const res = new Response(up.body, { status: 200, headers: h });
  return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/m/')) return model(request, url, ctx);
    return env.ASSETS.fetch(request);
  },
};
