Record the rushes indexed in this run.

Read `index/index.json`. For each rush of `indexed`, write one document with `knowledge.write`:

- kind `rushes`, title `Rush <name>` (as `title` says), `about: []`;
- body: the text of the file the rush's `doc` names (`index/docs/<id>.md`), as it is. Add nothing to it and leave
  nothing out: it is what the scripts read, said for people.

A rush with `again: true` was given before: look for its document with `knowledge.search` (the same title). When there
is one, give its id as `supersedes`, so the new one replaces it; when there is none, write it as a new one.

A rush whose words could not be transcribed is recorded the same way: its text says why.

Write `recorded/recorded.json`: `{ "documents": [ { "rush": "<id>", "document": "<the id knowledge.write answered>" } ] }`
(an empty list when `indexed` is empty).

End with `{"note":"<n> documents"}`; when `transcription.available` is false and a rush was indexed, with
`{"note":{"en":"<n> documents, no words: <the reason>","fr":"<n> documents, pas de paroles : <the reason in French>"}}`.
