---
title: Dependencies
type: concept
description: "The charts a chart builds on, with version ranges; one version at a time in a space; one owner per service."
---

# Dependencies

A dependency is a chart that must be on the machine before this one: the base system, a module an agent uses. Most charts have none: a chart carries its skills and its MCP servers in its own folder. The others list them in the engine's extension, in `requires.charts`, with version ranges, so an install knows what to put in place first and what it must not replace.

The `requires` at the root of `chart.json` is another thing: the list of the extensions the chart cannot work without.

<!-- example: examples/chart-agent/morning-brief/chart.json#/extensions/ai.altasystem.engine/requires -->
```json [chart.json: extensions → ai.altasystem.engine → requires]
(drawn from the example)
```

## The rules of `requires.charts`

- **A range** is one comparator or several separated by a space, and all must hold: `>=0.1.0 <1.0.0`, `^1.2.0` (same major; below 1.0.0, same minor: `^0.5.0` stops before `0.6.0`), `~1.2.0` (same minor). There is no `||`, no `*` and no `x` (<ErrorRef id="chart.range" />).
- **What is installed is kept.** An installed version that satisfies the range stays.
- **What is missing comes first.** When a required chart is not installed, or its version is outside the range, the plan starts with the step "Install … first". `alta install` names the chart to install, exits 1 and changes nothing.
- **One version at a time.** A [space](/charts/guides/spaces) holds one release of a chart (one per project for a project's chart, one per machine for a chart of the machine), never two side by side. `alta upgrade` makes a new revision of it, and `alta rollback` goes back to an earlier one.
- **No cycles.** A chart that requires itself, directly or through others, is refused (<ErrorRef id="chart.requires-cycle" />).
- **Optional** requirements (`"optional": true`) are offered, never forced.
- **A chart others use stays.** The removal of a connector that installed charts use is refused (`InUse`), and so is the removal of the only chart that holds a role another one requires (`RoleNeeded`). The answer names the charts to remove first.

The same `requires` has two other keys:

| Key | What it constrains |
|---|---|
| `requires.alta` | The version of Alta OS |
| `requires.runtime` | One range per runtime the chart works with, such as `{ "openclaw": ">=2026.11.0" }`. It does not choose the runtime: a runtime outside its range is never a candidate ([how the runtime is chosen](/runtimes/#how-the-runtime-is-chosen)) |

## One owner per service

A service is a long-running program on a port (a local model server, for example). Exactly one chart **owns** it, declares it in `services` of the engine's extension, and may restart it. Another chart that needs it lists it in `uses` and may only read its proof. Two programs fighting for one port is how a machine breaks silently: the rule makes the owner explicit.

<!-- example: docs-site/.generated/charts/alta-os.json#/extensions/ai.altasystem.engine/services -->
```json [alta-os chart.json: services]
(drawn from the CLI)
```

A chart that declares a service another installed chart owns is not installed: the server refuses it with the reason `ServiceOwned`, which names the owner.

<NextSteps :items="[
  { title: 'Trust', text: 'What a chart may ask for, and what it never can.', link: '/charts/concepts/trust', kind: 'concept' },
  { title: 'Conditions', text: 'Blocked, Ready, Drifted: the states and their reasons.', link: '/charts/concepts/conditions', kind: 'concept' },
  { title: 'alta upgrade', text: 'A new revision of an installed release.', link: '/reference/cli/upgrade', kind: 'reference' },
]" />
