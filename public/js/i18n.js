// Fixed lines Shishupaal says. Written in native script so Indian TTS voices pronounce them well.
export const LINES = {
  hi: {
    greet: 'नमस्ते {name}! आज किसकी कहानी बनाएँ?',
    reask: 'शिशुपाल को ठीक से सुनाई नहीं दिया, एक बार और बोलोगे?',
    closer: 'थोड़ा पास आके बोलो!',
    choicesTail: '? बोलो!',
    or: ' या ',
    autoPick: 'चलो, शिशुपाल चुनता है: {x}!',
    thinking: ['हम्म... सोचने दो!', 'अच्छा! फिर क्या हुआ होगा...'],
    favQ: 'कहानी में सबसे अच्छा क्या लगा?',
    favReact: 'क्या बात है! मुझे भी बहुत मज़ा आया!',
    credit: 'यह कहानी {name} और शिशुपाल ने मिलके बनाई!',
    seedConfirm: 'वाह! {seed}। चलो शुरू करते हैं!',
    seedChoices: ['हाथी', 'शेर', 'बंदर'],
    seedChoicesQ: 'हाथी की कहानी, शेर की, या बंदर की',
    oops: 'अरे, शिशुपाल थोड़ा थक गया। चलो फिर से कोशिश करते हैं!',
  },
  en: {
    greet: 'Namaste {name}! Whose story shall we make today?',
    reask: "Shishupaal couldn't hear you properly. Can you say it once more?",
    closer: 'Come a little closer and speak!',
    choicesTail: '? Tell me!',
    or: ' or ',
    autoPick: 'Okay, Shishupaal will pick: {x}!',
    thinking: ['Hmm... let me think!', 'Ooh! What happened next...'],
    favQ: 'What did you like most in the story?',
    favReact: 'Wow! I loved it too!',
    credit: 'This story was made by {name} and Shishupaal together!',
    seedConfirm: 'Wow! {seed}. Let us begin!',
    seedChoices: ['an elephant', 'a lion', 'a monkey'],
    seedChoicesQ: 'An elephant story, a lion story, or a monkey story',
    oops: 'Oh, Shishupaal got a little tired. Let us try again!',
  },
};

export const SPEECH_LANG = { hi: 'hi-IN', en: 'en-IN' };

export function line(lang, key, vars = {}) {
  const table = LINES[lang] || LINES.hi;
  let s = table[key];
  if (Array.isArray(s)) s = s[Math.floor(Math.random() * s.length)];
  return String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export function choicesLine(lang, choices) {
  const t = LINES[lang] || LINES.hi;
  if (!choices?.length) return t.seedChoicesQ + t.choicesTail;
  const list = choices.length === 1 ? choices[0] : choices.slice(0, -1).join(', ') + t.or + choices[choices.length - 1];
  return list + t.choicesTail;
}

// Very rough script-based guess of the language a transcript is in.
export function guessLang(text, fallback) {
  if (/[ऀ-ॿ]/.test(text)) return 'hi';
  if (/\b(ek|tha|thi|hai|jo|aur|nahi|kya|mein|ko|ne|chahta|wala|gaya)\b/i.test(text)) return 'hi';
  // Latin letters are often romanised Hindi: only switch to English on clear English.
  const english = (text.match(/\b(the|is|was|and|he|she|they|it|i|my|want|wanted|went|to|a|an|of|with|then|because)\b/gi) || []).length;
  if (/[a-z]/i.test(text) && (fallback === 'en' || english >= 2)) return 'en';
  return fallback;
}

// Words that should trigger a gentle redirect. Checked on the client so the offline
// engine can redirect too; Gemini gets a hint and applies its own judgement.
const UNSAFE = [
  'maar', 'maaro', 'maara', 'khoon', 'bhoot', 'chudail', 'daayan', 'bandook', 'goli', 'chaku', 'rakshas', 'raakshas', 'ladai', 'darr', 'daraona',
  'kill', 'blood', 'dead', 'die', 'gun', 'knife', 'bomb', 'ghost', 'zombie', 'scary', 'fight', 'monster', 'murder', 'shoot', 'kiss',
  'मार', 'खून', 'भूत', 'चुड़ैल', 'बंदूक', 'गोली', 'चाकू', 'राक्षस', 'लड़ाई', 'डरावना',
  'ભૂત', 'લોહી', 'બંદૂક', 'ચાકુ', 'રાક્ષસ', 'મારી નાખ', 'લડાઈ',
];

// Each word must start a word (so मार matches मारा but not हमारा or बीमार). \b only knows
// Latin letters, so the boundary is "not a letter or vowel sign" in any script.
const UNSAFE_RE = UNSAFE.map((w) => new RegExp(`(^|[^\\p{L}\\p{M}])${w}`, 'u'));

export function looksUnsafe(text) {
  const t = String(text).toLowerCase();
  return UNSAFE_RE.some((re) => re.test(t));
}
