# Release tester (ChatGPT)

The agent that writes the code is not the one that says it works. Before a version of Alta OS is published, this
tester installs it on the real Mac and plays the reference flows like a person, with **Codex**: the agent of the
ChatGPT app, signed in with the owner's ChatGPT plan (no API key), and its **Computer Use**, which reads the screen and
clicks in the native app. It writes a report in three parts (played to the end with its proof, not tried, gesture
awaited) and exits 0 only when every flow was played to the end with its proof (AGENTS.md §4, level 4).

```sh
node qa/tester/run.mjs --app dist-app/Alta-OS-<version>-arm64.dmg     # installs it, plays all flows
node qa/tester/run.mjs --flows claude-renew                            # the installed app, one flow
```

Reports go to `~/alta_system/qa/tester-runs/<time>-<version>/` (`report.md`, `report.json`, one folder per flow with
its screenshots, Codex's prompt, its event log and its answer). `ALTA_TESTER_RUNS` changes the place.

## The flows

| Flow | Effect that counts as played | Gesture of the owner |
| --- | --- | --- |
| `telegram` | the test bot answers a message in Telegram | none, once the test bot exists |
| `whatsapp` | the app shows WhatsApp linked after the QR scan, and still after coming back | scan the QR code |
| `claude-renew` | Accounts shows Claude renewed and `claude auth status` agrees | the claude.ai sign-in, when one opens |

Each flow is a prompt in `flows/` (with the rules common to all in `flows/_common.md`); Codex answers in
`result.schema.json`. A "played" without a screenshot in the run folder and the final screen's text is counted as
failed.

## Safety

- **Telegram never touches the owner's bot**: the app is started with `OPENCLAW_PROFILE=alta-test`, so every
  `openclaw` its server runs uses a separate OpenClaw profile (`~/.openclaw-alta-test`). The test bot's token is read
  from the login keychain (service `alta-test-telegram-bot`), else from `~/.alta-live/telegram-token` (0600, the file the release gate's live lane reads); `ALTA_TESTER_TELEGRAM_BOT` names the bot, and put on the
  clipboard only while the flow runs: it is never in a prompt, a file or a report.
- The tester never presses Remove, Delete, Uninstall, Reset, Sign out or Disconnect, and sends messages only to the
  test bot.
- Between flows the app is quit and opened again (with the flow's environment); at the end it is opened as usual.

## Once per Mac

1. The ChatGPT app installed and signed in (`codex login status` says "Logged in using ChatGPT"); Codex is found on
   the `PATH`, in `ALTA_TESTER_CODEX`, or inside ChatGPT.app.
2. Computer Use turned on (Screen Recording and Accessibility granted to "Codex Computer Use"), and **Alta OS and
   Telegram in "Always-allowed apps"** (ChatGPT, Settings > Computer use): Computer Use asks the owner the first time
   it uses an app, and a script cannot answer for them.
3. A Telegram test bot (BotFather), its token in the keychain:
   `security add-generic-password -s alta-test-telegram-bot -a alta -w` (it asks for the token).

## Inngest

`worker.mjs` serves one function, `alta-tester/test-release`, on 127.0.0.1:3949 for the Inngest of the Mac (its
settings from `~/.local/state/alta/flows/inngest.env`): the event `alta/tester.run` `{ candidate?, flows?, version? }`
starts a test, one at a time, and `alta/tester.finished` `{ version, pass, report, flows }` says the result. The release
process calls `run.mjs` directly; the event is for a run started from elsewhere (another session, a flow).
