---
title: "Which file for what"
type: index
---

# Which file for what

Each file names its standard in its `schema` field. `alta lint` finds the right validator from it.

| Standard | File | Create it |
|---|---|---|
| [Agent Chart](/reference/standards/chart) | `chart.json` (a folder) | [`alta chart new`](/reference/cli/chart) |
| [Support](/reference/standards/support) | inside `chart.json` |  |
| [Runtime adapter](/runtimes/reference) | `runtime.json` | [`alta runtime new`](/reference/cli/runtime) |
| [Repository index](/reference/advanced/specs/alta-index-0.1) | `index.json` | [`alta repo index`](/reference/cli/repo) |
| [Closed lists](/reference/standards/closed-lists) | step kinds, checks, executors |  |

An app built on Alta OS can register standards of its own: `alta lint` then reads its files too, with the same report.

The JSON Schemas of every standard are in the repository, in [docs/standards/schemas](https://github.com/altasystem-ai/alta/tree/main/docs/standards/schemas).
