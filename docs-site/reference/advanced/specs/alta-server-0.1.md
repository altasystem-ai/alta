---
title: "alta.server/0.1: how a program on the machine finds the open app"
type: "reference"
---

# alta.server/0.1: how a program on the machine finds the open app

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-server-0.1.md"><code>docs/standards/alta-server-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Status: **alpha**. Code: [`server/lib/handshake.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/handshake.mjs) (written by the server), `tools/cli/src/net.ts` (`localServer`,
read by the `alta` CLI). Test: [`tests/cli-local-server.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/cli-local-server.test.ts).

A local Alta server (the Mac app's, or `./play.sh`) listens on the port the machine keeps (`--port kept`, below) and
answers only with its random token. A program of the same user on the same machine (the `alta` CLI: `alta install`, `alta status`…)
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
| `token` | the server's token, as the page's `?t=` and the `X-Alta-Token` header expect it |
| `pid` | the server's process; a reader checks it is alive (`kill -0`), and treats a dead one as no server |

- Mode `0600`, its folder `0700`, written to a temporary file then renamed (never read half written).
- Removed when the server exits (normal exit, `SIGINT`, `SIGTERM`, `SIGHUP`), **only while it is still the file this
  server wrote**: its own `pid`, `url` and token (compared in memory by a digest, never logged). A server never removes
  a file another server wrote. A file left by a crash is caught by the `pid` check.
- **One owner at a time.** A server that starts while the file names another server leaves the file as it is when
  that server is alive (`kill -0` on its `pid`), answers at its `url`, and listens on another port: the Mac app keeps
  its file while a development server (`./play.sh`, `node server/server.mjs` from a checkout) runs beside it. The
  newcomer says so in words, in English and French (the other server's process and port, its own port, and that
  `alta` reaches it with `ALTA_PORT` and `ALTA_TOKEN`), never with a token. Any other file is replaced: none, one whose
  process is gone or does not answer, or one on the newcomer's own port (no other server can be listening there).
- Never written by a hosted server, nor with `ALTA_SANDBOX=1` (tests, demos): those are not the machine's own app. A
  test asks a sandboxed server for it, in its temporary home, with `ALTA_SANDBOX_HANDSHAKE=1`.

## The kept port

Code: [`server/lib/port.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/port.mjs). Tests: [`tests/alta-mcp-restart.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/alta-mcp-restart.test.ts), `desktop/tests/shell-ready.test.ts`.

The runtime of each agent holds the address of Alta's own MCP server of its instance (alta-spaces-0.1 §8),
`http://127.0.0.1:<port>/mcp`, written once when the chart is installed. So the port does not change from one launch
to the next. `--port kept` (the Mac app, `./play.sh` unless `--port <n>` or `ALTA_PORT` names another one):

```
~/.local/share/alta/port.json     { "schema": "alta.port/0.1", "port": <1024..65535> }, mode 600, folder 700
```

- At the first launch (no valid file) the server tries 8790, else a free port the system picks, and keeps the one it
  got. A demo server (`--demo`) reads the file and never writes it.
- At every later launch it listens on the kept port only. When that port is taken, it does not start on another: it
  exits (code 1) with words that say so, in English and French, and sends them to the Mac app over IPC
  (`{ type: "server-error", text: { en, fr } }`), which shows them.
- `--port <n>` and `--port 0` (tests, a developer) never read or write the file; an instance connected from such a
  server holds that port, and its proof `alta-mcp` fails on a server at another one.

## The reader

`alta` reads this file only when nothing else names a server: no `ALTA_TOKEN`, no `--server`, no `ALTA_PORT`. With
`ALTA_TOKEN` it calls `--server`, or `127.0.0.1:ALTA_PORT` (8790 by default). With no token at all and no live file,
it says so in words, naming the app to open (or `ALTA_TOKEN` to set). The token is never printed or logged.
