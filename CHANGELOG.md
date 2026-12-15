# Changelog

What changed for authors in the standards, the SDK, the CLI, the MCP and the docs, newest first. Each entry is
**Added**, **Changed** or **Breaking**; a breaking entry says what to change in your files. The changes of an app
built on the engine are under the app's name in each version: the docs show them in that app's space.

## 0.4.0 (next)

On npm: `npm install --global @altasystem/cli` installs `alta`, and `npm install @altasystem/sdk` adds the SDK to a
project ([Install the CLI](https://docs.altasystem.ai/start/install)). Each version is published from the
repository's CI, with a provenance statement.

### Docs

- **Added** [Install Alta OS](https://docs.altasystem.ai/start/alta-os), the desktop app `alta` installs charts through, and
  the [Quickstart](https://docs.altasystem.ai/start/quickstart), the developer path end to end: it installs the chart folder
  (`alta install ./morning-brief`) on a Mac running Alta OS, then upgrades and removes it.

### Engine

- **Changed** the hourly pulse gives each probe its own timeout (`gateway` 20 s, `autos` 30 s, `idle` and `tail` 15 s,
  `launchctl` and `disabled` 5 s; override any of them in `~/.config/alta/lifecycle.json` `pulse.probe_timeout_s`)
  instead of one shared 4 s deadline, which reported a down Gateway and an unreadable automation list on a slow Node
  start. A gateway or automations probe that times out runs once more: the anomaly stands only if the retry fails
  too, and a retry that passes adds the warning `gateway-slow` or `automations-slow`. `status.json` records each
  probe's duration in `vitals.probe_ms` (and `vitals.probe_retried_ms`). Anomaly names are unchanged.
- **Changed** the pulse and `operator-act probe tailnet` find the Tailscale CLI on the PATH, then in the macOS app
  (`/Applications/Tailscale.app/Contents/MacOS/Tailscale`), through one resolver (`lib/alta_tailscale.py`). Without a
  CLI the pulse adds the warning `tailnet-probe-unavailable` instead of skipping the probe silently, and
  `operator-act probe tailnet` prints `SKIP tailnet cli-not-found` instead of `DOWN` (runbook `gateway-or-tailnet`
  updated).
- **Added** the Operator runbook `probe-failed` for `idle-unreadable` and `automations-unreadable`: check again, wait
  one pulse, then a card for main if it lasts two pulses; never a repair.

## 0.3.0

Charts for everyone: say what a chart needs of the network, publish it in a charts repository, sign it, check it,
find it and roll it back.

### Standards

- **Added** `locality` (`local`, `local-first`, `cloud`) and `external.services` on a chart: what it needs outside
  the machine, checked against what the chart names (its locality floor). A declaration, not a firewall. See
  [Locality](https://docs.altasystem.ai/charts/concepts/locality) and
  [Declare the services your chart uses](https://docs.altasystem.ai/charts/guides/declare-services).
- **Added** marketplace metadata on a chart: `publisher`, `homepage`, `keywords`, `categories`, `icon`, `changes`;
  a licence outside SPDX is a warning (`chart.license-spdx`).
- **Added** `alta.index/0.1`, the index of a charts repository, and `alta.repos/0.1`, the repositories a machine
  reads. `alta lint` checks both (rules `index.*` and `repos.*`, JSON schemas `alta.index.schema.json` and
  `alta.repos.schema.json`). The index builder recomputes a chart's locality (`localityCheck: linted`) and its risk.
- **Added** `alta.attestation/0.1`: DSSE envelopes around an in-toto statement, signed with Ed25519 (rules
  `attest.*`). A repository index is signed the same way.
- **Added** the risk level of a chart (`low`, `medium`, `high`) with its reasons, computed from the chart and shown
  in the consent step.
- **Added** release history: every install, upgrade and rollback is a revision; a release can be pinned.
- **Changed** a value that looks like a key only counts when `sk-` starts a word: `disk-cleanup` is no longer a
  `chart.privacy-secret` finding.

### CLI

- **Added** `alta search`, `alta pull`, `alta repo add|remove|update|index|sign`, `alta attest`, `alta verify`,
  `alta rollback`, `alta chart pin|unpin|inspect` and `alta status --history`.
- **Changed** `alta template` prints the risk level, its reasons and the network lines before the plan, as the
  consent step does.
- **Changed** `@altasystem/sdk` and `@altasystem/cli` are at 0.3.0.

### UI components

- **Added** French "vous" (`register: "formal"`) and neutral words (`words: "neutral"`), set by `configure()` or on
  `<alta-provider>`. French "tu" stays the default.

### Server

- **Added** `--ui <dir>`: the server serves another interface's static files instead of `dist/`, with the same
  token, Host and Origin checks and the same routes.

### Docs

- **Added** the Marketplace and Contribute sections, the locality concept and guide, the Catalogue window guide;
  every new page's output comes from a real run.

### Alta World

- **Added** `alta.onboarding/0.3`: `only` on a quest beat shows some steps of its quest, and a step's `title` and
  `hint` give the guide's own words for it (rules `onboarding.v3-field`, `beat.only`, `beat.step-title`; RFC 0002).
  A 0.2 file reads the same. See [Onboarding](https://docs.altasystem.ai/world/reference/standards/onboarding).
- **Added** the journey: `journey()`, `createJourneyStore()`, `journeyClient()` and `proveFromGame()` in
  `@altasystem/ui-core`, the element `<alta-journey>` in `@altasystem/ui`. An interface that is not the game plays a
  guide's steps (plan, sign-in, choice, values, proof) over the same quests, with no film and no map.

## 0.2.0 (not yet released)

Agent Charts: one package format for everything Alta OS installs. See
[Agent Charts](https://docs.altasystem.ai/charts/).

### Standards

- **Added** `alta.chart/0.1`, the Agent Chart: one folder with `chart.json` that says what an agent, a module, a
  package or a pack needs (values, sign-ins, parts, proofs, repairs, the charts it requires) and how each change is
  undone. See [Every field of chart.json](https://docs.altasystem.ai/reference/standards/chart).
- **Added** repairs from a closed list (`service.restart`, `model.pull`, `gateway.recover`, …) and the owner's
  standing grant for each one. See [Repairs](https://docs.altasystem.ai/charts/concepts/repairs).
- **Breaking** `alta.item/0.1` is gone: a store item is now a chart. Move its `install`, `undo` and `verify` to
  `parts` and `proofs` (see [Coming from Helm](https://docs.altasystem.ai/charts/guides/from-helm) and
  [Package an agent](https://docs.altasystem.ai/charts/guides/agent)). The `item.*` rules and their anchors on the
  errors page are retired.
- **Breaking** `alta.catalog/0.2` and `alta.license/0.2` list charts (`charts`, with their `source`) instead of items.
- **Breaking** A machine installed before this version has no release records: reinstall it. Nothing is migrated in
  place.

### CLI

- **Added** `alta chart new`, `alta lint`, `alta package`, `alta template`, `alta install`,
  `alta upgrade`, `alta uninstall`, `alta status`, `alta repo list|search` and `alta repairs`. `alta install`,
  `alta upgrade` and `alta uninstall` print the plan; `--yes` runs it.
- **Changed** `alta check` is now `alta lint` and `alta pack` is now `alta package`; the old names still work.
- Not in this version: `alta rollback`, `alta repo add`.

### Docs

- **Added** the [Agent Charts](https://docs.altasystem.ai/charts/) section, in English and French: a
  five-minute quickstart, concepts, guides (an agent, a module, repairs, publishing, coming from Helm) and a reference.
  The home page and the quickstart start with charts.
- **Added** the [UI components](https://docs.altasystem.ai/ui/) section, in English and French: what the
  components are, a plan card on a page in five minutes, theming, secrets, and a generated page per component and
  for the tokens.

### UI components

- **Added** `@altasystem/ui-core` (the flows without DOM, the client of the owner's server, the words in English and
  French, a fake client for tests) and `@altasystem/ui` (the elements, two themes, a Tailwind preset). Private for
  now.

### Alta World

- **Added** `alta world template`: a chart's install plan as the game shows it (it was `alta template --renderer
  game`).
- **Added** the quest panel of the game, built with `@altasystem/ui`, and its page in the docs.

## 0.1.0 (not yet released)

The first version of the tools. Nothing is on npm yet: install `alta` from the repository
([Install the CLI](https://docs.altasystem.ai/start/install)).

### Standards

- **Added** executors to change the machine with the owner's agreement: connect a chat channel and approve its
  pairing, change an OpenClaw setting, install a program, sign in to a mind's own tool, name the main agent, open a
  System Settings pane. See [Executors](https://docs.altasystem.ai/reference/standards/executors).
- **Added** check types `bin`, `permission`, `channel`, `account`, `backup` and `host`, and `signin`, `model` and
  `seen` for sign-in steps. See [Check types](https://docs.altasystem.ai/reference/standards/checks).
- **Added** `alta.item/0.1`, `alta.catalog/0.1` and `alta.license/0.1` (store items, the catalog, a right of use).
- **Breaking** A check whose `type` is not in the closed list is refused (`check.type`); it used to pass, and the
  step could never be completed. Use a type of [Check types](https://docs.altasystem.ai/reference/standards/checks).

### SDK

- **Added** `@altasystem/sdk`: the types and validators of every standard, `validate` and `explain` (problems with
  the field, the rule, a fix and the page that explains it), the JSON Schemas, the skeletons of `alta new`, and
  deterministic packing (`pack`, `treeDigest`).
- **Added** for steps that do it: `actionStep`, `humanStep`, `fromInput`, `fromAnswer`, `stepProblems`, and the
  tables `executorTable`, `CHECK_TYPES`, `STEP_KIND_INFO`, `INPUT_KIND_INFO` and `HUMAN_INFO`.
- **Added** a `context` on each problem of a step that does something: where it is, which case, and what this file
  can write instead.
- **Added** `RULES`, `ruleInfo` and `ruleUrl`: every rule of `alta check`, with its summary, its fix and its page.

### CLI

- **Added** `alta new`, `alta check`, `alta pack`, `alta dev`, `alta publish` (a dry run that sends nothing) and
  `alta schemas`.
- **Added** `alta check` prints, under each problem, the fix and the link to the rule; for a step that does
  something, also `in`, `detail` and `hint`.
- **Added** `alta help --json`: every command, its arguments, options, examples and page.

### MCP

- **Added** the author MCP server, `alta mcp --author --root <dir>`: an agent scaffolds, reads, writes and checks
  content inside one folder, and nothing else. Its tools `executors`, `checks` and `step` cover steps that do it.

### Docs

- **Added** the documentation site, in English and French: a five-minute quickstart, guides, concepts, the reference
  of every standard, the [errors page](https://docs.altasystem.ai/reference/errors), recipes and troubleshooting.

### Alta World

- **Added** `alta.game/0.3` and `alta.quests/0.3`, steps that do it: a step asks for what it needs (`inputs`, seven
  kinds, `secret` among them), runs an executor of the closed list after the player agrees (`run`, with arguments
  from an input or an earlier answer), and is completed by a read-only check. A manual step says why only the player
  can do it (`human`), and may be proven by another step (`provenBy`). See
  [Make a step that does it](https://docs.altasystem.ai/world/guides/quests/do-it-step).
- **Added** `alta.onboarding/0.2`: a guide that plays the player's setup (on a Mac or hosted), a setup plan and a
  scene on a step, beats proven by the app being open or by running hosted. 0.1 guides are still read.
- **Added** `alta.cinematics/0.1` (scenes: trailer, recap, quest intro) and `alta.universe/0.1` (universe packs,
  with their art).
- **Added** quest types to `alta.game/0.2`: `daily` (with `reset`), `repeatable` (with `repeat`), `instant`,
  `repair`, `system` and `personal`, each with its reward rules.
- **Breaking** In `alta.quests/0.3`, every `manual` step needs `human` (`step.manual-reason`). Files that say
  `alta.quests/0.2` are read as before; when you move one to 0.3, add the reason or give the step a `run` and a
  `check`.
- **Changed** `alta world new quest-pack` and `alta world new mission` write `alta.quests/0.3`, with a step that
  does it.
- **Added** [Let an agent write a pack](https://docs.altasystem.ai/world/recipes/agent-writes-pack): the author MCP
  server writes a quest pack.
