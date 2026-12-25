# google-tools

Gmail and Google Calendar for every agent of Alta System, and, when the owner adds them, Search Console and Google
Analytics (GA4) for the scripts of the flows, read only, whatever the model (Claude, Ollama, Codex) and whatever the
Anthropic account. No claude.ai connector, and no Alta server between the two: the Mac talks to Google directly, through
[gog](https://github.com/openclaw/gogcli), the Google CLI of the OpenClaw project.

```
alta-google connect --email ADDR   # gog opens Google's consent page; read-only scopes (--write: Gmail modify + Calendar)
alta-google connect --search-console [--analytics]   # adds Search Console (webmasters.readonly) and GA4 (analytics.readonly)
alta-google status [--live]        # state: ok | revoked | offline | missing | no_gog (exit 3 when not connected)
alta-google connect --send         # adds sending (gmail.send)
alta-google send --to ADDR --subject S [--attach FILE]   # one mail to one address, its text on stdin; for scripts
alta-google mail | events          # read-only listings for scripts (the briefing)
alta-google searchconsole sites    # the Search Console properties the account can read
alta-google searchconsole query --property P [--days 28] [--end DATE] [--scope web|generative-ai] [--dimensions query,page]
alta-google analytics properties   # the GA4 properties the account can read
alta-google analytics sources --property P [--days 28] [--end DATE]   # sessions by source, AI assistants marked
alta-google mcp                    # gog's MCP server on stdio, read-only, sending blocked
alta-google gog-args               # that gog command line as JSON
alta-google disconnect             # gog forgets the account (revoke at myaccount.google.com/permissions)
```

Exit codes: 0 ok, 1 failed, 2 usage, 3 not connected, 4 a service not granted, 5 the mail may have left (`send`).

## How it works

- **gog does the Google side**: OAuth (Desktop client, loopback, PKCE), the refresh token in the macOS Keychain, the
  Gmail and Calendar APIs, and the MCP server.
- **alta-google is the Alta layer**: one account (`~/.config/alta/google/account.json`, address only, mode 600), the
  JSON the onboarding app and the briefing read, and the flags every agent gets:
  `gog --readonly -a ADDR --gmail-no-send --wrap-untrusted mcp --allow-tool gmail.*,calendar.*`.
- **Scopes**: `openid email gmail.readonly calendar.readonly` by default. `status` reports what was granted
  (`services`: `gmail`, `gmail_drafts`, `calendar`, `calendar_write`, `search_console`, `analytics`,
  `gmail_send`).
- **Search Console and Analytics are opt-in** services of the same connection: `connect --search-console` asks
  `webmasters.readonly` (gog's own read-only scope of its service `searchconsole`), `connect --analytics` asks
  `analytics.readonly`. They stay read only with `--write` too (passed as `--extra-scopes`, never gog's full
  `webmasters`). `connect` keeps the services asked before (`extras` in `account.json`); `disconnect` forgets them.
  A command of a service not granted exits 4 and names the flag.
- **Read only, for scripts**: `searchconsole sites`, `searchconsole query` (gog's `searchconsole query --request`, a
  full Search Analytics request; `--scope generative-ai` asks Google's generative AI performance report, AI Overviews
  and AI Mode, when Google answers it for the property; a window ends three days ago, when Search Console's figures
  have settled), `analytics properties`, `analytics sources` (sessions, engaged sessions and key events by source and
  medium; `ai: true` for ChatGPT, Perplexity, Gemini, Claude, Copilot and the like). No sitemap submit, no URL
  inspection, nothing that writes; the MCP server stays Gmail and Calendar only. A search query is text typed by
  strangers: a reader treats it as data.
- **Sending is opt-in**: without `connect --send`, no mail can be sent. It adds the scope `gmail.send`, which reads
  nothing. Only the command `send` uses it (the module `email`); the MCP server of the agents has no send tool and runs
  with `--gmail-no-send`. The permission is the account's: a program of this Mac that runs `gog` itself could use it too.

`scripts/install.sh` installs gog (`brew install gogcli`) when missing, links the command into
`~/.local/bin` and registers `alta-google mcp` with OpenClaw (`mcp.servers.alta-google`), Claude Code (user scope) and
Codex (`~/.codex/config.toml`) when present.

## The OAuth client

gog needs a Google "Desktop app" client once. alta-google hands it one when gog has none (through stdin): `--client
FILE`, `$ALTA_GOOGLE_CLIENT`, `~/.config/alta/google/client.json`, then `config/client.json` bundled with a release
(never committed: `config/.gitignore`), then Alta's own client, fetched once from
`https://os.altasystem.ai/api/google-client` (`$ALTA_GOOGLE_CLIENT_URL` names another address). That address only gives
the client's identity: no mail, no event and no token goes through it. Your own Google Cloud project needs the Gmail and Calendar APIs enabled and the
consent screen "In production"; Search Console and Analytics need the Search Console API, and the Google Analytics Admin
and Data APIs, enabled there too (in "Testing", Google expires refresh tokens after 7 days).

Google limits: Gmail scopes are restricted. Until the app passes Google's verification and the yearly CASA
assessment, users see an "unverified app" screen (Advanced, then continue) and the app is capped at 100 users.

## Tests

`tests/selftest.sh`: connect, status, mail, events, Search Console and Analytics (opt-in scopes, read-only commands, a
property not readable), MCP flags, revoked token, wrong account, disconnect, against a fake gog (`tests/fake-gog`) in
a temp HOME. No Keychain, no network. The fake answers in the shapes of gog's source (`internal/cmd/searchconsole.go`,
`analytics.go`); they were not checked against a real account.
