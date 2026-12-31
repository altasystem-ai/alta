---
title: "Executors, run engine, routes, checks"
type: "reference"
---

# Executors, run engine, routes, checks

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/runs-routes-checks.md"><code>docs/standards/runs-routes-checks.md</code></a> · <code>npm run docs:gen</code></p>

Tests: [`tests/runs.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/runs.test.ts), [`tests/e2e/base.write.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/base.write.spec.ts).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

## Executors (closed list)

[`core/runs/executors.ts`](/reference/advanced/core-api/runs-executors) (for the core: the pages and the validators) and [`server/runs/registry.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runs/registry.mjs) (for the server, with the file of each) hold
the same list, tested equal field by field. Each executor: `id`, `cap` (ask, install, setup, projects, phone-files, or none), `os[]`,
`hosted` (allowed in hosted mode), `needs[]`, `writes`, and:

| Field | Values | Meaning |
|---|---|---|
| `args` | `{ name: ParamSpec }` | what a step may give in `run.args`: a closed list of values, or `{ kind, values?, max?, min?, pattern?, required? }` (the kinds of inputs, [`core/runs/inputs.ts`](/reference/advanced/core-api/runs-inputs)) |
| `card` | `plan` (default), `none` | `none`: one click, no plan card, **only for an executor that writes nothing** (`writes: false`, tested); the page says what it opened |
| `undo` | `auto`, `command`, `none` | undone by the engine (an Undo button), by a command the card shows, or not at all |
| `secret` | `{ via: ("tool" or "page" or "terminal")[], last4? }` | how a secret reaches the program, in the card's order of preference; `page` exactly when an argument has `kind: "secret"` |
| `capture` | `audio` | the card records sound (needs `audio`, never hosted) |
| `installs` | `{ pkg }`, `{ pkgArg }`, `{ workflow }` | what installs the missing program: a package of `pkg.install`, the package named by an argument, or a workflow of `workflow.install`. Two cards, two agreements: nothing chains by itself. On a step alone on its screen (`<alta-step-chain no-title>`, an install's sign-ins) one press agrees to both: the card says the program is installed first |
| `progress` | boolean | the executor reports where its run is: one of its `phases` while it runs |
| `lock` | `machine` (default), `runtime`, `programs`, `{ only }`, `project`, `all`, `none` | what its run holds while it goes ([Locks](#locks)): only what it changes. `project` needs a `project` argument and is never a repair; `none` is for an action that writes nothing (`executorTableProblems`) |
| `spends` | `model` | each run spends calls of the model the owner's subscription or key pays for (`project.run`); the card says so, and such an executor is never a repair (`executorTableProblems`) |
| `phases` | `CardPhase[]`, or `{ by: <argument>, lists: { <value>: CardPhase[] } }` | the milestones of its run, in order ([`core/runs/phases.ts`](/reference/advanced/core-api/runs-phases)): one list, or one per value of a closed argument (`setup.alta-apply`: one per `part`). The server puts them on the plan card (`card.phases`). A phase about the runtime composes its title with the bound runtime's name (its manifest's `title`), else says a neutral title: the table names no runtime. A phase that names one choice among others (a mind, a channel) says when it applies, `when: { arg, is: [values] }`: for another value of that argument the card leaves it out and the percent counts without its weight; the argument absent, the engine's default decides and the phase stays |

`executorTableProblems()` keeps the table coherent (tested): `card: "none"` only with `writes: false`; `capture` only
with `needs: audio` and never hosted; the way `page` exactly when an argument is a secret or the action asks a code
while it runs (`asks: "code"`, which needs `page`); a hosted executor that takes
a secret offers the page or the tool's own sign-in (a hosted machine has no Terminal); `installs` names a known
package, workflow or argument; patterns are anchored. Never a wait without saying what is happening: an executor
with `progress` declares its `phases` and only it ("an executor that reports progress declares its phases"; "phases
belong to an executor that reports progress"); each list has one phase or more, unique ids (`^[a-z][a-z0-9-]{0,31}$`),
a title in English and French and, when given, a positive `weight`; a phase about the runtime has a neutral title and
composes the other with the runtime's name, which it says in both languages; a phase's `when: { arg, is }` names a
closed argument of the executor and some of its values ("when names a closed argument of the executor", "when.is
lists values of" the argument); a `by` argument has a closed list and a
list for each of its values, no other.

The phases are a static list in the table rather than something each executor's `plan` returns: the rule is then
checked on the whole table, before any run, the server cannot forget them on one path of a plan, and the page knows
a run's milestones from the card alone. The executor only names, while it runs, which of them is going.

| Executor | Phases (in order) | What moves them |
|---|---|---|
| `setup.base` | `preflight`, `clt` (Apple's command line tools), `brew` (Homebrew, git, Python and Node), `engine` (Alta OS) | the installer's `==> [01]`, `[02]`, `[03]` lines and Homebrew's own |
| `setup.brew`, `setup.alta-os`, `setup.machine` | `preflight`, `packages`, `engine` | the same lines (Linux too: no Apple tools) |
| `runtime.bind` | `pause`, `connect`, `restart` (the first and last say the bound runtime's name) | the adapter's own steps: its service stopped, the provider's sign-in, its service started again |
| `setup.alta-apply` | per part: machine `settings`, `folders`, `runtime`, `commands`; mind `model`, `claude` (when `model` is `claude`), `provider`, `download` (when `model` is `local`), `agent`, `test`, `answer` and `speed` (when `model` is `local`: its first answer and the measure of its speed, minutes on a slow machine, which their titles say), `telegram` (when `channel` is `telegram`), `onepassword`; tools `packages`, `apps`, `app`; memory `gbrain`, `postgres`, `addon`, `gateway`; agents `owner`, `workspace`, `topics` (when `channel` is `telegram`), `agents`; map `map`; modules `modules`, `boards`, `automations`; upkeep `model`, `autopilot` | the engine's `== step <id>` line when a sub-step starts and its report lines (`PART_PHASES` of [`server/exec/alta.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/alta.mjs): the sub-steps of each phase); the plain lines of `download`, `answer` and `speed` move the run to those (`phaseOfLine`) |
| `workflow.install` | the modules part's | as `setup.alta-apply` |
| `setup.fresh-start` | `prepare`, `services`, `database`, `folders`, `finish` | the engine's stages F1 to F5, and `n/m` while it moves |
| `pkg.install` | `download`, `install` | Homebrew's `==> Fetching`, then `==> Pouring`; a maker's installer downloaded, then run |
| `module.download` | `download` | the script's `downloading <what>: N%` lines |
| `model.pull` | `download`, `verify` | `ollama pull`'s percentages, then "verifying sha256 digest" |
| `runtime.install`, `runtime.update` | `program`, `service` | the adapter: OpenClaw's R6, then R9; Hermes' installer, then its gateway |
| `channel.connect` | `plugin`, `close`, `code`, `scan` (all four when `channel` is `whatsapp`; no phase for another channel) | the adapter: the channel's plugin put in, the account closed to everyone but its owner, the QR code asked, then scanned |
| `backup.run` | `dump`, `snapshot` | `alta-backup dump`, then `backup` |
| `voice.make` | `archive`, `make` | the current voice set aside, then `local-voice` |

Every executor of the table has its file in [`server/exec/`](https://github.com/altasystem-ai/alta/tree/main/server/exec), except `setup.other-signin`: a plan of it answers
404 "not in this version". The runtime's executors go to the adapter of the bound runtime
([alta-runtime-0.1](alta-runtime-0.1) §4; for OpenClaw, see [OpenClaw executors](#openclaw-executors)). `signin.cli`
and its alias `llm.signin` (`mind`: claude, codex) are in [Secrets](#secrets), `project.kit`, `project.run`,
`phone.link` and `phone.push` in [Agent Charts executors](#agent-charts-executors), `browser.signin` with the OpenClaw
executors. The others:

| Executor | Cap | OS | Hosted | Writes | Card | Undo | Arguments |
|---|---|---|---|---|---|---|---|
| `agent.message` | ask | macOS, Linux | yes | yes | plan | none | `agent`, `text`. `/api/ask` runs it with no card: its page shows what is sent and the click is the agreement |
| `workflow.install` | install | macOS, Linux | yes | yes | plan | command | `id`: a module chart of `modules/` |
| `module.download` | install | macOS, Linux | yes | yes | plan | none | `id`: a module chart of `modules/` whose `scripts` name a `download` (RFC 0072) |
| `workflow.remove` | install | macOS, Linux | yes | yes | plan | command (adding the chart again) | `id`: a module chart of `modules/` |
| `automation.enable`, `automation.disable` | install | macOS, Linux | yes | yes | plan | auto | `key` (text); the plan adds `chart`, `space` and `project` for the automations of a project instance, `chart` and `space` for those of the main agent: `automation.enable` then makes the automation and `automation.disable` removes it (RFC 0047). `automation.enable` is a repair (`repair: "auto"`): the guard's sync repair of a missing automation that spends nothing (alta-chart §13) |
| `skill.install` | install | macOS, Linux | yes | yes | plan | none (OpenClaw has no uninstall command) | `ref` (`@owner/slug`), `chart` (optional: the chart whose part installs it, added by the server; the runtime labels the skill with it), `space` (optional, added the same way). A repair (`repair: "auto"`): the guard's sync repair of a missing skill (alta-chart §13) |
| `skill.give` | install | macOS, Linux | yes | yes | plan | none (giving an earlier revision puts it back; the folder replaced goes to the archive) | `skill`: the name of a skill made on this machine ([alta-skill-0.1](alta-skill-0.1)); `agent`: an agent id, or `main`; `revision` (optional: the skill's current one). The bound runtime's verb `agent.render` with `skills: [{ id, dir }]` only; the store then notes who has which revision |
| `setup.base` | setup | macOS | no | yes | plan | none | none. Runs `engine/install-alta-os.sh` from the app's copy of Alta OS (`~/alta_system/alta-os`): Homebrew, git, Python 3.13, Node. The Mac password goes to `sudo` through macOS's own dialog (`SUDO_ASKPASS`, secret way `tool`): the page never sees it. Asked once: the script runs on a pseudo-terminal of its own (`/usr/bin/script`, no window), so every `sudo` of the install shares one timestamp, kept alive by the script. While the dialog is open, `GET /api/runs/waiting` says so (never what is typed); the Mac app steps aside so the dialog is in front, and the page shows a banner. Long (`progress`, 5 minutes to an hour): the run answers once the preflight is past and returns `{ ok: true, job, running }`; the install goes on as a job ([`server/lib/jobs.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/jobs.mjs), `job` a random id) and every view of the run says `running` while it goes, then `running: false` once it ended well, or reads as `failed` with the installer's FAIL line once it ended badly. The page follows it, checks the step's proof (`bin`) the moment it ends, or shows the failure card. No window opens (no `opened`): the page never offers "Open it again" for it |
| `setup.fresh-start` | setup | macOS | no | yes | plan | command | none. A clean start on a Mac that already has an install: `alta-fresh-start apply --backup <name>` (engine/STEPS.md §7) stops its services, dumps then renames its database aside, moves its folders and LaunchAgent files to `~/Alta Backups/<name>/`, the folder its plan named; nothing deleted. Undo: `alta-fresh-start restore <backup>` |
| `setup.brew`, `setup.machine` (macOS), `setup.alta-os` (and Linux) | setup | see left | no | yes | plan | none | `password` (secret, optional): the Mac password typed in the card, else sudo asks it in a Terminal window |
| `runtime.bind` | setup | macOS, Linux | yes | yes | plan | command | `kind`: mind, channel; `provider`: claude, codex, gemini, antigravity, local (a mind), telegram, whatsapp, slack, discord (a channel); `primary` (boolean, optional): the runtime's default mind, or the channel its automatic messages go to. The bound runtime's verb `bind`; its own login in a Terminal window (`needs: [terminal, gui]`) |
| `setup.other-signin` | setup | macOS, Linux | yes | yes | plan | command | `provider` (text), `key` (secret, optional). Not in this version (no file) |
| `agent.render-main` | setup | macOS, Linux | yes | yes | plan | auto | `name` (text, 40: letters, digits, spaces and `. ' _ -`, never starting with `-`). The bound runtime's `agent.render { agent: "main", name }`: the runtime's own main agent takes the name; the part `main` a system chart's `main` generates ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9, "The main agent"), proven by `identity` |
| `setup.alta-plan`, `setup.alta-apply`, `setup.alta-check` | setup | macOS, Linux | yes | apply only | plan | command (apply) | `part` (the 8 parts: machine, mind, tools, memory, agents, map, modules, upkeep), `steps`, `model` (local, claude, codex), `slow` (keep: this machine's own model, though slow here), `channel` (telegram, none), `embeddings`, `rerank`, `database` (own, existing), `apps` and `remote` (booleans, the tools part), `with` (modules, or `supabase` for memory); the answers `slug`, `group`, `company` (boolean), `display_name`, `language`, `timezone`, `telegram` (`-100…` or `skip`), `default_model`; `embeddings` is `ollama`, `openai` or `voyage` (the memory part; a cloud key is the provider's sign-in, never an argument); `rerank` is `none` or `voyage` (the memory part); apply only: `telegram_token` (secret, way `page`) |
| `pkg.install` | install | macOS, Linux | yes | yes | plan | command | `pkg`: claude, codex, antigravity, ollama, whisper-cpp, gogcli, rmapi, ffmpeg, restic, wacli, plaud. Homebrew for all but `claude`, `codex` and `antigravity`, which come from their makers' own installers (`claude.ai/install.sh`, `chatgpt.com/codex/install.sh`, `antigravity.google/cli/install.sh`, each downloaded to a private file by `curl`, then run by `/bin/bash`; no quarantine, no admin password, the program in `~/.local/bin`), and `rmapi`, which comes from its maker's GitHub release (`ddvk/rmapi`, the macOS zip for the Mac's processor, its SHA-256 pinned in the table and checked before `/usr/bin/ditto` unpacks it; `~/.local/bin/rmapi`), and `plaud`, of kind `npm`: a package of the npm registry at a version pinned in the table (`npm install -g --ignore-scripts --no-audit --no-fund @plaud-ai/cli@0.3.21`, by the `npm` of the server's search path; no script of the package or of what it depends on runs; the card is blocked on a machine without npm; undo `npm uninstall -g @plaud-ai/cli`; host `registry.npmjs.org`) |
| `runtime.config-set` | setup | macOS, Linux | yes | yes | plan | auto | `path` (closed list, never a credential), `value` (text) |
| `mac.open-pane` | – | macOS | no | no | none | – | `pane`: microphone, speech, accessibility, screen, notifications, full-disk, filevault, users, energy, login-items |
| `mac.updates` | setup | macOS | no | yes | plan | command (the other value puts it back) | `versions`: `held` (a new version of macOS waits for a person), `auto` (macOS installs it by itself). The security fixes and the system files stay automatic. `osascript` runs five constant `defaults write /Library/Preferences/com.apple.SoftwareUpdate` `with administrator privileges`: the password is typed in macOS's own window (secret way `tool`), the run ends well only when the values read again are the ones asked |
| `devices.access` | setup | macOS | no | yes | plan | command (the other value) | `state`: `on` (paired devices reach this server at an HTTPS address of the owner's Tailscale network), `off`. Runs `tailscale serve --bg --https=443 http://127.0.0.1:<port>` or `tailscale serve --https=443 off`, never `reset`; refused when port 443 serves something else or is open to the internet (alta-devices-0.1 §1) |
| `app.open` | – | macOS | no | no | none | – | `app`: runtime (the bound runtime's app), chat (the runtime's own page to talk to the agent, in the browser), alta |
| `channel.connect` | setup | macOS, Linux | yes | yes | plan | command | `channel`: telegram, whatsapp, slack, discord; `token` (secret; not WhatsApp); `app_token` (secret, Slack only); `owner` (Slack only: the id of the person who talks with the agents, chosen in the page among the persons of the workspace; nobody else is answered); `space`, `talk`: a channel group of a space (alta-spaces-0.1 §3), given to the adapter as `bind { args: { group } }` |
| `alert.connect` | setup | macOS, Linux | yes | yes | plan | auto | `provider`: any provider id (text; `need:alert` in a chart). The executor's own table holds the alert forms (the providers of `ALERT_PROVIDERS`); for any other, the card says so in `unsupported` and the engine refuses the run (409 `unsupported`, reason `provider`): the step is `Unsupported`, not a failure. For Telegram it writes the owner's alert channel `~/.config/alta/alert.json` (mode 600) from the provider a need is bound to ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13, "Telling"): `{ "channel": "telegram-bot", "telegram-bot": { "chat_id": <the group kept for the channel, else system.toml telegram_group, else the paired owner>, "token_source": "keychain:ai.altasystem.telegram-bot/default" } }`. Never a token: the probe asks only whether the keychain item exists (attributes; on Linux `secret-tool lookup` with its output thrown away). Nobody to write to, or no item: blocked, the card says which. Nothing sent. Undo: the file before, or none |
| `transcription.connect` | setup | macOS, Linux | no | yes | plan | auto | `provider`: local. The bound runtime transcribes voice notes with whisper-cli, and the words of a video with the engine's `alta-hear`, and the model of the module `local-transcription` (verb `bind { kind: "transcription" }`); missing program or model: blocked, the card offers the module first (`installs`) |
| `channel.pair-approve` | setup | macOS, Linux | yes | yes | plan | none (OpenClaw has no command to take an approval back) | `channel`, `code` (text, 16, never starting with `-`); `space`, `talk` as `channel.connect` |
| `channel.group` | setup | macOS, Linux | yes | yes | plan | auto | `channel`: telegram; `group`, `agent` (runtime names, 64); `chat` (a group's chat id, optional: the adapter's map keeps it once given); `topic` (a forum topic's id, or `new`: the bot makes the topic once, named `name`; optional). A space's group (alta-spaces-0.1 §3 `talk`) routed to one agent on the bot already connected; the card lists what is left to do in Telegram (`todo`) until the group is seen (the owner creates it and adds the bot: a bot cannot) |
| `channel.topics` | setup | macOS, Linux | yes | yes | plan | auto | `channel`: telegram, whatsapp; `agents` (WhatsApp: runtime names separated by commas; all when absent). Telegram: the owner's own group with one topic per agent, General for the main agent: the card's `todo` is the group, the bot in it, Topics on, the right to manage topics; the run makes the topics missing and routes each to its agent. An agent created later gets its topic by itself. WhatsApp: a community with a general group for the main agent and one group per agent chosen, made on the linked number with nobody else in them, open to the owner alone; nothing to do first. Played again, it makes nothing twice |
| `channel.rooms` | setup | macOS, Linux | yes | yes | plan | auto | `channel`: discord, slack; `server` (Discord: a server's id, optional: needed when the bot is on several); `lang`: en, fr. One channel per agent on the owner's own server or in the owner's Slack workspace, by the bot already connected, private to the person known on the channel (the server adds who, never the step). The card is `blocked` with `waits` until the bot is on a server, with `choices` when it is on several, with `pairs` when nobody is paired |
| `channel.read` | setup | macOS, Linux | yes | yes | plan | none | `channel`: whatsapp; `state`: on, off; `except`: the discussions left aside, by the ids of the card's items, or `none`. Gives the main agent access to the owner's own messages, kept on this machine as they arrive; `off` deletes what was kept. It only reads. On before the phone is linked, the recent past the phone sends comes too |
| `connector.connect` | setup | macOS | no | yes | plan | command | `id`: google; `email` (email, optional); `services` (optional): search-console, search-console-analytics, send |
| `automation.run` | ask | macOS, Linux | yes | yes | plan | none | `key` (text) |
| `prefs.set` | setup | macOS, Linux | yes | yes | plan | auto | `tool`: briefing, profile; `key`, `value` (text) |
| `backup.init`, `backup.run`, `backup.restore-test` | setup | macOS | no | yes | plan | none | `connector`: local-disk, r2 (init also: `target` path; for r2 `endpoint`, `bucket` text and `key_id`, `key` secrets) |
| `backup.schedule` | setup | macOS | no | yes | plan | command (the other value) | `state`: `on` (a backup every night at 1 am, a restore tested each Friday), `off` |
| `tablet.pair` | setup | macOS | no | yes | plan | command | `device`: remarkable, ipad; `code` (secret) |
| `flow.secret` | setup | macOS, Linux | yes | yes | plan | command | `name` (the secret a flow's service names), `label` (what it opens, shown to the owner), `space` (the space whose flows use it, set by the plan outside `default`), `key` (secret, typed in the page only) |
| `voice.hear` | ask | macOS | no | no | plan, records | – | none |
| `voice.make` | install | macOS | no | yes | plan, records | auto | `mode`: preset, design, clone; `preset`, `description` |
| `owner-voice.learn` | ask | macOS | no | yes | plan, records | command | none |
| `owner-voice.forget` | ask | macOS | no | yes | plan | none | none |
| `voice.say` | – | macOS | no | no | none | – | `line`: hello |
| `memory.import` | setup | macOS | no | yes | plan | none | `source`: obsidian; `path` |
| `runtime.read` | – | macOS, Linux | yes | no | none | – | `what`: update, memory |
| `agent.create` | install | macOS, Linux | yes | yes | plan | archive | `chart` (an installed chart's id), `space`, `agent` (an agent of that chart, never `main`), `main` (boolean: the agent is the space's main one, RFC 0032). The install plan fills `chart`, `space` and `main` |
| `agent.archive` | install | macOS, Linux | yes | yes | plan | none | `chart`, `space`, `agent`, `main`, as `agent.create` |
| `flow.add`, `flow.remove` | install | macOS, Linux | yes | yes | plan | auto (add), none (remove) | `chart`, `space` (filled by the install plan), `flow` ([alta-flow-0.1](alta-flow-0.1) §7) |
| `mcp.add`, `mcp.remove` | install | macOS, Linux | yes | yes | plan | auto (add), none (remove) | `chart`, `space` (filled by the install plan), `server`; add only: `secret1` to `secret4` (secrets, way `page`, in the order of the server's `secrets`; [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §10a) |
| `alta.connect`, `alta.disconnect` | install | macOS, Linux | yes | yes | plan | auto (connect), none (disconnect) | `chart`, `space` (filled by the install plan): the instance's own Alta server ([alta-spaces-0.1](alta-spaces-0.1) §8) |
| `runtime.install`, `runtime.update` | install | macOS, Linux | yes | yes | plan (job) | command | `runtime`: hermes, openclaw |
| `account.add` | setup | macOS, Linux | no | yes | plan | none | `provider`: claude, codex, gemini. One more account of a mind, signed in in a Terminal window (`needs: [terminal, gui]`; [alta-runtime-0.1](alta-runtime-0.1) §3.4) |
| `account.order`, `account.remove` | setup | macOS, Linux | yes | yes | plan | none | `provider`: claude, codex, gemini; `order` (the order the accounts are used in), or `account` (the one signed out) |
| `service.restart` | setup | macOS, Linux | yes | yes | plan | none | `id`: a service of the services registry. A repair (`repair: "auto"`) |
| `database.create` | setup | macOS, Linux | no | yes | plan | none | `name`: a database name (`^[a-z][a-z0-9_]{0,30}$`, none of `postgres`, `template0`, `template1`, `alta_template`, `gbrain`, `inngest`); `database`: own, existing (`need:database`); `feature`: vector |
| `knowledge.meaning` | install | macOS, Linux | no | yes | plan | none | `space`: a space id; `state`: on, off; `provider`: ollama, openai, voyage (with on only) |
| `model.pull` | install | macOS, Linux | yes | yes | plan (job) | none | `model`: an Ollama model name. A repair |
| `signin.refresh` | setup | macOS, Linux | yes | yes | plan | none | `tool`: a sign-in tool whose row has `refresh`. A repair |
| `channel.reconnect` | setup | macOS, Linux | yes | yes | plan | none | `channel`. A repair (RFC 0076), through the runtime's adapter |
| `runtime.recover` | setup | macOS, Linux | yes | yes | plan | none | none. A repair |
| `instructions.restore` | setup | macOS, Linux | yes | yes | plan | none | none. A repair (RFC 0046) |
| `runtime.link` | setup | macOS, Linux | yes | yes | plan | none | none. A repair (RFC 0048), through the runtime's adapter |
| `runtime.rollback` | setup | macOS, Linux | yes | yes | plan | none | none. A repair (RFC 0050), through the runtime's adapter |
| `runtime.settings` | setup | macOS, Linux | yes | yes | plan | none | none. A repair (RFC 0074), through the runtime's adapter |
| `disk.clean` | setup | macOS, Linux | yes | yes | plan | none | none. A repair (RFC 0074) |
| `automations.follow` | setup | macOS, Linux | yes | yes | plan | none | none. A repair (RFC 0078) |

### Agent Charts executors

What [Agent Charts](alta-chart-extensions-0.2) add (§19). `undo: "archive"` is undone by the engine like `auto` (an Undo button),
and what it made goes to `~/.local/share/archive/<date>/`, never deleted. `job: true`: the run answers early with
`{ ok: true, job, running }` and its work goes on ([`server/lib/jobs.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/jobs.mjs)), as `setup.base` does. `repair: "auto"`: the
executor may run under the owner's standing grant (alta.grants/0.1, capability `repair`); never with a secret, `sudo`,
`pay`, `forge` or an archive undo (`executorTableProblems`).

| Executor | Runs | Card | Proof |
|---|---|---|---|
| `agent.create { chart, agent }` | reads the chart from its release (`~/.local/state/alta/charts/<chart>/release.json`, field `folder`); moves an existing `~/.openclaw/workspace-<agent>/` to the archive; writes the agent's `files`, <code v-pre>{{name}}</code> marks replaced by the release's `render` values (and `home`); `openclaw agents add <agent> --workspace <dir> [--model <id>] --non-interactive --json`; `openclaw agents set-identity --agent <agent> --name <name> --json`; `openclaw config set agents.entries.<agent>.tools {"allow":[…],"deny":[…],"agentToAgent":{"send":[…]},"message"?:{…}} --strict-json` (the units of the server `alta` written with the instance's own server; the agents of its own instance it may send to, none without a multi tool; for an agent of a space allowed `channel.send`, no message into another conversation; nothing more in its `deny` than its chart's own: an agent of a space keeps OpenClaw's session tools, [alta-runtime-0.1](alta-runtime-0.1) §2.2a); `openclaw config set agents.entries.<agent>.subagents {"allowAgents":[…]} --strict-json`. The agent id is OpenClaw's grammar (64 characters, never `openclaw` nor `crestodian`); a different `agentId` answered by `agents add` fails the run; an MCP unit whose server part is over 30 characters or whose name is over 64 is refused. Undo: the workspace copied (links kept as links) into the archive, then `openclaw agents delete <agent> --force --json` (as `agent.archive`) | the agent's name, its file count, whether a workspace is already there; blocked when the chart is not installed | `agent { id }` |
| `agent.archive { chart, agent }` (the server adds `archive`: the folder of today's archive of the removed instance) | the undo of `agent.create`, as a step of its own (a chart's removal): 1. `~/.openclaw/workspace-<agent>/` copied into `<archive>/workspace-<agent>.<time>/` (every file, or the run fails and nothing is deleted); 2. `openclaw agents delete <agent> --force --json`, which deletes the agent, its workspace, its state and its conversations (`~/.openclaw/agents/<agent>/`; to the Trash when there is one); 3. `~/.openclaw/agents/<agent>/` removed only when it is an empty folder of `~/.openclaw/agents/`, otherwise it stays | the agent listed, the workspace and its file count, the agent's folder of state | the run ends well only when the copy is in the archive and OpenClaw no longer lists the agent; in a removal, `chart { id, undone }` |
| `database.create { name, database, feature? }` | `alta-database check <database> --name <name> [--feature F]`, then `alta-database create <name> [--feature F]`: the address and the way in are the command's (no password passes here) | `already` when the database is there; blocked when the owner's database is another one, does not answer or does not let Alta in | `database { provider: need:database, name }` |
| `knowledge.meaning { space, state, provider? }` | on: `alta-knowledge-meaning on <space> <provider>` (the space's database `knowledge_<8 hex of sha256(space)>` with `vector`, made through `alta-database create`), then every document of the space queued and indexed behind (`alta-knowledge-meaning index <space>`, the paragraphs on its standard input); off: `alta-knowledge-meaning off <space>` (`alta-database drop`). A cloud provider's key is read by the command, never here ([alta-knowledge-0.1](alta-knowledge-0.1) §4) | `already` when the space is already in that state with that provider; blocked when the space is not the machine's, the command is not installed, the owner's database does not let Alta in, Ollama lacks its embeddings model or a cloud provider has no key (`alta-memory-key status`); a cloud provider's card says the texts go online | the machine's document: `knowledge.search` of the space (`meaning` or `words`) |
| `service.restart { id }` | the label from the registry (`~/.local/state/alta/services/<id>.json`, never from the arguments): `launchctl kickstart -k gui/<uid>/<label>` (a label launchd no longer holds: `launchctl bootstrap gui/<uid> ~/Library/LaunchAgents/<label>.plist` first, unless `launchctl print-disabled` says its owner paused it; a frozen program, which launchd takes longer than a minute to end: done once `launchctl print` names another process) or `systemctl --user restart <unit>` | blocked when the service is not registered | `service { id }` |
| `model.pull { model }` | `ollama list`, then `ollama pull <model>`; its percentages are the progress. A download that stays under 2 MB/s for 30 s is stopped and started again, which gives it a new connection and keeps what is downloaded: four times at most, each after twice the wait | `already` when the model is listed | the step's check |
| `signin.refresh { tool }` | the tool's own `refresh` argv ([`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin); only `practice` has one today) | | `signin { tool }` |
| `runtime.recover` | `python3.13 <engine>/scripts/run/pulse.py gateway-recover`: the engine's own checks; exit 3 is a refusal that changed nothing | blocked when the engine or Python 3.13 is missing | the step's check |
| `instructions.restore` | `python3.13 -I <engine>/scripts/run/alta-instructions repair --json` (the same plan as the install's step M1, `engine/lib/alta_instructions.py`): the main workspace `AGENTS.md` made from the runtime's own starter template when absent; each block of `engine/templates/main-workspace/*.md` appended when missing, written again in place when it differs; the owner's name from `system.toml` (`display_name`, else the owner's slug); before a file that exists is written, its text is copied to `~/.local/share/archive/<day>/instructions/` (mode 600). An older hand-written section or broken markers: nothing written there, the run ends `ok: false` with each module left for a person | blocked when the engine or Python 3.13 is missing | `instructions {}` |
| `runtime.link` | the bound runtime's adapter ([alta-runtime-0.1](alta-runtime-0.1) §3.7). OpenClaw: `openclaw plugins install <engine>/runtimes/openclaw/plugin --force --accept-capabilities`, then a wait of 20 seconds at most for the Gateway to load it; already there in this version and loaded: nothing runs | the runtime's program is missing | `runtime { id, state: "linked" }` |
| `runtime.rollback` | the bound runtime's adapter ([alta-runtime-0.1](alta-runtime-0.1) §3.9). OpenClaw: `openclaw update --tag <version> --dry-run --yes --json`, `openclaw gateway stop --force`, the copy's config and databases when that version cannot read the current ones, `openclaw update --tag <version> --yes --no-restart --json`, `openclaw gateway start` | blocked when there is no version to go back to | the step's check |
| `runtime.settings` | the bound runtime's adapter ([alta-runtime-0.1](alta-runtime-0.1) §3.9). OpenClaw: `openclaw config validate --json` on its file, then on each copy kept (`OPENCLAW_CONFIG_PATH`), the first one it accepts put in place, `openclaw gateway restart` | blocked while the settings are read, or when no copy it accepts is kept | the step's check |
| `channel.reconnect { channel }` | the bound runtime's adapter ([alta-runtime-0.1](alta-runtime-0.1) §3.9). OpenClaw: `openclaw channels status --channel <id> --probe --json`, then `openclaw gateway call channels.start --params <json> --json` for each account that gave up | blocked while it runs, while its service cannot be reached, or when a person stopped it or has to sign in | `channel { id }` |
| `disk.clean` | `operator-act disk-clean --json` (each path under `guardian-act veto-delete`) | blocked when the agents' part is not installed | `disk { minFreeGb }` |
| `automations.follow` | `alta-bootstrap automations repair --json` | blocked when the engine is not on the machine | `automations { state: "current" }` |
| `project.kit { kit, minds?, chart?, space, project }` | a kit of the closed list ([`core/projects/kits.ts`](/reference/advanced/core-api/projects-kits), [alta-spaces-0.1](alta-spaces-0.1) §9) into a project's folder, capability `install`, net `install` (the kit's source host only), `undo: none`: `git clone --quiet --no-checkout <source> <tmp>`, `git -C <tmp> checkout --quiet --detach <commit>`, `git -C <tmp> rev-parse HEAD` (must be the commit), once per commit into `~/.local/share/alta/kits/<kit>/<commit>/`; the kit's `install` argv in the project's folder; `git -C <folder> config core.hooksPath <the kit's hooks>`; the tools of `minds` (providers, comma separated, filled by the plan) written into the kit's tool list only while it is still the kit's template byte for byte; the kit's `generate`, then its `check`. In the test sandbox only, `ALTA_KIT_SOURCE_<KIT>` names a local folder to fetch instead | "Installs the development team in Site: 4 agents, their skills, a check before each commit. Nothing already changed in the folder is replaced." (English and French); the folder by its title, never its path; `already` when the kit's marker and its `generated` file are there; a failure says the program's own first `ERROR` line and the files it lists, relative to the folder (`error`, and `message` in English and French) | `project-kit { kit }` |
| `project.run { space, project, request, tool? }` | the team a kit installed in a project's folder, started once on the owner's request (RFC 0029 §6, [alta-spaces-0.1](alta-spaces-0.1) §9): capability `projects` (`--allow-projects`, off by default), `spends: "model"`, net `run` (the tool's own hosts), `undo: none`, never a repair. It needs a project instance whose kit is in place in the folder (its marker, its `generated` file and its own `check`: what `project-kit` reads). The tool: `tool`, else the first tool of the project's own tool list whose headless run is verified (`run.<tool>.verified`, [`core/projects/kits.ts`](/reference/advanced/core-api/projects-kits)); only `claude-code` is, the others answer `unsupported`. It runs the kit's constant argv for the tool with the project's folder as working directory, the request on standard input (never on the argv, never in a file), at most 60 minutes, cancelled with the run: `claude -p --output-format json --permission-mode acceptEdits --append-system-prompt <note>` (files of the folder may change; a command runs only when the team's own `.claude/settings.json` allows it; `bypassPermissions` and `--dangerously-skip-permissions` are refused by `kitTableProblems`; a prohibition of those settings that cannot be passed to the tool, or settings that do not read, stop the run before it starts). `request`: 1 to 4000 characters of plain text, lines allowed, no control character; a free text argument (`prose`): only a value shaped like a credential is refused (`secret-in-args`), not a word about one. Its result: `{ ok, project, title, tool, text, question, git: { branch, changed, commit, committed }, turns?, denied?, session?, message }`: the tool's final text (8 KB at most, the folder's path taken out, the home written `~`, a line shaped like a credential dropped), whether it ends on a question for the owner (a normal end: a team that waits for its launch interview does), the git state after. Kept in `~/.local/state/alta/spaces/<space>/projects/<project>/runs/<run>.json` (mode 600, never the request); the run journal's two lines say `space` and `project` (the executor's `where`). `lock: "project"`: its run holds only its project ([Locks](#locks)); while the team works, the teams of other projects and the machine's own actions go on, and a second request to the same team, or the kit of that project, is refused (409) until it ends | "Ask the development team of Site: Add a contact page" (English and French); it runs Claude Code in the folder of the project as the owner, may change its code and run its commands, spends the model of the owner's subscription; `notice`: "Risk: high."; `blocked` when the team is not installed or not generated (and the run refuses); `unsupported` for a tool whose run is not verified (409) | none: the result is the team's answer |
| `phone.link { phone, serial }` | which device adb sees is which phone of the runtime (RFC 0036 §7): capability `phone-files` (`--allow-phone-files`, off by default, never hosted), `undo: auto` (the link before). `adb devices` must list the serial as `device` (paired over USB or wireless debugging, and allowed on the phone); the link is kept in `~/.local/state/alta/phones/links.json` (`alta.phone-links/0.1`, `{ format, phones: { <node>: { serial, at } } }`, mode 600). A serial may be an address of the local network: it is never in the machine's document, which says `files: true` for a linked phone (alta-system-1 §3e) | "Let Alta put videos on the phone `<phone>`" (English and French); `blocked` when adb is not installed, does not see the serial or sees it `unauthorized` or `offline`; `already` when the phone is linked to that serial | the machine's document: the phone's `files` |
| `phone.push { phone, file }` | one video or picture of the owner's home (`file`: `~/…`, not in a hidden folder, 4 GB at most) put in the gallery of a linked phone: `adb -s <serial> push <file> /sdcard/Movies/Alta/<name>`, then `adb -s <serial> shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Movies/Alta/<name>`, constant argv; `<name>` is the file's name with only safe characters, after a mark of the push. Capability `phone-files`, `undo: auto` (`adb -s <serial> shell rm -f /sdcard/Movies/Alta/<name>`). Nothing is posted. A flow's step does the same with its `phone.files` (alta-flow-0.1 §4.1), under the owner's agreement of its run, on a phone linked this way only | "Put `<file>` on the phone `<phone>`", the file and its size; `blocked` when the phone is not linked, adb does not reach it, or the file is not a video or a picture of the home | none: the file is on the phone |

An executor file exports `default { id | ids, byId?, validate(args) → problems[], probe?(args, env) → { installed?,
… }, plan(args, probe, env) → card, run(args, ctx) → result, undo?(args, ctx) → result }`, where `ctx` is
`{ signal, log(msg, data?), progress(phase, within?), keep(state), state, env, card }`. `validate` is required (the
engine refuses an executor without it). `progress` is for an executor that declares it: `phase` an id of its card's
`phases` (another is ignored), `within` how much of that phase is done (0 to 100, default 0); `card` is the plan card
the owner agreed to, as the server made it (read only: a name the plan chose, such as the fresh start's backup
folder, reaches the run through it); `keep` holds what the undo needs (an
old value) in memory only, and `undo` gets it back as `ctx.state`; an executor with `undo: "auto"` gives `undo`. A
probe that says `installed: false` makes the card say what is missing. Argv is constant, never a shell. A file with
several `ids` may give each its own object in `byId`. An executor that records (`capture: "audio"`) may give
`needsCapture(args) → boolean`: its run gets `ctx.capture` (`{ file, bytes, seconds }`, see Recordings below), and a
plan that needs one does not start without it (409 `nothing recorded`). A result may carry `once: { … }`: what the
page sees a single time (what was heard), merged into the first view of the finished run, then forgotten.

## Recordings and voices

The executors `voice.hear`, `voice.make` and `voice.say` (`server/exec/voice-*.mjs`, tests [`tests/exec-voice.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/exec-voice.test.ts)
and [`tests/e2e/voice.write.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/voice.write.spec.ts)) use the microphone of the page and the voice of the owner's own machine.
Local only: none of them is hosted (`needs: audio`), and the capture route refuses a hosted machine or a machine without
sound (409) before it reads the body.

1. The plan card of an executor that records says so: `card.capture = { kind: "audio", required, maxSeconds: 30,
   maxBytes? }`, and for cloning `card.read`, the sentence to read. The page shows a recorder in the card
   (the app's own): record, a level meter, a clock, stop at 30 s by itself. The page turns the recording into a 16 kHz mono WAV.
2. `POST /api/capture/<planId>` with `{ type: "audio/wav", audio: <base64> }` (JSON, the same token, Host, Origin and
   type checks as every POST). Refused: more than 2 MB (413), more than 30 s, shorter than 0.3 s, anything but a PCM
   WAV (400), a plan that records nothing, is used or expired (409, 404). The WAV header is read; the file is written
   `0600` in the server's own `0700` temporary folder ([`server/lib/audio.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/audio.mjs)).
3. The engine joins it to the plan (`attach`); a second recording replaces the first, whose file is deleted. The run
   gets it as `ctx.capture`; the file is deleted when the run ends (ok, failed or cancelled), when the plan expires
   (5 minutes), and when the server stops.
4. Nothing of it is logged, saved or sent elsewhere. `voice.hear` transcribes **on this machine** only: whisper.cpp
   with the model of Alta's installer (`whisper-cli -m ~/.local/share/alta/models/whisper/ggml-*.bin -f <file> -l
   <en|fr> -nt -np`), else `openclaw infer audio transcribe --file <file> --json` **only when** `openclaw infer audio
   providers --json` shows no provider outside `local/…` configured or selected (OpenClaw prefers a configured online
   provider to a local program, and its `--model` cannot name a local one). Otherwise its card is blocked and says
   why. What it heard is returned once (`once: { heard, greeting }`, 120 characters at most), with `pass` (something
   was heard). The page marks `seen { key: "heard:<step>" }` when `pass` is true, and the step's own `seen` key when
   it is not a scene (the key an app gives the step).
5. `voice.make` runs `local-voice preset <name>`, `design <words>` or `clone <recording>` with `--lang` (the
   `local-voice` workflow); the voice before is copied to `~/.local/share/archive/<date>/voice/` first, and the undo
   archives the new voice and puts that copy back. Nothing is deleted. Proof: `file ~/.local/share/alta/voice/voice.json`.
6. `voice.say` says a line of its closed list (`hello`) with that voice (`local-voice say <words> <file.wav>`), one
   click. The page fetches the file once (`GET /api/capture/said/<id>` → `{ type, audio }`, then deleted; 5 minutes at
   most) and plays it with Web Audio, then marks `seen { key: "played:<step>" }` and the step's own `seen` key.

7. `owner-voice.learn` adds one take to the voiceprint of the owner (`owner-voice learn <recording>`, the module
   `owner-voice`), computed on this machine. The card gives a text to read (`card.read`, `{ en, fr }`), another one at each take. The
   result has `pass` (the take was kept) and `once: { seconds, why? }`: `why` is `short` (too little speech), `noise`
   (nothing clear was heard) or `voices` (several voices, or not the voice of the takes before). The recording is
   deleted like every other; only the voiceprint stays, `~/.local/share/alta/owner-voice/print.json` (`0600`), from
   which no sound can be made again. `owner-voice.forget` erases it: the one file Alta deletes rather than archives.
   What is known so far is `ownerVoice` of the machine's document ([alta-system-1](alta-system-1) §3f).

A plan card with `capture` holds the recorder; its agreement stays off until a recording is sent (when
`capture.required`), and the microphone is released when the card closes or the run starts.
A step whose proof is `seen` and that has a `run` is proven by its run only: it has no "Watch" or "Skip" button.

An executor may declare `args` in the table: each argument a step may give in `run.args`, with its closed list of
values or the kind of its value (`paramProblems(id, args)` in [`core/runs/inputs.ts`](/reference/advanced/core-api/runs-inputs); `runArgsProblems` is its 0.2
name). `checkGame` refuses another argument, another value, or a missing one (rule `step.run-args`), and checks the
references to the step's inputs (rules `step.input-ref`, `step.input-kind`, `step.input-secret`). An executor without
`args` validates at run time only, and never takes a secret. The server does not trust the page: the executor's
`validate(args)` checks the plain values again with the same rules.

## Secrets

A secret (password, token, key, pairing code) reaches an executor one of three ways, which the executor declares
(`secret.via`) and the card offers in this order:

| Way | When | Where the value goes |
|---|---|---|
| `tool` | the tool has its own sign-in (OAuth, its own login, a device code) | from the owner's browser to the provider; the page sees nothing |
| `page` | the tool wants a pasted value, or there is no Terminal (a hosted machine) | from the page to the owner's own server, then to the program |
| `terminal` | local only, when the owner prefers | from the keyboard to the program, in a Terminal window; the page sees nothing |

The path of a secret typed in the page (`page`), on a local machine and on a hosted machine alike:

1. The field is `type="password"`, `autocomplete="off"`, `spellcheck="false"`, without `name` or initial value. It
   exists only while the card is open, and is cleared on submit and when the card closes.
2. The value travels in the **body** of `POST /api/runs/run`, field `secrets: { <input id>: <value> }`, with the
   agreement. Never in `/api/runs/plan` (a plan lives 5 minutes), never in a URL, never in `args` (`resolveArgs` keeps
   it out and only names the argument it feeds).
3. The server is the owner's own. The route's checks stay mandatory: `X-Alta-Token` locally, `X-Alta-Auth` in a
   hosted machine, exact `Host`, exact `Origin`, `Content-Type: application/json`. On a hosted machine HTTPS ends on the
   owner's own machine (their VM): no gateway of Alta sees the value in clear, and a request that did not arrive
   over HTTPS is refused.
4. The engine keeps the value in memory only, in a single-use holder (`ctx.secret(id)` gives a `Buffer` once, then
   zeroes it). A secret is not part of the plan's fingerprint.
5. The executor gives it to the program on its **standard input**, or through the program's own secret store. Never
   in argv (seen by `ps`), never in the program's environment. A program that only reads a file gets a `0600` file
   in a `0700` temporary folder, deleted in a `finally`, and the card says so.
6. It is written nowhere else: not the runs journal, not a run's log or result, not an app's file, not an
   error message. The program's output is filtered before it enters the journal (the value becomes `•••`).
7. The page never sees the value again: the result says `{ set: true }`, and `last4` only when the executor asks for
   it (`secret.last4`) and the secret has at least 12 characters.
8. Nothing goes to a hosting control plane: no host route ([`server/routes/host.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/host.mjs)) receives or relays this body.

A code the program asks for while it runs (`asks: "code"`, the `link-code` flow of `signin.cli`) follows the same
path, through `POST /api/runs/input {id, code}` instead of the agreement: a password field, `autocomplete="off"`,
cleared before the request leaves; the same route checks; one line of at most 4096 bytes; held in the run's secret
holder (scrubbed and zeroed like the others), written to the program's stdin, never in the answer.

A secret can be checked before the agreement, for an executor that has `checkSecret(args, name, value)` (today
`channel.connect`): `POST /api/runs/secrets/check { executor, args, secrets }`, under the same route checks, the same
capability and the same rules on `secrets` as an agreement. The server asks the service itself, read only: no plan is
made or spent, no run starts, no program is started, nothing is stored or logged, and the value is zeroed once the
answer is known. The answer is `{ answers: { <name>: { answer, why?, looks?, app?, team?, bot? } } }`: `answer` is
`accepted`, `refused`, `unreachable` or `unchecked` (the executor has no check for this one); `why` is `shape` (not
this kind of token: the service is not asked) or `scope` (a right is missing); `looks` names what it is instead (the
other field, `app-credential`, `other-token`); `app`, `team` and `bot` say where an accepted one belongs. The page
keeps the field filled: the agreement takes it later.

The server refuses (400 `secret-in-args`) any `args` that names a secret argument, and any argument value that looks
like a credential (`looksSecret` in [`core/runs/inputs.ts`](/reference/advanced/core-api/runs-inputs)).

What the agreement's `secrets` may hold ([`server/lib/secrets.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/secrets.mjs)), else 400 `bad secrets` with problems that name the
field and never its value, the plan not spent:

- only for an executor whose `secret.via` has `page`, and only for its arguments of `kind: "secret"`;
- named by the argument's name when the plan was made from `{executor, args}`, or by the step's input id when it
  was made from an app's step (the input that feeds the argument, as `resolveArgs` says);
- at most 8 values, each a non-empty text of at most 4096 bytes, in a body of at most 16 KB;
- on a hosted machine, only when the machine's public origin is HTTPS.

The run reads each one once: `ctx.secret(<argument>)` gives a `Buffer` (a copy; `null` the second time or when none
was given), which the executor writes to the program's standard input and zeroes. The engine scrubs the run's log
lines, result and error (the value, with or without the spaces around it, becomes `•••`), and zeroes
every `Buffer` when the run ends, whatever the end.

### Sign-in from the owner's browser: `signin.cli`

A sign-in to a tool's own command line, played from the browser the owner is looking at, which may not be the
browser of the server's machine (a VM, a server). The tools and their flows are a closed table in code,
`SIGNIN_TOOLS` of [`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin) (the reference page draws it): each tool has a program, a status command
for the proof, and for each flow it offers a constant argv, the hosts its link may point at (and the path), the
environment variables that would open a browser, the line it prints when it waits for a code, the lines that say a
pasted code is wrong, and a time limit. A pack names a tool and a flow; it never adds a program, an argument or a
host.

| Flow | The program | The page shows | Back from the page |
|---|---|---|---|
| `link-code` | prints a link, then waits for a code on stdin (Claude Code: "Paste code here if prompted >") | the link as a button (new tab, `rel="noopener noreferrer"`) and a password field | the code, through `POST /api/runs/input` |
| `page-code` | waits for a code on stdin; the page that gives it is the table's own `page` (rmapi: `https://my.remarkable.com/device/desktop/connect`, then `rmapi ls /` asks the code) | that page as a button from the start, with the words to sign in there and paste the code, and a password field | the code, through `POST /api/runs/input` |
| `device-code` | prints a link and a short code, then polls by itself (`codex login --device-auth`, `gh auth login --web`) | the link and the code (with Copy) | nothing |
| `email-link` | sends an e-mail and waits; may print a page to open | the words, and the page as a button when there is one | nothing |
| `secret` | reads a token on stdin (`codex login --with-api-key`, `gh auth login --with-token`, `alta-memory-key set openai`) | a secret input of the step, in the plan card | the token, with the agreement (see Secrets) |
| `tool-browser` | the tool's own login, in a Terminal window of the owner's Mac (`wacli auth`; `plaud login`, which opens a page of Plaud where the owner allows the program) | the Terminal path below | nothing |

`run.args`: `tool` (required), `flow` (default: the tool's first), `hosts` (comma-separated, required for a flow
that shows a link, each one a host of the tool's own list for that flow; refused on a flow without a link), `token`
(`{ "input": "<secret input id>" }`, only and always for `secret`). The step's proof is a `signin` check of the same
tool (`signin.proof`). Rule ids: `signin.tool`, `signin.flow`, `signin.hosts`, `signin.token`, `signin.proof`
(`signinStep` of [`core/steps/step.ts`](/reference/advanced/core-api/steps-step), `signinArgsProblems` of [`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin)).

The run, for a flow in the page ([`server/exec/signin-cli.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/signin-cli.mjs)):

1. The program runs with its constant argv and an environment where each variable of `noBrowser` (`BROWSER`,
   `GH_BROWSER`) is `/usr/bin/true`: the server's machine opens no browser.
2. Its stdout and stderr are read line by line, with terminal escapes removed (OSC 8 hyperlinks, colours). The first
   link is kept only if it is `https`, without user or port, its host is in the step's `hosts` and in the tool's list,
   its path is the tool's, it is at most 4096 characters of URL characters (`isAllowedLink`). A link to any other host
   ends the run (`signinHost`) and is not shown. A device code must match the tool's pattern.
3. The run's live view (`ctx.live`, `live` in `GET /api/runs/:id` while it runs, never journaled) gives
   `{ phase: starting|link|code|device|email|checking|qr, url?, host?, code? (device code only), problem?, qr? }`. The
   page re-checks the link against the card's `signin.hosts` before it draws it. `qr` (phase `qr`, a channel's link such
   as `channel.connect` WhatsApp): a QR code to scan with a phone, a `data:image/png;base64,` URL of less than 200 KB,
   drawn as an image (any other value is not drawn) and replaced each time the run gives a new one.
4. For `link-code` and `page-code`, `POST /api/runs/input { id, code }` hands the code to the run: the same token and exact
   Host/Origin checks as every route, a body of at most 8 KB, one line without control characters of at most 4096
   bytes, HTTPS on a hosted machine; 404 unknown run, 409 "this action asks nothing" or "not waiting for a code". The
   code goes into the run's secret holder (scrubbed from every log line and zeroed at the end), then to the program's
   stdin followed by a newline. The answer is the run's view with `accepted`; it never holds the code.
5. A line of `problems` (a code cut short, a web address, a verification code) sets `problem`; the program still
   waits, the page says it in one sentence and the field stays. A refused code (`signinCode`), a link that expired
   (`signinExpired`), the time limit, or the program ending (`signinEnded`) end the run with one sentence; **Try
   again** starts a new run, with a new link.
6. Exit 0 ends the run with `{ signedIn: true }`; the step is done only when its `signin` check passes.

`secret`: the token is read once from `ctx.secret("token")`, written to the program's stdin with a newline, and
zeroed; a refusal is `signinToken`. `tool-browser`, and the Terminal way below: the program's `tool-browser` argv in
a Terminal window. The plan card has `signin { tool, flow, label, product, hosts }` and `ways`: `["page",
"terminal"]` on a Mac with a screen and Terminal when the tool has a `tool-browser` flow, `["page"]` elsewhere
(hosted, server, Linux without a screen), `["terminal"]` for `tool-browser` (blocked where there is no Terminal).
The agreement may carry `way: "terminal"` (`POST /api/runs/run {planId, agree, way}`), checked against the card's
`ways` (400 `bad way`). `llm.signin { mind }` is kept as an alias: the same run, with `mind` as the tool and the
tool's default flow.

The program's output reaches the journal only scrubbed; a run journals "code handed to the program" (or "the code
was not handed over"), never the code. The fakes ([`tests/fakes/bin/claude`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/claude), `codex`, `gh`, `alta-memory-key`, `alta-signin-practice`)
play every flow; nothing in the tests signs in to a real account.

### Sign-in executors in a Terminal window

| Executor | `run.args` | Opens a Terminal window that runs | Proof (check) |
|---|---|---|---|
| `signin.cli`, way `terminal` or flow `tool-browser` | `tool` | the tool's own login (`claude auth login`, `codex login`, `gh auth login --web`) | `signin { tool }` |
| `runtime.bind` | `kind: "mind"`, `provider: "claude"` | only when the run below fails, or on Linux: the bound runtime's own command; OpenClaw: `openclaw models auth login --provider anthropic --method cli --set-default` | `model { mind: "claude" }` |
| `runtime.bind` | `kind: "mind"`, `provider: "codex"` | OpenClaw: `openclaw models auth login --provider openai --set-default` | `model { mind: "codex" }` |
| `runtime.bind` | `kind: "mind"`, `provider: "local"` | OpenClaw: `ollama pull <model>` when Ollama answers and lacks it, then `openclaw models set ollama/<model>` | `model { mind: "local" }` |
| `runtime.bind` | `kind: "mind"`, `provider: "gemini"` | OpenClaw: a restart of the Gateway so it reads the key `alta-mind-key set gemini` wrote | `model { mind: "gemini" }` |
| `runtime.bind` | `kind: "mind"`, `provider: "antigravity"` | OpenClaw: `openclaw plugins install @openclaw/acpx` (kept when already there), with `primary` `openclaw models set acp-antigravity/gemini-4-neon`, then a restart of the Gateway; the Antigravity CLI keeps its own sign-in | `model { mind: "antigravity" }` |

`runtime.bind` is the runtime's verb `bind { kind, provider }` ([alta-runtime-0.1](alta-runtime-0.1) §3), routed to
the bound runtime's adapter ([`server/exec/runtime-bind.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/runtime-bind.mjs)): the adapter draws the card and runs its own command. A
chart generates it for each mind need, after the sign-ins of its provider when it has some (alta-chart §4a, "What a
binding adds"); a step may name it. Its `provider` is the closed list of the minds a runtime is pointed at
(`bindsRuntime` in [`core/charts/needs.ts`](/reference/advanced/core-api/charts-needs): every mind): signing in is not enough, the runtime must then think with that
account; a model on this machine is bound the same way, so changing the mind always binds the new one. Its proof is
`model { mind: "need:<id>" }`, resolved to the provider the need is bound to: after a change of provider the step is to
do again. `primary` (a boolean, default `false`, RFC 0028 §4): with `true` the provider becomes the runtime's default
model (`--set-default` in the OpenClaw commands above, `openclaw models set` for `local`), and the proof carries
`primary: true` too; without it the runtime can think with the provider, its default model unchanged. Only the bind
part of a chart of kind `system` passes it.

For `provider: "local"` (OpenClaw) nothing is asked and no terminal is needed: the model is the one the engine's part
`mind` picks (`ALTA_LOCAL_MODEL`, else `qwen3:14b` from 32 GB of memory, `qwen3:8b` from 16 GB, `qwen3:4b` below).
When Ollama answers and does not have it, `ollama pull <model>` runs first (its lines go to the run's log); when Ollama
does not answer yet (a first install: the part `mind` starts it and downloads the model right after this step), the
model is only named. Then `openclaw models set ollama/<model>`; the Gateway keeps running.

For `provider: "claude"` nothing is asked (OpenClaw reuses the local Claude Code sign-in, no secret), but OpenClaw
runs `models auth login` only in a terminal. So on a Mac the server runs the commands itself, each under a
pseudo-terminal ([`server/exec/proc.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/proc.mjs) `runInPty`: `/usr/bin/script -q /dev/null <openclaw> <args…>`, a constant
argv, standard input /dev/null, so a question ends the program instead of waiting): `gateway stop --force` (45 s at
most), `models auth login --provider anthropic --method cli --set-default` (120 s at most), then `gateway start`, or
`gateway restart` when the stop failed or the start fails. Every output line goes to the run's log, cleaned
(`cleanLine`), with progress milestones; the run returns `{ ok: true, opened: false, way: "pty", command }`. When the
login fails or times out, the Gateway is started again and the Terminal window below opens instead. `provider:
"codex"` always uses the window (a device login in the browser).

`runtime.bind`: capability `setup` (`--allow-setup`), `os: [macos, linux]`, `needs: [terminal, gui]` (a hosted machine has
neither, so it answers 409 before any probe). The window is opened with `open -a Terminal <file>` (execFile,
constant argv) on a `.command` file written from a fixed template in a private temporary folder (0700): a banner,
then `exec` of the program's full path with constant arguments ([`server/exec/terminal.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/terminal.mjs)). On Linux nothing opens:
the run returns `{ ok: true, opened: false, command }` and the page shows the command to copy. On a Mac it returns
`{ ok: true, opened: true, command, window }`: `window` is a random id (never a path); the template writes the
program's pid in its private folder before `exec`, and every view of the run adds `windowOpen` (true while the
program runs, false once the owner closed the window or it ended). The page then stops saying "a Terminal window is
open" and offers "Open it again" and, for a step shown by a choice (`when.answer`), a link back to that choice; it
offers the same when nothing is seen after two minutes. The sign-in itself
happens in that window and in the owner's browser: no token, code or answer passes through the page, and the
journal holds only "terminal opened". The plan card gives `title` and `body` in English and French, `command`,
`writes`, and `blocked` (English and French) when the program is not installed. In the test sandbox the program and
`open` are the fakes of [`tests/fakes/bin`](https://github.com/altasystem-ai/alta/tree/main/tests/fakes/bin).

### OpenClaw executors

Each runs `openclaw` (found by [`server/lib/bins.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/bins.mjs)) with `execFile` and a constant argv, read in `--help` of OpenClaw
2026.12.2. `plan` only reads (the probe column); `run` writes; the proof is the step's check. Tests:
[`tests/exec-openclaw.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/exec-openclaw.test.ts).

| Executor | Probe (read only) | Run | Undo | Proof |
|---|---|---|---|---|
| `runtime.config-set { path, value }` | `config get <path> --json`; `config set <path> <json> --strict-json --dry-run` | `config set <path> <json> --strict-json` | auto: `config set` of the value before, or `config unset <path>` | `config { path, equals }` |
| `agent.render-main { name }` | `agents list --json` (the name before), whether `~/.openclaw/workspace/IDENTITY.md` exists | `agents set-identity --agent main --name <name> --json` (OpenClaw's config), then the same name in `IDENTITY.md`'s `**Name:**` field only (the rest of the file kept; a copy goes to `~/.local/share/archive/<date>/openclaw/` first; no file yet, as on a fresh install: made with the name, before OpenClaw seeds its template at the agent's first turn; no field: nothing written there) | auto: the name before in the config, and the Name field as it was when it still holds the line written (a file made by the run goes to the archive when nothing changed in it) | `identity` |
| `runtime.bind { kind: mind, provider: claude }` | whether `openclaw` is installed | on a Mac, the server itself under a pseudo-terminal: `gateway stop --force`, `models auth login --provider anthropic --method cli --set-default`, `gateway start` (or `gateway restart`); when that fails, or on Linux, a Terminal window runs `gateway stop`, the login, `gateway start` | command | `model { mind: "claude" }` (`models status --json`, tried again twice 2 s apart when it fails just after the restart) |
| `runtime.bind { kind: mind, provider: codex }` | same | a Terminal window runs `gateway stop`, `models auth login --provider openai --set-default`, `gateway start` | command | `model { mind: "codex" }` |
| `runtime.bind { kind: mind, provider: local }` | same | `ollama pull <model>` (when Ollama answers and lacks it), then `openclaw models set ollama/<model>` | command | `model { mind: "local" }` |
| `channel.connect { channel: telegram }`, way `page` | `channels list --json`, `channels status --channel telegram --probe --json` (after the write too: a token the service refuses fails the run; a service not reached, `probe.status` null, fails it with the network named and the token kept) | `secrets store set TELEGRAM_BOT_TOKEN --kind secret --value-file -` (the token on standard input), then one `config set --batch-json` holding the reference `channels.telegram.botToken` (source `store`, id `TELEGRAM_BOT_TOKEN`) and `channels.telegram.enabled: true` (one write: two a second apart leave the Gateway stuck in its reload; a write that ends badly is read back with `config get`) | command: `channels remove --channel telegram --delete`, `secrets store rm TELEGRAM_BOT_TOKEN --yes` | `channel { id: "telegram" }` |
| `channel.connect { channel: telegram }`, way `terminal` | same | a Terminal window runs `channels add --channel telegram` (OpenClaw's guided setup) | same | same |
| `channel.connect { channel: whatsapp }`, way `page` | same | `plugins install @openclaw/whatsapp` when missing; then, before any QR code, one `config set --batch-json` that closes the account to everyone but its owner (`channels.whatsapp.dmPolicy: "allowlist"`, `allowFrom` empty, `groupPolicy: "disabled"`, `selfChatMode: true`; the same in each named account), read back: settings that do not hold stop the run; then Alta's plugin, which holds what an agent writes to anyone else ([alta-runtime-0.1](alta-runtime-0.1) §3.7), put in with `plugins install <plugin> --force --accept-capabilities` when it is not there: without it no QR code is asked; then the Gateway's QR login: `gateway call web.login.start` and `web.login.wait` (`--admin --json`); each QR code (a PNG data URL) goes to the page in the run's `live` state (phase `qr`), replaced when renewed, a new login when it expires; a Gateway that refuses the login because it is applying a config change is waited for, and restarted once (`gateway restart`) when it stays so | `channels remove --channel whatsapp --delete` | `channel { id: "whatsapp" }` |
| `channel.connect { channel: slack }`, way `page` | `channels list --json`, `channels list --all --json`; two tokens of two different Slack apps are refused before any write; Slack's `users.info` for the person of `owner`, refused when not in the workspace | `plugins install @openclaw/slack` when the plugin is missing; then for each token, on standard input, `secrets store set SLACK_BOT_TOKEN` / `SLACK_APP_TOKEN --kind secret --value-file -` then one `config set --batch-json` holding the references `channels.slack.botToken` / `appToken`, `channels.slack.mode: "socket"`, `dmPolicy` and `groupPolicy` `allowlist`, `allowFrom` with the person chosen alone (kept by Alta as the person known there; anyone else gets no answer and no code), `joinIntro: false` and `channels.slack.enabled: true` | command: `channels remove --channel slack --delete`, `secrets store rm SLACK_BOT_TOKEN --yes`, `secrets store rm SLACK_APP_TOKEN --yes` | `channel { id: "slack" }` |
| `channel.connect { channel: discord }`, way `page` | same | `plugins install @openclaw/discord` when missing; `secrets store set DISCORD_BOT_TOKEN --kind secret --value-file -` (on standard input), one `config set --batch-json` holding the reference `channels.discord.token`, `channels.discord.enabled: true`, `applicationId`, and `allowFrom` with `dmPolicy: "allowlist"` (the owner of the application alone, kept by Alta as the person paired; neither when a team owns it). Before that, Discord's API with the token: `GET` then `PATCH /applications/@me` (Message Content intent, the invitation's rights) | command: `channels remove --channel discord --delete`, `secrets store rm DISCORD_BOT_TOKEN --yes` | `channel { id: "discord" }` |
| `transcription.connect { provider: local }` (the server adds `program`, `model`, `hear`, `locale`) | `config get <path> --json` of `tools.media.models`, `tools.media.audio.enabled`, `talk.provider`, `talk.speechLocale`; whisper-cli and the model are there | <code v-pre>config set tools.media.models &lt;the list + one cli entry: whisper-cli -m &lt;model> … {{AttachmentPath}}> --strict-json</code> when no audio model is named; `tools.media.audio.enabled true` when unset; on macOS `talk.providers.system {}` and `talk.provider system` when unset, `talk.speechLocale <locale>` when unset. An audio model or a Talk voice already set is kept | auto: each value before set back, or `config unset <path>` | `transcription { local: true }` |
| `channel.pair-approve { channel, code }` | `pairing list <channel> --json` (a count only) | `pairing list <channel> --json` (the sender of that code, answered as `who`: the server keeps it, RFC 0041), then `pairing approve <channel> <code>` | none | `channel { id, state: "paired" }` |
| `runtime.bind { kind: "channel", provider, primary: true }` | `config get cron.delivery --json` (the destination before) | `config set cron.delivery {"channel":<id>,"to":<who>} --strict-json` (the card shows the person paired in place of the address) (`to` added by the server from who is paired; none: refused, pair first) | command (the destination before, or `config unset cron.delivery`) | `channel { id, state: "default" }` |
| `channel.group { channel: telegram, group, agent, chat?, topic? }` | `config get channels.telegram.groups.<chat> --json`, `config get bindings --json` (and the topic's `agentId`); the chat id from the step or from `~/.openclaw/alta-groups.json` | `config set channels.telegram.groups.<chat> {"requireMention":false} --strict-json` when absent; then `config set bindings <the array, a peer binding { agentId, match: { channel: "telegram", accountId: "default", peer: { kind: "group", id: <chat> } } } in place> --strict-json`, or `config set channels.telegram.groups.<chat>.topics.<topic>.agentId "<agent>" --strict-json`; the map written (0600). A group or topic another agent already has, not routed by Alta, is never taken | auto: the array, the topic's agent and the group's key as they were; the map as it was | the executor's own check (the route is in the config) |
| `channel.rooms { channel: discord, server?, lang? }` | Discord's API: the application, the bot's servers, the server's channels; `agents list --json`; the map `~/.openclaw/alta-discord.json` | Discord's API: a private category, then one text channel per agent without one, each kept in the map (0600) as it is made; one `config set --batch-json` holding `channels.discord.guilds` and `bindings` whole, this server's entry and routes in place; a first direct message (`dm: false` when Discord refuses it) | auto: this server's entry and routes as they were; the channels stay in Discord | the executor's own check (each agent has its channel and its route) |
| `channel.rooms { channel: slack, lang? }` | Slack's API: `auth.test`, `conversations.list` (the app's private channels); `agents list --json`; the map `~/.openclaw/alta-slack.json` | Slack's API: `conversations.create` (private, named `alta-<agent>`) then `conversations.invite` of the person chosen, for each agent without one, each kept in the map (0600) as it is made; one `config set --batch-json` holding `channels.slack.channels` and `bindings` whole, these channels in place, each open to that person alone. An agent added later gets its channel the same way | auto: these channels' entries and routes as they were; the channels stay in Slack | the executor's own check |
| `skill.install { ref }` | `skills list --agent main --json` | `skills install <ref>` (ClawHub `@owner/slug` only) | none | `skill { name }`; `skill { name, agent }` reads `skills list --agent <agent> --json` (that agent's skills, its own folder's included) |
| `automation.enable`, `automation.disable { key }` | `cron list --all --json` (the one job whose id or declaration key is `key`, else whose name contains it) | `cron enable <id>` / `cron disable <id>` | auto: the other one, when the run changed the state | `automation { key, enabled }` |
| `automation.run { key }` | same | `cron run <id> --wait --wait-timeout 10m` | none | the step's check |
| `runtime.read { what }` (card `none`) | | `update status --json`, or `memory search --agent main --json --max-results 3 <fixed query>` | | `seen` |
| `browser.signin { site, space? }` (macOS, `gui`; RFC 0038) | `browser --json status` (running, the program it names); whether the profile `openclaw` keeps a session for the site (`sessionOf`, below) | when the profile is fresh, `browser --browser-profile openclaw start --headless` then `stop` (OpenClaw writes its profile); when it runs, `browser --browser-profile openclaw stop`; then the browser program itself, a visible window on the profile's data: `--user-data-dir=<~/.openclaw/browser/openclaw/user-data> --no-first-run --no-default-browser-check --disable-sync --password-store=basic [--use-mock-keychain] --new-window https://<site>/`, never a debugging port. The owner signs in and quits the window (15 minutes at most); the session is then read again. The server writes the site in the space (`setSite`, [alta-spaces-0.1](alta-spaces-0.1) §3) | none | `browser { site }` |

A secret never goes in argv (`channels add --token` is never used) nor in the program's environment (`--use-env` is never
used), and `--token-file` is not used either: OpenClaw keeps the path of that file in its config, so a temporary file
would break the channel once deleted. The token reaches the executor once, as a `Buffer` from the run context
(`ctx.secret("token")`); the executor writes it to the program's standard input, drops that command's output, and
zeroes the `Buffer`. A key or code is never in a result, a log line or an error. An executor with `undo: "auto"` exports
`undo(args, { result, signal, log })`, given the result of the run it undoes, and `verify(args)` reads the state again.

### The Alta install executors

The install of Alta itself, part by part, with the engine's own commands (`engine/STEPS.md`). Files in
[`server/exec/`](https://github.com/altasystem-ai/alta/tree/main/server/exec): `setup-alta.mjs`, `setup-{brew,base,alta-os,machine}.mjs` (shared: `alta-base.mjs`),
`workflow-install.mjs`, `workflow-remove.mjs`, `connector-connect.mjs`, `prefs-set.mjs`, `backup.mjs`, `tablet-pair.mjs`,
`memory-import.mjs`; helpers `alta.mjs` (where `alta-step` is, the parts in words, needs), `args.mjs` (the server's
own argument check, from the table row), `proc.mjs` (one program, its standard error line by line, cleaned).

| Executor | Runs | Card | Proof |
|---|---|---|---|
| `setup.alta-apply { part, … }` | `alta-step <part> apply --json [--steps] [--with] [--model] [--channel] [--embeddings] [--rerank] [--slow keep] [--answers FILE] [--secrets-stdin]`; the report streams line by line (live progress); a secret the part needs (the Telegram bot token for the agents' topics) goes as one JSON line on alta-step's standard input, built from the run's Buffer and zeroed after. While another apply of the engine goes on (`busy`: it takes one at a time, and nothing was written), the run waits for its end and goes on by itself, 15 minutes at most | the part's `plan` (read only), in words: title and body (EN, FR), `steps[]` (`kind`, `where`, `text`), `counts`, `needs[]` (a secret need is a `secret` input), `missing[]`, `secret: { input, inputs, via: "stdin" }` when a field is needed, `blocked` while a required part is not applied | `part { id }`, and the step's own check |
| `setup.alta-plan`, `setup.alta-check` | `alta-step <part> plan` / `check` (read only) | the same / what is checked | the run's result |
| `setup.brew`, `setup.base`, `setup.alta-os`, `setup.machine` | way `page`: `engine/install-alta-os.sh` on the server itself with `SUDO_ASKPASS=engine/scripts/install/alta-askpass` and `NONINTERACTIVE=1`; every `sudo` is `sudo -A`, the helper reads the password from a named pipe the server serves during the run ([`server/exec/askpass.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/askpass.mjs): a FIFO in a 0700 folder, never argv, the environment or a file; the Buffer is zeroed after); the Command Line Tools by `softwareupdate -i <label>` (no window); the script's report streams with a progress. Way `terminal`: a Terminal window runs the same script and sudo asks there | what is already there, what the script installs, `ways`, `secret: { input: "password", via: "askpass" }` | `bin`, `part` |
| `setup.fresh-start` | `alta-fresh-start apply --backup <name> --json`, `<name>` the folder the plan named (from the agreed card's `backup`; the engine refuses, changing nothing, when it exists already) (`engine/scripts/install/`, run with `python3.13 -I`; on PATH first, which is how the tests' [`tests/fakes/bin/alta-fresh-start`](https://github.com/altasystem-ai/alta/blob/main/tests/fakes/bin/alta-fresh-start) runs the real script against the fakes): the app asked to quit, `openclaw gateway stop`, `launchctl bootout` of each install LaunchAgent, `pg_dump -Fc` then `ALTER DATABASE gbrain RENAME TO gbrain_before_fresh_<time>`, every folder and plist moved (a rename, never a copy then a delete) into `~/Alta Backups/<time>/` with `manifest.json` written item by item and a README; one at a time (lock), resumed after a crash. Progress: stages F1 to F5 of the report, and `n/m` while it moves | the engine's `plan` (read only): `items` (services, the database, each folder with its size), `writes` (each move, from where to where), `found` (`services`, `folders`, `databases`, `ownerPaths`: the paths of the old settings, never moved), `kept` (the standard list of what stays untouched: Homebrew, OpenClaw, Ollama, Claude Code, the Keychain, `~/alta_system`, `~/.local/bin`), `backup` (the exact folder, `~/Alta Backups/<UTC time>`, chosen by the plan; the body, `writes` and the undo command name it), `steps[]`; when nothing is found, no `already` (the step is not proven until the marker is written): the body says there is nothing to move and the run only writes the marker; `blocked` while Postgres does not answer. `undo: { how: "command", command: "engine/scripts/install/alta-fresh-start restore \"<backup>\"" }`; the result gives `backup` and `restore` | `fresh` |
| `workflow.install { id }` | `alta-step modules apply --with <id>` | the modules part's plan for that module, and what it brings | `module { id }` |
| `module.download { id }` | the module's own `download` script (`zsh modules/<id>/<script>`): its files, checked, and nothing else. It holds only that module, so it goes on beside an install | blocked when the module has no such script | the module's install step finds the files |
| `workflow.remove { id }` | nothing runs: the server moves to `~/.local/share/archive/<date>/<id>/` each `~/.local/bin` link into a copy of the module (`…/modules/<id>/…`) or into a filler the owner's `overlays/<id>/hooks.json` names (`…/overlays/<id>/hooks/…`; any other command of the owner stays), and each skill of the chart's `skills[]` in the main agent's workshop skills (`$ALTA_WORKSHOP_SKILLS`). The inverse of `workflow.install` in a chart's removal; what the module requires stays | what is left, by name (read only) | the run's result |
| `connector.connect { id: google, email?, services? }` | `alta-google connect --email <address> --json --timeout 300` (Google's page in the browser; the token in the Keychain, kept by gog). `services`: `search-console` adds `--search-console`, `send` adds `--send` (sending mail from the account, the scope `gmail.send`; the agents' mail tools still never send), `search-console-analytics` adds `--search-console --analytics` (read-only scopes on the same connection); the address may then be left out, the account already connected is used (none connected: the card is blocked). Without `services` the address is required | whether an account is already there (`alta-google status --json`), never which; whether Google's sign-in has an OAuth client (`alta-google client --json`: gog's, the owner's file, else the one Alta's address gives; nothing is written; none: the card is blocked) | `account` |
| `prefs.set { tool, key, value }` | `alta-prefs set <tool>.<key> <json> --why <fixed words>`; undo `alta-prefs unset` | blocked when the tool declares no such key under `[prefs]` (`alta-prefs get`) | the step's check |
| `backup.init { connector, target }` | `alta-backup password-init`, the local disk's override `~/.config/alta/backup/local-disk.yaml` (another disk chosen takes the place of the one before; one written by hand is kept), `alta-backup init <c>`, then `alta-backup schedule on` | r2: with `endpoint` and `bucket` and no `r2.yaml` yet, two secret fields (`key_id`, `key`) whose values go as JSON lines on the standard input of `alta-backup r2-init --endpoint E --bucket B` (Keychain through `security -i`, then `r2.yaml`, never overwritten); without them, blocked until the owner sets them | `backup` |
| `backup.run`, `backup.restore-test` | `alta-backup dump` then `backup <c>`; `restore-test <c>` | | `backup { maxAgeHours }`, `backup { restoreTested }` |
| `backup.schedule { state }` | `alta-backup schedule on` or `off`: the LaunchAgent `ai.altasystem.backup` rendered and loaded, or stopped and its file archived | `alta-backup schedule` (whether it is loaded); already so: `already` | none: `GET /api/backup` says `night` |
| `tablet.pair { device, code? }` | reMarkable: `rmapi ls /`, the one-time code on standard input (or typed in a Terminal window); iPad: the workflow `ipad` | already paired or not (rmapi's own file exists, never read) | `module` |
| `flow.secret { name, label, space?, key }` | the server writes the line `name` of the secrets file of the space's flows (`<flows home>/secrets.env`, or `<flows home>/spaces/<space>/secrets.env` for a space other than `default`, mode 600), the other lines as they are; no program is started | already in that file or not, never the value | `flow-secret` |
| `memory.import { source, path }` | `gbrain import <folder> --allow-noncanonical-root --json` | whether the folder is an Obsidian vault | the step's check |

**Answers and needs.** The engine never asks on a terminal: a question it cannot answer is a `need` with a key. The
answers it accepts (`slug, group, company, display_name, language, timezone, telegram, default_model`) are arguments
of `setup.alta-*`; the executor writes them in a `--answers` file (JSON, mode 0600, in a private 0700 folder,
removed in a `finally`), never a secret. Each need of the plan or the run is given in the page's terms
([`server/exec/alta.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/alta.mjs), `NEEDS`): `input` (a field, with its kind, pattern and labels, whose value comes back as the
argument `arg`), `then` (another executor: `llm.signin` for `claude_signin`, `runtime.bind { kind: "mind", provider }`
for `openclaw_onboard`, the provider of the run's `model`, `pkg.install` for `ollama`, `signin.cli { tool, flow: "secret" }`
for `openai_key` and `voyage_key`, the key of a cloud embeddings provider or of the ranking), `human` with words (GitLab, Docker, `claude_refused`: Claude signed in, its account refused), a
`secret` field (the Telegram bot token), or `retry`. `settle` lists what a person can choose, each with its `label`: a need
of the chart answered otherwise (`need`), or the same step run with more arguments (`args`: the plan is asked for the step
with `settle`, and takes only what a need offers). `local_slow` has both: the model of
this machine would take more than 3 minutes before a first answer (estimated by the engine from its speed on 4000 tokens; no number is given to the person, since a conversation only gets longer), so another `mind` is
chosen, or this one is kept (`slow: "keep"`): the engine's own automations are then paused, except the one that carries out the tasks the owner gives, until the AI is another one. An unknown key keeps the engine's question.

**Progress.** The engine's report (its standard error) reaches the run's journal line by line, cleaned (control
characters out, a credential-like line dropped, the run's secret as `•••`). The engine prints `== step <id>` when a
sub-step starts (engine/STEPS.md §3); that line and the sub-step's report lines move the run to the sub-step's phase
(`PART_PHASES`), its share of the phase being how far into the phase's sub-steps it is. `alta-step` itself hands its report over when the part ends.

**Secrets.** None of these executors takes a secret in its arguments. `tablet.pair` reads its code once through the
run's secret seam (`ctx.secret("code")`), writes it to `rmapi`'s standard input and zeroes the buffer. The agents
part asks the Telegram bot token only to create the agents' topics, and the engine reads it from its environment or
its terminal only: the page does not pass it (need `telegram_bot_token`, `human`); the step uses `channel: none` or
the owner runs that part once in a Terminal.

## Run engine

[`server/runs/engine.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runs/engine.mjs), `createEngine({ caps, host, now?, journal?, execDir? })`:

| Call | Route | Errors |
|---|---|---|
| `plan(id, args)` | `POST /api/runs/plan {executor, args}` → `{ planId, executor, card, expiresAt }` | 404 unknown; 403 `turned off` (see below); **409 unsupported before any probe**; 400 `secret-in-args` (before any file is read); 404 not in this version; 400 bad arguments |
| `planStep(step, values, answers)` | `POST /api/runs/plan` with an app's step (named as the app's routes say) → the same, plus `secretIds`, `saves` | as `plan`; 404 unknown step; 400 `bad inputs` (in words); 400 `secret-in-args` when a secret input's value is sent |
| `run(planId, { agree, secrets? })` | `POST /api/runs/run {planId, agree: true, secrets?}` → the run | 400 without agreement; 400 `bad secrets` (see Secrets); 410 expired (5 min); 409 used, missing, or `a run is already going` `{ run, target }` (a run going holds a target this one needs, [Locks](#locks)) |
| `checkSecrets(id, args, secrets)` | `POST /api/runs/secrets/check {executor, args, secrets}` → `{ answers }` (see Secrets): asks the service whether a typed secret is good, changes and keeps nothing | as `plan`; 409 the action checks no secret; 400 `bad secrets` |
| `get(id)` | `GET /api/runs/:id` → `{ id, executor, state, startedAt, endedAt?, log[], result?, progress?, undo?, undoOf? }` | 404 |
| `cancel(id)` | `POST /api/runs/cancel {id}` | 404 |
| `input(id, body)` | `POST /api/runs/input {id, code}` → the run's view and `accepted`: a code for a running action that asks one (`asks: "code"` in the table; today `signin.cli` in `link-code`); the code goes to the run's secret holder, never in the answer | 404; 409 asks nothing or not waiting; 400 bad secrets or not HTTPS when hosted |
| `undo(id)` | `POST /api/runs/undo {id}` → the undo's own run (`undoOf`) | 404; 409 not `undo: "auto"`, not finished ok, or already undone; 403 `turned off` |
| `direct(id, args, { click })` | `POST /api/runs/direct {executor, args}`, or an app's step → the finished run | 409 unless `card: "none"` and `writes: false`; then as `plan` and `run` |
| `list()` | `GET /api/runs` → `{ executors: [{ id, cap, writes, card, undo, progress, present, capOn, unsupported }] }` | |
| a system window waits | `GET /api/runs/waiting` → `{ waiting: { what: "password", executor, since } \| null, app }`: macOS's password dialog of a background install is open ([`server/lib/sysdialog.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/sysdialog.mjs); the askpass helper drops an empty mark in a private folder while it is open; never what is typed). `app`: the Mac app can step aside. `POST /api/runs/waiting/show` → `{ shown }`: asks the app to step aside so the dialog is in front | |

A capability the owner did not turn on (the server was started without `--allow-<cap>`, [`server/lib/caps.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/caps.mjs)) is
always the same answer, from the run engine or a route of the table: **403 `{ error: "turned off",
cap, flag }`** (`flag`: `--allow-<cap>`). It is not "unavailable": `404 not in this version` (this version has no such
executor or area) and `409 unsupported` (this host cannot) say the server cannot do it; `turned off` says its owner
did not allow it. `GET /api/runs` gives each executor's `capOn`, so a page can say it before any click. Other 403s (`token`, `origin`,
`host`, `gateway`) are about the request, never about the action.

The arguments are checked in this order: no secret (an argument the table declares `kind: "secret"`, or a value
that looks like a credential: 400 `secret-in-args`), plain values only (a `{input}` or `{answer}` reference must be
resolved first), the table's rules (`paramProblems` of [`core/runs/inputs.ts`](/reference/advanced/core-api/runs-inputs)), then the executor's `validate`, all
before the probe. From an app's step, the server finds the step in the app's own content (never a step sent by the
page) and turns the typed values and the saved answers into arguments with `resolveArgs` of [`core/runs/inputs.ts`](/reference/advanced/core-api/runs-inputs),
on this host's system. The engine reads those core files itself, with Node's type stripping (Node 22.18 or later).

### What a person does first {#todo}

Some actions need something only a person can do in the service itself: a Telegram group to create, a right to give to a
bot. Such an executor never starts a run that waits for it. Its `plan` looks at the service and answers `todo`, the steps
in order with what is already done, and `blocked` while one is left. The page shows the first step not done, with its
words and its link, and plans again every 3 seconds to see it done; once every step is done the action goes on. A step
with `unseen` is one the service does not tell: the person says it is done, and the next ones prove it.

### Locks {#locks}

A run holds **targets** while it goes (RFC 0033, RFC 0052): only what it changes, so several actions go on at once. They
come from the table's `lock` and from the executor's `where(args)`, the ids of the space and the project it acts in (the
same ids the run journal keeps):

| `lock` | Targets held |
|---|---|
| `runtime` | `runtime`: the setup of the runtime (a channel, an agent, a skill, an automation) |
| `programs` | `programs`: the programs of the machine (Homebrew) |
| `{ only: "<name>" }` | one thing of its own: `<name>:<value>` when `<name>` is an argument (`tool:claude`), else `<name>` (`voice`) |
| absent (`machine`) | `machine`: the runtime and the programs |
| `project` | the project `where` names, alone (`project:<space>/<project>`); `machine` when it names none |
| `all` | everything: the machine is moved aside or put back |
| `none` | nothing: it starts whatever else goes on |

Every lock but `project`, `all` and `none` also holds the space or the project `where` names. Two targets clash when they
are the same, when one holds the other (`all` holds everything, `machine` holds `runtime` and `programs`), or when one is
a space and the other a project of that space. A run starts only when none of its targets clashes with a target of a run
going; otherwise `run` and `undo` answer **409 `a run is already going` `{ run, target }`** with the title of the run
going. The refused plan stays valid: the page names the action it waits for and agrees again with the same plan when the
turn comes. The check and the taking of the targets happen with no wait in between, so two agreements never both pass.

**A wait for a person holds nothing.** An executor that waits for someone (a QR code to scan, a group to find) waits
inside `ctx.person(fn)`: its targets are given back for the time of `fn` and taken again after it, in turn. A run that
waits for a person (`ctx.person`, or `asks`, a sign-in) and that no page reads any more cannot be finished: it gives way
to the same action started again, and stops by itself (`cancelled`) after a few minutes. A page that shows a run reads it
every second (`GET /api/runs/:id`).

What a lock never changes: every run has its own plan card and its own explicit agreement, its own secrets (held and
zeroed per run), its own cancel, journal lines and result. A lock decides when a run may start, never whether it needs
the owner's yes. A plan's card `following` names a run going of the same executor on the same targets, with the same values of its closed-list arguments (the tool, the mind, the channel), only: the sign-in of another tool gets its own card.

`project.kit` names its project in `where`: it holds the machine and that project, so a project's kit and its team
never work at once.

### The plan card

`PlanCard` in [`core/runs/card.ts`](/reference/advanced/core-api/runs-card) is what `plan` returns as `card`, the same for every executor. When there is no
card, the page still says why, in a state of its own (`<alta-plan-card>`, `planCardState` of
`@altasystem/ui-core`): `unavailable` for 404 `not in this version` ("This version of the app cannot do this step
yet."), `off` for 403 `turned off` ("This action is turned off on this server. Its owner can turn it on."), `error`
for anything else, with the `problems` the answer listed under its sentence (the first line of each, never a stack:
`planProblems`). A sign-in shows `turned off` as `blocked` with `block: "off"`, and `<alta-journey>` marks a step
not done whose executor's capability is off in `caps` (`off`). A *Text* is one
string (a name the same in every language, or English) or `{ en, fr }`. A card shows the title, the short list and
the chips first; everything else folds under "Details".

| Field | Type | Meaning |
|---|---|---|
| `title` | Text | what happens, in one line |
| `summary` | string | the same in English, for the logs |
| `items` | `{ id?: string, name: Text, what?: Text, done?: boolean }[]` | the short list of what is installed or changed: a name (one to four words) and why (two to five words); `done` when it is already there (shown ticked); `id` what the run knows it by, when a page lets the owner choose among them. At most 12 are shown. Without `items` the card lists `writes` |
| `duration` | Text | how long it takes, roughly ("5 to 20 min"): a chip |
| `size` | Text | what it downloads, roughly ("about 1 GB"): a chip |
| `body` | Text | what happens in a few sentences (under "Details" when the card has `items`) |
| `command` | string | the exact command (under "Details") |
| `writes` | Text[] | what it writes on the machine, one line each (under "Details") |
| `kept` | `{ name: Text, what?: Text }[]` | what the run leaves as it is, listed like `items` under a "kept" heading (at most 12) |
| `phases` | `{ id, title: Text, weight? }[]` | the run's milestones in order, set by the server from the executor table (an executor's own `phases` is dropped); `weight` its share of the run, relative (default 1). Present exactly when the executor reports progress |
| `cta` | Text | the verb on the button that agrees ("Start clean"), when the executor's kind says it badly; a step's own `cta` comes first |
| `lead` | Text | the one sentence a brief card says under the step's title; a step's own `lead` comes first |
| `todo` | `{ id, done, title: Text, text?: Text, unseen?, link?: { label: Text, url } }[]` | what a person does in the service first, in order ([What a person does first](#todo)) |
| `notice` | Text | one short line the person must read before agreeing ("macOS asks for your password in its own window"), shown under the action, never folded |
| `blocked`, `already` | Text | why it cannot run now; that it is already done |
| `waits` | { url, label } | with `blocked`: a person does it elsewhere first, on this page of the service; the page plans again to see it done, no run waits |
| `choices` | { arg, options } | with `blocked`: an argument to pick first, and the values found (`{ value, label }`) |
| `on` | { name, url? } | the place it acts on (the server of a chat service), and its page |
| `pairs` | true | with `blocked`: nobody is paired on the channel yet, `channel.pair-approve` comes first |
| `following` | string | set by the engine, never by an executor: the id of the run of this same executor that is still going (its run, or the job it left going). The page follows that run (its bar, its current line, Stop) instead of showing the card: an owner who comes back to a step never waits on a card that says nothing |
| `undo`, `missing`, `capture`, `read` | | see below and Sound |

`items` are filled by `setup.base` (Homebrew, git, Python, Node, ticked when found), `setup.alta-plan` and
`setup.alta-apply` (per part, `PART_ITEMS` of [`server/exec/alta.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/exec/alta.mjs), ticked when the part's plan reports them OK and
left out when the plan only notes them), `pkg.install`, `signin.cli` (and `llm.signin`), `channel.connect` and
`connector.connect`. A sign-in card also has `signin`, `ways` and `terminalCommand` (see `signin.cli`).

While a run goes, the page shows one progress bar and one current line in words, read from ONE state (`runNow` of
`@altasystem/ui-core`, the same for every view of the step: the centre, the panel on the right and its chip): the title of the
phase going (`progress.phase` in the card's `phases`) and the percentage of the whole run; the brief view lists the
phases as the run's parts (done, now, to do; `phaseParts` of [`core/runs/card.ts`](/reference/advanced/core-api/runs-card)). Only before a run names a phase
does the page fall back to its last line: `reportLine` strips the engine's code from a report line
(`OK    R10 openclaw-in   the model answers` → ✓ "The model answers") and Homebrew's `==> `, and `knownActivity`
(`run.doing.*`) may say a known activity (a model downloading, with the program's own percentage). A line of a run
still going is never said as a failure: only a line marked FAIL takes a sentence of `knownReason` (`run.why.*`). The
raw log is folded under "Details". A failed `setup.alta-apply` gives its engine FAIL lines
in `result.fails` (`{ kind, where, text }`, the engine's English) and its `needs`: the page says the first one in a
sentence, the next three below, the rest under "Details", and each need's words. For any other executor,
`failReasons` takes the FAIL lines of the run's log and error (terminal colours stripped): `setup.base` logs its
installer's FAIL line ("Only 17 GB free on the disk, 20 GB needed…"), and the page says it as the reason. A failed
result may say `changed: false` when the run stopped before writing anything: the page then adds "Nothing was
changed." under the reason (never said without it).

When the run ends well the page reads the step's proof again, fresh (`proving` of the run flow): the bar and
the chip say the run is done and its proof is being read ("Done. Checking it worked…"), never "Working…". A proof that
does not pass yet is read again every 3 s (40 times, then "late"); one that cannot be read (`unverifiable`: the program
the run restarted does not answer yet, as `model` just after `runtime.bind`) is read again twice, then said as it is
with "Check again", and the panel on demand opens for it (`runNeed`: `input`). A step whose plan takes the values of a
form (`inputs`) has one button, the agreement's: before the fields are right it says what to fill and, pressed, shows
the form's problems; the plan then follows the fields (`<alta-plan-card>` `form`).

The card gains `undo: { how: "auto" | "command" | "none", command?, text }` (`text` in English and French), and
`phases` when the executor reports progress (from the table, for its arguments). When the probe says the program is not installed, the card gains
`missing: { pkg | workflow, executor, args, text }`: the card of `pkg.install` or `workflow.install` that installs it
(from the table's `installs`). Two cards, two agreements: a plan with something missing does not run (409 `missing`).
`fill: string[]` names the optional arguments this machine needs typed (`connector.connect`: the address of the first
Google account); an empty list, none. A step whose fields may all be left empty shows only those, once the plan is read.
`asks: Input[]` gives these fields themselves (their words, their kind, as the step of a chart has them): an action
played with no step, a sign-in from the machine's lists, shows them above its card, and its plan follows them.

While a run goes, `progress: { phase, percent, at }` shows where it is (`RunProgress` of [`core/runs/card.ts`](/reference/advanced/core-api/runs-card)):
`phase` the id of the card's phase going now, `percent` the percentage of the WHOLE run, never going back, counted
by the server (`phasePercent`): the weights of the phases before it, plus the share of the current one the executor
reported, over the weights of all. Before the executor names a phase, the view has no `progress`. When the run ends
well, `progress` is its last phase at 100, except while a job it left still goes (the job's own progress keeps
coming). Within a phase, an executor whose program prints no percentage moves by milestones it declares on the
program's own lines ([`server/runs/milestones.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/runs/milestones.mjs): each pattern with the share of the phase it reaches, and an
optional small creep between two milestones, never past the next one): `setup.base` is the example. The page also
shows the time the run has been going. A finished run of an
executor with `undo: "auto"` says `undo: { how: "auto", available: true }`; its undo runs with what the run kept in
memory (`ctx.keep`), never shown and lost when the server restarts. The one click (`direct`) is for an executor with
`card: "none"`, which writes nothing; `/api/ask` goes through `engine.direct("agent.message")`, its shown text and
"Send" being the agreement.

A `planId` is single-use and bound to its arguments. An undo is a run. The journal
(`<save dir>/logs/runs.jsonl`) holds only `at`, `run`, `executor`, `event` (`start`, `end`, `undo-start`,
`undo-end`), `state` and, for a failed run, `error` (its result's error, scrubbed, one cleaned line of 300 characters at
most: why it stopped) and, when its result lists what failed (`fails`: `{ where, text }`, a part of the engine), `fails`:
these lines, scrubbed and cleaned the same way, 12 at most; and, for an executor that says where it acts (`where(args)`: `project.run`), the ids `space` and
`project`: no other argument value, no log line, no other part of the result.

## Routes

[`server/routes/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/index.mjs), `TABLE`: one file per area with its paths and capability. An area whose file is absent
answers `404 { error: "not in this version", area }`. The areas below are the engine's; the table also holds the areas
of the apps the server serves, which each app documents.

| Area | Paths | Cap |
|---|---|---|
| ask | `/api/ask` | ask |
| runs | `/api/runs/` | the executor's |
| tasks | `/api/tasks` | |
| host | `/api/host` | |
| capture | `/api/capture/:planId` (POST), `/api/capture/said/:id` | the plan's executor's |
| system | `/api/system` (GET), `/api/system/binding/plan` (POST), `/api/system/binding` (POST), `/api/system/signins/check` (POST), `/api/system/accounts/check` (POST), `/api/system/signins/try` (POST) | install for `/api/system/binding` |
| skills | `/api/skills` (GET): the skills made on this machine ([alta-skill-0.1](alta-skill-0.1)), read only | |
| dashboards | `/api/dashboards` (GET): the dashboards the agents of a space made ([alta-dashboard-0.1](alta-dashboard-0.1)), read only. A dashboard's page is served outside this table, at `/dashboards/<space>/<id>/<key>`, for a frame | |
| memory | `/api/memory` (GET): the memory a chart of the space keeps for its owner, without the paths, or what can keep one; `/api/memory/page` (GET): one page with its path; `/api/memory/moments` (GET): the moments of some months ([alta-memory-0.2](alta-memory-0.2)), read only | |
| sessions | `/api/sessions` (GET, POST), `/api/sessions/<id>` (GET), `/api/sessions/<id>/send`, `/answer`, `/mode`, `/stop`, `/title`, `/close` (POST), `/api/sessions/<id>/events`, `/changes` (GET): [Sessions](#sessions) | ask for every POST but `/stop`, `/title` and `/close` |
| automations | `/api/automations` (GET, POST), `/api/automations/<id>` (GET), `/api/automations/<id>/change`, `/state`, `/run`, `/remove` (POST): [Automations](#automations) | ask for the first POST, `/change` and `/run` |
| charts | `/api/charts` and its paths: [alta-chart-extensions-0.2](alta-chart-extensions-0.2) | install to change something, ask for `/personalize` |
| repairs | `/api/repairs` and its paths: [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §13 | |
| market | `/api/market` and its paths: [alta-index-0.1](alta-index-0.1) | install to update the repositories |
| flows | `/api/flows` and its paths: [alta-flow-0.1](alta-flow-0.1) §12 | flows for every POST and PUT |
| events | `/api/events`: [alta-event-0.1](alta-event-0.1) §6 | |
| spaces, knowledge | `/api/spaces` and its paths: [alta-spaces-0.1](alta-spaces-0.1) §7, [alta-knowledge-0.1](alta-knowledge-0.1) §9 | install to make, change or remove a space or a project |
| decisions | `/api/decisions`, `/api/agreements`: [alta-decisions-0.1](alta-decisions-0.1) §7 | flows to give an agreement |
| agents | `/api/agents` and its paths: [alta-agent-draft-0.1](alta-agent-draft-0.1) §6 | ask to write a draft, install to create the agent |
| threads | `/api/threads` and its paths: [alta-thread-0.1](alta-thread-0.1) §8 | |
| activity | `/api/activity` and its paths: [alta-activity-0.1](alta-activity-0.1) | |
| apps | `/api/apps` (GET): [alta-app-0.1](alta-app-0.1) | |
| telemetry | `/api/telemetry` (GET, POST), `/api/telemetry/event` (POST): the owner's answer about telemetry, off until answered | |
| restart | `/api/restart` (GET): what the Mac does by itself after a power cut, read now: `power` (on, off, absent, unknown), `filevault` (on, off, changing, unknown), `autologin` (on, off, other, unknown), `app` (on, off, refused, absent, unknown), `updates` (`versions`: auto, held, unknown; `security`: on, off, unknown; changed with `mac.updates`), and `ready` when power, autologin and app are on and filevault off; `supported: false` elsewhere than on a Mac. `/api/restart/app` (POST `{ on }`): the Mac app opened at login or no longer | |
| backup | `/api/backup` (GET): the backup of this Mac, read now and never opening its disk: `installed`, `night` (whether one is made every night; null: not known), `targets` (the ones chosen: `connector`, `disk` and whether it is plugged in (`here`), `ageHours`, `fresh`: at most 26 h, `restore`: passed, failed, none, `restoreAt`) and `disks` (the volumes of `mount` that are local and can be written); `supported: false` elsewhere than on a Mac. Changed with the `backup.*` executors | |
| update | `/api/update` (GET), `/api/update/check`, `/download`, `/install` (POST): the Mac app's own updates; `state: "off"` outside the built app | |

`GET /api/system` ([`server/routes/system.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/system.mjs)) answers this machine's [alta.system/1](alta-system-1) document,
read only, with no capability and no parameter: `200` the document as last written to `~/.local/state/alta/system.json`
(by the guard round, again after an install, an upgrade, a rollback, an answer, a pin, a removal or an uninstall
through `/api/charts`, and within a second after a run that wrote, [`server/system/refresh.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/system/refresh.mjs)), never recomputed by
the route, so its `at` says how old it is and a reader shows it;
`404 { reason: "NoTarget", problem }` while the machine has no name; `404 { reason: "NoDocument" }` when none is
written yet, or one written under another machine name; `500 { reason: "Invalid" }` for a file that fails
`checkSystem`, which is never served. A file an older Alta wrote is first written again from what the server holds
(no call to a runtime) and then served; `500` only when that fails too, and a page then waits as for a machine not
read yet. With `--demo` it reads nothing of the machine and answers `200` the demo
document ([`content/demo/system.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/system.demo.json), the demo machine's charts), its `at` set to the moment it is served.
The document holds the machine's `connections`, its first `setup` and its `defaults` ([alta-system-1](alta-system-1)
§3b, §3c, §3d).

`POST /api/system/signins/check { ask? }` (no capability: it only reads) reads every sign-in's proof again
([`server/system/signins.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/system/signins.mjs), RFC 0038) and writes the document: `200 { read, written }`, `read` the number of
sign-ins read. With `ask: true` (the button that checks the sign-ins), each account signed in is first asked to its
provider (`live: true`, one short question to each mind): one it refuses is then read as signed out, though the tool
that keeps it still says "signed in", and stays so until it answers again. With `--demo` it reads nothing: `200 { read: 0, written: false }`.

`POST /api/system/accounts/check` (no capability, no body: it only reads) reads the machine runtime's logins of each
account again (its `accounts` verb, RFC 0039 §4) and writes the document: `200 { written }`. A page calls it when a run
that changed an account ends, so the list it shows next is the runtime's. With `--demo`: `200 { written: false }`.

`POST /api/system/signins/try { proof }` (no capability: it changes nothing) says whose account is already connected on
this machine and whether it answers, so that a page shows it and asks before using it. `proof` is the check of the
sign-in step: `signin { tool }` for a tool marked `kept` in [`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin) (every one but `postgres`, the
machine's own), `account { service: "google" }`, `channel { id }` or `browser { site }`; `400` for any other. It answers
`200 { signedIn, account?, answers?, why? }`. `account` is the name the account gives (an e-mail), sent to the owner's
page only, never kept nor logged. `answers` comes from the provider itself, by
the check `signin`, `channel` or `account` with `live: true` (see the checks), because a status says "signed in" for an
account that is refused too. It is absent when it is not known: the provider not reached, a tool with no question that
changes nothing (`wacli`), a site of the agent's browser. When it is `false`, `why` is the program's own first line, when
it has one. With `--demo` nothing is read: `200 { signedIn: true }`.

An account found connected is never taken silently: every page that sets up a chart shows it (`heldAccount()` of
`@altasystem/ui-core`), and the owner keeps it or connects another one. Another one is the same sign-in run again. For a
tool that would go on with the account it has, `replace` in [`core/runs/signin.ts`](/reference/advanced/core-api/runs-signin) says how: `config` names the variable
of its file (`rmapi`, `RMAPI_CONFIG`: the sign-in is made in a new file, which takes the place of the old one only once
it ended well), `leave` the arguments that sign out first (`wacli auth logout`, `plaud logout`, once the owner agreed to the new
sign-in; if that one is then given up, no account is left).

The machine's default provider of a kind of account, or its default channel ([alta-system-1](alta-system-1) §3d,
RFC 0031 §6, RFC 0040 §2), is changed
through two routes of [`server/routes/system.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/system.mjs) ([`server/system/binding.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/system/binding.mjs)). `POST /api/system/binding/plan { kind,
provider }`, read only, no capability: `200 { kind, provider, from?, same?, choices, follow, kept, services, was?,
signins, refused? }`: `from` the default now; `choices` the providers of the kind this machine can take, each `{
provider, current?, connected, refused? }` (an opt-in provider only when it is the current one; `refused` says why this
host cannot take it, in English and French); `follow` each instance whose need follows the default and changes, `{
instance, chart, space, project?, need, from, revision, plan? | inPlace? }` (the plan of `POST /api/charts/change/plan`,
or `inPlace` before `Ready`); `kept` each one that keeps its own, `{ instance, need, provider, why, detail? }` (the
document's reasons, `unfit` when the new provider is no candidate of that need, `refused` when its own change is
refused now); `services` what leaves the machine through the new provider and `was` through the old one (`{ name,
hosts, account, data }`, none for a local one); `signins` the new provider's sign-ins when it is not connected yet
(`{ id, why }`, each the step `signin-<id>` of the instances changed; a channel connected for the machine, its
sign-in held when last read, counts as connected though no need is bound to it); `same` when nothing changes. Nothing is written.
`POST /api/system/binding { kind, provider, revisions }`, capability `install`: `revisions` is
`{ <instance>: <revision> }` as the plan listed `follow`; `200 { kind, provider, written, changed: [{ instance, revision, inPlace? }],
failed: [{ instance, need, reason, error }], signins }`: the owner's answer written when the engine has a word for the
provider (and the `default` space's binding of the kind when it keeps one, always for `channel`; `written` false when it was already that), then each instance changed as
`POST /api/charts/change` (or `POST /api/charts/answer` before `Ready`); a failure on one is said in `failed` and leaves
the others changed. The server then plays each changed instance's steps the owner already agreed to (the agreement
covers them), so a sign-in still to make is what is left, a todo of the document. Both answer `400 { reason: "Kind" }`
for a kind that is neither one of an account nor `channel`, `400 { reason: "Provider" }` for a provider not of that kind; the agreement
`400` without `revisions`, `409 { reason: "Refused" }` when this host cannot take the provider, `409 { reason: "Stale"
}` when the instances that follow, or one of their revisions, moved since the plan (the plan is read again), and, with
`--demo`, `403 { reason: "Demo" }` (the plan is the demo document's, nothing of the machine is read). The CLI says the
same plan and agrees with `alta system bind <kind> <provider>` (`--yes` agrees without asking).

`GET /api/charts` ([`server/routes/charts.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/charts.mjs), `catalog` in [`server/lib/releases.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/releases.mjs)) lists the charts this server
can offer: `{ charts: [{ id, version, kind, title, summary, origin, price, installable, installed?, removing?, values,
needs?, agents, views?, viewFlows?, listed, connects?, uses, update? }] }`. `update` says that the catalog has a newer version
than the one installed: `due` until the next automatic update takes it, `asks` when it asks for more than was agreed to (it waits for the
owner's update, [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14), `left` when the owner went back from it (it waits for them, or for a newer version), `pinned` while the release's automatic
updates are off. `driven: true` while the server runs the steps of its new revision (`POST /api/charts/drive`). `listed` says whether a store shows the chart as a card: never
a connector, which carries `connects` ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §3c); `uses` is what the chart uses on this
machine, each need with its provider and each connector chart it requires, with `connected` (alta-chart §3c, `usesOf`). `views` is the tabs the page of an instance shows beside its common tab
([alta-os-extension-0.1](alta-os-extension-0.1) §3): those of the installed release's kept chart.json when the
chart is installed in the space named, else the catalog's, only when they pass the extension's validator; `viewFlows` names each flow its sections list (its title, the value that turns it on). `agents` is `[{ id, name, summary? }]`, the chart's agents (all of them: no value is chosen
yet) with their `summary` when the chart gives one ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §9), then a system chart's
main agent (`id: "main"`, no summary). When the chart names it with a value (`"$name"`), its name is the value chosen
in the installed release, the same in both languages, and the fixed words "Main agent" / "Agent principal" before one
is chosen; the machine's document names its object `agent/main` the same way. Never an agent's files, prompt or model.

A need's provider changed after its release is `Ready` ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14, "A provider changed
after Ready") goes through two routes of [`server/routes/charts.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/charts.mjs). `POST /api/charts/change/plan { id, need,
provider }`, read only, no capability: `200 { chart, need, provider, from: { revision, provider }, to: { revision,
bindings }, plan: { need, from, to, line, steps: [{ id, title, again }], widens, services } }`, `{ …, same: true }`
when the need is already bound to it, or `{ …, inPlace: true }` while the release is not `Ready` (the need step's
answer then rewrites the current revision, `POST /api/charts/answer`); nothing is written. `POST /api/charts/change { id, need, provider, revision }`,
capability `install`: `200 { ok, chart, version, revision, written, from, need, provider }`, the new revision (reason
`change`) written, the history record of the one before untouched. Both answer `400` for a provider that is not a
candidate of the need here, `404` for a chart not installed, `409 { reason }` with `Pinned`, and, for the agreement,
`NotReady` (the need step's answer rewrites the current revision then) and `Stale` when the current revision is no
longer `revision`. `POST /api/charts/answer` answers `409 { reason: "Ready" }` for a value or a
need once the release is `Ready`, unless the answer is the one it already has: accepted, nothing is written.

`POST /api/charts/remove/plan { id, space? }` says what removing a chart does and writes nothing: `200 { ok, chart, space,
steps, removing }` with the uid of its removal plan (`core.<chart>.remove`), how many steps it has and whether a removal is
already under way, or the refusal `POST /api/charts/remove` would give. The steps of that plan can be read and planned
before anything is agreed to. **The removal begins with the agreement to its first step** (`POST /api/runs/run`): the
release is then marked `removing`, its waiting threads stop and its standing agreements end. Until then the chart stays
as it is, on every page. `POST /api/charts/remove` begins it at once: for a client that has asked for the whole removal
already (`alta uninstall --yes`), and for a removal with no step (`steps: 0`).

`POST /api/charts/remove { id, space? }` refuses to remove a connector chart other instances use (RFC 0031 §6): `409 {
reason: "InUse", usedBy: [<instance>] }`, the instances that require it, before anything is written; a page says who in
words from the document's connection row (`usedBy`), and the owner removes them first or changes what they use.

A route file exports a list `{ method, path, prefix?, cap?, handler(req, res, url, params) }` (or a function of
the context returning it); `:name` segments are parameters.

### Sessions {#sessions}

[`server/routes/sessions.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/sessions.mjs), [`server/sessions/`](https://github.com/altasystem-ai/alta/tree/main/server/sessions) (the store and git), [`core/sessions/session.ts`](/reference/advanced/core-api/sessions-session) (the types and the
rules). Proposal: RFC "Sessions" (`rfcs/0044-sessions.md`). The owner starts a session with one of the machine's
agents, follows it live, answers what it asks, and finds every session of the runtime in one list. A page never talks
to the runtime: it calls these routes, and the server calls the session verbs of the bound runtime's adapter, which
are ACP ([alta-runtime-0.1](alta-runtime-0.1) §3.5). Only what ACP gives is here: no channel a session came from,
no state of a session this server did not open, no terminal.

```
Text        = string | { en: string, fr: string }
AgentRef    = { chart: string, agent: string, title: Text }
SessionRow  = {
  id: string                    opaque, URL-safe, stable: the runtime's own session id in base64url
  space: string
  agent: AgentRef               an agent of an instance of the space; the machine's main agent is `agent: "main"`
                                of the installed system chart, in the space `default`
  title: string                 the runtime's title, else the first words of the first owner text; may be empty
  at: string                    ISO time of the last activity
  project?: { id, title }       when the session's folder is a project of the space, or inside one (RFC 0029)
  state?: "running" | "waiting" only for a session this server holds open: a turn runs / an ask waits
  git?: { branch, added, removed }   when the session's folder is a git work tree
}
Item =
  | { kind: "owner", id, at, text }
  | { kind: "agent", id, at, text }
  | { kind: "step",  id, at, title, status: "pending" | "running" | "done" | "failed",
      tool?: "read" | "edit" | "execute" | "search" | "fetch" | "think" | "other", paths?: string[] }
PlanEntry   = { title: string, status: "pending" | "running" | "done" }
Ask         = { id: string,               never used twice, so that a late answer never agrees to another ask
                title: string,            all that is asked, plain text of one or more lines (below)
                step?: string,
                options: { id: string, label: string, kind: "allow" | "allow-always" | "reject" | "reject-always" }[] }
Modes       = { current: string, available: { id: string, title: string }[] }
```

| Route | Cap | Answers |
|---|---|---|
| `GET /api/sessions?space=<id>[&agent=<chart>/<agent>][&project=<id>][&n=1..200][&cursor=<opaque>]` | | `200 { sessions: SessionRow[], next?, support: "full" \| "none" }`, newest first, 50 by default. `support: "none"`: the machine's runtime has no session verbs; `sessions` is `[]` |
| `POST /api/sessions { space, agent: { chart, agent }, project?, text }` | ask | `201 { session: SessionRow }`: the session exists and its first turn runs (`state: "running"`). With `project`, the session's folder is the project's and that first turn carries the project's context (`session.prompt`'s `context`, [alta-runtime-0.1](alta-runtime-0.1) §3.5; [alta-spaces-0.1](alta-spaces-0.1) §9), which no item of the session shows |
| `GET /api/sessions/<id>` | | `200 { session, items: Item[], plan?, ask?, modes?, failed? }`, `failed` (`{ error, until? }`) why the last turn failed; `404` when the runtime no longer has it |
| `POST /api/sessions/<id>/send { text }` | ask | `202 {}`. A text sent while a turn runs is kept and sent when the turn ends (20 texts at most wait: `409 { reason: "QueueFull" }` beyond) |
| `POST /api/sessions/<id>/answer { ask, option }` | ask | `200 {}`; `409 { reason: "AskGone" }` when that ask is gone; `400` for an option the ask does not have |
| `POST /api/sessions/<id>/mode { mode }` | ask | `200 { modes }`; `400` for a mode the session does not have |
| `POST /api/sessions/<id>/stop {}` | | `200 {}`: the turn that runs is cancelled (a waiting ask is answered `cancelled`); sends no word. A text that waited is then sent |
| `POST /api/sessions/<id>/title { title }` | | `200 { title }`: the owner's own title of the session, one line of 200 characters at most, kept by the server and shown before the runtime's; the runtime's title is not changed. A stream of the session gets `state` with `title`. Sends no word |
| `POST /api/sessions/<id>/close {}` | | `200 {}`: the owner closes the session. Its turn is cancelled, a text that waited is dropped, the server lets go of it, and the list leaves it out until something new happens in it. The runtime keeps the session: nothing is deleted. Sends no word |
| `GET /api/sessions/<id>/events` | | `text/event-stream`, below |
| `GET /api/sessions/<id>/changes[?file=<path>]` | | `200 { branch, files: [{ path, added, removed }], patch? }`; `{ branch: null, files: [] }` when the folder is not a git work tree or is not known |

Every route is behind the server's token and Host and Origin checks. `text` is 16000 characters at most (`400`
beyond), as the verb `send`. Other answers: `400` for a parameter that is not of its form; `404 { reason }` with
`NoSpace`, `NoAgent` or `NoProject` when a session is started for one the machine does not have; `409 { error:
"unsupported", reason: "NoSessions" }` when the runtime has no session verbs; `502 { reason: "Runtime" }` with the
runtime's own line when it refuses or does not answer; `503 { reason: "TooManyOpen" }` when 16 sessions are open and
none is idle.

**Whose session.** The agent of a session is the one its runtime name says ([alta-spaces-0.1](alta-spaces-0.1)
§5): an agent of an instance of the space; `main` the machine's main agent (the installed chart of kind `system`, in
`default`, unless an instance holds it, RFC 0032). An agent no installed chart made is the owner's own: it is listed
in `default` under the runtime's chart, `{ chart: "runtime-<id>", agent: <its runtime name> }`, and a session is
started with it the same way. A session whose agent is of a space the machine no longer has, or that names no
agent, has no row.

**The events.** Opening the stream makes the server hold the session open (the verb `session.load`) for as long as
a stream is open or a turn runs, and twenty seconds after. Each event is `event: <name>` and one `data:` line, a
JSON object; a comment line keeps the stream alive. The stream starts with what the session shows now (each `item`,
then `plan` and `modes` when there are any, `ask`, `state`), so nothing said between a read and the stream is lost.

| Event | Data |
|---|---|
| `item` | `{ item: Item }`: a new item, or the same `id` again with its new state |
| `delta` | `{ id, text }`: more text for the item `id` (append) |
| `plan` | `{ plan: PlanEntry[] }` |
| `ask` | `{ ask: Ask \| null }`: `null` when answered or gone |
| `modes` | `{ modes: Modes }` |
| `state` | `{ state: "running" \| "waiting" \| null, title? }` |
| `error` | `{ error, until? }`: the runtime's own words, one line; the turn ended. `until` (ISO): the account the agent thinks with is at its limit, and when that ends |

The page reads the stream with `fetch`: the token is a header, which the browser's `EventSource` cannot send.

**Items.** Their ids are stable within what the server holds: `m<n>` for the owner's and the agent's words, `t<n>`
for a thought, `s-<tool call id>` for a step. An item replayed from the runtime's history carries the session's
last activity as `at`: ACP's history has no time. 2000 items at most are kept in memory per held session.

**What an ask says.** `title` is the whole title of ACP's tool call, then the command it runs (`rawInput.command`) on a
line of its own when the title does not hold all of it. Past 20,000 characters it ends with `[…]`; a character that is not
seen or that changes the reading order is written as its code (`\u202e`). A page shows it as it is, never read as
markdown. The title of a step is one line of 200 characters, which ends with `…` when it is cut.

**Git.** A row's `git` and `/changes` are read by the server ([`server/sessions/git.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/sessions/git.mjs)), never asked of the
runtime: `git -c core.fsmonitor=false -C <folder> …` with a constant argv, `GIT_OPTIONAL_LOCKS=0`, `--no-ext-diff`
and `--no-textconv`, so nothing is written and no program of the repository's configuration runs. Before a command that
reads the files (`diff`, `status`), `config --show-scope --null --name-only --get-regexp ^filter\.` lists the filters: each
one the repository's own configuration names is turned off (`-c filter.<name>.clean=`, `.process=`, `.required=false`), the
owner's own (git-lfs in their configuration) still run, and nothing is read when a name cannot be turned off. The files
of a submodule are not read (`--ignore-submodules=dirty`). The reads: `rev-parse
--abbrev-ref HEAD` (the branch), `symbolic-ref refs/remotes/origin/HEAD` then `main` and `master` (the default
branch), `merge-base HEAD <default>`, and `diff --numstat` of the working tree against that commit (against `HEAD`
when no default branch is known). Tracked files only, 500 at most. `patch` only with `file`: the unified diff of that
file, 200 KB at most; `file` is a relative path with no `..` and no leading dash, given after `--`. A row's facts are
read at most once every ten seconds per folder.

**The folder of a session.** The runtime's (`RuntimeSession.cwd`), else the one the server gave when it started the
session: the project's folder with `project`, else the agent's working folder (`locate`). The server keeps it in
`~/.local/state/alta/sessions.json` (mode 600), because a runtime may not keep it:

```
{ "format": "alta.sessions/0.1",
  "sessions": { "<runtime id>/<runtime session id>": { "cwd"?: string, "title"?: string, "named"?: true, "closedAt"?: ISO date, "at": ISO date } } }
```

`title` is the first words of the owner's first text (60 characters), or, with `named`, the title the owner gave
(`/title`). `closedAt` is when the owner closed the session (`/close`): the list leaves it out while the runtime's
last activity is not after it. 500 entries at most, the oldest dropped. No
other word of a session is written by the server, in a file, a journal or a log. No answer of these routes carries
the folder's absolute path, a secret or a token; every word of an item is shown by a page as text, never as HTML.

**Demo.** With `--demo` the reads answer from [`content/demo/sessions.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/sessions.demo.json) (the example space, `{ space,
sessions: [{ session, items, plan?, ask?, modes?, changes? }] }`, checked by `checkSessionsDemo`), the stream gives
what a session shows and stays open, and every POST answers `403 { error: "turned off", demo: true }`.

### Automations {#automations}

[`server/routes/automations.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/automations.mjs), [`server/automations/`](https://github.com/altasystem-ai/alta/tree/main/server/automations) (the store), [`core/automations/automation.ts`](/reference/advanced/core-api/automations-automation) (the types, the
cron fields, the times). Proposal: RFC "Automations" (`rfcs/0045-automations.md`). What the machine's agents do on
their own and when, their runs, and the automations an owner makes outside any chart, in a space or in one of its
projects. A page never talks to the runtime: it calls these routes, and the server calls the automation verbs of the
bound runtime's adapter ([alta-runtime-0.1](alta-runtime-0.1) §3.6).

```
When          = { cron: string, tz?: string } | { every: string } | { at: string }      alta-runtime §3.6
AutomationRow = {
  id: string                    opaque, URL-safe, stable: the runtime's key of the automation in base64url
  space: string
  agent: AgentRef               found as a session's agent is (Sessions, "Whose session")
  title: string                 the runtime's title, else its key
  when?: When
  state: "on" | "off" | "unknown"
  next?: string                 ISO time of its next run, when it is on
  lastRun?: { at: string, status: "ok" | "failed" | "skipped" | "unknown", ms?: number }
  running?: true
  deliver?: boolean             whether the result is sent to the agent's channel
  project?: { id, title }       the project it was made in, while the space has it
  chart?: string                the chart that made it: its owner label, else the installed chart that declares it
  mine: boolean                 the owner made it, here or in the runtime: it can be changed and removed. False
                                for a chart's and for one declared elsewhere (the engine's install, a part of
                                the runtime: no `chart` then)
  paused?: "slow-ai"            the engine turned it off: the AI of the machine is too slow to do it and to answer
}
RunRow        = { at: string, status, ms?: number, summary?: string, session?: string }   session: the id of a SessionRow
```

| Route | Cap | Answers |
|---|---|---|
| `GET /api/automations?space=<id>[&project=<id>][&from=<ISO>&to=<ISO>]` | | `200 { automations: AutomationRow[], support: "full" \| "none", zone, times? }`, the next to run first. `zone`: the machine's time zone. With `from` and `to` (a month apart at most), `times` gives by id the times each automation that is on runs in between, 2100 at most each (a week of one that runs every five minutes). `support: "none"`: the machine's runtime has no automation verbs; `automations` is `[]` |
| `POST /api/automations { space, agent: { chart, agent }, project?, title, when, text, deliver? }` | ask | `201 { automation }`: the automation exists and is on. A cron with no `tz` is kept in the machine's zone. With `project`, the runtime is given the project's context and its folder before `text` |
| `GET /api/automations/<id>[?n=1..100]` | | `200 { automation, text?, runs: RunRow[], zone }`, 20 runs by default, the newest first; `text` is the owner's instruction, without a project's context; `404` when the runtime has none |
| `POST /api/automations/<id>/change { title, when, text, deliver?, agent?, project? }` | ask | `200 { automation }`. `project: null` takes it out of its project; absent, the project is kept. `409 { reason: "ChartOwned" }` for a chart's |
| `POST /api/automations/<id>/state { state: "on" \| "off" }` | | `200 { automation }`, a chart's included (the verb `automation.set`). Sends no word |
| `POST /api/automations/<id>/run {}` | ask | `202 {}`: the run is started and not waited for; the row says `running` until it ends |
| `POST /api/automations/<id>/remove {}` | | `200 {}`; `409 { reason: "ChartOwned" }` for a chart's. Sends no word |

Every route is behind the server's token and Host and Origin checks. `title` is one line of 80 characters at most,
`text` 16000 characters at most, `when.at` a time to come. Other answers: `400` for a parameter that is not of its
form (an agent or a project the space does not have included); `404` for an automation the runtime does not have, or
of another space; `409 { error: "unsupported" }` when the runtime has no automation verbs; `502` with the runtime's
own line when it refuses or does not answer.

**What the server keeps** (`~/.local/state/alta/automations.json`, mode 600, format `alta.automations/0.1`): `{
format, automations: { "<runtime>/<key>": { space, project } } }`, the project an automation was made in, which no
runtime knows. No word of an automation is written by the server, in a file, a journal or a log. When a project's
context changes (`POST /api/spaces/<space>/projects/<project>/context`), its automations are written again with the
new context.

**Demo.** With `--demo` the reads answer from [`content/demo/automations.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/automations.demo.json) (the example space, `{ space,
zone, automations: [{ automation, text?, runs }] }`, checked by `checkAutomationsDemo`; each row's next time and last
run, and the times of its runs, are said from its `when` and the day it is read), and every POST answers `403 {
error: "turned off", demo: true }`.

### Another interface: `--ui <dir>`

`node server/server.mjs --ui /absolute/folder` serves the static files of that folder instead of Alta OS's own page
(`desktop/ui-dist`). Only the static files change: the token (`?t=` in the address, then the `X-Alta-Token` header), the exact
Host and Origin checks, the CSP, the routes, the capabilities and the IPC message `server-ready` are the same. The
folder must be an absolute path to a folder holding an `index.html`; otherwise the server says why and exits with
code 2 (`uiDirProblem`, [`server/lib/paths.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/paths.mjs)). An interface that is not the built app reads the same routes
(`/api/runs/*`, and the app's own) and can draw a chart's steps with the `journey` of `@altasystem/ui-core`.

## Checks

[`server/checks/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/index.mjs), `TABLE`: one file per check type. `host` has none: the core answers it when it knows the
host, else it is `unverifiable` "not in this version". `answer`, `probe` and `script` are not in that
table: the first two are below, and `script { name }` is a name a served app bridges to another check
(`unverifiable` without a bridge).

| Check | Passes when (read only) | Reads |
|---|---|---|
| `account { service: "google", scope?, live? }` | `connected` is true, and with a scope `services.<scope>` is true. `live: true` adds `--live`: Google checks the token and each allowed service answers one read-only call (Gmail labels, the calendar list), else it is false; Google out of reach (`offline`) is unverifiable. An account Google answered `revoked` for fails without `live` too, asked again every 10 minutes until it answers. A pass carries `grants`, what the account allowed: `read` (Gmail, Calendar, Search Console or Analytics) and `send` (`gmail_send`; drafts alone are not sending) | `alta-google status --json` (exit 3 when not connected; its JSON is read all the same): `{ connected, email, state: missing\|ok\|revoked\|offline\|no_gog, services: { gmail, gmail_drafts, calendar, calendar_write, search_console, analytics, gmail_send } }`; the address is never returned |
| `backup { maxAgeHours?, restoreTested? }` | a target's last snapshot is at most that old (default 26 h); a target's last restore test passed | `alta-backup status --all --recorded --max-age-hours <h>`, which reads what the backup runs wrote on this machine and never opens the backup disk: one row, or `{ connector: "--all", details: { results: [row] } }`; a row is `{ ok, connector, details: { last_snapshot_age_h, last_restore_test: [ended, ok], last_verify: [ended, ok], reason?, warn? } }`; no ready target: exit 3 without a row |
| `part { id, inputs? }` | the engine's marker `~/.local/state/alta/steps/<id>.json` says `status: "ok"` (a successful apply); with `inputs` (`model`, `channel`, `embeddings`, `rerank`, `database`: a chart's `"need:<id>"` bound to its provider, or a word), the marker's `inputs` hold each one in the engine's words (`providerWord`, the words the run passes to `alta-step`: `inbox` and `memory-order` are `none`, `postgres-own` is `own`). Fails with "applied with channel none, now telegram", or when the marker keeps no such input | that file only; no program runs |
| `instructions {}` | the agents part of the install is applied (its marker, as `part { id: "agents" }`; before it: `unverifiable`, nothing is owed yet), then `alta-instructions check --json` (`engine/scripts/run/alta-instructions`): each block of `engine/templates/main-workspace/*.md` (memory, system base, task board) is in the main workspace `AGENTS.md` between its markers, as its template says (a placeholder such as <code v-pre>{{owner_name}}</code> matches any text on its line), its `ref` the hash of its body. `fail` names each module and its state: `missing`, `drift` (differs: a hand edit inside the markers or an older engine), `unmarked` (an older hand-written section with the same heading), `malformed` (broken markers), or the file absent. `unverifiable` when the command is not there or does not answer. Its repair is `instructions.restore` | that marker, the templates and that one file; the answer names modules and states, never a path or the file's text |
| `fresh {}` | only a marker in `~/.local/state/alta/fresh-start.json` (`status: "done"`): the fresh start's, after it set an install aside (its backup holds `manifest.json`), or the clean-start note (`clean: true`, no backup) the first part of the install writes before anything else on a machine with no previous install (the base; `machine` on a hosted machine; `alta-fresh-start mark`). It stays passed once a new install recreates `~/.openclaw`. Without a marker: `fail` when an install is active (an `ai.altasystem.*`, `ai.openclaw.*` or `com.gbrain.autopilot` file in `~/Library/LaunchAgents`, anything but `bin` in `~/.openclaw`, `~/.config/alta/system.toml` unless it sets only `target` (the machine's name the server writes), a part marker in `~/.local/state/alta/steps`), so the fresh start is the step to do first; `unverifiable` on a clean machine not noted yet (engine/STEPS.md §7) | those files and folder names only; no program runs, no file but the marker and `system.toml` is opened; the detail names what is active, never a path of the backup |
| `agent { id, server? }` | the agent is in OpenClaw's list; with `server`, its tools also reach a tool of that MCP server (its `allow` names `<server>__…`, or it has no `allow`), and none of its `deny` takes the whole server | `openclaw agents list --json`, `openclaw config get agents.entries.<id>.tools --json` |
| `chart { id, version?, space? }` | the chart's release record exists (at a version in the range, when given) | `~/.local/state/alta/charts/<id>/release.json`, else the one of the check's `space`, else of the space the check runs for (`default` when none: `~/.local/state/alta/spaces/<space>/charts/<id>/release.json`) only |
| `chart { id, value }` | the release record holds an answer to that value that passes the value's rules (a value step was answered, or `from` filled it at the consent; an optional value left empty counts) | the release record and the chart's `values`; never returns the value |
| `chart { …, adding: true }` | the same, with the answers kept while the chart is being added (alta-chart §14, "Before the agreement") when it has no release; set by the engine on the steps of an install not agreed to yet, never by an author | the release record, else `adding.json` next to it |
| `chart { id, undone }` | the release record, being removed, notes that this step of its removal (`undo-<part id>`, `undo-uses-<server>`) ran and ended well: the proof of a step of a chart's removal. Written by the run engine when that step's run ends well; alone, with no `value`, `need` or `version` | the release record only |
| `chart { id, need }` | the release record holds a binding for that need; for a chart of kind `system`, the owner's default of the need's kind counts too | the release record, and the engine's answers file for a `system` chart |
| `service { id }` | the service is in the registry, and answers on 127.0.0.1 at its port when the registry names one, by its `protocol` | `~/.local/state/alta/services/<id>.json`, then an HTTP request (`http`, the default: a status under 500) or a plain connection that sends nothing (`tcp`) |
| `embeddings { provider: "ollama" }` | the embeddings model the memory indexes with through that provider (`EMBEDDINGS_MODELS` in [`core/steps/checks.ts`](/reference/advanced/core-api/steps-checks): `qwen3-embedding:0.6b`, the model the part `memory` pulls) is in `ollama list`. Not the runtime's mind: `model { mind }` reads that. `fail` when Ollama is not installed or does not list the model (the repair `model.pull` brings both); `unverifiable` when Ollama is installed but does not answer (the service's own proof, `service { id }`, fails then, and its repair restarts it). Cheap | `ollama list` only, 5 s timeout; nothing downloaded, no model called |
| `embeddings { provider: "openai" }`, `embeddings { provider: "voyage" }` | the memory's configured embeddings model (`gbrain config get embedding_model`, `<provider>:<model>`) belongs to that provider, and a key for it is set: the status command of the provider's sign-in tool (`alta-memory-key status <provider>`, `SIGNIN_TOOLS`) exits 0. `fail` when the memory is not installed, has no embeddings model set, has one of another provider, or no key is set (the provider's repair `signin.again` asks for the key again). Cheap | one `gbrain config get` (10 s) and one status command (5 s), its exit code only: the key is never read, printed or returned; no network, no model called |
| `memory { provider?, upkeep? }` | the memory is there and can work (RFC 0077): `gbrain` is installed, holds a brain (`gbrain engine status --json` names an engine), has an embeddings model (of `provider`, when given), and each of its models that runs on this machine is in `ollama list`; with `upkeep: true`, the chat model of a brain indexed on this machine too. The marker of a part says that a step ended once; this reads what it left. `fail` names what is missing; `unverifiable` when Ollama is installed but does not answer. Whether its server answers is `service { id }`. Cheap | `gbrain engine status --json`, one or two `gbrain config get` (10 s each), `ollama list` (5 s); no model called, no network |
| `rerank { provider: "memory-order" }`, `rerank { provider: "voyage-rerank" }` | who ranks what the memory's search finds is the one chosen: the memory's setting (`gbrain config get search.reranker.enabled`) says `false` for `memory-order`, `true` for `voyage-rerank`, and for the service a key is set (`alta-memory-key status voyage` exits 0). `fail` when the memory is not installed, does not say, says the other one, or no key is set. Cheap | one `gbrain config get` (10 s) and, for a service, one status command (5 s), its exit code only: the key is never read, printed or returned; no network, nothing ranked |
| `flow-secret { name, space? }` | the secret a flow's service names is in the secrets file of the space's flows, which every engine reads. The server's own environment is not looked at: the engine that runs the step may not have it. Its value is never read out, and the service is not asked whether it accepts it | the names of the secrets file |
| `database { provider: "postgres-own" }`, `database { provider: "postgres-existing" }`, with `feature?: "vector"` and `name?`, or `answers: true` alone | the Postgres the need `database` is bound to answers and lets Alta in (Alta's own: on the loopback only), holds the database `name`, and can create the extension of `feature`. Else the command says which part does not hold with one word (`other-provider`, `no-access`, `not-loopback`, `no-database`, `no-feature`): `fail`. `no-answer` (Postgres does not answer at all): `fail` for Alta's own, which Alta runs and can start again; `unverifiable` for the owner's. With `answers: true` the check asks only whether it answers: `no-answer` is `fail` for both, `other-provider` too, any other word `pass`. Cheap | one `alta-database check <own\|existing> [--feature F] [--name N]` (10 s), its exit code and one known word: the password is never read, printed or returned |
| `disk { minFreeGb }` (RFC 0074) | the disk of the owner's home folder has at least `minFreeGb` gigabytes free (more than 0, 1000 at most). `unverifiable` when the disk cannot be read. Cheap | one `statfs` call; the detail says what is free |
| `automations { state }` (RFC 0078) | `current`: each automation of the engine that nobody changed has the text of its template; one changed by hand, or that Alta does not know it wrote, never fails it; and none is still paused for a slow AI of the machine (`paused` of an AutomationRow) once the AI is another one. `allowed`: each of the engine's agents may run every command its chart names. A failure is `outdated`. `unverifiable` until the agents part is applied, and when the engine or the runtime does not answer. Cheap | `alta-bootstrap automations check --json`, one answer for both states |
| `project { space, project }` | the project is in its space's `projects`, and its folder is still a folder (no link) holding `.git`; generated for every project instance, right after the consent | the spaces file, then `lstat` of the folder and of its `.git`; the detail names the project's title, never its path |
| `project-kit { kit, space, project }` | the kit's marker in the project's folder is a JSON file with a `version`, the kit's `generated` file is there (a team installed but never generated fails: `<kit> is in <title> but its team is not generated yet`), and the kit's own `check` argv exits 0 in the folder (`fail` otherwise; `unverifiable` when it cannot run) | the marker, then the kit's check (constant argv, read only); never a path in the detail |
| `alta-mcp { chart?, space? }` | an instance's own Alta server is connected (RFC 0020 §6): the owner's server holds a token record for the instance (the chart, `env.chart` by default, in the check's `space`, else the step's space, else its scope), and the bound runtime holds the server under the instance's runtime name `alta-<10 hex>` at the address of the owner's server now, `http://127.0.0.1:<port>/mcp` (its `mcp { server, url }`; a guard round compares with the kept port, alta-server-0.1) | `alta-token.json` of the instance (its shape only, never a token), then the runtime's config |
| `automation { key, enabled?, ranWithinHours? }` | an automation of the bound runtime whose `key` is the key, else contains it (case ignored; of several, those whose owner label names the step's chart first); with `enabled`, its `state` is `on` (true) or `off` (false); with `ranWithinHours`, its `lastRun.at` is that recent (no `lastRun`: it has not run, a fail, unless its `next` run is ahead and within the hours: a job just made is not late). Not in the list: `fail`. `unverifiable` when the runtime cannot tell: its `automations` are `"unknown"`, or (with `enabled`) the state is `"unknown"` | the verb `observe` of the chart's bound runtime, through the dispatcher ([alta-runtime §3.2](alta-runtime-0.1)) |
| `module { id }` | the module is `running` on the system map, at the version installed; its check stopped at its time limit (120 s, a busy machine) is `unverifiable`, never a failure | the system map |
| `bin { name }` | the program is found where the server looks for every program; one the server knows also answers its version command (5 s at most) | the folders of [`server/lib/bins.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/bins.mjs); the output is not read |
| `file { path }` | the file exists: a path under `~/`, or `agent:<id>/<path>`, a file of an agent where the bound runtime keeps it | that it exists, never its content |
| `config { path, equals? }`, `skill { name, agent? }`, `mcp { server, url? }` | the setting is set (to that value), the skill is installed (for that agent), the MCP server is registered and on (at that address) | the bound runtime, through its adapter ([alta-runtime-0.1](alta-runtime-0.1) §4); a setting's value is never sent back |
| `runtime { id, state? }` | the runtime is `installed`, `alive` or `linked` | its adapter ([alta-runtime-0.1](alta-runtime-0.1) §4) |
| `flow { id }` | the flow (`<space>--<id>` outside the space `default`) is on this machine, valid, and approved as its files are now | the flows' folders and the approvals file |
| `need { id, chart? }` | the provider the need is bound to answers its own proof; a provider without one is always met | the release record, then that proof |

`task { id }` reads the owner's task file: a Markdown file of checkboxes under `~/` chosen with
`--tasks ~/path.md` or `ALTA_TASKS` (the demo reads [`content/demo/tasks.demo.md`](https://github.com/altasystem-ai/alta/blob/main/content/demo/tasks.demo.md)), read only, never written;
`GET /api/tasks` lists it. Task ids are `f-` and 10 hex of the sha-256 of the text. `probe { id }` is answered by
[`server/sources.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/sources.mjs) only (live probes, or [`content/demo/probes.demo.json`](https://github.com/altasystem-ai/alta/blob/main/content/demo/probes.demo.json) in demo). `answer` is never run by the
server: the renderer answers it (`answeredBy`, [`core/steps/checks.ts`](/reference/advanced/core-api/steps-checks)), as it answers the check types an app registers
for itself ([Check types of an app](#app-check-types)).

### Check types of an app {#app-check-types}

The list of check types above is the protocol's, closed (`CHECK_TYPE_IDS`, [`core/steps/checks.ts`](/reference/advanced/core-api/steps-checks)). An app adds its
own in code, at its composition points (its server, its client, the entry of the SDK that carries its formats), with
`registerCheckType` (RFC 0008 (`rfcs/0008-app-check-types.md`)); nothing from a file adds one.

| Field of `AppCheckType` | Type | Meaning |
|---|---|---|
| `type` | string | the check type, `/^[a-z][a-z0-9-]{1,31}$/`, not one of the protocol's |
| `app` | string | the app id, dotted like an extension's (`alta.world`) |
| `entry` | string | what a script imports to register it (`@altasystem/sdk/world`), named when the type is met unregistered |
| `answeredBy` | `renderer`, `server`, `renderer-or-server` | who answers it: the server never runs a `renderer` type |
| `problems(at, check)` | function, optional | the field rules of a check of this type (the rule `check.type` holds them for the protocol) |
| `sentences`, `variant`, `defaults` | optional | its sentence keys in `content/copy/<lang>/system.json` (`system.check.<type>[.<variant>]`) and the values a sentence fills when the check leaves them out |

A second registration of the same type by the same app replaces it; a protocol type, a type another app holds, or an
app id that is not dotted is refused (an exception, at start). A check whose type no app registered fails `check.type`;
when the SDK knows which entry carries it (`APP_CHECK_ENTRIES`), the message and the hint name that entry. A chart's
proof never uses an app's type (`chart.proof-check`): a proof reads the machine. An app's own types are listed with
that app's standards (the app `alta.world`: [world-standards](/world/reference/specs/world-standards)).

### Step kinds of an app {#app-step-kinds}

The protocol's step kinds are `manual`, `choice`, `check`, `action`, `command` and `link` (`STEP_KINDS`,
[`core/steps/step.ts`](/reference/advanced/core-api/steps-step)). An app adds its own the same way as its check types: in code, at its composition points, with
`registerStepKind` (RFC 0009 (`rfcs/0009-app-step-kinds.md`)); nothing from a file adds one, and a chart's install plan
never builds one.

| Field of `AppStepKind` | Type | Meaning |
|---|---|---|
| `kind` | string | the step kind, `/^[a-z][a-z0-9-]{1,31}$/`, not one of the protocol's |
| `app` | string | the app id, dotted like an extension's (`acme.notes`) |
| `entry` | string | what a script imports to register it (`@acme/notes`), named when the kind is met unregistered |
| `field` | string, optional | the field of a step that belongs to this kind: refused on a step of another kind (`<field> only on a <kind> step`); not a field of the protocol's steps, nor another kind's |
| `problems(at, step)` | function, optional | the rules of a step of this kind (its field), run by `checkStep` |
| `proof` | check, optional | what proves a step of this kind that has no `check` of its own (a check of the same app); a `provenBy` may name such a step (`stepProof`) |

A second registration of the same kind by the same app replaces it; a protocol kind, a kind another app holds, or an
app id that is not dotted is refused (an exception, at start). `checkStep` checks only the format of a kind it does not
know (a renderer may draw a kind of its own); `alta lint` refuses a kind that neither the protocol nor a registered app
knows (`step.kind`), and when the SDK knows which entry carries it (`APP_STEP_KIND_ENTRIES`), the message and the hint
name that entry. The SDK describes an app's kind with `registerStepKind(def, info)`, in its own space of the docs
(the app `alta.world`: [world-standards](/world/reference/specs/world-standards)).

### Sign-in and model checks

| Check | Passes when (read only) | Fails with |
|---|---|---|
| `signin { tool }` | the tool's status command (`status` of `SIGNIN_TOOLS`): `claude auth status --json` says `loggedIn: true` (only that field is read); `codex login status`, `gh auth status --hostname github.com`, `alta-memory-key status openai` (or `voyage`: a key is set for that provider, never read back), `alta-signin-practice status` exit 0 (their output is not read); `wacli --read-only --json auth status` says `data.authenticated: true` (only that field); `rmapi`: `read: "file"`, its pairing file exists (`~/Library/Application Support/rmapi/rmapi.conf` or `~/.config/rmapi/rmapi.conf`; never read, nothing run); `plaud recordings list --limit 1 --json` exit 0 (its output is not read): the program has no known command that reads its session without the network, so this status asks Plaud's servers for one recording, and a machine that is offline reads as not signed in ; and its provider is not known to refuse the account: every question with `live` keeps a refusal (`refused` of `~/.local/state/alta/signins.json`, never the reason), the status then says "signed in" for an account that does not work, so this check fails until the provider accepts it (asked again every 10 minutes at most) or the owner signs in again | "Claude Code is not installed on this machine…" (the tool's product name), "not signed in to Claude Code yet", or "signed in to Claude Code, but the account is refused" |
| `signin { tool, live: true }` | the status passes, then the account answers its provider now (`live` of `SIGNIN_TOOLS`): `claude -p`, `codex exec` and `agy -p` answer one short question (a call to the mind each time), `gh api user` gives a login, `alta-memory-key live` and `alta-mind-key live` find the key accepted, `rmapi account` names the account, `plaud recordings list --limit 1 --json` prints JSON (the same call as its status). Refused by the lint for a tool with no such question (`wacli`, `postgres`) and in an `alive` proof (`chart.alive-cost`). A provider not reached is unverifiable | "signed in to Claude Code, but the account is refused" |
| `signin { mind }` | the same as `tool` (`claude` or `codex`), for packs written before `tool`; a check names exactly one | as above |
| `model { mind: "claude" }` | `openclaw models status --json`: default model `anthropic/…` and a runtime route `anthropic` → `claude-cli` | the default model is not Claude, or not through the Claude Code sign-in |
| `model { mind: "codex" }` | default model `openai/…` with an OpenAI runtime route or OAuth profile | the default model is not ChatGPT (Codex), or has no ChatGPT sign-in |
| `model { mind: "local" }` | default model of a local provider (ollama, lmstudio, omlx, vllm, sglang, llama.cpp, apple-fm) | the default model is not a local one |
| `model { mind: "gemini" }` | the runtime has the Gemini API key (OpenClaw: the line `GEMINI_API_KEY=` of `~/.openclaw/.env`; the key is never read back); with `primary`, also a default model `google/…` | no Gemini API key in the runtime, or (with `primary`) the default model is not Gemini |
| `model { mind: "antigravity" }` | the Antigravity CLI is signed in (`agy login --status` exits 0) and the runtime has the plugin that runs it (OpenClaw: `acpx` in `openclaw plugins list --json`); with `primary`, a default model `acp-antigravity/…` | the CLI is not signed in, the plugin is missing, or (with `primary`) the default model is not an Antigravity one |

`primary` (RFC 0028, `true` or `false`, default `false`): with `primary: true` the rows above read the runtime's
**default** model, as written; without it the check reads only that the runtime can think with the mind (a route or a
profile for `anthropic` and `openai`, the key for `google`, a local provider serving for `local`), its default model
whatever it is. Only the bind part a chart of kind `system` generates passes `primary: true` (alta-chart §4a, "What a
binding adds"). Like every check it never returns a model name, a profile, an account or a key.

A chart's proof may write the mind as `"need:<id>"` (`model { mind: "need:mind" }`): the server reads the provider that
need is bound to (alta-chart §4a, "References"). `all { of: [ … ] }` (1 to 16 checks, never nested) passes when each
passes, fails with the first that fails (`of[<i>] <type>: <its message>`, with its reason), and is unverifiable when none
fails but one cannot be read ([`server/checks/all.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/all.mjs)). An author may declare it; the engine builds one for the step of a
chart's part: its first proof, each proof that names a need and a proof `automations`.

| Check | Passes when (read only) | Fails with |
|---|---|---|
| `permission { name }` | `openclaw nodes status --json`: the node of the Mac app (`clientId: "openclaw-macos"` or `deviceFamily: "Mac"`, the connected one first) has `permissions.<key>` true (`speech` → `speechRecognition`, `screen` → `screenRecording`, the others by their name) | "the OpenClaw app is not connected on this Mac", or "may not use … yet" |
| `browser { site }` (RFC 0038) | the agent's own browser keeps a session for the site: OpenClaw's profile `openclaw`, its Cookies database read by `sqlite3 -readonly "file:<Cookies>?mode=ro&immutable=1"`, only the columns `host_key`, `is_persistent` and `expires_utc`: at least one persistent cookie of the host or a parent domain not yet expired; for a site the runtime knows (Facebook, Instagram, LinkedIn, X, TikTok, Reddit, Google, YouTube, Pinterest, Threads), the cookie that site sets only once signed in, since a visit alone leaves others. For any other site a visit can be enough. The result's `expires` is their latest expiry. A database that cannot be read is unverifiable | "no session kept for `<site>` in the agent's browser"; never a cookie's value, nor the name of one in a result |
| `channel { id, state? }` | `openclaw channels list --json`: `chat.<id>.accounts` is not empty and the channel answers, `openclaw channels status --channel <id> --probe --json`: an account of `channelAccounts.<id>` with `linked: true` (WhatsApp) or `probe.ok: true` (a bot: the service accepts its token); an account left without a session, or holding a token well formed and false, does not count; a WhatsApp account that lets in, or answers with a pairing code, anyone but its owner (`openclaw config get channels.whatsapp --json`) fails, and so does one whose agents are not held from writing to others (the plugin `alta-link` absent or older; not running is unverifiable); a service this machine does not reach (`probe.status` null) is unverifiable, not a fail; with `state: "paired"` also `openclaw pairing list <id> --json` has no `requests`, and the server kept who was paired on it (`~/.local/state/alta/paired.json`, RFC 0041: no request waiting is not someone paired); with `state: "default"`, `openclaw config get cron.delivery --json` names that channel and a recipient (RFC 0041) | "`<id>` has no account in OpenClaw yet", "whatsapp is not linked yet", or "a pairing request still waits" |
| `channel { id, agent }` (RFC 0087) | the channel is configured, and a place of its own goes to the agent: a route of `openclaw config get bindings --json` (a group, a channel), or a topic of `channels.telegram.groups` | nothing goes to the agent there: what is written goes to the main agent |
| `channel { id, live: true }` | the same, and it answers now: a bot's token accepted (`probe.ok`), a WhatsApp session connected (`connected: true`); anything else that is set is unverifiable | as above |
| `alert { provider? }` | `~/.config/alta/alert.json` (read by the server, no program): there, mode 600, with `provider` its `channel` the provider's alert word (`telegram` → `telegram-bot`), the fields the engine's sender needs, no inline token. Never the destination nor where the token is kept | "no alert channel yet", "the alert channel cannot be used: …", or "the alert channel is ntfy, not telegram-bot" |
| `transcription { local: true }` | `openclaw infer audio providers --json`: a provider `local/…` with the audio capability is `configured`, and no provider outside `local/…` is configured or selected (OpenClaw would pick that one first); and a video model is named in `tools.media.models`. Answered by the bound runtime; a runtime without transcription answers unverifiable | "voice notes would go to an online service first", or "no transcription on this machine yet" |
| `identity` | `~/.openclaw/workspace/IDENTITY.md` has a `**Name:**` field with a name (same line or the indented line under it; OpenClaw's template hint `_(pick something you like)_` is no name): what the agent reads about itself. A name in OpenClaw's config alone does not pass | "no name in ~/.openclaw/workspace/IDENTITY.md" |

A result carries no token, e-mail, account or model name: only pass or fail and why, in words, and for a missing
program `reason: "not-installed"` (`CheckResult.reason`), which the page says in the owner's language. `reason: "outdated"` says
that what is there works and waits for the version Alta ships: an update, not a breakdown (alta-chart §13). `model` runs
`openclaw models status` once for all its checks (cached 5 s), and so do `permission` (`nodes status`) and `channel`
(`channels list`). Neither ever returns a node, an account, a sender or a code. A page can ask for every check again at once (at most
every 2 s), through its app's routes.
