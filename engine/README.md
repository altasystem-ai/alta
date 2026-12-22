# engine/ : the Alta OS engine

The scripts that install and run an owner's Alta system on a machine. Imported (files only, no git history) from the
earlier private Alta OS repository, and here under the Functional Source License 1.1,
Apache 2.0 Future License (FSL-1.1-ALv2, `LICENSE`).
The game (client/, server/, core/) is the interface; it drives this engine.

## Layout of the Alta OS repo

| Folder | What | Came from |
|---|---|---|
| `engine/lib/` | Python libraries (owner resolution, OS layer, hooks, machine steps, rhythm, manifests) | `os/lib/` |
| `engine/scripts/` | commands by purpose: `install/` (bootstrap), `run/`, `checks/`, `sync/`, `backup/`, `collect/`, `brain/`, `improve/` | `os/scripts/` |
| `engine/hooks/` | git hooks of the owner repos | `os/hooks/` |
| `engine/launchagents/` | LaunchAgent templates (`systemd --user` units are generated from them on Linux) | `os/launchagents/` |
| `engine/templates/` | owner repo seed, main workspace blocks, automation templates | `os/templates/` |
| `engine/views/alta-map` | the system map generator: `alta-map collect` writes `~/.local/share/galaxy/system-map.json`, which the game reads | `os/views/alta-map` |
| `engine/views/galaxy/` | the map's data code only (`galaxy_data.py`, `lens_data.py`, catalogue, examples, tests) | `os/views/galaxy/` minus `site/` |
| `engine/views/rhythms/` | the two rhythm pages `alta-rhythm pages` renders (used by module rhythms) | `os/views/rhythms/` |
| `engine/backup/`, `engine/events/` | backup connectors and scope, event types | `os/backup/`, `os/events/` |
| `engine/tools/daemon-memory/` | `intake-act`, `state-act` (the Daemon's memory) | `os/tools/daemon-memory/` |
| `engine/docs/` | engine reference, known issues, rhythms | `os/docs/` (3 files) |
| `engine/tests/`, `engine/install/tests/` | engine tests; `engine/tests/run.sh` runs them all | `os/tests/`, `os/install/tests/` |
| `modules/<id>/` | one chart per module (`os/workflows/<id>`) and per package (`os/packages/<id>`, now `google-tools`, `remarkable-tools`, `local-tts`): `modules/<id>/chart.json` | see `modules/README.md` |
| `agents/` | the team chart `core-agents` (`agents/chart.json`), each core agent's files in `agents/<id>/`, and `EXEC-APPROVALS-FLOOR.md` | `os/agents/` |
| `engine/chart.json` | the chart `alta-os` (kind system): its eight parts (`base`, the Mac's base programs by `setup.base`, then the seven parts of `alta-step`), the ollama service, the proofs and repairs | |

Code finds these folders through `lib/alta_owner.py` (`alta_root()`, `agents_root()`, `modules_root()`,
`has_modules()`) and reads them through `lib/alta_chart.py`, the one reader of Agent Charts
(`docs/standards/alta-chart-0.1.md`): no module, agent or index is read from any other format.

## Tests

```sh
zsh engine/tests/run.sh          # everything (about 10 minutes); --quick skips the bootstrap selftest, --only WORD filters
zsh engine/tests/run.sh --selftest core,full   # only these parts of the bootstrap selftest (core, services, full): CI runs them in parallel
```

Every test runs under a temporary HOME with fake binaries (brew, openclaw, launchctl, glab, gbrain, docker...). No
network, no sudo, nothing installed. The run fingerprints the real `~/.openclaw/openclaw.json`, `~/Library/LaunchAgents`
and `~/.config/alta` before and after, and fails if anything changed. Never run the installer or a step's `apply` on a
development machine: only through these tests.

## Install, in steps

```sh
bash engine/install-alta-os.sh                          # the base only: packages, this checkout (macOS or Linux)
python3.13 engine/scripts/install/alta-step list        # the parts, and every module and agent with its systems
python3.13 engine/scripts/install/alta-step machine plan
```

Seven parts, each its own command (`machine`, `mind`, `tools`, `memory`, `agents`, `map`, `modules`), each with `plan`, `apply`
and `check`, one JSON object out, no chaining: the contract is [`STEPS.md`](STEPS.md). The former `install.sh` (which
handed over to `alta-bootstrap install`, one run of everything) is gone; so are `--machine` and the whole run of
`alta-bootstrap`. Every module and core agent declares its systems in its chart's `support`
(`scripts/checks/alta-platforms-check`).
