// Calfa sesli asistan işçisi. Tarayıcıda, cihazın kendisinde çalışır; ses hiçbir sunucuya gönderilmez.
// Ses tanıma: Whisper (MIT) · Seslendirme: Kokoro-82M (Apache-2.0) · Çalıştırıcı: transformers.js (Apache-2.0)
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
import { phonemize } from './tr-g2p.js';

const ORIGIN = self.location.origin;
T.env.allowLocalModels = false;
T.env.remoteHost = ORIGIN + '/m/';
T.env.remotePathTemplate = '{model}/resolve/{revision}/';
if (self.crossOriginIsolated) T.env.backends.onnx.wasm.numThreads = Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));

const STT = { id: 'onnx-community/whisper-base', rev: '27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c' };
const TTS = { id: 'onnx-community/Kokoro-82M-v1.0-ONNX', rev: '1939ad2a8e416c0acfeecc08a694d14ef25f2231' };
let VOICE = 'if_sara';

let asr = null, asrP = null, tts = null, ttsP = null;
const voices = {};

function progress(part) {
  return (p) => {
    if (p && (p.status === 'progress' || p.status === 'done')) {
      postMessage({ t: 'progress', part, file: p.file, loaded: p.loaded || 0, total: p.total || 0, status: p.status });
    }
  };
}

function loadStt() {
  if (!asrP) asrP = T.pipeline('automatic-speech-recognition', STT.id, {
    revision: STT.rev, dtype: 'q8', device: 'wasm', progress_callback: progress('stt'),
  }).then((p) => (asr = p));
  return asrP;
}

async function voiceData(name) {
  if (voices[name]) return voices[name];
  const url = ORIGIN + '/m/' + TTS.id + '/resolve/' + TTS.rev + '/voices/' + name + '.bin';
  let buf;
  try {
    const c = await caches.open('calfa-voice');
    const hit = await c.match(url);
    if (hit) buf = await hit.arrayBuffer();
    else {
      const r = await fetch(url);
      if (!r.ok) throw new Error('voice ' + r.status);
      await c.put(url, r.clone());
      buf = await r.arrayBuffer();
    }
  } catch (e) {
    const r = await fetch(url);
    buf = await r.arrayBuffer();
  }
  return (voices[name] = new Float32Array(buf));
}

function loadTts() {
  if (!ttsP) ttsP = Promise.all([
    T.AutoTokenizer.from_pretrained(TTS.id, { revision: TTS.rev }),
    T.StyleTextToSpeech2Model.from_pretrained(TTS.id, { revision: TTS.rev, dtype: 'q8', device: 'wasm', progress_callback: progress('tts') }),
    voiceData(VOICE),
  ]).then(([tok, model]) => (tts = { tok, model }));
  return ttsP;
}

// Uzun cevabı cümlelere böler ki ilk cümle hemen okunmaya başlasın.
function chunks(text) {
  const parts = String(text).replace(/\s+/g, ' ').match(/[^.!?…\n]+[.!?…]*/g) || [];
  const out = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + ' ' + p).length > 180 && cur) { out.push(cur.trim()); cur = p; } else cur += ' ' + p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

async function speak(text, speed, voice, fix) {
  const { tok, model } = tts;
  const vb = await voiceData(voice || VOICE);
  const ph = fix ? fix(phonemize(text)) : phonemize(text);
  if (!ph) return null;
  const { input_ids } = tok(ph, { truncation: true });
  const n = Math.min(Math.max(input_ids.dims.at(-1) - 2, 0), 509);
  const style = vb.slice(n * 256, n * 256 + 256);
  const { waveform } = await model({
    input_ids,
    style: new T.Tensor('float32', style, [1, 256]),
    speed: new T.Tensor('float32', [speed || 1], [1]),
  });
  return { audio: waveform.data, ph };
}

let ttsJob = 0;
self.onmessage = async (e) => {
  const m = e.data || {};
  try {
    if (m.t === 'init') {
      const want = m.parts || ['stt'];
      if (m.voice) VOICE = m.voice;
      await Promise.all(want.map((p) => (p === 'tts' ? loadTts() : loadStt())));
      postMessage({ t: 'ready', parts: want });
    } else if (m.t === 'stt') {
      await loadStt();
      const r = await asr(m.audio, { language: 'turkish', task: 'transcribe' });
      postMessage({ t: 'stt', id: m.id, text: (r && r.text ? r.text : '').trim() });
    } else if (m.t === 'tts') {
      await loadTts();
      const job = ++ttsJob;
      const list = chunks(m.text);
      for (let i = 0; i < list.length; i++) {
        if (job !== ttsJob) return;
        const r = await speak(list[i], m.speed, m.voice, m.fix ? new Function('p', 'return ' + m.fix) : null);
        if (job !== ttsJob) return;
        if (r) postMessage({ t: 'tts', id: m.id, audio: r.audio, rate: 24000, ph: r.ph, last: i === list.length - 1 }, [r.audio.buffer]);
      }
      if (!list.length) postMessage({ t: 'tts', id: m.id, audio: null, last: true });
    } else if (m.t === 'cancel') {
      ttsJob++;
    }
  } catch (err) {
    postMessage({ t: 'error', id: m.id, what: m.t, message: String((err && err.message) || err) });
  }
};
