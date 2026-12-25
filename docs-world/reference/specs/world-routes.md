---
title: "The World app's routes, and how it uses the run engine"
type: "reference"
---

# The World app's routes, and how it uses the run engine

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/world-routes.md"><code>docs/standards/world-routes.md</code></a> · <code>npm run docs:gen</code></p>

Code: `server/routes/{world,game,save,missions,universes,forge,media}.mjs`, [`server/game.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/game.mjs),
[`server/sources.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/sources.mjs), `client/quests/{capture,voice}.ts`. Tests: [`tests/runs.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/runs.test.ts), [`tests/e2e/base.write.spec.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/e2e/base.write.spec.ts).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

The server of Alta OS serves the engine's routes: the run engine, the charts, the machine's document and the checks
([runs-routes-checks](https://docs.altasystem.ai/reference/advanced/specs/runs-routes-checks)). The routes below serve the game alone. They are areas of the same
closed table (`TABLE` of [`server/routes/index.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/index.mjs)), with the same token, Host and Origin checks, and the same answer
for a capability the owner did not turn on (`403 { error: "turned off", cap, flag }`). This page also says what the
game adds to the engine's routes: a quest step as the target of a plan, and the quest panel's share of the plan card.

## Areas

| Area | Paths | Cap |
|---|---|---|
| world, game, save | `/api/world`, `/api/game`, `/api/save`, `/api/save/changes` (what changed only, a JSON merge patch: what another page wrote stays) | |
| missions | `/api/missions` | ask |
| universes, forge | `/api/universes`, `/api/forge` | –, forge |
| media | `/api/media` | |
| store, license | `/api/store`, `/api/store/license` | –, pay |

An area whose file is absent answers `404 { error: "not in this version", area }`, as every area of the table: today,
`store` and `license`.
`POST /api/quests/*` stays refused (403).

In hosted mode ([hosted-mode](https://docs.altasystem.ai/reference/advanced/specs/hosted-mode)), the funnel route `POST /api/host/events` takes the game's event
types: `{ type: quest | first-reply | heard | paywall, value?, detail? }`, no content.

## `/api/game`

`/api/game` (`?install=<chart>,…`: the install quests of those charts of the catalog, served before their release, [alta-onboarding-0.3](alta-onboarding-0.3) "A chart's install") gives `caps`, `host`, `mode`, `sources` (per-source data for client quest sources: `probes
[{ id, ok }]` and `tasks { source, tasks[{ id, title, done }], problem? }`, from [`server/sources.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/sources.mjs); the results of
the `probe` and `task` checks of the generated quests are added to `checks`),
`installed` (always `{}` in this version), and the quests of `content/quests/*.json` merged into the game.

- `caps`: a page can say that an action is turned off before any click.
- `host`: the server's `Host` ([platform](https://docs.altasystem.ai/reference/advanced/specs/platform)), computed by `describeHost()` in [`server/lib/mode.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/mode.mjs). Its local and hosted
  values are in [hosted-mode](https://docs.altasystem.ai/reference/advanced/specs/hosted-mode), "Modes"; it is also `/api/game.host`.
- `GET /api/game?fresh=1` runs every check again at once (at most every 2 s): the game's "Check again". When a run
  ends well, the page reads the step's proof this way (`proving` of the run flow), as the engine's page says.
- `GET /api/game?quest=<uid>,…` (at most 32; with or without `fresh=1`) names the quests the page plays: the answer
  waits for the checks of those quests alone. Any other check dropped since is served as it was last read (up to 10
  minutes) and runs again behind (`checking: true`), once those have answered. A step is so proven at the pace of its
  own quest, however many charts the machine has. The `journey` names the quests of its guide and the step it proves.
- The remove quest of an installed chart (`core.<chart>.remove`, the `quest` of `POST /api/charts/remove/plan`) is served
  when `quest=` names it, before its removal is agreed to; once the removal began, it is always served.
- Each check's result is kept 20 s. An older one (up to 10 minutes, with no write of this server since) is served at
  once while the check runs again behind, and the answer then carries `checking: true`: the page reads the game again
  a moment later (the `journey` of `@altasystem/ui-core` does). A check never read is waited for. A run that wrote,
  a release record written and "Check again" drop the results; the same read of a program (its words) is run once
  for every check that asks it within 20 s, and at most a few programs run at once ([`server/checks/run.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/checks/run.mjs)). The
  server reads every check once as it starts.

An interface served with `--ui <dir>` ([runs-routes-checks](https://docs.altasystem.ai/reference/advanced/specs/runs-routes-checks), "Another interface") reads the
same `/api/game`, `/api/save` and `/api/runs/*`, and can draw the guide's steps with the `journey` of
`@altasystem/ui-core`.

## A quest step as the target of a plan

The run engine's `plan` and `direct` take a quest step instead of `{executor, args}`:

| Call | Route |
|---|---|
| `planStep(step, values, answers)` | `POST /api/runs/plan {quest, step, values, settle?}` (`settle`: the arguments of a choice that settles what stopped the step, as its need offers them) → the same as `plan`, plus `secretIds`, `saves` |
| `direct(id, args, { click })` | `POST /api/runs/direct {quest, step, values}` → the finished run |

From a quest step, the server finds the step in its own game (never a step sent by the page) and turns the typed
values and the save's answers into arguments with `resolveArgs` of [`core/runs/inputs.ts`](https://docs.altasystem.ai/reference/advanced/core-api/runs-inputs), on this host's system. The
agreement's `secrets` are then named by the step's input id (the input that feeds the argument, as `resolveArgs`
says). A quest step's own `cta` and `lead` come before the card's.

## The quest panel

- The quest card shows the title, the short list and the chips first; everything else folds under "Details".
- An executor that records: the page shows a recorder in the card (`mountCapture(container, { planId, read,
  maxSeconds }, onDone)` of [`client/quests/capture.ts`](https://github.com/altasystem-ai/alta/blob/main/client/quests/capture.ts)): record, a level meter, a clock, stop at 30 s by itself. In
  the quest panel ([`client/quests/voice.ts`](https://github.com/altasystem-ai/alta/blob/main/client/quests/voice.ts)), a plan card with `capture` holds the recorder; its agreement stays off
  until a recording is sent (when `capture.required`), and the microphone is released when the card closes or the run
  starts.
- What `voice.hear` heard marks the step's own `seen` key when it is not a scene: `heard:<uid>.<step>` in the
  built-in quests ([alta-game-0.3](alta-game-0.3)).

## Another game file

The server serves the game of [`content/branches.json`](https://github.com/altasystem-ai/alta/blob/main/content/branches.json), or the file named by `--branches <file>` or `ALTA_BRANCHES`.
