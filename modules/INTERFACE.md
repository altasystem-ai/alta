# INTERFACE: how the Engine installs a module from this folder

Contract between `alta-bootstrap` (and `alta-step modules`) and the modules in `modules/`. Version 2 (Agent Charts).
Every module and package is a chart: `<id>/chart.json`, standard `alta.chart/0.2`
([docs/standards/alta-chart-0.2.md](../docs/standards/alta-chart-0.2.md)). There is no index file: the list a client
chooses from is the set of module charts in this folder. The Engine reads them with `engine/lib/alta_chart.py`, and
nowhere else.

## 1. Where the modules come from

The engine installs a module from the `modules/` folder next to it, never from a clone. In a checkout, that is this
repository. In the Mac app, it is the app's copy of Alta OS, where the server first puts the files of the version
installed when it is not the one the app carries: a folder being worked on (`alta install ./<id>`), or a newer version
of the registry ([alta-chart-extensions-0.2](../docs/standards/alta-chart-extensions-0.2.md) §16). `$ALTA_WORKFLOWS` (development and tests only, reported as unpinned) names another modules
folder.

## 2. A module's chart

```json
{
  "schema": "alta.chart/0.2", "name": "<id>", "version": "0.1.0",
  "displayName": { "en": "...", "fr": "..." }, "description": { "en": "...", "fr": "..." },
  "author": { "name": "Alta" }, "license": "FSL-1.1-ALv2",
  "questions": { "<value-id>": { "ask": { "en": "...", "fr": "..." }, "type": "text", "default": "..." } },
  "requires": ["ai.altasystem.engine"],
  "extensions": { "ai.altasystem.engine": {
    "origin": "alta",
    "support": { "platforms": [{ "os": "macos" }], "notes": { "macos": { "en": "...", "fr": "..." } } },
    "requires": { "charts": [{ "id": "alta-os", "version": ">=0.5.0" }, { "id": "<module id>", "version": "^0.1.0" }] },
    "hooks": { "<point>": { "kind": "section", "...": "..." } },
    "package": {
      "type": "alta-module",
      "scripts": { "macos": { "install": "scripts/install.sh", "check": "scripts/check.sh",
                              "checkArgs": ["--install-only"], "selftest": "tests/selftest.sh" } },
      "module": { "packages": { "<package id>": { "version": "...", "via": "..." } }, "files": {}, "provides": {},
                  "requires": { "bins": [], "paths": [], "accounts": [] } }
    },
    "parts": [{ "id": "install", "do": "workflow.install", "args": { "id": "<id>" }, "undo": "command" }]
  } }
}
```

- `name` is the folder name. The fields below, but for `questions` and `plugins`, are in
  `extensions["ai.altasystem.engine"]`. `status` (`ready` or `draft`) is optional, `ready` by default.
- `requires.charts`: `alta-os` (the Engine, `engine/chart.json`) first, then the modules installed before this one.
- `questions` ask the owner's values (dashes in ids; the Engine's `alta-hook param <id> <name>` reads them, underscores
  or dashes). The owner chooses them in Alta OS, which keeps them in the chart's release record
  (`~/.local/state/alta/charts/<id>/release.json`, field `values`); the hook commands go in `overlays/<id>/hooks.json`
  of their core repo.
- `needs` a module's programs read are bound by the owner to a provider (a voice on this machine, or online): the
  Engine's `alta-hook need <id> <need>` prints the provider of the release record (field `bindings`), or an empty line.
- `plugins`: the module's skills, as Agent Plugins in `plugins/<name>/`
  ([alta-chart-extensions-0.2 §10b](../docs/standards/alta-chart-extensions-0.2.md)). `install` copies them; the Engine reads their names in
  the plugins' folders.
- `package.scripts.<os>`: the scripts run on that system. `install` is idempotent and never deletes (archives);
  `check` is read-only and offline, prints OK / WARN / FAIL lines then END, exit 0 = no FAIL; `checkArgs` are passed
  to the check bootstrap runs (a structural check on a fresh machine); `selftest` runs with a temp HOME, no network.
- `support.platforms`: the systems it is known to work on. A system is listed only once install and check passed
  there for real; candidates go in `notes`. Bootstrap refuses a module this host is not listed for, before any write
  (exit 65).
- `package.module.packages`: the packages this module uses (kind `package` charts of this folder, installed first).

A package is a chart of kind `package`: the same `package.scripts`, no parts, and its proof is its command on the
PATH (`proofs.installed`).

`tests/charts-check.py` checks what the Engine relies on (ids, versions, requirements, packages, scripts, cycles);
`alta lint --repo` checks every chart against the standard.

## 3. `alta-bootstrap --with <id>`

1. **Resolve, before any write**: every requested id and every module it requires must have a module chart (unknown:
   exit 64, nothing written) and be `ready` (draft: exit 69); requirements are visited depth-first, a cycle is exit
   64; `install` and `check` are executable files inside `<id>/` (symlinks resolved). The result is one ordered
   list: packages first (deduplicated, in first-needed order), then modules in dependency order.
2. **Run**, after the owner phase: `plan` prints one line per package and module, nothing run; `apply` runs each
   package's install then check, then each module's install then check with its `checkArgs`; `check` runs the
   checks only. Every script runs with `ALTA_WORKFLOWS=<modules folder>` and `ALTA_ENGINE=<engine checkout>`, cwd
   its folder. First non-zero exit: FAIL line with the end of its output, stop.
3. **Record**: after a passing apply, the owner core's `MANIFEST.yaml` lists each installed module. A rerun is
   idempotent.

Exit codes: 0 ok, 1 a FAIL during apply/check, 64 unknown id / invalid chart / cycle, 65 not supported here, 69 draft.

## 4. What a module may assume

- The Engine is installed: `~/.local/bin/alta-hook`, `ALTA_ENGINE` set by bootstrap, else `engine` in
  `~/.config/alta/system.toml`. A module finds the Engine only that way, never by a relative path.
- Its packages are installed (their commands in `~/.local/bin`) before its own install runs.
- Nothing else: no owner value except through `alta-hook param <id> <name>` and hook points; no network in `check`.

## 5. Versioning

Any change to a module bumps its chart's `version` (semver). An upgrade is a new revision of its release.
