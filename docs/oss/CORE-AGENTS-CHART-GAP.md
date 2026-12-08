# The core agents and the chart protocol: what is declared, what is not yet

The chart `core-agents` (`agents/chart.json`) describes Alta's four internal agents: Guardian, Operator, Reviewer and
Architect. The goal is that they use the chart protocol (`docs/standards/alta-chart-0.1.md`) end to end, like any
team chart an author would write. This page lists, row by row, where they stand, which files and which engine code
are involved, and a decision for each row:

- **done**: changed in this repository, checked by `alta lint agents` and the tests named in the row.
- **safe, next**: can be done without a real machine, but needs a choice or a change outside `agents/` first.
- **needs a real machine**: changes what the engine does on a Mac; only an install on a real machine (with the
  owner) can confirm it.

Nothing here changes what the engine installs today. The engine still installs the team with
`alta-step agents apply` (the `agents` part of the chart `alta-os`), which runs `alta-bootstrap` agent steps 1 to 8.
The chart is installed in the protocol's sense by the game's quest `core.team` (`from: { chart: "core-agents", needs,
ready }`): its consent writes the release record, so the machine's document lists the chart and its four agents are
its own, not `outside`; its ready proofs show the agents the part `agents` of `alta-os` made.

## Summary

| # | Subject | Decision |
|---|---|---|
| 1 | `ready` proof | done |
| 2 | `alive` proofs | done (the cheap ones); whether they pass on a live system: needs a real machine |
| 3 | `automations[]` and `wake` | done (declared next to the engine block, both read, a test proves they agree) |
| 4 | Trigger automations: their period | safe, next (the standard has no field for it) |
| 5 | Automation files: `automation/` and `automations/` | done for the declaration (links); the rename: needs a real machine |
| 6 | Exec allow-list: `exec-approvals.json` and `permissions.exec.allow` | done (a test proves they agree); single source: safe, next |
| 7 | `locality` and `external` | done |
| 8 | Telegram connection (`signins`) | needs a real machine |
| 9 | Model choice (`values`) | safe, next |
| 10 | Install by parts (`agent.create`, `automation.enable`) | needs a real machine |
| 11 | Hooks at chart level | safe, next |
| 12 | The `engine` object | needs a real machine (after rows 4, 10 and 11) |
| 13 | Scripts inventory (`*-act`, `reviewer-*.sh`) | done for what the agents run; the rest: safe, next |
| 14 | `privacy` | safe, next (blocked by a false positive of the privacy rule) |
| 15 | The Architect's automations | done (stay in `alta-os`, written down) |
| 16 | The Architect's review gate | not part of the chart (written down) |

## 1. The `ready` proof

- **Before**: `proofs.ready` was `[{ "type": "part", "id": "agents" }]` and `parts` was empty. The proof is not
  broken: the `part` check (`server/checks/part.mjs`) reads the engine's part markers
  (`~/.local/state/alta/steps/<part>.json`), and `agents` is a part of the chart `alta-os` (`engine/chart.json`), the
  one that installs this team. It says "the install step ran", not "the agents are there".
- **Now**: `ready` is one `agent { id }` check per agent (`server/checks/agent.mjs`: the agent is in
  `openclaw agents list --json`). The part marker moved to `installed`, which is what it proves.
- **Engine code**: none reads `proofs` (only the server's check runner).
- **Decision**: done. Checked by `alta lint agents` and `tests/core-agents-chart.test.ts`.

## 2. `alive` proofs

- **Before**: none. The Guardian and the Operator watch the system with their own programs (`guardian-act`,
  `operator-act`, `pulse.py`), outside the protocol.
- **Now**: cheap proofs only (`chart.alive-cost`): each agent is still in OpenClaw's list (every hour), and the two
  cron automations that matter most ran in the last 26 hours (Guardian night plan, Reviewer daily review; every 6
  hours). No repair is declared: a failure asks the owner.
- **Open**: the `automation` check matches a word of the automation's name in the system map, so the proofs name the
  display title (`guardian · night plan`). Whether the map carries `last_run_at` for these jobs on a live system is
  not observed here. The trigger automations (every 5 or 10 minutes) are left out on purpose: a trigger that does
  not fire is not a run, so `ranWithinHours` would fail on a healthy day.
- **Decision**: done for the declaration; the result on a live system needs a real machine.

## 3. `automations[]` and `wake`

- **Before**: each agent's `engine.wake.automations` listed its automations by display title, with free text
  (`night_plan`, `on_budget`, `on_card`); `automations` at chart level did not exist.
- **Now**: `automations[]` declares the seven automations of the agents' own folders, one key each
  (`<agent>-<file>`, for example `reviewer-daily`), with an English and a French title (the English title is the
  engine file's `displayName`), the schedule (`cron` with `tz: "owner"`, or `trigger`), the message file and
  `spends: "model"`. Each agent's `wake` names its keys. The `engine.wake` block stays as it was.
- **Engine code**: `engine/lib/alta_chart.py` `agent()` now also returns `automations`: the declared ones of that
  agent, with the engine's key (`alta:agent-<id>:<file>`, the `declarationKey` of `alta-bootstrap` step 6), the
  title and the template file. Nothing in the engine uses it yet; `alta-bootstrap` step 6 still globs
  `agents/<id>/automation/*.json`.
- **Tests**: `tests/core-agents-chart.test.ts` (every automation file is declared, every declaration has its file,
  schedules and titles match the engine files); `engine/tests/test_core_agents_chart.py` (the declared list and
  `engine.wake` name the same automations for every agent).
- **Decision**: done.

## 4. Trigger automations: their period

- The engine files of `guardian over-budget` (every 10 min), `operator pulse-anomaly` (every 5 min) and `operator
  disk-cleanup` (every hour) have both a period and a trigger script. The standard's `schedule` is exactly one of
  `cron`, `daily`, `every`, `trigger`, so the chart says `trigger` and the period stays in the engine file.
- **Change proposed** (in the standard, not in `agents/`): allow `{ trigger, every }` together ("evaluate the
  trigger every 10 minutes"). It touches `core/charts/chart.ts` and the standard page.
- **Decision**: safe, next.

## 5. Automation files: `automation/` and `automations/`

- **Before**: `agents/<id>/automation/<file>.json` (OpenClaw's job shape, `@file` references, `{{name}}` marks),
  with `<file>.message.md` and `<file>.trigger.js`. The standard wants `automations/<key>.message.md` and
  `automations/<key>.trigger.js` at the chart root.
- **Now**: `agents/automations/` holds relative links to the engine's files (`reviewer-daily.message.md ->
  ../reviewer/automation/daily.message.md`). There is one copy of each text; the links stay inside the chart folder
  (`chart.path` accepts them). The engine does not read `agents/automations/` (its globs are
  `agents/*/automation/*.json`).
- **Not done**: renaming `automation/` to `automations/` and dropping the job JSON for the chart fields. The engine
  reads those paths in `alta-bootstrap` (`automation_templates`, `template_for_key`), `engine/lib/automation_templates.py`
  and the owner's merge guard (`test-automation-path-at-merge.sh`); live jobs carry their `declarationKey`.
- **Decision**: declaration done; rename needs a real machine.

## 6. Exec allow-list

- **Before**: two sources. `permissions.exec.allow` in the chart (`guardian-act`; `operator-act`; `reviewer-act`,
  `reviewer-daily.sh`; nothing for the Architect) and `agents/<id>/exec-approvals.json`, which the engine applies
  (`alta-bootstrap` step 4, `agents/EXEC-APPROVALS-FLOOR.md`).
- **What agrees**: `tests/core-agents-chart.test.ts` proves, for every agent, that the mode is `allowlist` with
  `ask: off` and `askFallback: deny`, and that the chart's `bin` list equals the approvals entries that are a literal
  file of the agent's own folder (`{{agents}}/<id>/<file>`, without `argPattern`), each one also having its
  `~/.local/bin` link entry.
- **What the chart cannot say**: the approvals also allow programs outside the agent's folder (`/usr/bin/git` with
  argument patterns, engine checks, `python3 depmap.py`, wildcard `selftest|check|--help` entries). The standard
  allows only a file of the agent's own folder in `bin`, with no argument pattern. The Reviewer has 34 entries, the
  Architect 24, none of which the chart can express today.
- **Change proposed**: either the standard grows an origin-`alta` entry `{ bin, argPattern }` for programs outside
  the folder, or `exec-approvals.json` stays the engine's file and the chart declares only the agent's own programs
  (today's state, now tested).
- **Decision**: the agreement is done; a single source is safe, next (a choice for the owner).

## 7. `locality` and `external`

- **Now**: `"locality": "cloud"` with three run-time services: Telegram (required: every agent has
  `channel.kind: "telegram"`; data `messages`), Claude and ChatGPT (optional; data `prompts`). The models are named by
  engine decisions (`guardian-model`, ...), which lint cannot read; the agent thinks with whichever provider the
  owner's decision names, and a local model needs no service. `alta lint agents` has no warning left.
- **Engine code**: `alta_chart.py` passes `locality` and `external` through for the module charts; `agent()` does not
  need them (the consent screen reads the chart).
- **Decision**: done.

## 8. Telegram connection

- Every agent talks in a Telegram topic, but the chart has no `signins` entry: the bot token is given to
  `alta-step` on standard input (`TELEGRAM_BOT_TOKEN`) for the `alta-os` install, and step 5 binds each agent's
  topic. A `channel.connect` sign-in in this chart would become a plan step and a capability (`setup`), and would
  run a second connection next to the one `alta-os` already makes.
- Also open: if the owner picks `channel: none` in `alta-os`, the core agents still say `telegram`. The clean answer
  is a `when` on the channel, which needs the value from `alta-os` (row 9).
- **Decision**: needs a real machine.

## 9. Model choice (`values`)

- `model: { decision: "<agent>-model" }` is valid; the owner's decision file chooses the model. Nothing is choosable
  at install from the chart, so `external` cannot say which provider is used, only that one may be.
- **Change proposed**: a choice value per agent, or one shared `mind` value read from the owner's answers
  (`from: "answers.default_model"`), with `when` on the services. The engine's decisions would read that value.
- **Decision**: safe, next.

## 10. Install by parts

- The protocol creates an agent with a part running `agent.create` (with a plan card and a proof) and turns an
  automation on with `automation.enable`. Today the engine's bootstrap does both (steps 1 to 8), inside the
  `alta-os` part `agents`. The chart has `parts: []` and `capabilities: []` on purpose.
- Moving to parts changes the install order, the plan cards the owner sees and the capability list (`install`). It
  must be tried with a real OpenClaw.
- **Decision**: needs a real machine (left for the owner).

## 11. Hooks at chart level

- Each agent's hook points (`charter-addendum`, `extra-tools`, `extra-exec`, `extra-automations`, and the Reviewer's
  `pre-merge-checks` with its `placeholders`) are in `engine.hooks`. The standard's `hooks` is one map per chart,
  and the owner's fillers are per agent (`agents/<id>/hooks.json`).
- **Change proposed**: hook ids prefixed by the agent (`reviewer.pre-merge-checks`), or a per-agent `hooks` on the
  agent object. `placeholders` has no field in the standard; the `pattern` of a hook could carry it.
- **Decision**: safe, next.

## 12. The `engine` object

- What is left in `engine` once rows 4, 10 and 11 land: `wake` free text (`dedupe_hours`, `on_card`, `on_consult`),
  `records`. Removing the object needs rows 4, 10 and 11 first, and a real install that shows the same result.
- **Decision**: needs a real machine.

## 13. Scripts inventory

- Each agent's programs are in its folder: `guardian-act`, `operator-act`, `reviewer-act`, `reviewer-daily.sh`,
  `reviewer-fresh.sh`. The chart lists, through `permissions.exec.allow`, the ones the agent itself runs (row 6).
  `reviewer-fresh.sh` is run by the main agent when it moves a card to review, not by the Reviewer, so it is not on any allow-list
  of this chart; the engine links every executable of an agent's folder to `~/.local/bin` (`agent_scripts`).
- **Decision**: done for the agents' own programs; a field for "programs this chart ships for other charts" is safe,
  next.

## 14. `privacy`

- The chart says nothing, so it is `personal`. Trying `"privacy": "shareable"` raises 16 `chart.privacy-secret`
  findings and one `chart.privacy-home-path`. Most are a false positive: the secret pattern `sk-[a-z0-9]`
  (`core/runs/inputs.ts`, `SECRETISH`) matches inside `disk-cleanup` (`di`**`sk-c`**`leanup`) and similar words. The
  home path is a test fixture in `reviewer/tests/merge-argpattern.test.mjs`.
- **Change proposed**: a word boundary before `sk-` in `SECRETISH`; then review the remaining findings and the
  fixture, and set `shareable`.
- **Decision**: safe, next.

## 15. The Architect's automations

- The Architect's `engine.wake.automations` names `alta:improve:daily`, `weekly` and `monthly`. Their files are
  `engine/templates/automations/improve/`, owned by the improve loop of `alta-os`, not by this chart. A `wake` may
  only name keys of its own chart, so the Architect has no `wake`. The test of row 3 accepts these three by name, and
  only them.
- **Decision**: done (written down; the `alta-os` chart may declare them later).

## 16. The Architect's review gate

- The Architect's review of changes is a script gate in the owner's repository, not a field of this chart. Its role
  on public contributions is in `docs/oss/CONTRIBUTION-FLOW.md`.
- **Decision**: not part of the chart.
