// /api/turn and /api/config logic, shared by the local server (server.js) and the
// Vercel functions (api/*.js).
import { nextStoryPart, storyEnabled, PLACES, StoryError } from './story.js';
import { speech, SAMPLE_RATE, MAX_CHARS } from './voice.js';

// After Gemini says the voice quota is used up, don't ask again for a while: the phone
// switches to its own voice straight away instead of waiting.
let voiceQuotaUntil = 0;

// A keyless clone forwards story requests to this deployment, so the repo works out of the
// box with no secret keys. Override with STORY_SERVER_URL, or set it to "off".
export const DEFAULT_STORY_SERVER = 'https://kahani-saathi.vercel.app';

function storyServer() {
  const v = (process.env.STORY_SERVER_URL || DEFAULT_STORY_SERVER).trim();
  return v && v !== 'off' ? v.replace(/\/$/, '') : null;
}

export function storyMode() {
  if (storyEnabled()) return 'gemini';
  if (storyServer()) return 'remote';
  return 'none';
}

export function config() {
  // Shishupaal's Gemini voice is available wherever stories are (same key or same live server).
  return { story: storyMode(), voice: storyMode() !== 'none' };
}

// ---------------------------------------------------------------- rate limits
// In memory, so per server instance. The real cost guard is the Gemini project's
// quota / spend cap (see README).
// Stories and voice have separate budgets: one story is ~4 story calls and ~12 voice calls.
const LIMITS = {
  story: { perIp: Number(process.env.RATE_PER_IP_10MIN) || 40, perDay: Number(process.env.RATE_PER_DAY) || 3000 },
  voice: { perIp: Number(process.env.VOICE_PER_IP_10MIN) || 120, perDay: Number(process.env.VOICE_PER_DAY) || 9000 },
};
const buckets = { story: { hits: new Map(), day: { key: '', count: 0 } }, voice: { hits: new Map(), day: { key: '', count: 0 } } };

function allow(ip, kind = 'story') {
  const { perIp, perDay } = LIMITS[kind];
  const b = buckets[kind];
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  if (b.day.key !== today) b.day = { key: today, count: 0 };
  if (b.day.count >= perDay) return false;
  const list = (b.hits.get(ip) || []).filter((t) => now - t < 10 * 60_000);
  if (list.length >= perIp) { b.hits.set(ip, list); return false; }
  list.push(now);
  b.hits.set(ip, list);
  b.day.count++;
  if (b.hits.size > 5000) for (const [k, v] of b.hits) if (!v.some((t) => now - t < 10 * 60_000)) b.hits.delete(k);
  return true;
}

// ---------------------------------------------------------------- validation
const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

function validate(b) {
  if (!b || typeof b !== 'object') return null;
  const phase = oneOf(b.phase, ['start', 'continue', 'ending'], null);
  if (!phase) return null;
  const totalParts = Math.min(6, Math.max(2, Number(b.totalParts) || 4));
  return {
    phase,
    part: Math.min(totalParts, Math.max(1, Number(b.part) || 1)),
    totalParts,
    vocabTurn: Boolean(b.vocabTurn),
    childName: str(b.childName, 24) || 'dost',
    ageBand: oneOf(b.ageBand, ['4-6', '7-9'], '4-6'),
    prefLang: oneOf(b.prefLang, ['hi', 'en'], 'hi'),
    seed: str(b.seed, 300),
    storySoFar: (Array.isArray(b.storySoFar) ? b.storySoFar : []).slice(-30).map((s) => str(s, 300)).filter(Boolean),
    lastQuestion: str(b.lastQuestion, 300),
    childAnswer: str(b.childAnswer, 500),
    usedWord: str(b.usedWord, 40),
    safetyHint: Boolean(b.safetyHint),
    lastPlace: oneOf(b.lastPlace, PLACES, ''),
  };
}

/**
 * @returns {Promise<{status:number, body:object}>}
 */
export async function handleTurn(body, ip = 'local') {
  const req = validate(body);
  if (!req) return { status: 400, body: { error: 'bad_request' } };
  if (!req.seed && req.phase === 'start') return { status: 400, body: { error: 'no_seed' } };

  const mode = storyMode();
  if (mode === 'none') return { status: 503, body: { error: 'story_not_configured' } };

  if (mode === 'remote') {
    try {
      const res = await fetch(`${storyServer()}/api/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(40_000),
      });
      return { status: res.status, body: await res.json() };
    } catch (err) {
      console.error('[story] remote story server failed:', err.message);
      return { status: 502, body: { error: 'story_failed' } };
    }
  }

  if (!allow(ip)) return { status: 429, body: { error: 'rate_limited' } };
  try {
    return { status: 200, body: await nextStoryPart(req) };
  } catch (err) {
    if (err instanceof StoryError) console.error('[story] unusable response:', err.message);
    else if (err?.status === 400 || err?.status === 401 || err?.status === 403) console.error(`[story] Gemini rejected the request (${err.status}): check GEMINI_API_KEY`, err.message);
    else if (err?.status === 429) console.error('[story] Gemini rate limit / quota reached');
    else console.error('[story] error:', err?.status ?? '', err?.message);
    return { status: 502, body: { error: 'story_failed' } };
  }
}

export function clientIp(headers, fallback = 'local') {
  const fwd = headers['x-forwarded-for'];
  return (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0].trim() || headers['x-real-ip'] || fallback;
}

// ---------------------------------------------------------------- voice
const PCM_TYPE = `audio/l16; rate=${SAMPLE_RATE}; channels=1`;

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

/**
 * POST /api/speak {text, ageBand} -> streamed raw PCM (audio/l16, 24 kHz mono).
 * Writes straight to a Node response so audio reaches the phone while Gemini is still speaking.
 */
export async function handleSpeak(body, ip, res) {
  const text = str(body?.text, MAX_CHARS);
  const ageBand = oneOf(body?.ageBand, ['4-6', '7-9'], '4-6');
  if (!text) return sendJson(res, 400, { error: 'bad_request' });

  const mode = storyMode();
  if (mode === 'none') return sendJson(res, 503, { error: 'voice_not_configured' });

  const ac = new AbortController();
  res.on('close', () => ac.abort()); // the child tapped Home: stop paying for audio nobody hears

  if (mode === 'remote') {
    try {
      const up = await fetch(`${storyServer()}/api/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, ageBand }),
        signal: AbortSignal.any([ac.signal, AbortSignal.timeout(60_000)]),
      });
      if (!up.ok || !up.body) return sendJson(res, up.status || 502, { error: 'voice_failed' });
      res.writeHead(200, { 'Content-Type': PCM_TYPE, 'Cache-Control': 'no-store' });
      for await (const chunk of up.body) res.write(chunk);
      return res.end();
    } catch (err) {
      if (!ac.signal.aborted) console.error('[voice] remote voice server failed:', err.message);
      return res.headersSent ? res.destroy() : sendJson(res, 502, { error: 'voice_failed' });
    }
  }

  if (Date.now() < voiceQuotaUntil) return sendJson(res, 429, { error: 'voice_quota' });
  if (!allow(ip, 'voice')) return sendJson(res, 429, { error: 'rate_limited' });
  const it = speech(text, ageBand, ac.signal)[Symbol.asyncIterator]();
  try {
    // Wait for the first audio before answering, so a Gemini error can still be a clean 502.
    const first = await it.next();
    res.writeHead(200, { 'Content-Type': PCM_TYPE, 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
    if (!first.done) res.write(first.value);
    for (let r = await it.next(); !r.done; r = await it.next()) res.write(r.value);
    res.end();
  } catch (err) {
    if (ac.signal.aborted) return res.destroy();
    if (err?.status === 429) {
      voiceQuotaUntil = Date.now() + 10 * 60_000;
      console.error('[voice] Gemini TTS quota reached; phone voice for the next 10 min.', String(err.message).slice(0, 200));
    }
    else console.error('[voice] error:', err?.status ?? '', err?.message);
    if (res.headersSent) res.destroy(); // the phone keeps what it got and finishes with its own voice
    else sendJson(res, err?.status === 429 ? 429 : 502, { error: 'voice_failed' });
  }
}
