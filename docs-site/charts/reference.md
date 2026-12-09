---
title: Agent Charts reference
type: reference
description: "Where to find every field of chart.json, every command, every lint rule, the closed list of repairs and the conditions of a release."
---

# Agent Charts reference

Everything about charts that is exact rather than explained: the format, the commands, the lint rules and the closed lists, one link each.

## The format

- [The chart standard](/reference/standards/chart): every field of `chart.json`, generated from its schema.
- [The specification](/reference/advanced/specs/alta-chart-0.1): the format in full, for tool authors.
- [The actions a part may use](/reference/standards/executors): the closed list.
- [Errors](/reference/errors): every lint rule, with its fix.

## The commands

| Command | What it does |
|---|---|
| [`alta chart new`](/reference/cli/chart) | writes a chart skeleton |
| [`alta lint`](/reference/cli/lint) | checks a chart with the same rules as the engine |
| [`alta template`](/reference/cli/template) | shows what a chart would do with given values |
| [`alta package`](/reference/cli/package) | prints the chart's digest and contents; `--public` refuses a personal chart ([Share an agent](/charts/guides/share)) |
| [`alta publish`](/reference/cli/publish) | prints the source block of a committed chart |
| [`alta install`](/reference/cli/install) | prints the plan; `--yes` runs it |
| [`alta status`](/reference/cli/status) | the state of a machine: sync and health per release and per object, and what is left to do |
| [`alta upgrade`](/reference/cli/upgrade) | moves a release to a new version |
| [`alta uninstall`](/reference/cli/uninstall) | undoes a release, part by part |
| [`alta repo`](/reference/cli/repo) | the repositories a machine installs from |
| [`alta repairs`](/reference/cli/repairs) | the machine's repair policy, the repairs the owner allowed, and their journal |

## Repair kinds

<!--@include: @/.generated/charts/repair-kinds.en.txt-->

## Conditions of a release

<!--@include: @/.generated/charts/conditions.en.txt-->

<NextSteps :items="[
  { title: 'Anatomy of a chart', text: 'Every section, on one page.', link: '/charts/concepts/anatomy', kind: 'concept' },
  { title: 'Your first chart in 5 minutes', text: 'Create, lint, package, install.', link: '/charts/quickstart', kind: 'guide' },
]" />
