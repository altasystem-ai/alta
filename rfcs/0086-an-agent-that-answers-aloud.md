# RFC 0086: An agent that answers aloud

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.2` (`voice` of an agent), `alta.runtime/0.1` (`voice`, a capability and a field of `RenderInput`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A chart can ask for a voice (`needs.speech`), but only a program of the chart could use it: an agent had no way to say
its own answers aloud. And what the owner says in a voice note reaches an agent as text, while what they say in a video
does not.

## Proposal

- **An agent names its voice**: `voice: "need:<id>"`, a need of kind `speech`, in the engine's shape; in the short form,
  `extensions["ai.altasystem.engine"].agents.<id>.voice`. Its final answers are said aloud on its channel, as a voice
  note where the channel has one, beside their text. It needs a channel (`chart.agent`).
- **A runtime says whether it can**: the capability `voice`, computed from the field, optional when the need is.
- **The adapter is given a program**: `RenderInput.voice = { program, args }`. Followed by `-` and the path of an audio
  file, the program says aloud in that file the text of its standard input. It is the engine's command `alta-say`, with
  the word of the voice bound (`local`, `openai`, `elevenlabs`), so every runtime gets every voice and no key leaves the
  engine. OpenClaw: `agents.entries.<agent>.tts`.
- **`transcription.connect` hears videos too**, with the engine's command `alta-hear` (the sound taken out with ffmpeg,
  then whisper.cpp). The check `transcription { local: true }` asks for both.

## Alternatives

- **A tool the agent calls to speak.** It depends on the model remembering to call it; a voice is a setting of the agent.
- **The runtime's own voices.** Each runtime has its own list and its own place for a key, and the owner has already
  chosen a voice and signed in to it once.

## Compatibility

Additive in a chart. A runtime's manifest says the capability `voice` like every other one.
