# ideation

An agent to tell ideas to, in a video or a voice note, on Telegram or WhatsApp. It answers aloud, as a voice note.

- **Podcast** (at the start): it says what is strong, adds to it, challenges it and asks for more.
- **Refine**: it asks one question at a time, from everything said since the first video, until the idea is precise.

The mode changes in the conversation ("let's refine", "back to the podcast"). Each idea has a file in the agent's folder
(`ideas/`), with what is decided, what is open and, at the end, its summary.

What was said is transcribed on the machine (`local-transcription`). The voice of the answers is picked at the install: one
on this Mac (`local-voice`), OpenAI or ElevenLabs; it is the agent's field `voice` (alta-chart §9), and the engine's
`alta-say` speaks.

Limits: it hears a video, it does not see it. Telegram gives a bot files of 20 MB at most; on WhatsApp the runtime takes
50 MB by default.
