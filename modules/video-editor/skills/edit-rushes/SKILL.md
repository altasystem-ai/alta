---
name: edit-rushes
description: Editing from the rushes - the index of the rushes folder, the cut list of a video, the subtitles, the review and what is handed on.
---

# Editing from the rushes: the index and the cut list

- The flow `index-rushes` indexes the new video files of the rushes folder four times a day (8:00, 12:00, 16:00,
  20:00): duration, size, rotation, shots, and the words with their times when local transcription is installed.
  Each rush becomes a document of kind `rushes`. The rushes folder is only read.
- The flow `from-rushes` starts on a thread with the task `video`, or when the owner starts it with a brief. The step
  `cut` reads the brief, the catalog of rushes and their words, and writes `cut.json`: the clips (`file`, `in`, `out`,
  `role` hook, body or end, an optional `text`), `captions`, an optional `title` and `music`. Cut on the times of the
  words or on a change of shot; the hook first, in the first 3 seconds; the brief's duration within 10 %.
- The script renders it: each clip scaled and cropped to fill 1080x1920, laid end to end, the subtitles made from the
  words of the kept ranges (three words at a time, at the bottom third), the clip texts on a band at the top, the
  title over the hook, the music under the voices, the loudness at -14 LUFS, H.264 and AAC. A cut list that names a
  file the index did not keep, or a time outside a rush, is refused.
- The owner keeps the video or sends it back with a note; the note says what to change, and the next round changes
  that and keeps the rest. Three rounds sent back stop the run.
- A kept video goes to `~/.local/share/alta/spaces/<space>/charts/video-editor/videos/`, is recorded as a `video`
  document, and is announced with `chart.video-editor.video.ready` (facts `file`, `duration`, `brief`, `aiMade`
  false, `captions`, `thread`, `document`).
