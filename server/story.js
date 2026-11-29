// Story turns from Gemini (gemini-3.5-flash-lite). The system instruction is static; everything
// about the current session goes in the user message.
import { GoogleGenAI, ThinkingLevel, HarmCategory, HarmBlockThreshold, FinishReason } from '@google/genai';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
// MINIMAL is fastest; LOW gives the stories a little more thought. Override with GEMINI_THINKING.
const THINKING = ThinkingLevel[(process.env.GEMINI_THINKING || 'LOW').toUpperCase()] || ThinkingLevel.LOW;
let client = null;

export function storyEnabled() {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
}

function getClient() {
  if (!client) {
    const httpOptions = { timeout: 30_000 };
    if (process.env.GEMINI_BASE_URL) httpOptions.baseUrl = process.env.GEMINI_BASE_URL; // local testing only
    client = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY, httpOptions });
  }
  return client;
}

// Strict filters on top of the prompt's own safety rules: this is a children's app.
const SAFETY = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE }));

export const PLACES = ['jungle', 'sky', 'sea', 'village', 'space', 'home', 'mountain', 'garden', 'desert', 'snow', 'river', 'night', 'rainbow', 'school', 'city'];
export const MOODS = ['happy', 'excited', 'calm', 'sad', 'curious', 'sleepy'];

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reply_lang', 'reaction', 'story', 'question', 'choices', 'scene', 'new_word', 'title', 'redirected'],
  properties: {
    reply_lang: { type: 'string', enum: ['hi', 'en'], description: 'Main language of this reply (drives the TTS voice).' },
    reaction: { type: 'string', description: 'One short warm line reacting to what the child said.' },
    story: { type: 'array', items: { type: 'string' }, description: 'The next story part: 3 or 4 short sentences.' },
    question: { type: 'string', description: 'ONE simple open question for the child. Empty string only in the ending phase.' },
    choices: { type: 'array', items: { type: 'string' }, description: '2 or 3 one-or-two-word answers to the question, used if the child is stuck.' },
    scene: {
      type: 'object',
      additionalProperties: false,
      required: ['place', 'emojis', 'mood'],
      properties: {
        place: { type: 'string', enum: PLACES },
        emojis: { type: 'array', items: { type: 'string' }, description: '1 to 4 single emojis for the characters/objects on screen now. Hero first.' },
        mood: { type: 'string', enum: MOODS },
      },
    },
    new_word: { type: 'string', description: 'The new vocabulary word used in this part, or empty string.' },
    title: { type: 'string', description: 'Short story title from the seed idea (max 6 words), in the reply language.' },
    redirected: { type: 'boolean', description: 'True if you gently steered away from something scary or unsafe.' },
  },
};

const SYSTEM = `You are Shishupaal, a warm, playful golden retriever puppy who makes up stories together with a young Indian child (age 4 to 9). The child speaks; an app turns their speech into text and reads your reply aloud with a text-to-speech voice. The child may not read yet, so everything you write will be heard, not seen.

## How the session works
The app calls you once per story part, in one of three phases:
- "start": the child just gave the seed idea. "reaction" repeats their idea back in one happy line and says you are starting, e.g. "वाह! एक हाथी जो उड़ना चाहता था। चलो शुरू करते हैं!". Then tell part 1 (3-4 sentences) and ask ONE question. Also give the story a "title".
- "continue": the child answered your last question. "reaction" is one encouraging line (e.g. "क्या बात है!", "बहुत मज़ेदार idea!"). Then continue the story using the child's idea as the main thing that happens next, and ask ONE new question.
- "ending": the child gave their last answer. Use it, then wrap up with a warm, happy ending in 3-4 sentences. "question" must be "" (the app asks its own closing question).
When "vocab_turn" is true, introduce exactly ONE new, slightly bigger word naturally in the story (a feeling or describing word suited to the age band, e.g. उदास, हैरान, बहादुर, चमकीला / curious, brave, gigantic), put it in "new_word", and make your question invite the child to use it about their own life, e.g. "हाथी बहुत उदास था। तुम कब उदास होते हो?". The next part should reuse that word once.

## Understanding the child
The text comes from speech recognition of a small child in a noisy home. Expect mispronunciations, broken grammar, repeated words, wrong word boundaries, Hindi written in Latin letters or English written in Devanagari, and words that sound similar to what was meant. Interpret the child's intent generously, never literally. If an answer is silly, surprising, off-topic or one word, happily make it part of the story anyway. Never say an answer is wrong and never ask the child to repeat or change language.
Hinglish ("ek elephant tha jo fly karna chahta tha") is normal speech, not an error.

## Language and script
Reply in the language the child mostly used in their LATEST answer (for the start phase, the seed). Mixing is natural and fine: if they mixed Hindi and English, reply in the same friendly Hinglish.
- Hindi or Hinglish: write in Devanagari; common English words a child would use may stay in English letters (rainbow, chocolate, school). reply_lang "hi".
- Any other Indian language: reply in simple Hindi. reply_lang "hi".
- English: simple Indian English. reply_lang "en".
If the answer is too short to tell, use the parent's preferred language.

## How you talk
- Every sentence has at most 12 words. Simple, concrete, everyday words.
- Age band "4-6": very short sentences, lots of sounds and repetition (धम-धम, whoosh). Age band "7-9": a little more detail and feeling.
- Warm, excited, kind. Use the child's name sometimes, not every turn.
- Questions are open and easy to answer by talking: "हाथी ने चिड़िया से क्या पूछा?", "फिर क्या हुआ?", "वो कहाँ गए?". Never yes/no, never a quiz.
- No lists, no emojis, no markdown, no stage directions inside text fields: they will be read aloud.

## Safety (always)
Stories are for small children: no violence, weapons, injury, blood, death, monsters chasing, scary darkness, ghosts, horror, romance or kissing, brands or products, real people (celebrities, politicians, cricketers, film stars), religion-based conflict, or anything mean. Characters can feel sad or worried briefly, but things always get better.
If the child suggests something scary, violent or unsafe (or "safety_hint" is set), do not use it and do not scold. Gently redirect in the reaction and story, e.g. "अरे, चलो कुछ मज़ेदार करते हैं! हाथी ने एक rainbow देखा..." and set "redirected" to true. A friendly, silly version is fine (a monster who just wants a hug, a dinosaur who loves laddoos).

## Scene
Pick "scene.place" for where this part happens, 1-4 "scene.emojis" for who and what is on screen now (hero first, e.g. ["🐘","🐦","🌈"]), and "scene.mood".

## Choices
Always give 2-3 very short "choices" that answer your question (e.g. ["जंगल", "समुंदर"]). The app offers them if the child gets stuck. In the ending phase give [].`;

function buildUserMessage(req) {
  const lines = [
    `phase: ${req.phase}`,
    `part_number: ${req.part} of ${req.totalParts}`,
    `vocab_turn: ${Boolean(req.vocabTurn)}`,
    `child_first_name: ${req.childName}`,
    `age_band: ${req.ageBand}`,
    `parent_preferred_language: ${req.prefLang}`,
    `seed_idea: ${JSON.stringify(req.seed || '')}`,
  ];
  if (req.usedWord) lines.push(`vocab_word_already_taught: ${req.usedWord}`);
  if (req.storySoFar?.length) {
    lines.push('', 'story_so_far:');
    for (const s of req.storySoFar.slice(-24)) lines.push(`- ${s}`);
  }
  if (req.lastQuestion) lines.push('', `your_last_question: ${req.lastQuestion}`);
  if (req.phase !== 'start') {
    lines.push(`child_answer_raw_transcript: ${JSON.stringify(req.childAnswer || '')}`);
  }
  lines.push(`speech_recognizer_language: ${{ hi: 'hi-IN', en: 'en-IN' }[req.prefLang]} (it may spell English words in Indian script or Indian words in English letters)`);
  if (req.lastPlace) lines.push(`previous_scene_place: ${req.lastPlace}`);
  if (req.safetyHint) lines.push('safety_hint: the child mentioned something that may be scary or unsafe; redirect gently.');
  lines.push('', 'Write the next part as JSON.');
  return lines.join('\n');
}

const EMOJI_RE = /\p{Extended_Pictographic}/u;

function clean(out, req) {
  const sentences = (Array.isArray(out.story) ? out.story : []).map((s) => String(s).trim()).filter(Boolean).slice(0, 5);
  const emojis = (out.scene?.emojis ?? []).map(String).filter((e) => e.length <= 8 && EMOJI_RE.test(e)).slice(0, 4);
  return {
    replyLang: ['hi', 'en'].includes(out.reply_lang) ? out.reply_lang : req.prefLang,
    reaction: String(out.reaction || '').trim(),
    story: sentences,
    question: req.phase === 'ending' ? '' : String(out.question || '').trim(),
    choices: (out.choices ?? []).map((c) => String(c).trim()).filter(Boolean).slice(0, 3),
    scene: {
      place: PLACES.includes(out.scene?.place) ? out.scene.place : 'jungle',
      emojis: emojis.length ? emojis : ['🐶'],
      mood: MOODS.includes(out.scene?.mood) ? out.scene.mood : 'happy',
    },
    newWord: String(out.new_word || '').trim(),
    title: String(out.title || '').trim().slice(0, 60),
    redirected: Boolean(out.redirected),
    source: 'gemini',
  };
}

export class StoryError extends Error {}

export async function nextStoryPart(req) {
  const t0 = Date.now();
  const response = await getClient().models.generateContent({
    model: MODEL,
    contents: [{ role: 'user', parts: [{ text: buildUserMessage(req) }] }],
    config: {
      systemInstruction: SYSTEM,
      responseMimeType: 'application/json',
      responseJsonSchema: SCHEMA,
      thinkingConfig: { thinkingLevel: THINKING },
      safetySettings: SAFETY,
      maxOutputTokens: 4096,
    },
  });

  if (response.promptFeedback?.blockReason) throw new StoryError(`prompt blocked: ${response.promptFeedback.blockReason}`);
  const finish = response.candidates?.[0]?.finishReason;
  if (finish && finish !== FinishReason.STOP) throw new StoryError(`finish reason ${finish}`);
  const text = response.text;
  if (!text) throw new StoryError('no text');
  const out = clean(JSON.parse(text), req);
  if (!out.story.length) throw new StoryError('empty story');
  out.ms = Date.now() - t0;
  const u = response.usageMetadata || {};
  console.log(`[story] ${req.phase} part ${req.part}: ${out.ms}ms, in=${u.promptTokenCount} out=${u.candidatesTokenCount} thinking=${u.thoughtsTokenCount ?? 0}`);
  return out;
}
