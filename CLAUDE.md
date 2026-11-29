# Kahani Saathi

Voice-first co-storytelling web app for Indian children aged 4–9 (Hindi / English and code-mixed Hinglish speech; Gujarati was removed at the user's request).

The full product brief — users, screens, voice flow, tone and safety rules, noise handling, tech and demo goal — is in [PROMPT.md](PROMPT.md). Read it before starting work, and treat it as the source of truth for requirements.

This is a Scaler × Flow "Build for Bharat" hackathon entry (submission 30 Nov 2026). Hackathon rule: the GitHub code must start without any secret keys, and a live link is a bonus.
- Speech → text: browser Web Speech API (Wispr Flow's API is invite-only, so it was dropped).
- Stories: always Google Gemini (`gemini-3.5-flash-lite`, @google/genai), server-side. Claude was dropped because the user's Claude Pro plan has no API access. The user does not want pre-written or template stories. Keyless clones forward /api/turn to the live deployment (`DEFAULT_STORY_SERVER` in server/turn.js).
- Shishupaal's voice: Gemini TTS (`gemini-3.8-flash-lite-tts`, voice Sulafat for every line) streamed as PCM via /api/speak (server/voice.js); browser speechSynthesis is only the fallback.
Run with `docker compose up` (required by the hackathon judges; must always work keyless) or `npm start`; deploy and file map are in [README.md](README.md).
