// Shishupaal's voice. First choice: Gemini TTS streamed from the server (a warm, human
// voice that stays the same in every language). Fallback: the phone's own speech voice
// (Google TTS on Android Chrome has hi-IN and en-IN voices).
import { SPEECH_LANG } from './i18n.js';
import { unlockAudio } from './mic.js';

let voices = [];
let ageBand = '4-6';

function loadVoices() {
  voices = window.speechSynthesis?.getVoices() || [];
  return voices;
}

export async function initVoices() {
  if (!('speechSynthesis' in window)) return;
  if (loadVoices().length) return;
  await new Promise((r) => {
    speechSynthesis.addEventListener('voiceschanged', () => { loadVoices(); r(); }, { once: true });
    setTimeout(r, 1500);
  });
}

export function setAgeBand(band) { ageBand = band; }

function pickVoice(bcp) {
  const base = bcp.split('-')[0];
  const exact = voices.filter((v) => v.lang.replace('_', '-').toLowerCase() === bcp.toLowerCase());
  const loose = voices.filter((v) => v.lang.toLowerCase().startsWith(base));
  const pool = exact.length ? exact : loose;
  // Prefer natural/online Google voices, and a female voice for Shishupaal if names say so.
  return pool.find((v) => /google|natural|neural/i.test(v.name)) || pool[0] || null;
}

export function hasVoiceFor(lang) {
  if (!voices.length) loadVoices();
  return Boolean(pickVoice(SPEECH_LANG[lang] || 'hi-IN'));
}

// One voice for Shishupaal. Each language has its own speaker on the phone, so changing the
// voice language mid-story sounds like a different person talking. The voice only changes
// when the text's script needs it: Devanagari needs hi-IN. Latin text (English or romanised Hindi) is read fine by any Indian voice,
// so it keeps the current voice.
let voiceLang = 'hi';

/** Call at the start of a story or replay with the parent's chosen language. */
export function setVoiceLang(lang) { voiceLang = SPEECH_LANG[lang] ? lang : 'hi'; }

function voiceLangFor(text) {
  if (/[ऀ-ॿ]/.test(text)) return 'hi';
  return voiceLang;
}


let speaking = false;

/** The phone's own voice for one line; resolves when done (or after a safety timeout: Android sometimes skips onend). */
function phoneSpeak(text, signal) {
  return new Promise((resolve) => {
    if (!text || !('speechSynthesis' in window) || signal?.aborted) return resolve();
    if (!voices.length) loadVoices(); // voices can arrive after boot; never fall back to the default voice if they're there
    voiceLang = voiceLangFor(text);
    const bcp = SPEECH_LANG[voiceLang];
    const u = new SpeechSynthesisUtterance(text);
    u.lang = bcp;
    const v = pickVoice(bcp);
    if (v) u.voice = v;
    u.rate = ageBand === '4-6' ? 0.82 : 0.9;
    u.pitch = 1.15;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      speaking = false;
      clearTimeout(safety);
      signal?.removeEventListener('abort', onAbort);
      resolve();
    };
    const onAbort = () => { speechSynthesis.cancel(); finish(); };
    signal?.addEventListener('abort', onAbort);
    const safety = setTimeout(finish, 2500 + text.length * 110);
    u.onend = finish;
    u.onerror = finish;
    speaking = true;
    speechSynthesis.speak(u);
  });
}

// ---------------------------------------------------------------- Gemini voice
// The server streams raw 16-bit PCM (24 kHz mono) from Gemini TTS. Chunks are scheduled
// back to back on the Web Audio clock, so Shishupaal starts talking as soon as the first
// chunk lands. Anything that goes wrong falls back to the phone voice above.
const RATE = 24000;
const FIRST_AUDIO_MS = 6000; // no audio by then: use the phone voice
const STALL_MS = 8000;       // stream stopped mid-way: finish with the phone voice

let cloudOn = false;
let cloudPausedUntil = 0; // the server said the voice quota is used up
const live = new Set(); // playing AudioBufferSourceNodes, so Home can silence them
const memo = new Map(); // short lines already heard this session -> Int16Array

/** Turn the Gemini voice on when the server has it (/api/config says voice: true). */
export function setCloudVoice(on) { cloudOn = Boolean(on); }

function toFloat(int16) {
  const f = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) f[i] = int16[i] / 32768;
  return f;
}

// Gemini leaves long silences between sentences. Keep each pause to at most MAX_PAUSE, and
// drop the silence before the first word so Shishupaal starts talking sooner.
const MAX_PAUSE = Math.round(RATE * 0.25);
const QUIET = 500; // |sample| under this (of 32768) counts as silence
function pauseTrimmer() {
  let run = MAX_PAUSE; // starts "already paused": leading silence is dropped
  return (int16) => {
    const out = new Int16Array(int16.length);
    let n = 0;
    for (let i = 0; i < int16.length; i++) {
      const v = int16[i];
      if (v > -QUIET && v < QUIET) { if (++run > MAX_PAUSE) continue; } else run = 0;
      out[n++] = v;
    }
    return n === int16.length ? int16 : out.slice(0, n);
  };
}

/** Lines start at their share of the characters: speech runs at a near-steady pace. */
function lineStarts(lines) {
  const total = lines.reduce((n, l) => n + l.length, 0) || 1;
  let acc = 0;
  return lines.map((l) => { const s = acc / total; acc += l.length; return s; });
}

/**
 * Play the Gemini voice for these lines. Calls onLine(i) as each line starts.
 * @returns {Promise<{pcm: Int16Array|null, reached: number}>} pcm is null if no audio came;
 *   reached is the last line that was heard (so the caller can finish the rest another way).
 */
async function cloudSpeak(lines, signal, onLine) {
  // The same AudioContext the mic uses; the first tap on the big mic unlocked it.
  // resume() can hang without a tap, so don't wait long for it.
  const ctx = await Promise.race([unlockAudio().catch(() => null), new Promise((r) => setTimeout(() => r(null), 800))]);
  if (!ctx || ctx.state !== 'running') return { pcm: null, reached: -1 };
  const text = lines.join(' ');
  const starts = lineStarts(lines);
  const charsPerSec = 11; // rough pace, only used until the stream is complete

  let t0 = 0;            // ctx time the first sample plays
  let queued = 0;        // seconds of audio scheduled
  let streamDone = false;
  let reached = -1;
  const chunks = [];
  const trim = pauseTrimmer();
  const mine = new Set();
  const silence = () => { for (const s of mine) { try { s.stop(); } catch {} } };
  signal.addEventListener('abort', silence, { once: true });

  const schedule = (int16) => {
    if (!int16.length || signal.aborted) return;
    const buf = ctx.createBuffer(1, int16.length, RATE);
    buf.copyToChannel(toFloat(int16), 0);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    if (!t0) t0 = ctx.currentTime + 0.06;
    const at = Math.max(t0 + queued, ctx.currentTime + 0.01); // never schedule in the past
    queued = at - t0 + buf.duration;
    src.start(at);
    live.add(src);
    mine.add(src);
    src.onended = () => { live.delete(src); mine.delete(src); };
  };

  const tick = () => {
    if (!t0) return;
    const played = ctx.currentTime - t0;
    const total = streamDone ? queued : Math.max(queued, text.length / charsPerSec);
    while (reached + 1 < lines.length && starts[reached + 1] * total <= played + 0.05) {
      reached++;
      onLine?.(reached);
    }
  };

  const hit = memo.get(text);
  if (hit) {
    speaking = true;
    schedule(hit);
    chunks.push(hit);
    streamDone = true;
  } else {
    const ac = new AbortController();
    const stop = () => ac.abort();
    signal.addEventListener('abort', stop, { once: true });
    let timer = setTimeout(stop, FIRST_AUDIO_MS);
    try {
      const res = await fetch('/api/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, ageBand }),
        signal: ac.signal,
      });
      if (res.status === 429) cloudPausedUntil = Date.now() + 10 * 60_000;
      if (!res.ok || !res.body) throw new Error(`voice ${res.status}`);
      const reader = res.body.getReader();
      let odd = null; // a chunk can end half-way through a 16-bit sample
      const ticker = setInterval(tick, 80);
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          clearTimeout(timer);
          timer = setTimeout(stop, STALL_MS);
          let bytes = value;
          if (odd) { bytes = new Uint8Array(odd.length + value.length); bytes.set(odd); bytes.set(value, odd.length); odd = null; }
          if (bytes.length % 2) { odd = bytes.slice(-1); bytes = bytes.subarray(0, bytes.length - 1); }
          const int16 = trim(new Int16Array(bytes.slice().buffer)); // little-endian, like every phone
          if (!int16.length) continue;
          chunks.push(int16);
          speaking = true;
          schedule(int16);
        }
      } finally {
        clearInterval(ticker);
      }
    } catch (err) {
      if (signal.aborted) { speaking = false; throw err; }
      if (!chunks.length) {
        console.warn('[voice] Gemini voice unavailable, using the phone voice:', err.message);
        return { pcm: null, reached: -1 };
      }
      console.warn('[voice] Gemini voice stopped mid-way:', err.message);
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
    }
    streamDone = true;
  }

  // Let everything scheduled play out, moving the captions along.
  await new Promise((resolve) => {
    const iv = setInterval(() => {
      tick();
      if (signal.aborted || ctx.currentTime >= t0 + queued) { clearInterval(iv); resolve(); }
    }, 80);
  });
  speaking = false;
  signal.removeEventListener('abort', silence);

  const n = chunks.reduce((a, c) => a + c.length, 0);
  const pcm = new Int16Array(n);
  let o = 0;
  for (const c of chunks) { pcm.set(c, o); o += c.length; }
  if (text.length <= 160 && !hit) memo.set(text, pcm);
  return { pcm, reached };
}

/** 16-bit PCM -> a WAV Blob, so saved stories replay in the same voice with no network. */
export function pcmToWav(pcm) {
  const h = new DataView(new ArrayBuffer(44));
  const w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.byteLength, true); w(8, 'WAVE');
  w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, RATE, true); h.setUint32(28, RATE * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true);
  w(36, 'data'); h.setUint32(40, pcm.byteLength, true);
  return new Blob([h.buffer, pcm.buffer], { type: 'audio/wav' });
}

/**
 * Shishupaal says these lines, in order, as one breath of speech.
 * Gemini voice when available; the phone voice for anything it can't cover.
 * @param {string[]} lines
 * @param {{signal?: AbortSignal, onLine?: (i:number)=>void}} opts
 * @returns {Promise<Blob|null>} the audio (WAV) when it all came from the Gemini voice
 */
export async function speakLines(lines, { signal, onLine } = {}) {
  lines = lines.map((l) => String(l || '').trim()).filter(Boolean);
  if (!lines.length || signal?.aborted) return null;
  signal = signal || new AbortController().signal;
  let from = 0;
  if (cloudOn && Date.now() > cloudPausedUntil) {
    const { pcm, reached } = await cloudSpeak(lines, signal, onLine);
    if (pcm && reached >= lines.length - 1) return pcmToWav(pcm);
    from = reached + 1; // finish whatever the stream didn't cover
    if (pcm) from = Math.max(from, 1);
  }
  for (let i = from; i < lines.length && !signal.aborted; i++) {
    onLine?.(i);
    await phoneSpeak(lines[i], signal);
  }
  return null;
}

/** One line. */
export function speak(text, _lang, { signal } = {}) {
  return speakLines([text], { signal });
}

/** Replay a saved voice clip, moving the captions along with it. */
export function playVoice(blob, lines, { signal, onLine } = {}) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    const starts = lineStarts(lines);
    let reached = -1;
    const done = () => { clearInterval(iv); URL.revokeObjectURL(url); speaking = false; resolve(); };
    const iv = setInterval(() => {
      if (!a.duration || !isFinite(a.duration)) return;
      while (reached + 1 < lines.length && starts[reached + 1] * a.duration <= a.currentTime + 0.05) onLine?.(++reached);
    }, 80);
    a.onended = done;
    a.onerror = done;
    signal?.addEventListener('abort', () => { a.pause(); done(); }, { once: true });
    speaking = true;
    a.play().catch(done);
  });
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  for (const s of live) { try { s.stop(); } catch {} }
  live.clear();
  speaking = false;
}

export function isSpeaking() { return speaking; }
