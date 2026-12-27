Ask the video editor for each idea the owner kept.

Read `asks/asks.json`: one request per idea, already written. For each, open a thread with `thread.open`, exactly as
the request says: `to` its `to` (`video-editor/editor`), `task` its `task` (`video` or `motion`), `subject` its
`subject`, `text` its `text`, word for word. Add nothing to the text and open nothing else.

Write `sent/sent.json`: `{ "threads": [ { "idea": "<id>", "thread": "<the thread's id>", "task": "<task>" } ] }`, a
refused request with its reason in place of `thread`. When `asks.json` holds no request, write `{ "threads": [] }`.
End with `{"note":{"en":"<n> requests sent","fr":"<n> demandes envoyées"}}`.
