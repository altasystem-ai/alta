---
"@altasystem/ui-core": minor
---

The sessions of a space: `sessionsSource` calls the routes of `/api/sessions` (the list, a session started, one session, send, answer, mode, stop, the changes) and follows a session's live stream, opened again when it is lost; `sessionReduce` applies the stream's events to a session read, `sessionGroups` and `recentSessions` arrange the list; `sessionsDemo` (testing) plays the example space's sessions with no server.
