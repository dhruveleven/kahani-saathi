# Kahani Saathi — Project Brief

Build a working prototype of "Kahani Saathi", a voice-first storytelling app where young Indian children co-create stories by speaking. The child talks, the app tells a story built on their ideas, pauses to ask what happens next, and continues using their answers.

## USERS
- Primary: children aged 4 to 9 who may not read or type yet, speaking Hindi, English, or a mix (e.g. "ek elephant tha jo fly karna chahta tha").
- Secondary: parents who set the child's name and language once and can replay saved stories.
- Assume a low to mid-range Android phone, used at home in the evening, often with TV, siblings or traffic in the background.

## SCREENS (keep it extremely simple, no reading required)
1. Setup (parent, one time): child's name, preferred language (Hindi / English), age band (4-6 or 7-9).
2. Home: one giant round mic button with a friendly animated character (an original golden retriever puppy named "Shishupaal", animated across every screen). No text-dependent navigation.
3. Story screen: Shishupaal animates while speaking, a pulsing ring while listening, a simple illustration area that changes with the story.
4. My Stories: saved stories shown as colourful cards with a play button.

## VOICE FLOW, STEP BY STEP
1. App greets: "Namaste [name]! Aaj kiski kahani banayein?" (in the chosen language).
2. Child taps the mic and speaks a seed idea, e.g. "Ek haathi jo udna chahta tha."
3. App confirms in one short line: "Waah! Ek haathi jo udna chahta tha. Chalo shuru karte hain!"
4. App narrates the first part of the story: 3 to 4 short sentences, simple words, warm tone.
5. App pauses with ONE simple open question: "Haathi ko ek chidiya mili. Haathi ne chidiya se kya poocha?"
6. Child answers in any words or language mix. The story continues using the child's idea, even if it is silly or unexpected. Never say an answer is wrong.
7. Repeat steps 4 to 6 for 3 to 4 turns, then wrap up with a happy ending.
8. During the story, introduce ONE new word naturally and invite the child to use it: "Haathi bahut udaas tha. Tum kab udaas hote ho?"
9. End: "Kahani mein sabse achha kya laga?" Then: "Yeh kahani [name] aur Shishupaal ne milke banayi!" Save the story with a title generated from the seed idea.

## WHAT IT SAYS BACK (tone rules)
- Short sentences, max 12 words each, age-appropriate vocabulary.
- Always encouraging: "Kya baat hai!", "Bahut mazedaar idea!"
- Reply in the language the child mostly used in their last answer; code-mixing is fine and natural.
- Speak slowly with a warm, expressive TTS voice in the chosen language.
- Keep every story child-safe: no violence, fear, romance, brands, or real people. If the child suggests something scary or unsafe, gently redirect: "Arre, chalo kuch mazedaar karte hain! Haathi ne ek rainbow dekha..."

## HANDLING NOISE, ACCENTS AND MIXED LANGUAGES
- Speech recognition: use a multilingual ASR that supports Indian languages and code-mixing (e.g. Sarvam AI or Bhashini APIs, or Whisper), with the browser Web Speech API as a fallback.
- Push-to-talk, with automatic stop after 2 seconds of silence and a 15 second max per turn.
- Children speak slowly, mispronounce and pause mid-sentence: pass the raw transcript to the LLM with instructions to interpret the child's intent generously, not literally.
- If the transcript is empty, very short or low confidence, respond kindly and re-ask, never show an error: "Shishupaal ko theek se sunai nahi diya, ek baar aur bologe?" After two failed tries, offer 2 or 3 spoken choices: "Haathi jungle jaye ya samundar? Bolo jungle ya samundar!"
- If background noise is high, show the pulsing ring in orange and Shishupaal says: "Thoda paas aake bolo!"
- Accept any language switch mid-sentence; never ask the child to change language.
- Treat Hinglish and Gujlish as normal input, not errors.

## TECH AND DATA
- Web app (mobile-first, works in Chrome on Android). LLM for story generation with a system prompt enforcing the tone and safety rules above. TTS for narration in Hindi and English.
- Store stories locally per device; no login for children, no personal data beyond the first name.
- Show a parent-only "My Stories" screen to replay audio of saved stories.

## DEMO GOAL
A complete 2 to 3 minute story session that works with a child speaking mixed Hindi-English in a mildly noisy room, ends with a saved, replayable story.
