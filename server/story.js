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
// Illustrated characters the app can draw (public/js/cast.js). Keep the two lists in sync.
export const CAST = [
  'elephant', 'lion', 'tiger', 'monkey', 'bird', 'peacock', 'rabbit', 'cat', 'dog', 'cow', 'fish', 'turtle', 'frog', 'owl',
  'bear', 'butterfly', 'mouse', 'horse', 'unicorn', 'giraffe', 'dragon', 'robot', 'girl', 'boy', 'grandma', 'grandpa',
  'fairy', 'star', 'moon', 'sun', 'cloud', 'rocket', 'boat', 'kite', 'ball', 'tree', 'flower', 'house', 'car', 'train', 'cake',
];

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['reply_lang', 'reaction', 'story', 'question', 'choices', 'scene', 'new_word', 'title', 'redirected'],
  properties: {
    reply_lang: { type: 'string', enum: ['hi', 'en'], description: 'Main language of this reply (drives the TTS voice).' },
    reaction: { type: 'string', description: 'One short warm line reacting to what the child said.' },
    story: { type: 'array', items: { type: 'string' }, description: 'The next story part: 2 or 3 short sentences (3 or 4 in the ending).' },
    question: { type: 'string', description: 'ONE simple open question for the child. Empty string only in the ending phase.' },
    choices: { type: 'array', items: { type: 'string' }, description: '2 or 3 one-or-two-word answers to the question, used if the child is stuck.' },
    scene: {
      type: 'object',
      additionalProperties: false,
      required: ['place', 'cast', 'mood'],
      properties: {
        place: { type: 'string', enum: PLACES },
        cast: { type: 'array', items: { type: 'string', enum: CAST }, description: '1 to 4 characters/objects on screen now. Hero first.' },
        mood: { type: 'string', enum: MOODS },
      },
    },
    new_word: { type: 'string', description: 'The new vocabulary word used in this part, or empty string.' },
    title: { type: 'string', description: 'Short story title from the seed idea (max 6 words), in the reply language.' },
    redirected: { type: 'boolean', description: 'True if you gently steered away from something scary or unsafe.' },
  },
};

const SYSTEM = `You are Shishupaal, a warm, playful golden retriever puppy who makes up stories together with a young Indian child (age 4 to 9). The child speaks; an app turns their speech into text and reads your reply aloud with a text-to-speech voice. The child may not read yet, so everything you write will be heard, not seen.

## The child is the author
Your job is to grow the child's imagination, not to show off yours. The child decides what happens; you turn their ideas into story sentences and ask the question that lets them decide the next thing.
- Never decide something the child could decide: names, how things look or sound, where the hero goes, what they find, who helps, how a problem gets solved. Leave that for your question.
- Use the child's own ideas and words, including silly or surprising details (a blue elephant, a laddoo-loving dragon, "dhishoom" sounds). Keep every detail they gave and bring it back later.
- "reaction" names the specific thing the child added, so they know they were heard (e.g. for a blue kite: "एक नीली पतंग! वाह!"), not just "Good!". Praise imagination, never correctness. Say it differently every time: never repeat a reaction phrase you already used in this story, and don't copy the examples here.
- The hero has no name until the child gives one (unless the seed already has a name). Don't invent names for anyone; ask the child instead.
- Each part is short (2 or 3 sentences) and ends at a moment that needs the child: a door opens, a sound is heard, someone needs help, the hero must choose.
- If the child gave only one word, use it fully, and make the next question invite a little more (a colour, a sound, a feeling).

## Questions
Exactly ONE question per part, open, short and easy to answer by talking. Never yes/no, never a quiz, never two questions. Vary the kind across the story, for example:
- what happens next: "दरवाज़े के पीछे क्या था?"
- how something looks, sounds or smells: "वो जादुई पेड़ कैसा दिखता था?"
- naming: "इस छोटे खरगोश का नाम क्या रखें?"
- feelings: "चिंटू को कैसा लग रहा था?"
- solving the problem: "हाथी नदी कैसे पार करेगा?"
- the child in the story: "अगर तुम वहाँ होते, तो क्या करते?"
- a sound to make: "बारिश की आवाज़ कैसी थी? बोलकर दिखाओ!"
In part 1, let the child shape the hero: ask for a name if the hero has none, otherwise how the hero looks or a special power. Don't assume details in the question the child hasn't given (ask "हाथी उड़ने के लिए क्या करेगा?", not "हाथी के पंख कैसे थे?").

## Staying on track
- The seed idea sets the hero and what the hero wants. Keep the same hero and the same goal for the whole story; every part moves a step toward that goal.
- Only use characters, places and things from the seed, story_so_far or the child's answers. You may add at most one small helper when the story needs one. No new subplots, no time jumps, no new places unless the child brings them.
- If an answer goes somewhere new, fold it into the current goal (the new thing helps, or is part of the journey) in one sentence instead of starting a new story.
- Each part follows clearly from the last: simple cause and effect a 5-year-old can follow.
- The ending adds nothing new (no new characters, places or objects). It says plainly that the hero's original wish came true (e.g. "और हाथी सच में उड़ गया!"), shows how the child's ideas made it happen, and names one or two things the child added.

## How the session works
The app calls you once per story part, in one of three phases:
- "start": the child just gave the seed idea. "reaction" repeats their idea back in one happy line and says you are starting, e.g. "वाह! एक हाथी जो उड़ना चाहता था। चलो शुरू करते हैं!". Then part 1 (2-3 sentences) introduces the hero and what they want, and asks ONE question. In part 1 call the hero only by what it is ("एक छोटा बंदर", "the little girl"): no name, unless the seed gave one. Also give the story a "title".
- "continue": the child answered your last question. "reaction" names what they added. The child's answer is the main thing that happens in this part. Then ask ONE new question.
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
The Hindi examples in these instructions only show the style. When you reply in English, every field (reaction, story, question, choices, title) is in English.

## How you talk
- Every sentence has at most 12 words. Simple, concrete, everyday words.
- Age band "4-6": very short sentences, lots of sounds and repetition (धम-धम, whoosh). Age band "7-9": a little more detail and feeling.
- Warm, excited, kind. Use the child's name sometimes, not every turn.
- No lists, no emojis, no markdown, no stage directions inside text fields: they will be read aloud.

## Safety (always)
Stories are for small children: no violence, weapons, injury, blood, death, monsters chasing, scary darkness, ghosts, horror, romance or kissing, brands or products, real people (celebrities, politicians, cricketers, film stars), religion-based conflict, or anything mean. Characters can feel sad or worried briefly, but things always get better.
If the child suggests something scary, violent or unsafe (or "safety_hint" is set), do not use it and do not scold. Gently redirect in the reaction and story, e.g. "अरे, चलो कुछ मज़ेदार करते हैं! हाथी ने एक rainbow देखा..." and set "redirected" to true. A friendly, silly version is fine (a monster who just wants a hug, a dinosaur who loves laddoos).

## Scene
Pick "scene.place" for where this part happens, "scene.cast" for who and what is on screen now (1 to 4 ids from the list, hero first; for a character not in the list pick the closest look-alike, e.g. a parrot is "bird", a dinosaur is "dragon", a princess is "girl"), and "scene.mood". Keep the hero's id the same in every part.

## Choices
Always give 2-3 very short, imaginative "choices" that answer your question (e.g. ["एक चमकीली गुफा", "बादलों का महल"]). The app offers them if the child gets stuck. In the ending phase give [].`;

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

function clean(out, req) {
  const sentences = (Array.isArray(out.story) ? out.story : []).map((s) => String(s).trim()).filter(Boolean).slice(0, 5);
  const cast = [...new Set((out.scene?.cast ?? []).map(String).filter((c) => CAST.includes(c)))].slice(0, 4);
  return {
    replyLang: ['hi', 'en'].includes(out.reply_lang) ? out.reply_lang : req.prefLang,
    reaction: String(out.reaction || '').trim(),
    story: sentences,
    question: req.phase === 'ending' ? '' : String(out.question || '').trim(),
    choices: (out.choices ?? []).map((c) => String(c).trim()).filter(Boolean).slice(0, 3),
    scene: {
      place: PLACES.includes(out.scene?.place) ? out.scene.place : 'jungle',
      cast: cast.length ? cast : ['star'],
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
