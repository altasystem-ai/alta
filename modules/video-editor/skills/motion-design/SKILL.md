---
name: motion-design
description: Motion design - choosing a template of the chart, filling in its words, the review, the label for content made with AI.
---

# Motion design: filling a template

- The flow `motion` starts on a thread with the task `motion`, or when the owner starts it with a brief and, if
  wanted, a template. The templates are files of the chart (`templates/<id>.json`): scenes of text cards with their
  timing, coloured with the block `brand`. Two ship today: `hook-points` (a hook, two or three points, a last line)
  and `quote` (a sentence, then who said it).
- The step `fill` writes `values.json`: the template's id and the words of its fields, each one line within its
  `max`. No colour, no timing, no code: the script draws the template as it is, with ffmpeg alone.
- The owner keeps the video or sends it back with a note, three rounds at most.
- A motion design video is made with AI: its event `chart.video-editor.video.ready` carries `aiMade: true`, and the
  agent that publishes it sets the network's label for content made with AI.
