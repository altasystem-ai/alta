---
title: "alta.server/0.1: how a program on the machine finds the open app"
type: "reference"
---

# alta.server/0.1: how a program on the machine finds the open app

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-server-0.1.md"><code>docs/standards/alta-server-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`server/lib/handshake.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/handshake.mjs) (written by the server), `tools/cli/src/net.ts` (`localServer`,
read by the `alta` CLI). Test: [`tests/cli-local-server.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/cli-local-server.test.ts).

A local Alta server (the Mac app's, or `npm start`) listens on a port chosen at start (`--port 0`) and answers only with
its random token. A program of the same user on the same machine (the `alta` CLI: `alta install`, `alta status`…)
finds it through one file, so that a person who opened the app never types a port or a token.

## The file

`~/.local/share/alta/server.json`, written once the server listens:

```json
{ "schema": "alta.server/0.1", "url": "http://127.0.0.1:49152", "token": "…", "pid": 4242 }
```

| Field | Rule |
|---|---|
| `schema` | exactly `alta.server/0.1` |
| `url` | `http://127.0.0.1:<port>` and nothing else (no other host, no path): a reader refuses any other form |
| `token` | the server's token, as the page's `?t=` and the `X-World-Token` header expect it |
| `pid` | the server's process; a reader checks it is alive (`kill -0`), and treats a dead one as no server |

- Mode `0600`, its folder `0700`, written to a temporary file then renamed (never read half written).
- Removed when the server exits (normal exit, `SIGINT`, `SIGTERM`, `SIGHUP`). A file left by a crash is caught by the
  `pid` check.
- Never written by a hosted server, nor with `WORLD_SANDBOX=1` (tests, demos): those are not the machine's own app.
- One file: the last server started wins. Two apps open at once is not a supported case.

## The reader

`alta` reads this file only when nothing else names a server: no `WORLD_TOKEN`, no `--server`, no `WORLD_PORT`. With
`WORLD_TOKEN` it calls `--server`, or `127.0.0.1:WORLD_PORT` (8790 by default). With no token at all and no live file,
it says so in words, naming the app to open (or `WORLD_TOKEN` to set). The token is never printed or logged.
