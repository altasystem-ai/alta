---
title: Chart reference
type: reference
description: "Where to find every field of chart.json, every command, every lint rule, the closed list of repairs and the conditions of a release."
---

# Chart reference

Everything about charts that is exact rather than explained: the format, the commands, the lint rules and the closed lists, one link each.

## The format

- [The chart standard](/reference/standards/chart): every field of `chart.json`, generated from its schema.
- [The specification](/reference/advanced/specs/alta-chart-0.2): the format in full, for tool authors.
- [The actions a part may use](/reference/standards/executors): the closed list of executors.
- [The checks a proof may use](/reference/standards/checks): the closed list of check types.
- [Errors](/reference/errors): every lint rule, with its fix.

## The commands

The author commands run on any machine with Node 20 and change nothing outside the folder they are given.

| Command | What it does |
|---|---|
| [`alta chart new`](/reference/cli/chart) | writes a chart skeleton: `--kind agent` (the default), `team`, `module`, `skill` or `content` |
| [`alta lint`](/reference/cli/lint) | checks a chart with the same rules as the engine; exits 1 on a problem |
| [`alta template`](/reference/cli/template) | prints what installing the chart would do: its questions, sign-ins, steps and proofs. Read only |
| [`alta package`](/reference/cli/package) | lints, then writes a deterministic archive and prints its sha256 and the tree digest; `--public` refuses a personal chart ([Share an agent](/charts/guides/share)) |
| [`alta publish`](/reference/cli/publish) | a dry run: checks that the folder is committed and pushed, prints the source block, sends nothing |
| [`alta verify`](/reference/cli/verify) | recomputes the tree digest, checks an attestation offline, prints the chart's risk level |

The repository commands read and fetch the indexes of the repositories added to a machine.

| Command | What it does |
|---|---|
| [`alta repo`](/reference/cli/repo) | the repositories a machine installs from: list, add, remove, update |
| [`alta search`](/reference/cli/search) | lists the charts of the machine's folders and of those repositories, from their cached indexes |
| [`alta pull`](/reference/cli/pull) | downloads a chart, checks its sha256 and its tree digest against the index, lints it |

The machine commands go through the server of a machine where Alta OS runs.

| Command | What it does |
|---|---|
| [`alta install`](/reference/cli/install) | prints the plan; `--yes` runs each part in order and reads its proofs |
| [`alta status`](/reference/cli/status) | the state of a machine: sync and health per release and per object, and what is left to do |
| [`alta upgrade`](/reference/cli/upgrade) | a new revision of an installed release, at the chart's current version |
| [`alta rollback`](/reference/cli/rollback) | goes back to an earlier revision of a release |
| [`alta uninstall`](/reference/cli/uninstall) | runs each part's undo in reverse order, then archives the release record |
| [`alta repairs`](/reference/cli/repairs) | the machine's repair policy, the repairs the owner allowed, and their journal |

## Repair kinds

<!--@include: @/.generated/charts/repair-kinds.en.txt-->

## Conditions of a release

<!--@include: @/.generated/charts/conditions.en.txt-->

<NextSteps :items="[
  { title: 'Anatomy of a chart', text: 'Every section, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Quickstart', text: 'Write a first chart, check it and read its install plan.', link: '/start/quickstart', kind: 'tutorial' },
  { title: 'Glossary', text: 'The words of this documentation, one or two sentences each.', link: '/reference/glossary', kind: 'reference' },
]" />
