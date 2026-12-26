# local-transcription

Your voice notes turned into text on this machine. No cloud speech service: whisper.cpp (`whisper-cli`, installed by
the machine part of Alta OS) runs an open model, pinned and checked by its sha256. Nothing you say leaves the machine.

The chart has two parts:

| Part | Executor | What it does | Proof |
|---|---|---|---|
| `model` | `workflow.install` | downloads the whisper model (large-v3-turbo, ggml q5_0, about 550 MB, MIT) once, to `~/.local/share/alta/models/whisper/`, with its `SOURCE.md` | `module { id: "local-transcription" }` |
| `connect` | `transcription.connect { provider: "local" }` | the runtime transcribes with that program and that model (on OpenClaw: one entry in its media models for voice notes, one for the words of a video; on macOS, Talk mode answers with the Mac's voice in your language). An audio model or a Talk voice you set yourself is kept | `transcription { local: true }` |

The second part goes through the runtime's adapter (`bind { kind: "transcription" }`, alta-runtime §3): this module's
scripts write no setting of any runtime. A runtime that cannot transcribe with a program of the machine (capability
`transcription: none`) cannot install this chart.

## Install

`alta-bootstrap --with local-transcription`, or from this folder:

```sh
scripts/install.sh --dry-run     # what it would do
scripts/install.sh               # the model, once (a stopped download resumes)
scripts/check.sh                 # read-only
```

The quest "Let me hear your voice" runs both parts.
