# Modules (Alta OS)

Every optional Alta module, and the packages they use. Each folder is one chart: `<id>/chart.json`
(`alta.chart/0.2`, [docs/standards/alta-chart-0.2.md](../docs/standards/alta-chart-0.2.md)), kind `module`,
`package`, `agent` or `team`. The engine reads only the modules and the packages; an agent or a team is installed by
its chart's parts (`agent.create`), never by the engine. A client turns each module on or off; the list they
choose from is the set of module charts here.
`alta-bootstrap --with <id>` (or `alta-step modules`) installs one, with what it requires, from this checkout. The
contract with the Engine is [`INTERFACE.md`](INTERFACE.md); the Engine reads the charts with
`engine/lib/alta_chart.py`. The packages `google-tools`, `remarkable-tools`, `library-tools` and `local-tts` are named so no id is
used twice (`google` and `remarkable` are modules).

## Taxonomy

Alta System has six kinds of things. The question that sorts them: does **every** client have it, and is it Alta glue
or a standalone piece?

| Kind | Where | Who has it | What it is |
|---|---|---|---|
| **Engine (core)** | Alta OS (this repository) | every client | What every Alta system runs: bootstrap, the core agents (operator, reviewer, guardian, architect), checks, hooks (`alta-hook`), backup, views. No optional workflow ships inside the Engine. |
| **Modules** | `modules/<id>/` (this folder) | the clients who turn them on | Alta glue around packages, apps and the Engine: skills, commands, automations, owner hook points. Each declares its dependencies and has its own `version`, raised at every change of its folder (CI checks it). |
| **Apps** | `alta-system/apps/<id>` | per device | A program installed on a device (e.g. `android-app`). A workflow may name the apps it needs. |
| **Agent templates** | `alta-system/agents/<id>` | per client choice | An optional agent (charter, tools, automations), pinned by tag (e.g. `video-editor`, `project-manager`). The core agents live in the Engine. |
| **Internal tools** | `alta-system/tools/<id>` | the Alta team only | Shared tools for the Alta team and operations. **Never installed at a client.** |

Rules that follow:

- A workflow may depend on packages, other workflows, apps and agent templates. A package never depends on a
  workflow or on Alta.
- Owner-specific values never live here. A workflow reads them through the Engine's `alta-hook` (params and hook
  points declared in its `chart.json`): the values chosen in Alta OS (the chart's release record) and the hook
  fillers of the owner's core repo (`overlays/<id>/hooks.json`). This repo is shipped to
  every client: no owner name, chat id, path or secret.
- The module charts of this folder are the list.

## Layout

```
INTERFACE.md              how alta-bootstrap resolves and installs a module from this folder
<id>/chart.json           the chart: kind module, package, agent or team, version, questions; hooks, support, required charts in the engine's extension,
                          package.scripts (install / check / checkArgs / selftest per OS)
<id>/plugins/<name>/      an Agent Plugin: plugin.json, skills/<skill>/SKILL.md (its skills and MCP servers, readable elsewhere)
<id>/scripts/install.sh   idempotent; links commands into ~/.local/bin, copies skills; never deletes (archives)
<id>/scripts/check.sh     read-only, offline; prints OK / WARN / FAIL lines then END; exit 0 = no FAIL
<id>/tests/selftest.sh    temp HOME, no network
tests/charts-check.py     the charts against the folders (ids, versions, requirements, packages, scripts, cycles)
tests/run.sh              charts check + every selftest
```

The install of a module in a fresh HOME is tested by `engine/tests/test_bootstrap_full_workflow.py`, offline.

## Modules

| id | status | depends on |
|---|---|---|
| `ipad` | ready | none |
| `google` | ready | package `google-tools`; a Google account connected once |
| `email` | coded, not tried with a real account | module `google`, allowed to send mail (package `google-tools`) |
| `people-digest` | ready | none |
| `remarkable` | ready | package `remarkable-tools` (`>=0.2, <0.3`) |
| [`remarkable-channel`](remarkable-channel/README.md) | coded, tried on the fakes | module `remarkable` (a paired tablet), uv |
| `briefing` | ready | where the written briefs go (value `delivery-target`): module `remarkable`, `ipad` or `email`; module `local-voice` when the audio briefs are read on the machine (value `audio`); optional `people-digest`, `health-watch`, `plaud-pull` |
| `external-drive-ingest` | ready | Python 3; macOS StartOnMount LaunchAgent imports external storage media, no private packages |
| `rhythms` | ready (needs an Engine with `alta-rhythm`) | none; the Engine's automation "Daemon · rhythm" runs its skills |
| `local-transcription` | ready | whisper-cli from the machine part of Alta OS; the runtime turns it on (`transcription.connect`) |
| [`owner-voice`](owner-voice/README.md) | coded, measured on real recordings on a Mac | ffmpeg and uv (the machine part of Alta OS) |
| `local-voice` | ready, Apple silicon only | package `local-tts` |
| `memory-upkeep` | ready | the memory part of Alta OS |
| `flows-inngest` | ready | node and Homebrew (the machine part); Valkey from Homebrew for its queue, unless the machine has it or a Redis; the machine's database (the need `database`, which the memory part sets up): Inngest gets a database of its own in it |
| `library` | ready | package `library-tools` (`>=0.3, <0.4`; Python 3.10 or later); the flows of Alta OS; a model for its three agents (`librarian`, `library-reader`, `library-reviewer`) |
| [`alta-architecture`](alta-architecture/README.md) | ready, once per project | a space with the role `cto` (the chart `cto`); a model, and a second one that checks |

## Agent charts

An agent chart (kind `agent`, or `team` for several agents) is installed by the owner's server, once per space, never
by `alta-bootstrap`. Its part `agent.create` creates the agent in the runtime, with the chart's own skills
(`agents[].skills`, RFC 0027). `tests/charts-check.py` checks its id and version, and the engine's readers leave it out of the modules.

| id | status | needs |
|---|---|---|
| [`team-lead`](team-lead/README.md) | ready | a model and a channel; the flows of Alta OS with Inngest (`flows-inngest`) for the weekly report and the questions to the owner. The lead of a space (`space.roles.lead`) |
| [`cto`](cto/README.md) | ready | a model; a lead in its space (`space.requires: ["lead"]`). It holds the role `cto` |
| [`marketing-machine`](marketing-machine/README.md) (a team) | ready | a model and a channel; the flows of Alta OS with Inngest (`flows-inngest`); a lead in its space (`space.requires: ["lead"]`); for each mission turned on, its accounts (Search Console, Meta, the AI assistants' keys, a site to write to) |
| [`social-media`](social-media/README.md) | ready | a model and a channel; the flows of Alta OS with Inngest (`flows-inngest`); a lead in its space (`space.requires: ["lead"]`); an Android phone per account (RFC 0036), linked to the machine with adb (`--allow-phone-files`); for the daily report and watch, a Meta token and YouTube keys; `local-transcription` for the hooks |
| [`sales`](sales/README.md) | ready | a model; the flows of Alta OS with Inngest (`flows-inngest`); a lead in its space; a Google account connected for the replies and the sending |
| [`video-editor`](video-editor/README.md) | ready | a model; the flows of Alta OS with Inngest (`flows-inngest`); a lead in its space; `ffmpeg` |
| [`doctor`](doctor/README.md) | ready | a model and a channel. An adviser in Chinese medicine, qigong, Ayurveda, acupuncture and herbs; not a physician |
| [`ideation`](ideation/README.md) | tried on the fakes | a model; Telegram or WhatsApp; `local-transcription` for the words of a video, a voice for the answers (`local-voice`, or an OpenAI or ElevenLabs key) |
| [`paperwork`](paperwork/README.md) | played with a test mail server, a real OpenClaw browser and a test site, the agent's answers written by hand; not tried with a real model or a real Xolo account | a model; the flows of Alta OS with Inngest (`flows-inngest`); an app password for each mailbox; Xolo and Cloudflare signed in in the agent's browser |
| [`data-broker-opt-out`](data-broker-opt-out/README.md) | played to the end on a real macOS (a VM) with OpenClaw and Claude, for an invented person, with test sites and a test mailbox; no real company asked | a model; the flows of Alta OS with Inngest (`flows-inngest`); an app password for the mailbox the requests leave from |
| `spirit-guide` | ready | a model; a channel for the morning and evening messages. Its skills carry the dates of the moon, computed by the Engine's `alta_rhythm` (`tests/lunar-table.py`) |
| [`memory-wiki`](memory-wiki/README.md) | import, answers and a Plaud transcript played on a real machine with an invented sample; the followed sources, ElevenLabs and the comparison only on the fakes | a model; the flows of Alta OS with Inngest (`flows-inngest`); the memory part of Alta OS (gbrain) for the index; `unzip`, and `ffmpeg` for recordings; `local-transcription` or an ElevenLabs key to put recordings into words |

`draft` means listed but refused by `alta-bootstrap` until its dependencies are released.

## Working on this repo

- The pull request, the checks and the review are in [CONTRIBUTING.md](../CONTRIBUTING.md).
- Raise the `version` of `<id>/chart.json` with every change of a file in `<id>/`: CI refuses the pull request
  otherwise (`scripts/ci/check-chart-versions.mjs`).
- Run `zsh modules/tests/run.sh` (the engine is this checkout's; `ALTA_ENGINE=<engine folder>` names another).
- A new module: add `<id>/` with the files above (`alta chart new` writes a chart to start from), then run
  `alta lint --repo` and `tests/run.sh`.

### Bundled local speech synthesis

The package `local-tts` is in this folder, like `remarkable-tools`: bootstrap runs it from here, never clones it.
See [local-tts](local-tts/README.md) for install, configuration and offline selftest. The TTS server, model weights
and owner reference audio are not included.
