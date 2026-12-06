---
title: Dependencies
type: concept
description: "The charts a chart builds on, with version ranges; one version installed at a time; one owner per service."
---

# Dependencies

`requires.charts` lists the charts that must be installed first, each with a version range.

<!-- example: examples/chart-agent/morning-brief/chart.json#/requires -->
```json [chart.json: requires]
(drawn from the example)
```

- **Ranges** are semver ranges: `>=0.1.0 <1.0.0`, `^0.5.0`. A missing or too old chart stops the install before anything is written; `alta install` says which one to install first.
- **One version at a time.** A machine holds one release of a chart. `alta upgrade` makes a new revision of it; the previous one is archived.
- **No cycles.** `alta lint --repo` refuses a chart that requires itself through others.
- **Optional** requirements (`"optional": true`) are offered, never forced.
- **The runtime's version** is `requires.runtime`: one range per runtime the chart works with, such as `"requires": { "runtime": { "openclaw": ">=2026.11.0" } }`. A runtime outside its range is never a candidate ([how the runtime is chosen](/runtimes/#how-the-runtime-is-chosen)).

## One owner per service

A service is a long-running program on a port (a local model server, for example). Exactly one chart **owns** it, declares it in `services`, and may restart it. Another chart that needs it lists it in `uses` and may only read its proof. Two programs fighting for one port is how a machine breaks silently: the rule makes the owner explicit.

<!-- example: docs-site/.generated/charts/alta-os.json#/services -->
```json [alta-os chart.json: services]
(drawn from the CLI)
```

<NextSteps :items="[
  { title: 'Trust', text: 'What a chart may ask for, and what it never can.', link: '/charts/concepts/trust', kind: 'concept' },
  { title: 'alta upgrade', text: 'A new revision of an installed release.', link: '/reference/cli/upgrade', kind: 'reference' },
]" />
