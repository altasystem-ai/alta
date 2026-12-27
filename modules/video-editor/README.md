# video-editor: the video editor member of a space

An agent chart (`kind: "agent"`, installed once per space, `space.requires: ["lead"]`): one agent, `editor` (Eden),
that indexes the team's rushes and edits short vertical videos (1080x1920) from them, or makes motion design videos
from the templates the chart ships. The agent only writes values (a cut list, the words of a template); a fixed script
of the chart renders every video with ffmpeg, and the owner reviews each one before it goes to the agent that asked.

```sh
alta lint --strict modules/video-editor
alta install modules/video-editor --space <space>   # the plan first; --yes runs it, once the space has a lead
```

## What the chart ships

| | |
|---|---|
| `agents/editor/` | Eden (`SOUL.md`, `IDENTITY.md`, `AGENTS.md`): files of its workspace, knowledge tools, `thread.read` to read a request; no command, no web, no `channel.send` |
| `plugins/rushes-editing/`, `plugins/motion-design/` | values `edit-rushes` and `motion-design`: how the agent does each mission's agent steps |
| `flows/index-rushes/` | value `edit-rushes` (on): four times a day, the new video files of the rushes folder are read with ffprobe (duration, size, rotation), cut in shots (ffmpeg's scene detection), their words transcribed with their times (whisper-cli and the model of the chart `local-transcription`, on this machine), kept in the instance's folder and recorded as `rushes` documents |
| `flows/from-rushes/` | value `edit-rushes` (on): on a thread with the task `video`, or a person's start: the agent writes a cut list, the script renders it (trims, 1080x1920 fill, burnt subtitles from the words of the kept ranges, music under the voices, loudness at -14 LUFS, H.264 and AAC), the owner keeps it or sends it back with a note (three rounds at most) |
| `flows/motion/` | value `motion-design` (on): on a thread with the task `motion`, or a person's start: the agent fills in the words of a template of `templates/`, the script renders it with ffmpeg alone (colour cards, `drawtext`, `drawbox`, `xfade`), the owner reviews it; the video is marked as made with AI |

## The blocks it reads

Scope `chart`, proposed by Eden or written by the owner, read by a step `locate` that copies them into
`settings.json` for the scripts (a chart's values do not reach a flow's steps, so what a step needs is a block):

- `video-editor/rushes`: the absolute path of the rushes folder (in the home, or on an external drive under
  `/Volumes/<drive>/`), and of a music folder when there is one. The scripts only read them.
- `video-editor/brand`: three colours as `#RRGGBB` (main, second, text), the font (its name, and its file when it is
  not a font of the system), the usual duration of a video in seconds.

It also reads the space's `offer`, `audience` and `voice` for the words of titles and texts.

## The contract with the agent that asks for a video

- **Threads**: Eden answers `role:lead` and the chart `social-media`, with the tasks `video` (edit from the rushes)
  and `motion` (motion design). Its turn closes the thread at once with a note; the flow of the task starts on the
  event `thread.opened` (`when: { task, to: "video-editor/editor" }`) and reads the thread's first turn as the brief:
  the hook, the subject, the duration in seconds, the networks.
- **The event**: `chart.video-editor.video.ready`, said only for a video the owner kept, once per run, with the facts
  `file` (the absolute path of the mp4), `duration` (seconds), `brief` (the thread's id when a thread asked, else the
  run's), `aiMade` (true for motion design: the network's label for content made with AI is set when it is published),
  and `captions` (subtitles burnt), `thread`, `document` (the `video-editor.video` document), `run`.
- **The file**: `~/.local/share/alta/spaces/<space>/charts/video-editor/videos/<date>-<run>.mp4`, with its frame
  beside it (`.png`): 1080x1920, 30 fps, H.264 (yuv420p) and AAC 48 kHz, `+faststart`.
- **Documents**: `video-editor.rushes` (one per rush: its shots and its words with their times) and
  `video-editor.video` (one per kept video: where it is, the brief, the clips or the template).

## The formats the scripts check

- The cut list, `video-editor.cut/1` (`flows/from-rushes/scripts/cut.mjs`, `cutProblems`): clips `{ file, in, out,
  role: hook | body | end, text? }` (1 to 40, each 0.3 s at least, inside its rush, the hook first and the end last),
  `captions`, `title?`, `music?`; 3 to 180 s in all. A file the index did not keep is refused.
- A template, `video-editor.template/1`, and its values, `video-editor.values/1` (`flows/motion/scripts/motion.mjs`,
  `templateProblems`, `valuesProblems`): fields with their maximum length, scenes of colour cards with text and bars,
  one transition. The values are words only; the template is read from the flow's own folder.

## Limits of this version

- ffmpeg must have the filters `ass` (libass), `drawtext` (freetype) and `loudnorm`: Homebrew's plain `ffmpeg`
  formula may lack the first two; `brew install ffmpeg-full` has them. A render step says which one is missing.
  Only filters present in ffmpeg 6.1 and later are used.
- The words come from the chart `local-transcription` (`whisper-cli` and its model); without it, rushes are indexed
  without words, and a cut list can still be rendered, without subtitles. Once it is installed, the next runs read
  those rushes again and add their words. A transcription that failed is tried three times.
- There is no standard place for a space's media files yet: the videos are kept in the instance's folder, and the
  event gives their absolute path.
- The flows start on schedules and events, which needs Inngest (module `flows-inngest`).
