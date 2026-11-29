import { line, choicesLine, LINES, looksUnsafe, guessLang } from './i18n.js';
import { listen, speechSupported } from './asr.js';
import { speakLines, playVoice, stopSpeaking, initVoices, setAgeBand, hasVoiceFor, setVoiceLang, setCloudVoice } from './tts.js';
import { unlockAudio } from './mic.js';
import { renderScene, placeColors } from './scene.js';
import { mountMascots, setMood, enter, perk } from './mascot.js';
import { saveStory, listStories, deleteStory, getStory, getSettings, setSettings } from './store.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
// An icon from the SVG sprite in index.html.
const icon = (name, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const TOTAL_PARTS = 4; // start + 2 continues + ending  => 3 answer turns inside the story
const VOCAB_PART = 2;
const INTRO_SCENE = { place: 'night', emojis: ['🐶', '📖', '✨'], mood: 'happy' }; // before the story starts

const app = {
  settings: getSettings(),
  config: { story: 'none' },
  screen: null,
  session: null, // AbortController of the running story or replay
};

// ---------------------------------------------------------------- boot
async function boot() {
  mountMascots();

  try {
    app.config = await (await fetch('/api/config')).json();
  } catch {
    app.config = { story: 'none' };
  }
  setCloudVoice(app.config.voice);
  initVoices().then(() => { if (app.screen === 'setup') renderStatus(); });
  $$('input[name=lang]').forEach((r) => r.addEventListener('change', renderStatus));

  wireSetup();
  wireHome();
  wireStory();
  wireLibrary();

  if (app.settings) {
    setAgeBand(app.settings.age);
    show('home');
  } else {
    show('setup');
  }
}

function show(name) {
  if (app.screen === name) return;
  cancelRunning();
  app.screen = name;
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === `screen-${name}`));
  enter($(`#screen-${name}`));
  if (name === 'setup') fillSetup();
  if (name === 'library') renderLibrary();
}

function cancelRunning() {
  app.session?.abort();
  app.session = null;
  stopSpeaking();
}

// ---------------------------------------------------------------- setup
function wireSetup() {
  // Shishupaal reacts while the parent fills in the form: head tilt while the name is typed,
  // an ear twitch for each letter or choice.
  const nameInput = $('#child-name');
  nameInput.addEventListener('focus', () => setMood('#screen-setup', 'listening'));
  nameInput.addEventListener('blur', () => setMood('#screen-setup', 'idle'));
  nameInput.addEventListener('input', () => perk('#screen-setup'));
  $$('#setup-form input[type=radio]').forEach((r) => r.addEventListener('change', () => perk('#screen-setup')));
  $('#setup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim().split(/\s+/)[0].slice(0, 24); // first name only
    if (!name) return;
    app.settings = { name, lang: f.get('lang'), age: f.get('age') };
    setSettings(app.settings);
    setAgeBand(app.settings.age);
    show('home');
  });
}

function fillSetup() {
  const s = app.settings;
  if (s) {
    $('#child-name').value = s.name;
    $(`input[name=lang][value="${s.lang}"]`).checked = true;
    $(`input[name=age][value="${s.age}"]`).checked = true;
  }
  renderStatus();
}

function renderStatus() {
  const storyOk = app.config.story === 'gemini' || app.config.story === 'remote';
  const secure = Boolean(window.isSecureContext && navigator.mediaDevices);
  const rows = [
    ['Speech recognition', speechSupported ? '✓ Chrome speech' : '⚠ Open this page in Chrome', speechSupported],
    ['Story writer', storyOk ? '✓ Gemini' : '⚠ Not connected (see README)', storyOk],
    ['Microphone', secure ? '✓ Available' : '⚠ Needs https or localhost', secure],
  ];
  const lang = $('input[name=lang]:checked')?.value || 'hi';
  if (!hasVoiceFor(lang)) rows.push(['Voice', `⚠ No ${lang}-IN voice found on this device; install Google TTS voice data`, false]);
  $('#engine-status').innerHTML = rows
    .map(([k, v, ok]) => `<div><span>${k}</span><span class="${ok ? 'ok' : 'warn'}">${v}</span></div>`)
    .join('');
}

// ---------------------------------------------------------------- home
function wireHome() {
  $('#btn-start').addEventListener('click', async () => {
    await unlockAudio().catch(() => {});
    show('story');
    runStory().catch((err) => {
      if (err?.name !== 'AbortError') console.error(err);
    });
  });
  $('#btn-library').addEventListener('click', () => show('library'));

  // Parent settings: press and hold, so small fingers don't open it by accident.
  const btn = $('#btn-parent');
  let timer = null;
  const cancel = () => { clearTimeout(timer); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', () => {
    btn.classList.add('holding');
    timer = setTimeout(() => { cancel(); show('setup'); }, 1200);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, cancel));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------------------------------------------------------------- shared UI helpers
function setShishupaal(state, screenId = app.screen) {
  $$(`#screen-${screenId} .shishupaal`).forEach((g) => { g.setAttribute('class', `shishupaal ${state}`); });
}

function setMic(state, level = 0) {
  const mic = $('#btn-mic');
  mic.className = `mic ${state}`;
  mic.style.setProperty('--level', Math.min(1, level).toFixed(3));
}

function caption(el, text, who) {
  if (!text) { el.classList.remove('show'); return; }
  el.classList.toggle('child', who === 'child');
  el.innerHTML = '';
  if (who === 'child') {
    const w = document.createElement('span');
    w.className = 'who';
    w.innerHTML = icon('speak');
    w.append(` ${app.settings?.name || ''}`);
    el.appendChild(w);
  }
  el.appendChild(document.createTextNode(text));
  el.classList.add('show');
}

function abortError() { return new DOMException('aborted', 'AbortError'); }
function check(signal) { if (signal.aborted) throw abortError(); }

function waitForTap(signal) {
  return new Promise((resolve, reject) => {
    const mic = $('#btn-mic');
    const onTap = () => { cleanup(); resolve(); };
    const onAbort = () => { cleanup(); reject(abortError()); };
    const cleanup = () => { mic.removeEventListener('click', onTap); signal.removeEventListener('abort', onAbort); };
    mic.addEventListener('click', onTap);
    signal.addEventListener('abort', onAbort);
  });
}

const sleep = (ms, signal) => new Promise((r) => {
  const t = setTimeout(r, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true });
});

function confetti() {
  const box = $('#confetti');
  const bits = ['star', 'sparkle', 'heart', 'star', 'sparkle'];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    s.innerHTML = icon(bits[i % bits.length]);
    s.style.color = ['#ffca28', '#ff7043', '#ec407a', '#42a5f5', '#66bb6a', '#ab47bc'][i % 6];
    s.style.left = Math.random() * 100 + '%';
    s.style.animationDuration = 2 + Math.random() * 2 + 's';
    s.style.animationDelay = Math.random() * 0.8 + 's';
    box.appendChild(s);
    setTimeout(() => s.remove(), 5000);
  }
}

// ---------------------------------------------------------------- story session
function wireStory() {
  $$('.btn-home').forEach((b) => b.addEventListener('click', () => show('home')));
  $('#btn-replay-new').addEventListener('click', async () => {
    const id = $('#btn-replay-new').dataset.id;
    const story = id && (await getStory(id));
    if (story) openPlayer(story);
  });
}

async function runStory() {
  const ac = new AbortController();
  app.session = ac;
  const signal = ac.signal;
  const st = app.settings;
  setVoiceLang(st.lang);
  const s = {
    id: (crypto.randomUUID?.() || String(Date.now())),
    prefLang: st.lang,
    replyLang: st.lang,
    seed: '',
    storySoFar: [],
    segments: [],
    lastQuestion: '',
    choices: [],
    usedWord: '',
    title: '',
    scene: INTRO_SCENE,
  };

  $('#done-controls').hidden = true;
  $('#btn-mic').hidden = false;
  setMic('off');
  caption($('#caption'), '');
  renderScene($('#scene'), s.scene, { animate: false });

  // Shishupaal says one or more lines as one piece of speech (one voice request), with the
  // caption following along line by line. Saved stories keep the audio for replay.
  const sayLines = async (lines, lang = s.replyLang, { record = true } = {}) => {
    lines = lines.filter(Boolean);
    if (!lines.length) return;
    check(signal);
    setShishupaal('speaking');
    const seg = record ? { who: 'shishupaal', text: lines.join(' '), lines, lang, scene: s.scene } : null;
    if (seg) s.segments.push(seg);
    const voice = await speakLines(lines, { signal, onLine: (i) => caption($('#caption'), lines[i], 'shishupaal') });
    if (seg && voice) seg.voice = voice;
    check(signal);
    setShishupaal('idle');
  };
  const say = (text, lang, opts) => sayLines([text], lang, opts);

  // 1. greeting
  await say(line(s.prefLang, 'greet', { name: st.name }));

  // 2. seed idea
  const seedChoices = LINES[s.prefLang].seedChoices;
  const seed = await childTurn(s, say, signal, { choices: seedChoices });
  s.seed = seed.text;
  s.replyLang = guessLang(seed.text, s.prefLang);

  // 3-7. story parts
  let answer = seed;
  for (let part = 1; part <= TOTAL_PARTS; part++) {
    const phase = part === 1 ? 'start' : part === TOTAL_PARTS ? 'ending' : 'continue';
    const req = {
      phase,
      part,
      totalParts: TOTAL_PARTS,
      vocabTurn: part === VOCAB_PART,
      childName: st.name,
      ageBand: st.age,
      prefLang: s.prefLang,
      replyLang: s.replyLang,
      seed: s.seed,
      storySoFar: s.storySoFar,
      lastQuestion: s.lastQuestion,
      childAnswer: phase === 'start' ? '' : answer.text,
      lastPlace: s.scene.place,
      usedWord: s.usedWord,
      safetyHint: looksUnsafe(answer.text),
    };
    const out = await fetchPart(req, s, say, signal);
    check(signal);

    s.replyLang = out.replyLang;
    s.scene = out.scene;
    renderScene($('#scene'), s.scene);
    if (part === 1) s.title = out.title || s.seed.slice(0, 40);
    if (out.newWord) s.usedWord = out.newWord;

    const reaction = out.reaction || (phase === 'start' ? line(s.replyLang, 'seedConfirm', { seed: s.seed }) : '');
    // Reaction, story and question go out as one voice request: fewer calls, and no gap
    // between sentences while each one loads.
    const ask = phase !== 'ending';
    await sayLines([reaction, ...out.story, ask ? out.question : '']);
    s.storySoFar.push(...out.story);
    if (ask) {
      s.lastQuestion = out.question;
      s.choices = out.choices;
      answer = await childTurn(s, say, signal, { choices: out.choices });
      s.replyLang = guessLang(answer.text, s.replyLang);
    }
  }

  // 8. favourite part, credit, save
  s.lastQuestion = line(s.replyLang, 'favQ');
  await say(s.lastQuestion);
  await childTurn(s, say, signal, { choices: [], optional: true });
  setShishupaal('happy');
  await say(line(s.replyLang, 'favReact'));
  confetti();
  await say(line(s.replyLang, 'credit', { name: st.name }));
  setShishupaal('happy');

  const story = {
    id: s.id,
    title: s.title || s.seed.slice(0, 40),
    createdAt: Date.now(),
    childName: st.name,
    lang: s.replyLang,
    cover: s.segments.find((x) => x.scene !== INTRO_SCENE && x.scene?.emojis?.[0])?.scene.emojis[0] || '📖',
    place: s.segments.find((x) => x.scene && x.scene !== INTRO_SCENE)?.scene.place || 'jungle',
    segments: s.segments,
  };
  try {
    await saveStory(story);
  } catch (err) {
    console.error('save failed', err);
  }
  $('#btn-mic').hidden = true;
  $('#done-controls').hidden = false;
  $('#btn-replay-new').dataset.id = story.id;
}

/** One child turn, with kind re-asks, noise handling and spoken choices. Never shows an error to the child. */
async function childTurn(s, say, signal, { choices = [], optional = false }) {
  let fails = 0;
  let noisyWarned = false;
  for (;;) {
    check(signal);
    setShishupaal('idle');
    setMic(noisyWarned ? 'noisy waiting' : 'turn');
    await waitForTap(signal);
    stopSpeaking();

    const stopEarly = new AbortController();
    const onTapStop = () => stopEarly.abort();
    const onSessionAbort = () => stopEarly.abort();
    $('#btn-mic').addEventListener('click', onTapStop);
    signal.addEventListener('abort', onSessionAbort);
    setShishupaal('listening');
    setMic(noisyWarned ? 'noisy' : 'listening');
    caption($('#caption'), '');

    let r;
    try {
      r = await listen({
        lang: s.prefLang,
        signal: stopEarly.signal,
        abortIfNoisy: !noisyWarned,
        onLevel: (level, st) => setMic(st.noisy || noisyWarned ? 'noisy' : 'listening', level * 4),
      });
    } catch (err) {
      console.error('[mic]', err);
      r = { text: '', noisy: false, error: 'mic' };
    } finally {
      $('#btn-mic').removeEventListener('click', onTapStop);
      signal.removeEventListener('abort', onSessionAbort);
    }
    check(signal);
    setMic('off');

    // Problems only a parent can fix: show a short note (no speech), then let them retry.
    if (['denied', 'mic', 'not-allowed', 'service-not-allowed', 'unsupported'].includes(r.error)) {
      const insecure = !window.isSecureContext || !navigator.mediaDevices;
      const note = r.error === 'unsupported' ? 'Parent: please open Kahani Saathi in Google Chrome.'
        : insecure ? 'Parent: the microphone needs https:// or localhost.'
        : 'Parent: please allow the microphone for this site.';
      caption($('#caption'), note, 'shishupaal');
      await sleep(2500, signal);
      continue;
    }

    if (r.tooNoisy) {
      noisyWarned = true;
      setMic('noisy');
      await say(line(s.replyLang, 'closer'), s.replyLang, { record: false });
      continue; // does not count as a failed try
    }

    const text = (r.text || '').trim();
    const meaningful = text.replace(/[\s.,!?।'"-]/g, '').length >= 2;
    const lowConfidence = r.confidence != null && r.confidence < 0.15 && text.split(/\s+/).length <= 2;
    if (meaningful && !lowConfidence) {
      caption($('#caption'), text, 'child');
      s.segments.push({ who: 'child', text, audio: r.audio || null });
      await sleep(600, signal);
      return { text };
    }

    fails++;
    if (optional && fails >= 2) return { text: '' };
    if (fails >= 3) {
      const pick = choices[0] || LINES[s.prefLang].seedChoices[0];
      await say(line(s.replyLang, 'autoPick', { x: pick }));
      return { text: pick, auto: true };
    }
    if (r.noisy && !noisyWarned) {
      noisyWarned = true;
      await say(line(s.replyLang, 'closer'), s.replyLang, { record: false });
    } else if (fails === 1) {
      await say(line(s.replyLang, 'reask'), s.replyLang, { record: false });
    } else {
      await say(choicesLine(s.replyLang, choices.length ? choices : null), s.replyLang, { record: false });
    }
  }
}

async function requestPart(req, signal) {
  const res = await fetch('/api/turn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]),
  });
  if (!res.ok) throw new Error(`story ${res.status}`);
  const out = await res.json();
  if (!Array.isArray(out.story) || !out.story.length) throw new Error('empty story');
  return out;
}

/** Get the next story part from Gemini, with a spoken filler while waiting. Retries; never gives up. */
async function fetchPart(req, s, say, signal) {
  for (let attempt = 1; ; attempt++) {
    setMic('busy');
    setShishupaal('thinking');
    const filler = say(line(s.replyLang, 'thinking'), s.replyLang, { record: false }).then(() => setShishupaal('thinking'), () => {});
    try {
      const out = await requestPart(req, signal);
      await filler;
      return out;
    } catch (err) {
      if (signal.aborted) throw abortError();
      console.warn(`[story] attempt ${attempt} failed`, err);
      await filler;
      if (attempt % 2 === 1) { await sleep(1200, signal); continue; } // quiet retry first
      // Still failing: Shishupaal takes a breath and waits for a tap to try again.
      await say(line(s.replyLang, 'oops'), s.replyLang, { record: false });
      setMic('turn');
      await waitForTap(signal);
    }
  }
}

// ---------------------------------------------------------------- library + replay
function wireLibrary() {
  $('#btn-player-back').addEventListener('click', () => show('library'));
  $('#btn-player-toggle').addEventListener('click', () => {
    if (app.session) { cancelRunning(); setToggle(false); setShishupaal('idle', 'player'); }
    else if (app.playing) playStory(app.playing);
  });
}

async function renderLibrary() {
  const grid = $('#story-grid');
  grid.innerHTML = '';
  let stories = [];
  try { stories = await listStories(); } catch (err) { console.error(err); }
  $('#library-empty').hidden = stories.length > 0;
  setMood('#library-empty', 'sleeping'); // no stories yet: Shishupaal naps until the first one
  $('.lib-shishupaal').hidden = stories.length === 0; // ...and the small header Shishupaal only shows beside stories
  for (const st of stories) {
    const [c1, c2] = placeColors[st.place] || placeColors.jungle;
    const card = document.createElement('div');
    card.className = 'story-card';
    card.style.background = `linear-gradient(160deg, ${c1}, ${c2})`;
    const date = new Date(st.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    card.innerHTML = `<button class="del" aria-label="Delete story">${icon('trash')}</button><div class="cover"></div><div class="title"></div><div class="date"></div><button class="play-btn" aria-label="Play">${icon('play')}</button>`;
    $('.cover', card).textContent = st.cover || '📖';
    $('.title', card).textContent = st.title;
    $('.date', card).textContent = `${st.childName} · ${date}`;
    $('.play-btn', card).addEventListener('click', () => openPlayer(st));
    $('.del', card).addEventListener('click', async (e) => {
      e.stopPropagation();
      if (confirm(`Delete "${st.title}"? This cannot be undone.`)) { await deleteStory(st.id); renderLibrary(); }
    });
    grid.appendChild(card);
  }
}

function openPlayer(story) {
  show('player');
  app.playing = story;
  $('#player-title').textContent = story.title;
  playStory(story);
}

async function playStory(story) {
  cancelRunning();
  const ac = new AbortController();
  app.session = ac;
  const signal = ac.signal;
  setToggle(true);
  setVoiceLang(story.segments.find((x) => x.lang)?.lang || story.lang);
  const cap = $('#player-caption');
  try {
    for (const seg of story.segments) {
      if (signal.aborted) break;
      if (seg.who === 'shishupaal' || seg.who === 'gappu') { // 'gappu': stories saved before the rename
        if (seg.scene) renderScene($('#player-scene'), seg.scene);
        setShishupaal('speaking', 'player');
        const lines = seg.lines || [seg.text];
        const onLine = (i) => caption(cap, lines[i], 'shishupaal');
        if (seg.voice) await playVoice(seg.voice, lines, { signal, onLine });
        else await speakLines(lines, { signal, onLine });
      } else {
        setShishupaal('listening', 'player');
        caption(cap, seg.text, 'child');
        if (seg.audio) await playBlob(seg.audio, signal);
        else await sleep(1800, signal);
      }
    }
  } finally {
    if (app.session === ac) {
      app.session = null;
      setShishupaal(signal.aborted ? 'idle' : 'happy', 'player');
      setToggle(false);
    }
  }
}

// The replay button shows stop while a story plays, play otherwise.
function setToggle(playing) {
  const b = $('#btn-player-toggle');
  b.innerHTML = icon(playing ? 'stop' : 'play');
  b.setAttribute('aria-label', playing ? 'Stop' : 'Play the story');
}

function playBlob(blob, signal) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    const done = () => { URL.revokeObjectURL(url); clearTimeout(t); resolve(); };
    const t = setTimeout(done, 20000);
    a.onended = done;
    a.onerror = done;
    signal.addEventListener('abort', () => { a.pause(); done(); }, { once: true });
    a.play().catch(done);
  });
}

boot();
