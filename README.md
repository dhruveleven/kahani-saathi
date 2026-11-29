# Kahani Saathi 🐶

A voice-first storytelling app for Indian children aged 4 to 9. The child talks, and Shishupaal, a golden retriever puppy, builds a story from their ideas in Hindi, English or any mix of them. Shishupaal stops to ask what happens next, and the finished story is saved on the phone so it can be played again.

**Theme:** Inclusive education. It's built for children who can't read or type yet, in the language they speak at home.
Built for Scaler × Flow *Build for Bharat*. The full product brief is in [PROMPT.md](PROMPT.md).

| Part | What does it | Key needed? |
|---|---|---|
| Speech → text | The browser's speech recognition (Google's recognizer in Chrome on Android, Apple's dictation in Safari on iPhone) | No |
| Story writing | **Google Gemini** (`gemini-3.5-flash-lite`), on the server, following the tone and safety rules in [server/story.js](server/story.js) | Only on the live server |
| Shishupaal's voice | **Gemini TTS** (`gemini-3.8-flash-lite-tts`, voice Sulafat), streamed from the server so he starts talking in about a second. The phone's own voice (hi-IN, en-IN) takes over if it fails. | Only on the live server (same Gemini key) |
| Saved stories | IndexedDB on the device. The only personal detail stored is the child's first name. | No |

**Every story is written fresh by Gemini.** There are no pre-written stories or templates.

**The child is the author.** Shishupaal never decides names, looks, places or how a problem gets solved. He asks the child, then turns their answer into the next part of the story.

## Try it

**Live link:** https://kahani-saathi.vercel.app. Open it in Chrome on an Android phone or in Safari on an iPhone. Nothing needs to be installed and no key is needed.

**Run it from GitHub, still with no keys:**

```powershell
docker compose up --build      # http://localhost:3000
```

Or without Docker (Node 20.12+):

```powershell
npm install
npm start          # http://localhost:3000
```

Both read the optional `.env` file if there is one. Docker reads it for `GEMINI_API_KEY`, `STORY_SERVER_URL` and the other settings in `.env.example`, and for `PORT` to change the host port.

A copy without a key sends its story requests to the live server. Only that server holds the Gemini key (see `DEFAULT_STORY_SERVER` in [server/turn.js](server/turn.js)). To use your own key instead, copy `.env.example` to `.env` and set `GEMINI_API_KEY` (free from [Google AI Studio](https://aistudio.google.com/apikey)).

### Using it on a phone during development

The microphone only works on `https://` or `localhost`. Pick one:

1. **USB:** open `chrome://inspect` on the laptop. Under *Port forwarding*, map `3000 → localhost:3000`, then open `http://localhost:3000` on the phone.
2. **Tunnel:** run `npx cloudflared tunnel --url http://localhost:3000` and open the `https://` link it prints.

## Deploy (Vercel, free)

1. Push this repo to GitHub. `.env` is in `.gitignore`, so no keys go up.
2. On [vercel.com](https://vercel.com), click *Add New → Project* and import the repo. No build settings are needed: [vercel.json](vercel.json) serves `public/`, and `api/` holds the functions.
3. Under *Settings → Environment Variables*, add `GEMINI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/apikey)), then redeploy.
4. Anyone can open the live link. The Gemini project's quota is the real cost guard: on the free tier Google caps requests, and on a paid tier you should set a budget alert in Google Cloud. The app's per-IP limits (`RATE_PER_IP_10MIN`, `RATE_PER_DAY`) only slow down abuse.
5. Put the deployed URL into `DEFAULT_STORY_SERVER` in [server/turn.js](server/turn.js) and into the "Live link" line above. From then on, keyless copies of the repo use the live server's stories.

## How a session goes

1. Shishupaal says hello in the parent's chosen language: *"नमस्ते Aarav! आज किसकी कहानी बनाएँ?"*
2. The child taps the big mic and says an idea, e.g. "ek elephant tha jo fly karna chahta tha".
3. Gemini writes the story in 5 short parts (2–3 sentences each). After each of the first 4, Shishupaal asks one open question, and the child's answer becomes the main thing that happens next. The questions vary: what happens next, what something looks or sounds like, a name for the hero, how someone feels, how to solve the problem, "what would you do?". Part 2 teaches one new word and asks the child to use it ("तुम कब उदास होते हो?").
4. The story stays on track: the hero and their wish from the child's first idea stay the same, and a surprising answer is folded into that goal instead of starting a new story. The ending adds nothing new and shows the wish coming true through the child's ideas.
5. A happy ending, then *"कहानी में सबसे अच्छा क्या लगा?"* and *"यह कहानी Aarav और शिशुपाल ने मिलके बनाई!"*
6. The story is saved under 📚. On phones that allow it, the child's recorded voice is saved too and plays in the replay.

## Noise, accents and mixed languages

- **Push-to-talk.** Listening stops after 2 s of silence and never runs longer than 15 s. Recognition restarts quietly when Android cuts it at a pause, so a child who stops mid-sentence isn't cut off. Phrases Android repeats are merged ([public/js/asr.js](public/js/asr.js)).
- **Noise check.** Each turn starts by measuring the room for 350 ms. If it is loud, the ring turns orange and Shishupaal says *"थोड़ा पास आके बोलो!"*
- **iPhone.** Safari's dictation needs the mic to itself, so on iPhone and iPad the noise check and the child-voice recording are skipped and dictation starts straight from the tap.
- **Unclear answers.** An empty or low-confidence answer never shows an error. Shishupaal re-asks kindly the first time, offers 2–3 spoken choices the second time (*"हाथी, शेर या बंदर? बोलो!"*), and picks one himself the third time.
- **Mixed languages are normal.** Gemini gets the raw transcript and is told it comes from a small child in a noisy room. It works out what the child meant (including English words spelled in Devanagari) and replies in whatever language the child mostly used.
- **Safety.** No violence, fear, romance, brands or real people. Scary ideas are flagged on the device and by Gemini, then gently redirected. Gemini's own safety filters are also set to their strictest level (*"अरे, चलो कुछ मज़ेदार करते हैं!"*).
- **One warm voice.** Shishupaal speaks with one Gemini voice in every language, so Hindi and English sound like the same friend. Each story part (reaction, story, question) is one voice request, streamed so he starts within about a second; the caption follows line by line. Saved stories keep the audio, so replays need no network. If the Gemini voice is slow or fails, the phone voice finishes the line, keeping to one language voice for the whole story ([public/js/tts.js](public/js/tts.js), [server/voice.js](server/voice.js)).
- **If Gemini is slow or down,** Shishupaal shows his thinking face (no filler lines), retries quietly, then says *"शिशुपाल थोड़ा थक गया"* and tries again when the child taps.

## Look and feel

A bright picture book on matte paper: a soft sky with drifting clouds and hills, a fine paper grain over everything, and chunky buttons that squish when tapped. Each story scene is a painted backdrop for one of 15 places with the story's characters standing in it, drawn from a set of 41 original flat illustrations (animals, children, grandparents, a friendly dragon, a robot, the sun and moon, vehicles…). Gemini picks the characters for each part; anything not in the set is shown as the closest look-alike. Screens and cards pop in, the mic shows dancing bars while it listens, and characters float around Shishupaal on the home screen. All motion stops if the phone asks for reduced motion.

## Files

```
api/turn.js, api/speak.js, api/config.js   Vercel functions
server/turn.js     validation, rate limits, keyless forwarding to the live server
server/story.js    Gemini prompt and JSON schema (the story rules live here)
server/voice.js    Shishupaal's voice: Gemini TTS streamed as raw PCM (/api/speak)
server/server.js   local server (same routes as Vercel)
Dockerfile, compose.yaml   `docker compose up` runs server/server.js on port 3000
public/js/app.js   screens and the story session
public/js/asr.js   speech recognition, silence rules, mic sharing
public/js/mic.js   noise floor, level meter, child-voice recording
public/js/tts.js   plays Shishupaal's voice (Gemini stream, phone voice fallback)
public/js/cast.js  the 41 illustrated story characters (ids match CAST in server/story.js)
public/js/scene.js the painted backdrop for each place, and where the characters stand
public/js/mascot.js  Shishupaal the golden retriever: eyes follow taps, boop, entrances, idle fidgets
                   (his look is in index.html, his state animations in css/app.css)
```
