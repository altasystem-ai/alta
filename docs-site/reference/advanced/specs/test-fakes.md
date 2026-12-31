---
title: "Test fakes and the two e2e servers"
type: "reference"
---

# Test fakes and the two e2e servers

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/test-fakes.md"><code>docs/standards/test-fakes.md</code></a> · <code>npm run docs:gen</code></p>

## Fake programs

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

[`tests/fakes/openclaw/openclaw`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/openclaw/openclaw) dispatches to `tests/fakes/openclaw/commands/<command>.mjs` (one file per command,
loaded by name). Among them: `agent.mjs` (reply `FAKE_OPENCLAW_REPLY`, else
`"<agent> heard you (<n> characters)."`), `config.mjs` (`get`, `set`, `unset`, `--dry-run`, SecretRef builder;
`FAKE_OPENCLAW_CONFIG`), `skills.mjs` (`list`, `install`; `FAKE_OPENCLAW_SKILLS`), `models.mjs`, `channels.mjs`
(`list`, `add`, `login`, `remove`; `FAKE_OPENCLAW_CHANNELS`, `FAKE_OPENCLAW_GUIDED`), `secrets.mjs` (`store set|list|rm`;
keeps the size of a value, never the value; `FAKE_OPENCLAW_SECRETS_ECHO` prints it back), `cron.mjs` (`list`, `enable`,
`disable`, `run`; `FAKE_OPENCLAW_CRON`), `nodes.mjs` (`status`; `FAKE_OPENCLAW_PERMISSIONS`, `FAKE_OPENCLAW_NODES`),
`pairing.mjs` (`list`, `approve`; `FAKE_OPENCLAW_PAIRING`), `agents.mjs` (`list`, `set-identity`, `add`, which also
makes `~/.openclaw/agents/<id>/agent/` and `sessions/`, and `delete --force`, which, as the real one, deletes the
agent's workspace folder and those two folders, leaving `~/.openclaw/agents/<id>/` empty, never outside the test's
home; `FAKE_OPENCLAW_AGENT_NAME`), `update.mjs` (`status` only), `memory.mjs` (`search`, which needs `--agent` as on a Mac
with several agents; `FAKE_OPENCLAW_MEMORY`). `FAKE_OPENCLAW_UNREAD=<config path or MCP server>` gives that one read no answer: the words of
the state's lock, the same in JSON (`FAKE_OPENCLAW_UNREAD_AS=json`) or nothing printed (`silent`). A fake that changes state keeps it in `$ALTA_USER_HOME/.fake-openclaw-*.json`,
in the shapes OpenClaw 2026.12.2 prints. [`tests/fakes/bin/`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes/bin) holds the other programs the
server may run (`claude`, `codex`, `brew`, `git`, `python3.13`, …) and a link to the fake `openclaw`.

The settings of a restart after a power cut ([`tests/fakes/bin/pmset`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/pmset), `fdesetup`, `defaults`): each prints what the test wrote in
`$ALTA_USER_HOME/.fake-<program>` and, with no such file, a Mac where nothing is set (`autorestart 0`, FileVault on, no
automatic login). `defaults` also reads the software update settings, which the fake `osascript` writes when
`mac.updates` runs (`.fake-software-update.json`; `{ "cancel": true }` in `.fake-osascript.json`: the window closed). They only read, and refuse any other argument than the ones the server gives.

The disks of `GET /api/backup` ([`tests/fakes/bin/mount`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/mount)): what the test wrote in `$ALTA_USER_HOME/.fake-mount`, else a Mac with no other disk.

The sign-in fakes (state in `$ALTA_USER_HOME/.fake-<program>-login`, never a real account):

- `claude auth login`: with `$BROWSER` set (the page flow of `signin.cli`) it plays Claude Code 2.1: "Opening browser
  to sign in…", an OSC 8 link to `https://claude.ai/oauth/authorize?…`, then "Paste code here if prompted > ".
  `good-code#fake-state` signs in ("Login successful.", exit 0); a line without `#` prints "That doesn't look like the
  full code" and waits again; any other code prints "Couldn't log in: Invalid authorization code" (exit 1).
  `.fake-claude-link-host` replaces the link's host (a link to a host the step does not allow). Without `$BROWSER` (a
  Terminal window) it signs in at once, or not at all with `.fake-claude-login-skip`.
- `codex login --device-auth`: the link `https://auth.openai.com/codex/device` and the code `ABCD-12345` in colours,
  then signs in after `FAKE_CODEX_DEVICE_MS` (`.fake-codex-device-deny`: refused). `codex login --with-api-key` reads
  a key on stdin (`sk-fake-good…` signs in).
- `gh` ([`tests/fakes/bin/gh`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/gh)): `auth status`, `auth login --with-token` (`gho_fake_good…`), and `auth login --web`,
  which prints the one-time code `WXYZ-1234` and `https://github.com/login/device` as gh does without a TTY, then
  signs in after `FAKE_GH_DEVICE_MS`.
- `openclaw models auth login` (`models.mjs`) needs a terminal, as the real one: it runs only with `FAKE_TTY=1`, set by
  the fake `open` for a Terminal window and by the fake `script` ([`tests/fakes/bin/script`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/script), the pseudo-terminal of
  `runInPty`: only `script -q /dev/null <path> <args…>`; it prints `^D` first and CR LF line ends, as macOS's does). With
  `--set-default` it refuses while the fake launchd lists `ai.openclaw.gateway`; `openclaw gateway start|restart`
  loads it again.
- `openclaw nodes status --json` and `nodes invoke` (`nodes.mjs`, RFC 0036): `FAKE_OPENCLAW_PHONE` adds an Android node
  `fake-phone-1` ("Fake Pixel"; `1` with its screen control on, `off` without, `gone` not connected). `nodes invoke
  --node fake-phone-1 --command mobile.ui.observe|mobile.ui.act --params <json>` drives a small phone of screens
  ([`tests/fakes/openclaw/lib/phone.mjs`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/openclaw/lib/phone.mjs): home screen, an app `com.example.video` with a gallery, a caption screen and a
  Post button, a profile; another app `com.example.messages`), kept in `$ALTA_USER_HOME/.fake-openclaw-phone.json`
  (what was posted included), and answers as OpenClaw does (`{ ok, payloadJSON }`).
- `openclaw acp` (`acp.mjs`, alta-runtime §3.5): OpenClaw's ACP bridge, JSON-RPC on standard input and output, one
  message per line. Its sessions are the fake Gateway's, in `$ALTA_USER_HOME/.fake-openclaw-sessions.json` (`{
  sessions: { "<key>": { title?, updatedAt, cwd?, mode?, messages: [{ role, text }] } } }`, which a test writes
  first). It answers `initialize`, `session/list` (pages of `FAKE_OPENCLAW_ACP_PAGE`), `session/new` (under
  `_meta.sessionKey`; the folder is kept only without a key, as the real Gateway does), `session/load` (the texts
  replayed in chunks), `session/resume`, `session/set_mode`, `session/cancel`, `session/close` and `session/prompt`,
  whose turn is played from words of the text: `think` (a thought), `tool` (a tool call, pending to completed),
  `plan` (a plan; the real bridge sends none today), `approve` (a `session/request_permission` with three options,
  then the call completed or failed), `slow` (waits `FAKE_OPENCLAW_ACP_SLOW_MS` or a cancel), `crash` (the bridge
  ends mid-turn). Each method goes in the journal as `{ bin: "openclaw-acp", argv: [<method>] }`, never a text.
- `openclaw cron` (`cron.mjs`, alta-runtime §3.6): the scheduler, kept in the fake's state. `cron add` keeps what it
  is given (`--declaration-key`, `--name`, `--agent`, `--cron` with `--tz`, `--every`, `--at`, `--message`,
  `--announce` or `--no-deliver`), `cron edit <id>` changes it, `cron list --all --json` answers `{ jobs }` as
  OpenClaw writes them (`schedule`, `payload`, `delivery`, `state`), `cron run <id>` records a run with its
  session key, and `cron runs <id> --limit <n> --json` answers `{ entries }`: the recorded runs, or those of
  `FAKE_OPENCLAW_CRON_RUNS` (a JSON list).
- `git` in a session's folder (`fake-bin.mjs`, [`server/sessions/git.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/sessions/git.mjs)): `git -c … -C <dir> rev-parse
  --abbrev-ref HEAD`, `symbolic-ref`, `rev-parse --verify`, `merge-base` and `diff` answer from `<dir>/.git/fake-branch`,
  `fake-default`, `fake-numstat` (lines `added<TAB>removed<TAB>path`) and `fake-patch-<path, every other character
  as _>`.
- `tailscale` ([`tests/fakes/bin/tailscale`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/tailscale), RFC 0098): its status and its table, in `.fake-tailscale.json`; it refuses
  any call the server does not make.
- `adb` ([`tests/fakes/bin/adb`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/adb), RFC 0036 §7): `devices` (by default `fake-serial-1` and `192.168.1.20:37211`, both
  `device`), `-s <serial> push <file> <path>`, `-s <serial> shell am broadcast … -d file://<path>` (a pushed file goes
  in the gallery of the fake phone, where its app lists it as `video-<n>`) and `-s <serial> shell rm -f <path>`; state
  in `$ALTA_USER_HOME/.fake-adb.json`, `FAKE_ADB_FAIL`. The fake phone's app package is `FAKE_OPENCLAW_PHONE_APP` when
  set (a real app's id), and its profile shows the video posted and a link once a post is done.
- `alta-signin-practice` (the `practice` tool, the docs' example pack): every flow (`login --link|--device|--email|--token|--browser`,
  `status`); `PRACTICE-OK` and `practice-token` sign in; `FAKE_PRACTICE_WAIT_MS` is how long the device and e-mail
  flows wait.
- `alta-memory-key` (the `openai` and `voyage` tools, the keys of the cloud embeddings providers): `set <provider>`
  reads one line on stdin (a key of 20 to 200 characters with no space is stored, anything else is refused) into
  `$ALTA_USER_HOME/.gbrain/config.json` (`<provider>_api_key`, mode 600); `status <provider>` exits 0 when a key is set.
  `live <provider>` (and `alta-mind-key live gemini`) finds it accepted, refused with `.fake-key-refused` in the test
  home, not reached with `.fake-key-offline`; `.fake-codex-refused` and `.fake-gh-refused` refuse those two accounts.
  The fake `gbrain` answers `config get <key>` from the same file (exit 1 when unset; a `_api_key` printed redacted).
- `plaud` ([`tests/fakes/bin/plaud`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/plaud), Plaud's own program): the account of `$HOME/.plaud-fake.json`; without that file it is
  not signed in. `recordings list`, `recordings get <id>` and `recordings content <id> --content-id <id>`, in pages; every
  other command is refused with `[UNSUPPORTED]`, as the real one does with the owner's sign-in. The sign-in (the tool
  `plaud`): `login` writes an account with no recording only with `FAKE_PLAUD_LOGIN=1` (a test asked for it), and fails
  otherwise, as the real one where no browser opens; `logout` removes the account. The home is `$ALTA_USER_HOME` when
  set, else `$HOME`.
- `npm` ([`tests/fakes/npm/npm`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/npm/npm), a folder a test adds to `ALTA_BIN_PATH`): `install -g … @plaud-ai/cli@<version>`
  downloads nothing: it prints npm's last line and links the fake `plaud` in `$ALTA_USER_HOME/.fake-npm/bin`;
  `uninstall -g @plaud-ai/cli` removes the link; `FAKE_NPM_FAIL=install` fails as an unreachable registry. `install …
  openclaw@<version>` sets the fake OpenClaw's version.
- `alta-knowledge-meaning` (a space's search by meaning, alta-knowledge-0.1 §4): `on <space> <provider>`, `off`,
  `status`, `index` (stdin `{ put, forget }`), `search [--n N]` (stdin the query), its state in
  `$ALTA_USER_HOME/.fake-knowledge-meaning.json`. Meaning is played with a few words that mean the same (pastry and
  croissant, cost and price, loaf and bread): a near paragraph scores 0.9, another 0.1. With
  `$ALTA_USER_HOME/.fake-knowledge-meaning-fail`, every command but `status` fails as a provider that does not answer.

The fresh start's fakes (`engine/scripts/install/alta-fresh-start`, engine/STEPS.md §7): `launchctl` (`list`,
`bootout`, `bootstrap`, `kickstart`; the loaded labels in `$ALTA_USER_HOME/.fake-launchd.json`; `FAKE_LAUNCHCTL_FAIL=bootout`),
`psql`, `pg_dump` and `pg_isready` ([`tests/fakes/lib/postgres.mjs`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/lib/postgres.mjs): the cluster is `$ALTA_USER_HOME/.fake-postgres.json`
`{ up, databases: { <name>: { size } } }`, only the statements the code sends are understood; `FAKE_PG_DUMP_FAIL`,
`FAKE_PSQL_FAIL`), `openclaw gateway stop` (unloads `ai.openclaw.gateway`), `osascript -e 'tell application id "<id>"
to quit'` (unloads the app's label). [`tests/fakes/bin/alta-fresh-start`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/alta-fresh-start) runs the real engine script with every
program named to these fakes, `ALTA_FRESH_SANDBOX=1` and `HOME=$ALTA_USER_HOME`.

Every call is appended to `FAKE_LOG` (default `$ALTA_USER_HOME/calls.jsonl`) as `{ bin, argv, stdinBytes }`: never
the content of stdin. Delays and failures: `FAKE_<BIN>_DELAY_MS`, `FAKE_<BIN>_<COMMAND>_DELAY_MS`,
`FAKE_<BIN>_FAIL` (BIN in capitals, `-` and `.` as `_`).

## Servers

[`tests/helpers/server.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/helpers/server.ts) (vitest): `sandboxEnv(home)`, `startServer(args, env)` on a free port, `calls(home)`.

`playwright.config.ts`: five projects, one worker. Each of the four servers has its own temporary home and
`ALTA_SANDBOX=1`; `ui` is the page library's harness alone (`ALTA_UI_PORT` moves it):

| Project | Port | Flags | Specs |
|---|---|---|---|
| demo | 8799 | `--demo` (read only) | `*.spec.ts` |
| write | 8798 | `--demo --allow-ask --allow-install --allow-setup --allow-forge`, fake programs | `*.write.spec.ts` |
| ui | 8796 | none: the harness of `packages/ui`, no server of Alta | [`tests/ui/`](https://github.com/altasystem-ai/alta/tree/main/tests/ui) |
| flows | 8797 | `--allow-flows --ui <the harness, built>` | [`tests/flows-live/`](https://github.com/altasystem-ai/alta/tree/main/tests/flows-live) |
| setup | 8795 | `--allow-ask --allow-install --allow-setup --allow-flows --ui <Alta OS's page, built>`, a blank Mac | [`tests/setup-live/`](https://github.com/altasystem-ai/alta/tree/main/tests/setup-live) |

The write server serves the content of the app it is built with, with the fixtures of [`tests/fixtures/`](https://github.com/altasystem-ai/alta/tree/main/tests/fixtures) and
[`examples/signin/practice.fragment.json`](https://github.com/altasystem-ai/alta/blob/main/examples/signin/practice.fragment.json) added (`ALTA_BRANCHES`).

[`tests/e2e/fixtures.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/fixtures.ts): `SERVERS`, `headers(s)`, `api(request, s, method, path, data?)`, `readCalls()` (the write
server's journal), `stepState(page, id)`, and the helpers of the app's own pages, which the app documents with its
standards.
