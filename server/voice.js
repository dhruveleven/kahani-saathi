// Shishupaal's voice: Gemini TTS (gemini-3.8-flash-lite-tts, voice Sulafat), streamed to the phone as raw
// 16-bit PCM (24 kHz, mono) so he starts talking within about a second instead of after
// the whole clip is made. The phone falls back to its own speech voice if this fails.
import { GoogleGenAI } from '@google/genai';

// Lite has its own (larger) free quota; the full model allows only 10 requests a day on the free tier.
const MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts';
export const VOICE = process.env.TTS_VOICE || 'Sulafat';
export const SAMPLE_RATE = 24000;
export const MAX_CHARS = 900; // one story part (reaction + story + question) fits easily

// Kept short: long style prompts make the voice drift between turns.
const STYLE = {
  '4-6': 'warm, gentle and playful storyteller for a small child, speaking slowly and clearly',
  '7-9': 'warm, playful and expressive storyteller for a child, at a relaxed pace',
};

let client = null;
function getClient() {
  if (!client) {
    client = new GoogleGenAI({
      apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY,
      httpOptions: { apiVersion: 'v1beta', timeout: 30_000 }, // the TTS models are v1beta only
    });
  }
  return client;
}

// Short lines repeat a lot ("हम्म... सोचने दो!", "एक बार और बोलोगे?"), so keep their audio.
const cache = new Map();
const CACHE_MAX = 300;
const CACHEABLE = 160;

/**
 * Yields Buffers of raw PCM as Gemini makes them.
 * @param {string} text
 * @param {'4-6'|'7-9'} ageBand
 * @param {AbortSignal} signal
 */
export async function* speech(text, ageBand, signal) {
  const key = `${VOICE}|${ageBand}|${text}`;
  const hit = cache.get(key);
  if (hit) { yield hit; return; }

  const stream = await getClient().interactions.create({
    model: MODEL,
    input: [{
      type: 'user_input',
      content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: STYLE[ageBand] || STYLE['4-6'] }] }],
    }],
    response_format: { type: 'audio', mime_type: 'audio/l16', sample_rate: SAMPLE_RATE },
    generation_config: { speech_config: [{ voice: VOICE }] },
    store: false,
    stream: true,
  }, { signal, maxRetries: 0 }); // the SDK would otherwise retry a quota error for ~30 s

  const parts = [];
  try {
    for await (const ev of stream) {
      if (signal.aborted) break;
      if (ev.event_type === 'error') throw new Error(`tts error event: ${JSON.stringify(ev.error ?? ev).slice(0, 200)}`);
      if (ev.event_type === 'step.delta' && ev.delta?.type === 'audio' && ev.delta.data) {
        const b = Buffer.from(ev.delta.data, 'base64');
        parts.push(b);
        yield b;
      }
    }
  } finally {
    if (signal.aborted) stream.controller?.abort();
  }
  if (!parts.length) throw new Error('tts returned no audio');
  if (!signal.aborted && text.length <= CACHEABLE) {
    cache.set(key, Buffer.concat(parts));
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  }
}
