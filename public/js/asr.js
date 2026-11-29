// Speech recognition with the browser's Web Speech API (Google's recognizer in Chrome on
// Android). No key needed. Push-to-talk: stops 2 s after the child goes quiet, 15 s max.
import { openMic } from './mic.js';
import { SPEECH_LANG } from './i18n.js';

export const LISTEN = {
  SILENCE_STOP_MS: 2000,
  MAX_MS: 15000,
  NO_SPEECH_MS: 7000,
};

const getSR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechSupported = Boolean(getSR());

// iPhone/iPad Safari: dictation must own the mic. Opening it ourselves too (noise check,
// recording) makes iOS suspend our audio and stop recognising after a turn or two.
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MIC_OPEN_MS = 2500; // never wait longer than this for our own mic
const MAX_RESTARTS = 12;  // per turn; Android ends at every pause, iOS sometimes ends at once

// Some phones cannot share the mic between recognition and recording. We try recording
// the child's voice; if recognition fails because of it, we stop recording for good.
const SHARE_KEY = 'kahani-share-mic';
let shareMic = (() => { try { return localStorage.getItem(SHARE_KEY) !== 'no'; } catch { return true; } })();
function disableSharing() {
  shareMic = false;
  try { localStorage.setItem(SHARE_KEY, 'no'); } catch {}
}

/**
 * Listen for one child turn.
 * @param {object} o
 * @param {string} o.lang            'hi' | 'en' — which recognizer language to use
 * @param {(level:number, st:{noisy:boolean})=>void} [o.onLevel]
 * @param {AbortSignal} [o.signal]  abort = stop now and keep what was heard
 * @param {boolean} [o.abortIfNoisy] return {tooNoisy:true} before listening if the room is loud
 * @returns {Promise<{text:string, confidence:number|null, noisy:boolean, tooNoisy?:boolean, audio:Blob|null, error?:string}>}
 */
export async function listen({ lang, onLevel, signal, abortIfNoisy = false }) {
  if (!getSR()) return { text: '', confidence: null, noisy: false, audio: null, error: 'unsupported' };

  // iOS: recognition only, started straight from the tap.
  if (isIOS) return recognise({ lang, onLevel, signal, noisy: false, mic: null }).then((r) => ({ ...r, noisy: false, audio: null }));

  // 1. measure the room (needs the mic briefly even when we can't keep it open)
  let mic = null;
  try {
    mic = await Promise.race([
      openMic(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('mic timeout')), MIC_OPEN_MS)),
    ]);
  } catch (err) {
    if (err?.name === 'NotAllowedError') return { text: '', confidence: null, noisy: false, audio: null, error: 'denied' };
    console.warn('[mic] could not open the mic ourselves; listening without the noise check:', err?.message);
    return recognise({ lang, onLevel, signal, noisy: false, mic: null }).then((r) => ({ ...r, noisy: false, audio: null }));
  }
  const noisy = mic.noisy;
  if (noisy && abortIfNoisy) {
    mic.close();
    return { text: '', confidence: null, noisy: true, tooNoisy: true, audio: null };
  }
  if (!shareMic) { mic.close(); mic = null; } else mic.startRecording();

  // 2. recognise
  const result = await recognise({ lang, onLevel, signal, noisy, mic });

  // 3. the recognizer could not get the mic while we were recording: retry without recording
  if (result.error === 'audio-capture' && mic) {
    mic.close();
    disableSharing();
    return recognise({ lang, onLevel, signal, noisy, mic: null }).then((r) => ({ ...r, noisy, audio: null }));
  }

  let audio = null;
  if (mic) {
    audio = await mic.stopRecording();
    mic.close();
  }
  return { ...result, noisy, audio: result.text ? audio : null };
}

function recognise({ lang, onLevel, signal, noisy, mic }) {
  return new Promise((resolve) => {
    const finals = [];      // final phrases, de-duplicated (Android repeats growing phrases)
    let interim = '';
    let confidence = null;
    let lastHeardAt = 0;
    let done = false;
    let rec = null;
    let error = null;
    let restarts = 0;
    let startedAt = 0;
    const started = performance.now();

    const addFinal = (t) => {
      t = t.trim();
      if (!t) return;
      const last = finals[finals.length - 1];
      if (last && t.toLowerCase().startsWith(last.toLowerCase())) finals[finals.length - 1] = t;
      else if (last && last.toLowerCase().startsWith(t.toLowerCase())) return;
      else finals.push(t);
    };

    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(tick);
      signal?.removeEventListener('abort', finish);
      try { rec?.abort(); } catch {}
      const text = [...finals, interim].join(' ').replace(/\s+/g, ' ').trim();
      resolve({ text, confidence, error: text ? null : error });
    };

    const start = () => {
      const SR = getSR();
      rec = new SR();
      rec.lang = SPEECH_LANG[lang] || 'hi-IN';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        lastHeardAt = performance.now();
        interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            addFinal(r[0].transcript);
            if (r[0].confidence > 0) confidence = r[0].confidence;
          } else {
            interim += r[0].transcript;
          }
        }
      };
      rec.onspeechstart = () => { lastHeardAt = performance.now(); };
      rec.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return; // onend handles it
        error = e.error;
        finish();
      };
      // Android ends recognition at the first pause. Kids pause mid-sentence, so restart
      // until our own silence rule says the turn is over.
      rec.onend = () => {
        if (done) return;
        if (interim) { addFinal(interim); interim = ''; }
        // Never hammer the recognizer: a capped number of restarts, slower if it ended at once.
        if (++restarts > MAX_RESTARTS) { finish(); return; }
        const quick = performance.now() - startedAt < 500;
        setTimeout(() => { if (!done) { try { start(); } catch { finish(); } } }, quick ? 400 : 80);
      };
      startedAt = performance.now();
      rec.start();
    };

    const tick = setInterval(() => {
      const now = performance.now();
      const fresh = lastHeardAt && now - lastHeardAt < 300;
      onLevel?.(mic ? mic.level() : fresh ? 0.12 : 0.02, { noisy });
      if (now - started > LISTEN.MAX_MS) finish();
      else if (lastHeardAt && now - lastHeardAt > LISTEN.SILENCE_STOP_MS) finish();
      else if (!lastHeardAt && now - started > LISTEN.NO_SPEECH_MS) finish();
    }, 80);
    signal?.addEventListener('abort', finish);

    try { start(); } catch { error = 'start'; finish(); }
  });
}
