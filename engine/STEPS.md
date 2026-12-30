# Alta OS in steps (engine/STEPS.md)

Alta OS installs in eight parts. Each part is its own command, run on purpose by the owner or by the game: nothing
chains, there is no "all at once" mode. Every part has the same three modes and the same JSON answer.

```
engine/install-alta-os.sh                       the base only (once per machine)
engine/scripts/install/alta-step list [--json]  the parts, their state, and every module and agent with its systems
engine/scripts/install/alta-step <part> plan|apply|check [options]
```

Run `alta-step` with Python 3.11 or later (`python3.13` on a Mac; `install-alta-os.sh` prints the exact path).

## 1. The base: `engine/install-alta-os.sh`

Installs only what the steps need to run, then stops and prints the next command:

| # | Step | macOS (Apple silicon) | Linux (systemd) |
|---|---|---|---|
| 0 | Preflight | arm64, admin user, not root, 20 GB free, `sudo -v` once (kept valid during the run) | systemd running (WSL2: `systemd=true`), not root, 20 GB free |
| 1 | Packages | Homebrew (and the Command Line Tools), `git`, `python@3.13`, `node`; PATH block in `~/.zprofile` | `git`, `python3`, `unzip`, `nodejs` from Homebrew if present, else apt or dnf (`sudo -n`); PATH block in `~/.profile` |
| 2 | Alta OS | this checkout when the script runs from one; otherwise a clone of `github.com/$ALTA_REPO` into `~/alta_system/alta-os` (pinned and verified clean when `ALTA_OS_SHA` is set), then `alta-step list` must answer | same |

Without a Terminal (the game starts it), `SUDO_ASKPASS` names `engine/scripts/install/alta-askpass`: every `sudo` is
`sudo -A` (the script's, Homebrew's installer with `NONINTERACTIVE=1`, apt or dnf), and the helper reads the password
from a named pipe its caller serves for the length of the run (never a file, an argument or the environment). The
Command Line Tools then install with `softwareupdate -i <label>`, as Homebrew's non-interactive path does (no window).

No step is run, no window opens, nothing is signed in or hosted. Re-runnable. Exit 0 = the base is there, 1 = stopped
(the FAIL line says why), 2 = usage. Environment: `ALTA_OS_DIR`, `ALTA_OS_SHA`, `ALTA_REPO`, `ALTA_MIN_FREE_GB`,
`SKIP_NODE=1`, `ALTA_ALLOW_ROOT=1` (Linux container images only: a Dockerfile build that runs as root, no sudo, no
systemd check). A future Linux Dockerfile can run it as is: `COPY . /opt/alta-os` then
`RUN ALTA_ALLOW_ROOT=1 bash /opt/alta-os/engine/install-alta-os.sh`. Tests: `engine/install/tests/install-alta-os.sh`
and `engine-pin.sh` (fakes only).

## 2. The parts

| Part | Requires | Sub-steps (ids accepted by `--steps`) | What it does |
|---|---|---|---|
| `machine` | - | H1 H2 H5 H6 R6 S4 S1 S2 | machine name (only with `ALTA_COMPUTER_NAME`), power (never sleep on AC), PATH directories, folders, OpenClaw CLI; the Engine commands in `~/.local/bin` (S4), workshop skills (S1), LaunchAgent templates lint, and an installed service whose settings are not this version's given its new file (S2: the old one archived in `~/.local/share/archive/<date>/services/`, the environment variables the owner added kept, the service loaded again once no automation runs; one that is as it should be is not touched) |
| `mind` | machine | R2 R3 R4 R7 R8 R9 R10 R11 R13 | the Daemon's model (`--model local\|claude\|codex`), Claude Code and its sign-in, OpenClaw model provider (a local model needs no sign-in: the Ollama server is registered as `models.providers.ollama` in OpenClaw's config, native URL and the `ollama-local` marker, when unset; a `--model` given moves OpenClaw's default model to that mind even when another provider still answers: local by `openclaw models set ollama/<model>`, Claude or Codex by OpenClaw's sign-in, which needs a terminal, else a `openclaw_onboard` need), main agent, Gateway service, one live inference turn (R10, apply only: the one paid call; with a local model, OpenClaw's settings for it when unset (fewer tools, kept loaded, slow answers and summaries waited for 30 minutes), then its speed on 4000 tokens: more than 3 minutes before a first answer is the need `local_slow`, settled by another `--model` or by `--slow keep`), Telegram, 1Password (only on a saved yes). Local transcription is not a sub-step: it is the module chart `local-transcription` (its model, then `transcription.connect` through the runtime) |
| `tools` | machine | H3 H4 R5 | what the first agent does without, so that it answers before they download: the CLI packages of the memory, the agents and the modules (H3), the apps (H4, `--apps`), and the OpenClaw app, a window on the same agent (R5: only where the OpenClaw CLI is installed, and only when this macOS opens the newest one, as its update feed says). A local mind brings Ollama itself (R2) |
| `memory` | machine, mind, tools | R1, S3, X, G1 | Bun and gbrain (R1); Postgres + pgvector (`--database own\|existing`, the word of the need `database` of the chart: Alta's own Postgres, in its own data folder `~/.local/share/alta/postgres`, run by its own service `ai.altasystem.postgres` (started by `alta-postgres`, which takes over the lock files a power cut leaves) on 127.0.0.1, port 5432 when free, else the next free one; or the Postgres already on the machine, to which the database `gbrain` is added and of which nothing else changes; with no word, Alta's own when no Postgres answers on the machine, and the need `database` when one does), the brain, the shared `gbrain serve`, embeddings (`--embeddings ollama\|openai\|voyage`, the word of the need `embeddings` of the chart `alta-os`: local Ollama, or a cloud API whose key `alta-memory-key` keeps; another provider migrates the brain, so the memory is indexed again, paid by the key's account for a cloud one), who ranks what the search finds (`--rerank none\|voyage`, the word of the need `rerank`: the brain's own order, or Voyage AI, which reads each search and the excerpts found; nothing is indexed again) (S3); the data add-on `supabase` only when asked (X, `--with supabase`: Docker Desktop and the self-hosted stack, next to the brain); the brain in the Gateway (G1: one scoped token in `~/.openclaw/.env`, `mcp.servers.gbrain`) |
| `agents` | mind, memory | O1-O4, O6-O8, M1, agent steps 1-8 (not filterable) | owner and `~/.config/alta/system.toml` (a file the game server wrote with only the machine's name `target` counts as none, and the name is kept; `allow_repair = true`, automatic repair on, written when absent and never rewritten: `false` turns it off; repos stay on this machine unless the owner turns hosting on), the owner core repo, the main workspace, then operator, reviewer, guardian, architect (workspace, links, Gateway entry, exec approvals, topic, automations created disabled, probe, decisions). With no Telegram group yet, O7, O8 and the agents' topic step are `SKIP`, never `FAIL`: the group is made later, from the channel's page (`channel.topics`), and nothing waits for it. `--agent ID` and `--step N` narrow it |
| `map` | agents | S5 | the system map: `alta-map collect` writes `~/.local/share/galaxy/system-map.json` (what the game reads) and its 15-min job; the vital signs (pulse) job |
| `modules` | agents | W M2 M3 Y1 Y2 | packages and workflows chosen with `--with ID,...` (W, from the charts `modules/<id>/chart.json`), task boards (M2), module automations (M3), "Daemon · rhythm" turned on once (Y1), every automation turned on once then the install marker (Y2); an apply that installed modules (W with `--with`) ends with one `alta-map collect`, so the system map shows the new modules at once |
| `upkeep` | memory | S6 S7 | what the memory does without at first, so it comes last: with local embeddings, the chat model `qwen3:8b` (5.2 GB) and gbrain's unset or keyless chat routes set to it (S6; the memory's server, restarted for it, is waited for until it answers; the lock is let go during the download, so another part can be applied meanwhile); gbrain's maintenance daemon, `gbrain autopilot --install` (S7). Its chart is `modules/memory-upkeep`, not `alta-os`: Alta OS is ready without it. Searching and remembering work before it |

With another runtime than OpenClaw (`ALTA_RUNTIME`, set by the server from the agent chosen), its own adapter installs it and
gives it its mind, so the parts do less: `machine` has no R6 nor S1; `mind` is R2 R3 R4; `tools` has no R5; G1 gives the
memory to that runtime (Hermes: `mcp_servers.gbrain`, one scoped token in `~/.hermes/.env`); `agents` is O1-O4, O6 (language,
time zone) and M1, whose blocks come from `templates/main-workspace/<runtime>/`: no core agent, no topic; `map` has no vital
signs; `modules` has no M2, M3, Y1 nor Y2.

`--steps` takes ids of the part it is given to (a group id such as `S3` covers all its sub-steps); `agents` runs as a
whole. A part's sub-steps run in the order above; in apply the part stops at its first FAIL.

## 3. Command

```
alta-step <part> plan|apply|check [--answers FILE] [--with IDS] [--steps IDS] [--slug SLUG] [--group GROUP]
                                  [--company] [--channel telegram|none] [--embeddings ollama|openai|voyage]
                                  [--rerank none|voyage]
                                  [--database own|existing] [--model local|claude|codex] [--slow keep]
                                  [--apps LIST] [--untested-platform] [--secrets-stdin]
```

- `plan` reads the live state and says what apply would do. Writes nothing (no paid model call either).
- `apply` does it. Implies `--yes` (the caller asked the owner first: show the plan, then apply). Refused with
  `blocked` while a required part has no successful apply recorded. One apply at a time (lock): `busy` otherwise.
  Asked to stop (`SIGTERM`, `SIGINT`, `SIGHUP`), it stops the part and the programs the part runs, answers `fail` and
  records nothing; the same command goes on from there. An install that downloads is tried again when it fails, after
  each pause of `ALTA_RETRY_PAUSES` (seconds, `5,20,45`), then it is a `FAIL`: a part whose program is missing is never
  recorded as applied. Only what a part does without stays a `WARN` (a desktop app, a power setting).
- `check` verifies; a difference is `drift`. Read-only.
- Always non-interactive: nothing is read from the terminal. A question the run cannot answer is a `need`; answer it
  in `--answers FILE` (JSON, or TOML for a `.toml` file; keys: slug, group, company, display_name, language,
  timezone, default_model, telegram, channel, embeddings, rerank, database, hosting; no secret ever) and run the same command again.
- `--with` takes module ids in `modules` and the add-on `supabase` in `memory`; anywhere else it is a usage error. `ALTA_HOSTING=later` is set when unset: the owner's repos stay on this machine.
- `--apps` (the `tools` part only) names the apps of H4: `tailscale-app`, `google-chrome`, `obsidian`, separated by commas, or `none`. Without it, all three.
- The human report reaches stderr line by line while the part runs (alta-step streams alta-bootstrap's report), so a
  caller can show live progress; the JSON object still comes once, at the end, on stdout. Each sub-step starts with a
  line `== step <id>` (its id as in the table above; the agents part says `O1`, `M1`, `O7`, then `1` to `8` for each
  agent), before its own report lines: a caller knows what is going while it works (the game's phases). That line is
  never in the JSON report.
- `--secrets-stdin`: the only way a secret reaches a part from a program (the game). Standard input holds JSON lines
  `{"name": N, "value": V}`, N being `TELEGRAM_BOT_TOKEN` (agents, O8 topics). alta-step reads them once and hands
  them to alta-bootstrap on its own standard input; never in an argv, the environment, the answers file, a log or the
  report. The token stays in memory for O8. Another name, a line that is not JSON, or an empty or multi-line value:
  `usage` (64), the value never echoed.
- The key of a cloud embeddings provider is not a secret of a part: `alta-memory-key set openai|voyage` (an Engine
  command, linked in `~/.local/bin` by S4) reads it on its standard input and stores it as `<provider>_api_key` in
  gbrain's own config file (`~/.gbrain/config.json`, or under `$GBRAIN_HOME`, mode 600, every other key kept; created
  with that key only when the brain does not exist yet: `gbrain init` keeps it); `alta-memory-key status
  openai|voyage` exits 0 when a key is set and prints nothing. The game's sign-in tools `openai` and `voyage` run it.
- The password of a Postgres already on the machine is not a secret of a part either: `alta-database set` (an Engine
  command, linked by S4) reads on its standard input the password of the role `postgres`, or `<role>:<password>`,
  uses it once to create the role `alta` with a password made on the machine (and, for the extensions only a
  superuser creates, the template database `alta_template`), keeps the made one in the owner's keychain (service
  `alta-database`; Linux: `~/.config/alta/database.key`, mode 600) and writes the address file
  `~/.config/alta/database.toml` (mode 600: provider, host, port, role, and `password = "keychain"`; never a
  secret). The typed password is not kept. `alta-database status` exits 0 when that Postgres lets Alta in and
  prints nothing; `found`, `check`, `create`, `url` and `env` are in the command's own header. The sign-in tool
  `postgres` runs `set` and `status`.
  The memory part with `--embeddings openai|voyage` and no key set stops with the need `openai_key` or `voyage_key`,
  and so does `--rerank voyage` with no Voyage AI key.
  The memory part stops with the need `database` when a Postgres answers on the machine and no `--database` is given,
  and with the need `postgres_password` when `--database existing` meets a Postgres that asks for a password and
  `alta-database set` has not run.
- `--untested-platform` runs a part on a system it is not listed for (section 5): the future Linux image's tests.
- `alta-step list [--json]` reads only: parts (requires, sub-steps, applied or not), modules and agents with their
  platforms (from their charts) and whether this host can take them.

The underlying engine command is `alta-bootstrap plan|apply|check --part <part> [--steps IDS] ...` (same options,
human report, `--json` for its own object). Without `--part` it refuses (exit 64): there is no whole run any more.

## 4. JSON answer (stdout, one object; the human report goes to stderr)

`alta-step <part> <mode>`, schema `alta.step/1`:

```json
{
  "schema": "alta.step/1",
  "part": "memory",
  "mode": "plan",
  "status": "diff",
  "exit": 0,
  "host": {"os": "macos", "arch": "arm64"},
  "requires": ["machine", "mind", "tools"],
  "missing": [],
  "platforms": {"os": ["macos"], "notes": {"linux": "..."}},
  "steps": [{"kind": "DIFF", "where": "S3 postgres", "text": "install postgresql@18 + pgvector"}],
  "need": null,
  "needs": [],
  "ask": [],
  "summary": {"diff": 1, "fail": 0, "warn": 0},
  "engine": {"root": "/Users/me/alta_system/alta-os", "version": "v0.1.0-3-gabc1234"}
}
```

| Field | Meaning |
|---|---|
| `status` | `ok` nothing to do / done; `diff` plan found work; `drift` check found a difference; `need` an answer is missing (see `need`); `blocked` a required part is not applied (see `missing`); `unsupported` this host is not listed; `fail` a step failed; `busy` another apply runs; `usage` bad arguments; `engine` the engine itself did not answer |
| `steps[]` | every report line: `kind` OK, DIFF, WARN, FAIL, NOTE, SKIP, NEED; `where` the sub-step; `text` |
| `need` / `needs[]` | `{key, question, ...how to answer}`: the first, and all of them |
| `ask[]` | owner values the plan would record, with their defaults (agents part) |
| `requires` / `missing` | the parts this one needs / those without a successful apply |

Exit codes: `0` ok or diff, `1` drift or fail, `2` engine, `3` need, `4` blocked, `5` unsupported, `64` usage,
`75` busy. A successful apply writes `~/.local/state/alta/steps/<part>.json` (`{part, status: "ok", at, engine,
summary, inputs}`): what `blocked` and `list` read. `inputs` keeps what the part was applied with: the value of
`--model`, `--channel`, `--embeddings`, `--rerank`, `--database` and `--slow` when given (`{"model": "local", "channel": "none"}`, `{}` without them), never a secret
(`mind` applied again with the same local model keeps its `--slow keep`); a
caller compares it with what it would pass now (the server's `part { id, inputs }` check), and a part applied with
another value is to apply again. Nothing else is recorded between parts.

`alta-step list --json`, schema `alta.steps/1`: `{schema, host, engine, parts: [{id, title, requires, steps, what,
platforms, supported, applied: {at, engine} | null}], modules: [{id, kind, path, summary, platforms, supported, why}],
agents: [...]}`.

## 5. Platforms

Every module chart (`modules/<id>/chart.json`) and the core agents' chart (`agents/chart.json`) declares where it
works in `support`; `lib/alta_chart.py` turns it into the platforms table `lib/alta_platforms.py` checks:

```json
"support": {
  "platforms": [{ "os": "macos", "arch": ["arm64"] }],
  "needs": ["keychain"],
  "notes": { "macos": { "en": "Tested on macOS (Apple silicon) only.", "fr": "Testé sur macOS (Apple silicon) seulement." } }
},
"package": { "type": "alta-module", "scripts": { "macos": { "install": "scripts/install.sh", "check": "scripts/check.sh" } } }
```

Rule: a system is listed only once its install and check passed there for real. Candidates go in `notes`.
`engine/scripts/checks/alta-platforms-check` validates every manifest (exit 1 on a missing or invalid table;
`engine/tests/test_manifests.py` proves a chart without a platform is refused). `alta-bootstrap` refuses a module
this host is not listed for before any write (exit 65, `unsupported`), and runs that system's scripts.

The parts themselves are listed for macOS only. `lib/alta_platform.py` has a Linux path (apt or dnf, systemd
`--user` units, secret-tool) tested against fakes only (`engine/tests/test_platform_linux.py`): on Linux a part answers
`unsupported` unless `--untested-platform` is given.

Modules and agents today:

| Module / agent | Systems | Arch | Needs | Why not elsewhere |
|---|---|---|---|---|
| briefing | macOS | any | - | Chrome headless path and tablet delivery are macOS; Linux not tried |
| alta-architecture | macOS | any | - | installed into a project's folder (Python 3.9 or later, git); Linux not tried |
| email | macOS | any | - | the Google access is in the macOS Keychain |
| external-drive-ingest | macOS | any | local-device | diskutil, tmutil, launchd StartOnMount: macOS by design |
| flows-inngest | macOS | any | - | three LaunchAgents; Linux candidate (systemd user services), never run there |
| google | macOS | any | - | Linux candidate (no macOS call itself; its package keeps the token in the Keychain) |
| ipad | macOS | any | local-device | iCloud Drive: macOS by design |
| library | macOS | any | - | needs Python 3.10 or later and the flows of Alta OS; Linux not tried |
| local-transcription | macOS | any | - | Linux candidate (whisper.cpp is built there by the tools part), never run there |
| local-voice | macOS | arm64 | audio | MLX (Apple silicon only) |
| memory-upkeep | macOS | any | - | installed by the part `upkeep` of `alta-step` |
| owner-voice | macOS | any | - | Linux candidate: installed and checked there by hand, never used there |
| people-digest | macOS | any | - | Linux candidate (stdlib Python + wacli), never run there |
| rhythms | macOS | any | - | Linux candidate, never run there |
| remarkable | macOS | any | - | needs the package `remarkable-tools` |
| remarkable-channel | macOS | any | - | LaunchAgent; needs the module `remarkable` and uv |
| package `google-tools` | macOS | any | keychain | gog keeps the refresh token in the macOS Keychain |
| package `library-tools` | macOS | any | - | the commands also run on Linux; never installed there |
| package `local-tts` | macOS | arm64 | audio | MLX TTS server |
| package `remarkable-tools` | macOS | any | - | rmapi + macOS `stat` + Homebrew |
| agents operator, reviewer, guardian, architect | macOS | any | - | launchd jobs; the Linux path is tested against fakes only |

## 6. Tests

`zsh engine/tests/run.sh` (temporary HOME, fake binaries, no network; fails if the real `~/.openclaw`,
`~/Library/LaunchAgents` or `~/.config/alta` changed). The contract above is `engine/tests/test_steps.py`; the parts
inside `alta-bootstrap` are its `selftest`; the machine library is `engine/tests/test_bootstrap_machine.py`.

## 7. A clean start on a machine that already has an install: `alta-fresh-start`

```
engine/scripts/install/alta-fresh-start plan|check [--json]
engine/scripts/install/alta-fresh-start apply [--backup <name>] [--json]
engine/scripts/install/alta-fresh-start restore <backup> [--json]
engine/scripts/install/alta-fresh-start mark --by base|machine [--json]
```

`plan` names the backup folder apply will make (`backup`: a free `<UTC time>` name, or the folder of a stopped run
to resume). A caller that showed it passes it back with `--backup <name>`: apply makes that exact folder, and refuses
(`fail`, nothing changed) when it already exists or when a stopped run waits in another one. Without `--backup`,
apply names the folder itself.

Before the parts, on a Mac that already runs OpenClaw and Alta OS, the owner may set that install aside and start
clean. Nothing is deleted: everything moves into `~/Alta Backups/<UTC time>/` (outside `~/alta_system`), on the same
disk (a rename; a move across disks is refused, never a copy then a delete). Same JSON answer as `alta-step`
(`alta.step/1`, part `fresh-start`, same exit codes) plus `found` (the inventory), `kept`, `backup`; the report on
stderr, one line per action, `where` the stage: F1 inventory and backup folder, F2 services, F3 database, F4 files,
F5 marker (R1 to R4 for restore).

What a previous install is (the inventory rule):

| What | Where | apply |
|---|---|---|
| Services | `~/Library/LaunchAgents/ai.altasystem.*.plist`, `ai.openclaw.*.plist`, `com.gbrain.autopilot.plist`, and those labels loaded in `launchctl list` without a file | the OpenClaw app asked to quit (`osascript`, only when it runs), `openclaw gateway stop` (its own command, when there is an `ai.openclaw.*` service), then `launchctl bootout gui/<uid>/<label>` for each; a label still loaded afterwards stops the run |
| The brain's database | the database `gbrain` of the Postgres the memory part uses, on 127.0.0.1 at the port of the address file (`alta-database`), else 5432; no other database is looked at | `pg_dump -Fc` into `databases/gbrain.dump` (0600), then `ALTER DATABASE gbrain RENAME TO gbrain_before_fresh_<time>`: never dropped. A program the stopped services started may still hold it while it finishes (gbrain's jobs worker waits up to 30 s for its job): its sessions are ended and the rename tried again every 2 s, 60 s at most (`ALTA_FRESH_DB_WAIT`); past that, apply fails with Postgres's reason and the next apply resumes. Postgres installed but not answering: apply refuses before any change |
| Folders | the runtime's home (`engine/lib/alta_runtime.py`: the folder `ALTA_RUNTIME_HOME` names, else `~/.openclaw`, or `~/.openclaw-<profile>` with `ALTA_RUNTIME_PROFILE`; all but the manifest's `bin`, where OpenClaw's own installer may put the program), `~/.config/alta`, `~/.local/state/alta` (the parts' markers), `~/.local/share/alta` (all but `secrets`: the owner's own keys, such as signing keys, that a new install does not make again; and the files of the app server that runs the command, `server.json` (its address and token, read by the CLI and the guard) and `world/` (its runs journal): they are the app's, not the install's), `~/.local/share/galaxy`, `~/.gbrain` | moved to `home/<same path>` in the backup; then the game server's own keys of the moved `system.toml`, `target` (the machine's name) and `world` (where the guard finds the game), are written back alone in a new `~/.config/alta/system.toml` (600), so the machine keeps its name and its guard |
| LaunchAgent files | the plists above | moved to `home/Library/LaunchAgents/` |

Kept, listed in every answer: Homebrew and its services (Postgres runs on), the openclaw program and the OpenClaw
app, Ollama and its models, Claude Code and its sign-in, the Keychain, `~/.local/bin` and the PATH block (the next
install points them at itself), and `~/alta_system` as a whole. The paths `engine`, `os_repo` and `workflows` of
`~/.config/alta/system.toml` are reported (`found.owner_paths`) and never moved: they sit in `~/alta_system`, the
owner's own folder (repositories with their history, the engine copy that may be running this very command); the
next install reuses them. No other file is read in `system.toml`, and no secret anywhere (`~/.gbrain/config.json` and
the runtime's `.env` are moved, never opened).

- `plan` reads only: `launchctl list`, the folders (sizes by `lstat`, 20 s at most), `pg_isready` and two `SELECT`s.
  Nothing found: `ok` ("already clean"); else `diff` with one line per action.
- `apply` writes `manifest.json` (schema `alta.fresh-start/1`: what came from where, each item marked done as soon as
  it is) and `README.txt` first, then F2, F3, F4. One apply or restore at a time (`~/Alta Backups/.fresh-start.lock`,
  `busy` otherwise). After a crash the next apply resumes the backup whose manifest still says `running`. Done, it
  writes the marker `~/.local/state/alta/fresh-start.json` (`{schema, status: "done", at, backup}`). On a clean
  machine apply only writes the marker (and an empty manifest).
- `mark --by base|machine` (any system): the clean-start note, `{schema, status: "done", at, clean: true, by}`, no
  backup. Written only on a machine with no previous install (the signs of `check`), never over one, never twice; it
  never fails its caller. The first part of the install that writes runs it before anything else: the base
  (`engine/install-alta-os.sh`, in shell, before the packages: the same signs) and `alta-step machine apply` (the first
  part that writes in a hosted world, where the base is not a step of the game). Without it, the machine's own new
  install would later read as a previous one.
- `check` (the step's proof, also the server check `fresh`): passes only with a marker: a backup's (its folder holds
  a manifest) or the clean-start note. So it passes right after apply or the base and stays passed once the new
  install recreates the runtime's home. Without it, `drift`: rule `active` with what is active (an install
  LaunchAgent file, OpenClaw state in the runtime's home, `~/.config/alta/system.toml` unless it sets only the game
  server's own keys, `target` and `server_dir`, a part marker in
  `~/.local/state/alta/steps`), or rule `unmarked` on a clean machine not noted yet (the server's check says `unverifiable` then: neither passed nor failed,
  so the game offers the fresh start first only when a previous install is found). Files only, no program.
- `restore <backup>` (the undo; the backup's folder name or path): sets aside first, into `<backup>/replaced-<time>/`,
  whatever a newer install made (the same stop, dump and rename, `gbrain_replaced_<time>`, and moves), then moves
  every item back (a folder moved whole whose place now holds children apply never moves, such as `~/.openclaw/bin` or
  `server.json`: entry by entry, beside them), renames the database back, and `launchctl bootstrap`s the services that ran before. The newer
  state carries its marker away, so `check` reads the old install again.

Environment (tests): `ALTA_FRESH_BACKUPS`, `ALTA_FRESH_LAUNCHCTL`, `ALTA_FRESH_OPENCLAW`, `ALTA_FRESH_OSASCRIPT`,
`ALTA_FRESH_PG_BIN`, `ALTA_FRESH_PG_PORT`, `ALTA_FRESH_UID`; `ALTA_FRESH_SANDBOX=1` refuses a HOME or a backups folder
that is not temporary and every program not named by its variable. macOS only (`unsupported` elsewhere). Tests:
`engine/tests/test_fresh_start.py`, against the fakes of `tests/fakes/bin`.
