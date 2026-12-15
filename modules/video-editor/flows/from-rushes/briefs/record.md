Record the video the owner kept.

Read `delivered/delivered.json` (where the video is, its duration, the brief it answers) and `cut/cut.json`. When
`thread` is given, the brief is that thread's first turn (`thread.read` is not needed: say "asked in the thread
<id>"); else it is the text `brief`.

Write one document with `knowledge.write`: kind `video`, a title of a few words (the subject), `about: []`, and a
body that says:

- the absolute path of the video and of its frame, its duration, 1080x1920;
- the brief it answers (its hook, its subject) and who asked (the thread, or a person);
- the clips: for each, the rush, `in` → `out`, the role, its text;
- whether the subtitles are burnt, and the music when there is one;
- "Edited from the team's rushes" (it is not made with AI).

Write `recorded/document.json`: `{ "document": "<the id knowledge.write answered>" }`. End with `{"note":"<the title>"}`.
