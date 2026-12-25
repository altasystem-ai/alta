---
title: "Which file for what"
type: index
---

# Which file for what

Each file names its standard in its `schema` field. `alta lint` finds the right validator from it; a `runtime.json` is checked by [`alta runtime test`](/reference/cli/runtime).

| Standard | `schema` | File | Create it |
|---|---|---|---|
| [Agent Chart](/reference/standards/chart) | `alta.chart/0.1` | `chart.json` (a folder) | [`alta chart new`](/reference/cli/chart) |
| [Support](/reference/standards/support) |  | inside `chart.json` |  |
| [Runtime adapter](/runtimes/reference) | `alta.runtime/0.1` | `runtime.json` | [`alta runtime new`](/reference/cli/runtime) |
| [Flow](/reference/advanced/specs/alta-flow-0.1) | `alta.flow/0.1` | `flow.json` (a folder, `flows/<id>/` in a chart) |  |
| [App for Alta OS](/reference/advanced/specs/alta-app-0.1) | `alta.app/0.1` | `alta-app.json` (a folder) |  |
| [Dashboard](/reference/advanced/specs/alta-dashboard-0.1) | `alta.dashboard/0.1` | `dashboards/<name>.json`, written by an agent |  |
| [Repository index](/reference/advanced/specs/alta-index-0.1) | `alta.index/0.1` | `index.json` | [`alta repo index`](/reference/cli/repo) |
| [Closed lists](/reference/standards/closed-lists) |  | step kinds, checks, executors |  |

An app built on Alta OS can register standards of its own: `alta lint` then reads its files too, with the same report.

The JSON Schemas of the standards are in the repository, in [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
