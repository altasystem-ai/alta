---
title: "core/runs/phases.ts"
type: "reference"
outline: [2,3]
---

# `core/runs/phases.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/runs/phases.ts"><code>core/runs/phases.ts</code></a> · <code>npm run docs:gen</code></p>

The phases of the executors that report progress (the `phases` of their row in core/runs/executors.ts): the milestones of a run, in order, in the player's words, with their share of the run (`weight`, relative, default 1). The server puts them on the plan card (`card.phases`) and each executor names the one going while it runs (`ctx.progress(phase, within)`, server/runs/engine.mjs); the page shows them as the run's parts and says the title of the one going. Each list is a real milestone of the program the executor runs: the comment above it says which line of that program moves it. Pure data.

**Standards that cite this file**: [Executors, run engine, routes, checks](/reference/advanced/specs/runs-routes-checks)

## Exports

### `BASE_MAC_PHASES` <Badge type="info" text="const" />

The base install (engine/install-alta-os.sh), by its step lines "==&gt; [01] Preflight", "[02] Packages", "[03] Alta
OS". setup.base runs on macOS only: the packages step is Apple's Command Line Tools (up to an hour), then Homebrew
and the base formulae, told apart by the script's own lines.

```ts
const BASE_MAC_PHASES: readonly CardPhase[]
```

### `BASE_PHASES` <Badge type="info" text="const" />

The same script for setup.brew, setup.alta-os and setup.machine (setup.alta-os runs on Linux too: no Apple tools).

```ts
const BASE_PHASES: readonly CardPhase[]
```

### `ALTA_PART_PHASES` <Badge type="info" text="const" />

The six parts of the Alta install (`alta-step <part> apply`, engine/STEPS.md §2), by the engine's sub-steps: the
engine prints `== step <id>` when a sub-step starts and its report lines name it; server/exec/alta.mjs
(`PART_PHASES`) says which sub-steps make each phase (tests/run-phases.test.ts keeps the two equal).

```ts
const ALTA_PART_PHASES: Readonly<Record<string, readonly CardPhase[]>>
```

### `FRESH_START_PHASES` <Badge type="info" text="const" />

A fresh start (engine/scripts/install/alta-fresh-start apply), by its stages F1 to F5.

```ts
const FRESH_START_PHASES: readonly CardPhase[]
```

### `PKG_PHASES` <Badge type="info" text="const" />

`brew install` (its "==&gt; Fetching", then "==&gt; Pouring" lines), or a maker's installer (downloaded, then run).

```ts
const PKG_PHASES: readonly CardPhase[]
```

### `MODEL_PULL_PHASES` <Badge type="info" text="const" />

`ollama pull`: the layers with their percentage, then "verifying sha256 digest" and "writing manifest".

```ts
const MODEL_PULL_PHASES: readonly CardPhase[]
```

### `RUNTIME_PHASES` <Badge type="info" text="const" />

The runtime through its adapter (alta-runtime §3): its program installed or brought into range, then its service
started (the default runtime: the engine's R5, R6, then R9; Hermes: its own installer, then its gateway).

```ts
const RUNTIME_PHASES: readonly CardPhase[]
```

### `BACKUP_PHASES` <Badge type="info" text="const" />

`alta-backup dump`, then `alta-backup backup <connector>`.

```ts
const BACKUP_PHASES: readonly CardPhase[]
```

### `VOICE_PHASES` <Badge type="info" text="const" />

The current voice archived (for the undo), then `local-voice` makes the new one.

```ts
const VOICE_PHASES: readonly CardPhase[]
```
