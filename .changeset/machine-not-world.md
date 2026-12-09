---
"@altasystem/cli": minor
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

Breaking: the protocol and the engine no longer call an owner's install "a world" (the game is Alta World). In
`~/.config/alta/system.toml`, the folder the guard job runs the server from is `server_dir` (it was `world`); the
server writes it again at its next start, and the old key is no longer read. The desktop shell waits for the IPC
message `server-ready` (it was `world-ready`), and the server prints `Alta server on 127.0.0.1:<port>`. `world-charts`
is no longer a reserved repository name. The field descriptions, the help of `alta template --runtime` and the
condition and check sentences say "a hosted machine" and "this machine". `step.check.key` (the game's check type
`seen`) is described by `@altasystem/sdk/world`.
