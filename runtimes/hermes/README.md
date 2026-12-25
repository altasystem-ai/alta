# runtimes/hermes: the adapter of Hermes Agent

The second runtime of [alta-runtime-0.1](../../docs/standards/alta-runtime-0.1.md): Hermes Agent by Nous Research
(`hermes-agent.nousresearch.com`, `github.com/NousResearch/hermes-agent`). Manifest `runtime.json`, code
`adapter.mjs` and `lib/` (`manifest.mjs` the manifest read, `install.mjs` detect and install, `apple-tools.mjs` Apple's tools on a Mac, `agent.mjs` render, locate and remove, `ops.mjs` bind,
automation.set and repair, `local-model.mjs` the window of a local model, `main.mjs` the main agent's name, `sessions.mjs` the conversations, `mcp.mjs` a chart's MCP
servers, `config.mjs` a profile's config read, `observe.mjs` the owner label and `observe`, `hm.mjs` the one way Hermes is run), chart `runtime-hermes/`, tests
`tests/runtimes-hermes.test.ts`, `tests/runtimes-hermes-main.test.ts` and `tests/runtimes-hermes-link.test.ts` on the fake `tests/fakes/hermes/`. `plugin/` is what the
adapter puts in Hermes, `lib/link.mjs` what reads it.

## What was seen

On Hermes Agent v1.0.8, on Linux (the lines of macOS: v0.23.6, in a Tart VM of macOS 26.6, Apple Silicon).

| Command or file | What it said |
|---|---|
| `bash install.sh --non-interactive --skip-computer-use --commit a6a70598…` (tag v1.0.8, sha256 `4ce214a9…0265c`) | needs git (macOS: Apple's Command Line Tools; without them it stops after 4 s when it has no terminal, so `runtime.install` opens Apple's window first, `lib/apple-tools.mjs`); clones into `~/.hermes/hermes-agent`, uv, Python 3.14, Node, the browser; writes `~/.local/bin/hermes` and a PATH line in the shell's files; 2 to 4 minutes; no account, no model. Without `--commit` it takes the latest release, whatever the script's own version |
| `~/.hermes/hermes-agent/install-stamp.json` | `displayVersion: "1.0.8"`: the version, with no program run (`hermes --version` also asks git whether an update exists) |
| `~/.hermes/gateway_state.json` | `{ pid, gateway_state: "running", served_profiles: [...] }`: the host gateway, one for every profile |
| `hermes gateway install --start-now`, `hermes gateway restart` | the launchd service `ai.hermes.gateway`; a restart drains running turns, about 7 s. With live work and no terminal, `restart` refuses (exit 1); `--yes` is Hermes' alias of `--interrupt` and interrupts that work |
| `hermes profile create <id> --no-alias --description …` | `~/.hermes/profiles/<id>/` (config.yaml, .env, SOUL.md, workspace/, cron/, memories/, skills/); exit 1 if it exists; without `--no-alias` it writes `~/.local/bin/<id>` |
| `hermes -p <id> config set <path> <value>` / `config get <path> --json` | YAML lists accepted as JSON; config.yaml written in block style (list items indented four spaces) |
| `agent.disabled_toolsets` | subtracted last in the CLI, the gateway and cron alike (cron also always drops `cronjob`, `clarify`) |
| `hermes -p <id> cron create <when> <text> --name … --deliver local --paused --workdir <dir> --timezone <tz>` | `cron/jobs.json` is the only machine-readable list; `--workdir` gives the job AGENTS.md and its cwd |
| `hermes cron run <job>` on a paused job | refused on stdout, exit 0 ("resume it before running"); `resume --run-now` re-arms it for good |
| `cron create 1m …` | **every** minute (a recurring interval), not once; an ISO time is a one-shot |
| `echo … \| hermes -p <id> chat -Q --query-file -` | one turn, the answer on stdout; refuses a model whose window is under 64K tokens |
| `hermes skills install <id> --yes` | a hub id or an https URL to a SKILL.md; never a local folder |
| `message_agent` | injected only into a profile's "Bot Chat" (by its title), once a profile was made by the desktop app; never in a job, a channel or another chat |
| `hermes -p <id> chat -Q --continue <title> --create-if-missing --query-file -` | goes on with the conversation of that title, or starts it |
| `<profile>/plugins/<name>/`, `hermes -p <id> plugins enable <name>` | a running gateway loads it at once, hooks for every chat and tools for the next; enabling one that is on loads nothing (disable it first). A command such as `hermes plugins list` loads the profile's plugins too, in its own process |
| a plugin's tools | listed by name under Hermes' `tool_search` (its first 60 characters); called by name all the same |
| `on_session_end` | every turn's end: `failed`, `failure_class` (`rate_limit`, `billing`, `auth`…), `platform` (`cron` for a job, `ctx.current_cron_execution()` names it) |
| a profile's folder moved away | the running gateway writes `logs/` there again; `profile create` refuses over such a folder |
| `hermes -p <id> acp` | the conversations of one profile over ACP (below, "Conversations") |
| `~/.hermes/SOUL.md` | first in every conversation, read again at each new one; the installer writes "You are Hermes Agent, built by Nous Research. …". `IDENTITY.md` is not read |
| `terminal.cwd` | where a conversation with no folder of its own works; that folder's `AGENTS.md` is read. `.` after an install |
| `config set mcp_servers.<name> <json>`, with `${VAR}` | the running gateway connects it at its next look, once a minute; `${VAR}` comes from the profile's `.env`, a line added since included; tools `mcp__<name>__<tool>` |
| `hermes pairing approve telegram <code>` | `Approved! User … on telegram can now use the bot~`; a wrong code: `… not found or expired …`; exit 0 both times. `~/.hermes/platforms/pairing/telegram-approved.json`: `{ "<user id>": { user_name, approved_at } }` |
| no agent-callable `send_message` | Hermes answers on its channels itself; no tool sends to a channel on the agent's own initiative |

## The levels of `runtime.json`

| Capability | Level | Why |
|---|---|---|
| `agent.persistent` | native | a profile keeps its config, memory, sessions and skills between turns |
| `agent.files` | assisted | SOUL.md goes to the profile's home, every other file to its working folder (`terminal.cwd`, each job's `--workdir`); `locate` says where each is |
| `skills` | assisted | a chart's folder is copied into the profile's skills by the adapter; a hub id goes through `hermes skills install --yes` |
| `schedule` | native | `hermes cron`, fired by the host gateway's ticker |
| `channel` | native | the gateway speaks Telegram and about twenty more |
| `browser` | native | the `browser` toolset (its own Chromium) |
| `mcp` | native | `mcp_servers` in a profile's config, per-tool `tools.include`/`exclude` |
| `multi-agent` | assisted | the plugin's tool `agent_send`, in every chat, job and channel (`message_agent` is in one chat of the desktop app only); to the agents of the instance only |
| `permissions.tools` | assisted | whole toolsets are switched off (`agent.disabled_toolsets`); an allowed tool whose toolset holds a tool not allowed is left out (narrowed) |
| `exec.allowlist` | none | Hermes' `command_allowlist` only pre-approves dangerous commands; nothing refuses every program outside a list |
| `mind.choice` | native | each profile has its own `model.default` and provider |
| `mind.local` | native | any OpenAI-compatible endpoint (`model.provider: custom`, `model.base_url`), with a 64K window |
| `transcription`, `phones`, `accounts` | none | this adapter answers none of their verbs |

`tools.map` (spec §6) maps Alta tools to toolsets: `fs.*` → `file`; `shell.run`, `shell.process`, `shell.session` →
`terminal` (its `pty` and `process_manage` stdin make it an interactive terminal, so a chart must allow
`shell.session`, a floor tool, to get a shell on Hermes); `code.run` → `code_execution`; `web.browse` → `browser` (with
`browser_vault`, which fills logins the owner put in the profile's vault without the agent reading them); `web.search` →
`web`, `search`, `x_search`; `web.fetch` → `web`; `agent.spawn` → `delegation`; `agent.send` → `alta` (the plugin's toolset); `board.*` → `kanban`;
`schedule.manage` → `cronjob`; `skills.manage`, `skills.read` → `skills`; `computer.use` → `computer_use`;
`media.see` → `vision`, `video`; `media.make` → `image_gen`, `video_gen`; `speech.say` → `tts`; `memory.use` →
`memory`, `session_search`; `todo.use` → `todo`; `owner.ask` → `clarify`. Not mapped (narrowed when allowed):
`channel.send`, `agent.start`, `agent.wait`, `runtime.admin`, `devices.use`, `canvas.draw`,
`secrets.use`. Toolsets no Alta tool maps to (`connections`, `discord`, `discord_admin`, the desktop-only ones) are
always off. `always` is empty: memory, todo, clarify and skills can all be switched off. MCP: `mcp__{server}__{tool}`,
Hermes' own naming (Hermes turns a `-` of a server name into `_`; an Alta server name with `-` would not match).

`mcp.set` (`lib/mcp.mjs`) writes a chart's server in the profiles of the agents that use it, and in no other; an agent made
later gets it when it is rendered. Of each server Alta registered, an agent has the tools its chart allows and no other
(`tools.include`; none of them: `enabled: false`). Secrets go to the `.env` of Hermes' home and of those profiles. A server of
the same name registered by hand is never replaced. Alta's own server (alta-runtime §6) comes the same way: `knowledge.*` and
`thread.*` are its tools, written with the instance's own server (`RenderInput.alta`), so an agent never reaches the server of
another instance. `project.*` and `phone.*` are not mapped. A space's group (`bind` with `args.group`, executor
`channel.group`) is refused.

`provides`: mind `claude` (Hermes reads Claude Code's own sign-in; a key from the run's secrets goes to the profile's
.env), `codex` (Hermes' sign-in or Codex CLI's); channel `telegram`; browser `agent-chrome` (headed, its own
persistent profile) and `vm-chromium` (headless). `owner-chrome` is not offered: Hermes' `use_real_profile` drives a
copy of the owner's profile, not the owner's Chrome. `repairs`: `service.restart`, `runtime.recover` (both `hermes gateway
restart` of a dead gateway only: its state file is there and names no live process; with no state file, or a live
process in any state, they refuse and change nothing; never `--yes`), `automation.rerun`, `runtime.link` (Alta's plugin put back).

`bind mind local` is answered too, for a server and a model the owner names, but `local` is not in `provides`: the models
Alta proposes for a machine have a window under Hermes' 64K floor.

## Verbs

The twelve of §3, `mcp.set`, the seven of the sessions (§3.5, below), `observe` (§3.2, below), `events`,
`limits.set` (§3.7) and `skill.learned` (§3.8); `config.set` and `read` answer `{ ok: false, error: "not yet" }`.
Checks: `runtime` (installed, alive, linked), `agent`, `identity`, `skill`, `automation`, `mcp`, `model`, `channel` (`paired`, `default`;
unverifiable while the gateway does not run: the gateway serves the channel); every other type is unverifiable.

- **The main agent** is Hermes' default profile. `agent.render { agent: "main", name }` puts its name in the sentence of
  `SOUL.md` that says who it is, and nothing else; an install gives it `~/.hermes/workspace` as its folder, unless the owner
  chose one.
- **`runtime.update`** runs the pinned installer again and restarts the gateway: `hermes update` would take the latest
  release, whatever it is that day. A newer version of the range stays.
- **Telegram**: the token (asked to Telegram before the agreement), then the code the bot gives to somebody it does not know
  (`args.code`, answered with who), then `primary`: `TELEGRAM_HOME_CHANNEL`, where automatic messages go.

```sh
npx vitest run tests/runtimes-hermes.test.ts tests/runtimes-hermes-main.test.ts tests/runtimes-hermes-link.test.ts
node tools/cli/bin/alta.mjs lint runtimes/hermes/runtime-hermes
```

## Conversations

`hermes acp` speaks ACP over standard input and output for one profile, as a viewer of the gateway; with no gateway running,
the first turn starts one that ends by itself. It is ready in 2 to 6 s. `session/new`, `load` (it replays the owner's texts, the
agent's and the tool calls), `list` (50 a page), `prompt`, `set_mode` (`default`, `accept_edits`, `dont_ask`: what is edited
without asking), `cancel` and `close` answer; a dangerous command asks with five choices (`allow_once`, `allow_session`,
`allow_always`, `deny`, `deny_always`). An id is `local-<hash>` and says nothing of its profile, so a session here is
`hermes:<agent>:<id>`. The list holds the conversations opened through ACP: not Telegram's. A conversation is named by the first
line it was sent, then by a few words of the model. An unknown id: `not_found`.

## The owner label and `observe`

**Where the label lives.** Hermes has no field to keep it: a profile has a description, a job a name, a skill its
SKILL.md, and none of them is Alta's to fill with a chart's id. So the adapter keeps it in each profile, beside
`alta-files.json` and `alta-jobs.json`: **`<profile>/alta-owner.json`** (`~/.hermes/alta-owner.json` for `main`,
Hermes' default profile), mode 600, written whole then renamed:

```json
{ "agent": { "chart": "clock", "revision": 2 },
  "jobs":   { "<Hermes job id>": { "chart": "clock", "revision": 2 } },
  "skills": { "<skill folder>":  { "chart": "clock", "revision": 2 } } }
```

It goes where the profile goes: `agent.remove` archives both. Who writes it:

| Verb | Labels |
|---|---|
| `agent.render` (a whole RenderInput) | the agent, the job of each of its automations, its skills, from the input's `owner` |
| `agent.render` with skills only (`skill.install`) | those skills, when the input has an `owner`; with none, nothing is labelled |
| `automation.set` with `owner` | that job (the one-shot copy `:once` gets none) |

An input with no `owner` labels nothing and keeps the labels there. A label that changes alone (an upgrade that
changes nothing else) is a write of its own: the plan card is not `already`, it names `alta-owner.json`, and `apply`
runs no Hermes command. A skill is labelled by its folder name (a hub skill `owner/repo/name` by `name`, where Hermes
puts it).

**What `observe {}` reads.** Files only: no program, no network, no model. `main` when `~/.hermes/config.yaml` is
there, and each folder of `~/.hermes/profiles/` with a `config.yaml` (agents, all `present: true`); each profile's
`cron/jobs.json` (automations); each profile's `skills/<name>/SKILL.md` and `skills/<category>/<name>/SKILL.md`
(skills); and the labels. A profile, job or skill made by hand has no label: it is listed, outside any chart.

| Answer | From | `"unknown"` or left out |
|---|---|---|
| automation `key` | `<key>` of a job named `alta:<chart>:<key>`, else Hermes' job id (a job's name is free text) | |
| `state` | the job's `enabled` | `"unknown"` when it is not true or false |
| `lastRun { at, ok }` | `last_run_at`, `last_status` (`ok` true, `error` false) | `ok` is `"unknown"` for any other status; no `lastRun` when there is no date |
| `next` | `next_run_at`, for a job that is on | left out when there is no date |
| a whole list | | automations `"unknown"` when a `jobs.json` is there and cannot be read |
| skill `version` | the `version:` line of SKILL.md's front matter, nothing else of it | left out when there is none |

**Dates.** Hermes writes `last_run_at` and `next_run_at` with their offset: `hermes_time.now().isoformat()` (the
profile's configured zone, else the machine's) in `cron/jobs.py` (`mark_job_run`, `compute_next_run`), Hermes Agent
v0.23.6. A date without its zone comes from an older Hermes, and Hermes reads it as the machine's local time
(`cron/jobs.py` `_ensure_aware`: "Legacy naive values are read as *system-local* wall time"). Hermes runs on the same
machine as the adapter, so `observe` reads it the same way and answers it in UTC. One nuance: `_ensure_aware` attaches
the offset the machine has now, the adapter the offset of the machine's zone on that date; they differ only for a date
on the other side of a summer-time change.

Never a model, a key, an account, a job's prompt or a file's text. The one-shot copies `alta:<chart>:<key>:once`
that `automation.set once` makes are runs, not automations: not listed. Hermes not installed: three empty lists.

## What Hermes asked of the interface, and where it stands

1. **Toolsets, not tools.** Fixed: Alta tools and `translateTools` (spec §6); Hermes' map groups tools, level
   `assisted`, what cannot be given alone is narrowed and said on the card, never widened.
2. **No exec allowlist.** Stays `none`; a chart with an allowlist is refused (RenderInput `exec.mode: allowlist` is
   refused by `agent.render` too).
3. **Tool names collided.** Fixed by the Alta tools: `shell.session` (floor) is what gives Hermes' `terminal`.
4. **`agent.render` read Alta's releases.** Fixed: it takes the RenderInput only (and its `error` form); the adapter
   imports no chart or release code.
5. **Two folders.** Fixed: `locate` answers `home` and `work`; the server reads agent files where it says.
6. **`automation.set` named no agent; jobs had no key.** Fixed: the verb names its agent; jobs are named
   `alta:<chart>:<key>` and mapped in `<profile>/alta-jobs.json`. The job's text is still argv (Hermes has no prompt
   file; it is the chart's text, never a secret).
7. **No JSON from Hermes' status commands.** Worked around: the adapter reads `jobs.json`, `gateway_state.json`,
   `install-stamp.json` and the profile's config.yaml (a small reader of the three keys it writes) instead of words.
8. **Proofs cost something.** Fixed: `detect` and the alive proof read two files, no program, no network. There is
   still no cheap "the agent answers" proof: that is a turn.
9. **Install hosts pooled.** Fixed earlier (one row per runtime).
10. **Registries disagreed on order.** Fixed earlier (sorted), then generated from the manifests.
11. **Adding an adapter edited core.** Fixed by the generated registry (`npm run runtimes:gen`).
12. **The engine's reader refused fields.** Fixed earlier.
13. **OpenClaw assumed; secrets in argv.** The default runtime is no longer written in the server. Telegram's token comes
    only from `ctx.secrets.token` (a Buffer, zeroed after use) into the profile's .env (mode 600), never
    `config set TELEGRAM_BOT_TOKEN` (argv). A Claude key likewise (`ctx.secrets.key`). Still postponed on this side:
    the local `inbox` channel.
14. **Profiles wrote a command per agent.** Always `--no-alias`.
15. **Install is minutes.** Fixed: `runtime.install` answers `{ ok: true, job }` and the installer goes on in the
    background through the server's jobs (`ctx.host.jobs`); only the gateway missing is done in the turn.
16. **No local skill folders.** Fixed (assisted): the adapter copies a skill's folder into the profile; a hub id goes
    through Hermes' own installer and scanner (never `--force`).
17. **`message_agent` needs the desktop app.** Fixed: Alta's plugin has a tool of its own, `agent_send`.

Also learned in the VM: Hermes refuses a model whose window is under 64K tokens (`bind mind local`:
see "The window of a local model"); `cron run` does not run a paused job, so `automation.set once` on
an automation that is off makes a one-shot copy (`alta:<chart>:<key>:once`, an ISO time a minute ahead, `--repeat 1`)
and leaves the job off.

## The window of a local model

Hermes speaks to Ollama by its OpenAI address (`/v1`), and Ollama ignores the window a request asks for there: with
`model.ollama_num_ctx: 65536`, `ollama ps` said 8,192 on the Mac and 4,096 on Linux, and a longer conversation is cut
without a word. The window counts when the model carries it. So `bind mind local` adds to Ollama a variant,
`<model>-alta-<window>` (`/api/create`: the same weights, no download), names it to Hermes and writes
`model.context_length`. The window is `args.context`, else 65,536 or the most the model was trained for. Ollama never
serves more than that, so a model under Hermes' floor of 64,000 tokens (`qwen3:8b`: 40,960) is refused in words. Another
server serves the window it was started with: `args.context` says it. Bound to another mind, these keys go.

Seen with Hermes 1.0.8 and Ollama 0.40.25 on Linux, two models of a few kilobytes made for the test: a turn of Hermes
loaded the variant with 65,536; the model of 40,960 was refused.

## The name of a model, the word of a channel

Hermes' default model is `anthropic/claude-opus-4.6`, the name an aggregator uses. With the provider `anthropic` or
`openai-codex`, Hermes corrects such a name at each turn and prints `⚠️  Normalized model …` at the head of the answer. So
`bind mind claude` and `codex` also write `model.default`, the model Alta names for that mind without its maker
(`claude-opus-5-6`); a model the owner chose for that provider stays. An agent's own model is written the same way, and an
agent made before its mind was bound gets the model its chart gives (kept in `alta-files.json`), not the default one.

`gateway_state.json` says of each channel whether Hermes reached it (`platforms.telegram`, `<profile>:telegram` for an
agent's profile): `connected`, `retrying` (its Telegram parts are installed at the first use, about 20 s), `fatal`. The
check `channel` reads that, never the token's presence alone. A refused token gives `fatal`, `telegram_auth_error`, within
seconds, and the whole gateway says `degraded`: it still serves its agents and its other channels, so it counts as running
(`degraded` with an `exit_reason` is Hermes' watchdog stopping it). The `error_message` holds the refused token in clear: it
is never read. A line written by a gateway that ended stays there with its own `writer_pid`: it is left out.

## Proven on Hermes Agent v1.0.8 (Linux)

The installer run by `runtime.install`, then a gateway in the foreground (this machine has no systemd) and a stand-in model
server. `alta runtime test hermes --live`: **conformant, 0 failed, 68 checked**, `drill` included. Through the dispatcher:

| Step | Result |
|---|---|
| `repair runtime.link`, then the check `runtime { state: "linked" }` | the plugin loaded by the running gateway in 7 s, no restart; pass |
| `agent.render` of `caller` and `runner`, then `send` to `caller` | `caller` wrote to `runner` with `agent_send` and got its answer |
| `limits.set` with a cap of 2, three messages | the third refused, `agent.capped` written; the agent was told why |
| `caller` writes to an agent of another chart | refused, its team named |
| `runner` writes back to `caller`, which waits for it | refused: it is told to answer instead |
| a 429 of the model, a job that ended well, a job that met the 429 | `turn.failed` (`limit`), `automation.ended` `done`, `failed` |
| an agent writes a skill, then changes it | `skill.changed` each time; `skill.learned` gives its folder |

Not proven there: a sign-in that ended.

2026-12-24, the same way: the main agent named, then seen in what Hermes sent the model; a conversation opened, a dangerous
command refused in it, its mode changed, closed, listed, loaded again with its history; an MCP server given its secret, seen
with it by the server, taken away; a pairing code of Hermes' own store approved. Not proven there: a person's message on
Telegram, `runtime.update` from an older version.

## Proven on Hermes Agent v1.0.8 (macOS 26.6.2, a Tart VM)

`runtime.install` from nothing (Apple's tools already there): 150 s, the gateway under launchd, the plugin linked. The
plugin taken away, the check `linked` failed, `repair runtime.link` put it back in 5.1 s with no restart. `alta runtime
test hermes --live`: conformant, 0 failed, 68 checked. With `qwen3:8b`, `caller` wrote to `runner` with `agent_send` and
reported its answer in 123 s. Without Apple's tools, in a VM signed in on its screen: the window opened, closed it
ended the job in words, and with the tools put back while it waited the install went on alone to its end (170 s).
`bind mind local` refused `qwen3:8b`. On macOS 27 without Apple's
tools (2026-12-22), Install clicked and the licence accepted: the tools came in under 2 minutes, the job went on alone
2 s later and ended well (10 min 37 s in all, on a slower network), `installed`, `alive` and `linked` passing. The
window's process (`Install Command Line Developer Tools`) stayed until after the tools were there; the window opened
behind another app's. With a Claude account
(2026-12-23): Hermes found Claude Code's own sign-in by itself, a turn in 16 s, `caller` wrote to `runner` and reported
its answer in 17 s, a cap of 1 refused the second message. Telegram: the token from `ctx.secrets`, then
`✓ telegram connected`. Not proven there: a person's message on
Telegram and its answer, a turn on a variant of 65,536.

## Proven on v0.23.6, in the VM

`hermes-test`, a Tart clone of `alta-blank` (macOS 26.6), Hermes Agent v0.23.6 installed earlier, its gateway under
launchd. The repository was copied in with `git archive HEAD` plus the uncommitted files of the worktree (never a
mount of the Mac's home), run with the Node Hermes installed (`~/.hermes/tools/node-26.12.1-darwin-arm64`). The model:
the Mac's Ollama (`qwen3:8b`, no account, its configuration untouched) reached through a temporary forwarder on the
Mac bound only to the Tart bridge (`192.168.64.1:11435` → `127.0.0.1:11434`), stopped at the end; the VM stopped,
kept.

Driven through the dispatcher (`server/runtimes/index.mjs` `call("hermes", …)`), the conformance charts `hello` and
`clock` as RenderInputs:

| Step | Result |
|---|---|
| `detect`, `check runtime` installed and alive | present 0.23.6, in range, healthy; pass, pass (no program run) |
| `runtime.install` plan, apply, check | "Nothing to do"; `{ ok: true, changed: false }`; ok |
| `agent.render` hello, clock: plan, apply | cards with `fs.read, channel.send` left out; applied in about 6 s (profile create + 3 config sets + 1 cron create) |
| … check, plan again, apply again | ok; `already`, no writes; applied in 3 ms with no command run |
| `locate` | `~/.hermes/profiles/<id>` and its `workspace`, SOUL.md in the first, AGENTS.md in the second |
| `bind mind local` (`baseUrl http://192.168.64.1:11435/v1`, `model qwen3:8b`, `context 65536`): plan, apply, check | ok; `model.provider: custom`, `base_url`, `default`, `ollama_num_ctx` in the profile |
| `bind channel telegram` with no token | `{ ok: false, error: "the bot's token is missing" }` |
| `send hello "Reply with exactly the words: hello from hermes"` | `{ ok: true, reply: "hello from hermes" }`, 17.7 s: **a real model turn** |
| `automation.set once` clock-daily (paused) | a one-shot job ran 110 s later, `last_status: ok`, output "Sunday, 2026-12-06 07:43 UTC"; the job itself still paused: **a real automation run** |
| `automation.set on`, `off`, `off` again; `check automation` | ok, ok, `changed: false`; pass (on), pass (off) |
| `repair service.restart` | `hermes gateway restart --yes`, 7.6 s; alive passes (before the rule below) |
| `repair runtime.recover`, gateway running (2026-12-08) | plan `blocked`; apply `{ ok: false, error: "refused: Hermes' gateway is alive…" }` in 1 ms, nothing run, same pid |
| … after `hermes gateway stop` (state `stopped`, pid gone; alive fails) | plan not blocked; apply `hermes gateway restart` (no `--yes`), `{ ok: true }` in 6.8 s; alive passes, the gateway supervised by launchd again |

Then `ALTA_USER_HOME=$HOME node tools/cli/bin/alta.mjs runtime test hermes --live`: **conformant, 0 failed, 34 checked**
(hello and clock rendered, checked, located, clock's automation on and off, removed to the archive, checked gone;
drill skipped: that adapter had no `multi-agent`). The same command with the sandbox and the fakes on the Mac: 0 failed, 36 checked.

A first try of `once` with `cron create 1m` showed it is every minute: the copy was paused after one run, and the
adapter now uses an ISO time with `--repeat 1` (proven above).

Not proven: Telegram (no bot token in the VM; the token path is covered by the fake's tests only), the browser
binds (config written, no browsing turn), a Claude or Codex mind (no account), `runtime.install` from nothing (the
installer was seen earlier, not re-run as a job in the VM), MCP exclusions on a real server, a hub skill install, `observe` and the owner label (fakes only: the words of `last_status` other than `ok` are read
as Hermes' cron is understood, not seen in the VM; the dates are read as Hermes' code writes them, see **Dates** above).
