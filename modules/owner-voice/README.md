# owner-voice

Says, passage by passage, whether the owner is speaking in a recording. The label of a transcript is not enough: a
label may cover two persons, and a name typed by hand covers whatever the transcript put under it. This module listens
to the sound, on the machine: no recording, voiceprint or name is sent anywhere.

## Commands

Each answers one line of JSON.

| Command | What it does |
|---|---|
| `owner-voice status` | what is known: `state` (`none`, `learning`, `ready`), `takes`, `seconds`, `recordings`, `at` |
| `owner-voice learn <recording>` | adds one take of the microphone; `kept`, or `why` it was not: `short`, `noise`, `voices` |
| `owner-voice learn-from <recording> <lines.json>` | adds the owner's lines of a recording, when they agree with one another and with what is known |
| `owner-voice hear <recording> <lines.json>` | for each line `owner`, `other` or `unsure`, with its likeness to the voiceprint |
| `owner-voice forget` | erases the voiceprint, with no copy |

`lines.json`: `{ "id": "<recording id>", "lines": [{ "at": "01:20", "from": 80, "to": 86.5, "voice": "Speaker 1" }] }`,
`from` and `to` in seconds. `voice` only groups what may be one person: it is never believed.

## How it decides

A sentence of a few seconds does not say who speaks. So a recording is read whole. The passages that are surely the
owner's give their voice as it sounds in that room, with that microphone; those that are surely not give the others.
Every passage is then compared with both. What falls between is `unsure`, and nothing is ever given to the owner on
`unsure`. A recording with too little speech that is surely the owner's has no `owner` line at all.

The voiceprint is ready with 60 seconds of speech from three takes or recordings at least. Takes of different days and
places, then two or three recordings, make it much better: about six are enough, more bring little. The first take is
believed whoever speaks: nothing is known yet to compare it with.

`hear` does best with the transcript's own short segments: a long line made of several often holds several persons, and
is then `unsure`.

## What is kept

- `~/.local/share/alta/owner-voice/print.json` (`0600`): the voiceprint, numbers from which no sound can be made again,
  and `state.json`, its counts. Of the owner only: nobody else's voice is ever written.
- `~/.local/share/alta/models/speaker/`: the model (CAM++, 3D-Speaker, 28 MB, Apache-2.0), pinned to a commit and
  checked by its sha256, with its `SOURCE.md`.
- `~/.local/share/alta/tools/owner-voice/`: sherpa-onnx (Apache-2.0) in a Python of its own.

## Install

```sh
scripts/install.sh --dry-run     # what it would do
scripts/install.sh               # the engine and the model, once
scripts/check.sh                 # read-only
```

## Limits

- Lines under 1.5 seconds are heard by nobody: they follow their label only where nothing contradicts it.
- A brother's voice, an imitation or a synthetic copy of the owner's voice may pass. This is no lock: never use it to
  allow anything.
- Two persons who speak at once are `unsure`.
