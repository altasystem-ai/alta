Record the video the owner kept.

Read `delivered/delivered.json` (where the video is, its duration, the brief it answers) and `values/values.json`.
When `thread` is given, the brief is that thread's first turn (say "asked in the thread <id>"); else the text `brief`.

Write one document with `knowledge.write`: kind `video`, a title of a few words (the subject), `about: []`, and a
body that says:

- the absolute path of the video and of its frame, its duration, 1080x1920;
- the brief it answers and who asked (the thread, or a person);
- the template and the words of each field;
- "Made with AI (motion design): the networks' label for content made with AI is set when it is published."

Write `recorded/document.json`: `{ "document": "<the id knowledge.write answered>" }`. End with `{"note":"<the title>"}`.
