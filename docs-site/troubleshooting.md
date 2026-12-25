---
title: "Troubleshooting"
type: reference
outline: [2, 2]
description: "Find your symptom or your error message, and how to fix it: the most common mistakes in a chart, before and after."
---

# Troubleshooting

Two ways in. **By message**: search the rule printed in brackets, `[chart.kind]`; every rule has its section on the [errors page](/reference/errors), and the most common ones are below, before and after. **By symptom**: something does not happen and nothing tells you why. A problem with an app's own files is on that app's troubleshooting page.

## By symptom

### `alta: command not found` {#command-not-found}

`alta` is not on your path. Install it again, `npm install --global @altasystem/cli` ([Install the CLI](/start/install)), or run every command through npm from the repository folder: `npm run alta -- lint my-agent`.

### My file is not checked {#skipped}

`alta lint` checks a chart folder, and a `.json` file that has a `schema` field (or a folder an app recognises). A file without it, or with a misspelled one, is skipped:

```text [Output]
no content file found (a content file is a .json with a `schema` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
```

Write the schema as `alta chart new` does, for example `"schema": "alta.chart/0.1"`. The [standards](/reference/standards/) list the schema name of each file.

### `alta template` says the chart is not installable {#not-installable}

`alta template` plans the install on a machine, read only, and says why a step cannot run there: a system its parts leave out, a runtime that lacks what it asks for, a need no provider of that machine can meet. Try another machine with `--host` or another runtime with `--runtime` ([alta template](/reference/cli/template)), or change the chart's `support` and `needs`.

### `alta publish` says the folder is not in a git repository {#publish-not-git}

`alta publish` reads the commit, the remote and the files of a git repository; it sends nothing.

```text [Output]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

Put the folder in a git repository with an https remote, commit, push, and run it again. See [Pin a commit and fill source](/recipes/pin-commit).

## By message: the most common {#by-message}

Each case starts from the chart of `alta chart new my-agent`, breaks one thing, and shows what `alta lint my-agent` prints. Fix the **before** into the **after** and the check passes (the warning on `source` stays until you publish).

### A comma too many {#file-json}

Rule <ErrorRef id="file.json" />. The position printed points at the second comma.

<BeforeAfter>
<template #before>

```json [chart.json]
"version": "0.1.0",,
```

</template>
<template #after>

```json [chart.json]
"version": "0.1.0",
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent/chart.json
     error: The file is not valid JSON. [file.json]
       detail: not JSON: Expected double-quoted property name in JSON at position 73 (line 4 column 22)
       fix: Look for a missing comma, a trailing comma or an unclosed quote near the position printed.
       docs: https://docs.altasystem.ai/reference/errors#file-json
1 checked, 1 error, 0 warnings
```

### A misspelled field name {#chart-unknown-key}

Rule <ErrorRef id="chart.unknown-key" />. A chart has a closed list of fields: a name it does not know is refused, never ignored.

<BeforeAfter>
<template #before>

```json [chart.json]
"sumary": {
```

</template>
<template #after>

```json [chart.json]
"summary": {
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: sumary: A key the object does not have (a typo is never ignored). [chart.unknown-key]
       fix: Check the spelling against the list the message gives, or move a note to "$comment".
       docs: https://docs.altasystem.ai/reference/errors#chart-unknown-key
     error: summary: A text is missing its English or its French (the chart's title, summary or why; a name; a title; an agent's summary). [chart.texts]
       fix: Write { "en": "…", "fr": "…" }, or remove an optional text (a skill's or a proof's title, an agent's summary).
       docs: https://docs.altasystem.ai/reference/errors#chart-texts
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 2 errors, 1 warning
```

### A kind that does not exist {#chart-kind}

Rule <ErrorRef id="chart.kind" />. The message lists the kinds; each asks for its own sections.

<BeforeAfter>
<template #before>

```json [chart.json]
"kind": "agnet",
```

</template>
<template #after>

```json [chart.json]
"kind": "agent",
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: kind: The kind is unknown, or the chart lacks a section its kind must have (or has one it must not). [chart.kind]
       fix: Use agent, team, module, package, skill, system, runtime, content or bundle, with the sections the message names (a content chart carries one extension at least).
       docs: https://docs.altasystem.ai/reference/errors#chart-kind
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A version that is not semver {#chart-version}

Rule <ErrorRef id="chart.version" />. Three numbers: an upgrade and a rollback compare versions.

<BeforeAfter>
<template #before>

```json [chart.json]
"version": "1.0",
```

</template>
<template #after>

```json [chart.json]
"version": "1.0.0",
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: version: The version is not semver. [chart.version]
       detail: version: a semver version such as 0.1.0 (chart.version)
       fix: Write a version such as "0.1.0".
       docs: https://docs.altasystem.ai/reference/errors#chart-version
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A text without its languages {#chart-texts}

Rule <ErrorRef id="chart.texts" />. Every text the owner reads is an object with one entry per language.

<BeforeAfter>
<template #before>

```json [chart.json]
"title": "My Agent",
```

</template>
<template #after>

```json [chart.json]
"title": { "en": "My Agent", "fr": "My Agent" },
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: title: A text is missing its English or its French (the chart's title, summary or why; a name; a title; an agent's summary). [chart.texts]
       fix: Write { "en": "…", "fr": "…" }, or remove an optional text (a skill's or a proof's title, an agent's summary).
       docs: https://docs.altasystem.ai/reference/errors#chart-texts
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### An executor that is not in the list {#chart-part-executor}

Rule <ErrorRef id="chart.part-executor" />. A chart never holds a command: each part names an executor of the closed list.

<BeforeAfter>
<template #before>

```json [chart.json]
"do": "shell.run",
```

</template>
<template #after>

```json [chart.json]
"do": "agent.create",
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]
       detail: parts[0].do: shell.run is not in the closed list of executors (chart.part-executor)
       fix: Use an executor of the closed list in do.
       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor
     error: capabilities: capabilities differs from what the named executors need, or holds forge or pay. [chart.capabilities]
       fix: List exactly the capabilities the message gives.
       docs: https://docs.altasystem.ai/reference/errors#chart-capabilities
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 2 errors, 1 warning
```

### A part without its arguments {#chart-part-args}

Rule <ErrorRef id="chart.part-args" />. The message says what the executor takes.

<BeforeAfter>
<template #before>

```json [chart.json]
"args": {}
```

</template>
<template #after>

```json [chart.json]
"args": { "agent": "helper" }
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: parts[0].args: Arguments the executor refuses. [chart.part-args]
       detail: parts[0].args: agent.create: agent is required (chart.part-args)
       fix: Give the arguments the executor takes, of the right kind.
       docs: https://docs.altasystem.ai/reference/errors#chart-part-args
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A part that waits for a need the chart does not have {#chart-part-requires}

Rule <ErrorRef id="chart.part-requires" />. Declare the need in `needs`, or wait for one the chart has.

<BeforeAfter>
<template #before>

```json [chart.json]
"requires": ["need:voice"]
```

</template>
<template #after>

```json [chart.json]
"requires": ["need:mind"]
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: parts[0].requires: requires names an unknown part or sign-in. [chart.part-requires]
       detail: parts[0].requires: need:voice: no such need (chart.part-requires)
       fix: Name parts of this chart, and sign-ins as "signin:<id>".
       docs: https://docs.altasystem.ai/reference/errors#chart-part-requires
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A reference to nothing {#chart-ref-unknown}

Rule <ErrorRef id="chart.ref-unknown" />. `need:<id>`, `value:<id>` and `signin:<id>` name an entry of this chart.

<BeforeAfter>
<template #before>

```json [chart.json]
"model": "need:brain",
```

</template>
<template #after>

```json [chart.json]
"model": "need:mind",
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: agents[0].model: $name is not a value of the chart, or need:<id> is not one of its needs. [chart.ref-unknown]
       detail: agents[0].model: need:brain is not a need of this chart (chart.ref-unknown)
       fix: Declare the value in values or the need in needs, or fix the name.
       docs: https://docs.altasystem.ai/reference/errors#chart-ref-unknown
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A required chart without a version range {#chart-range}

Rule <ErrorRef id="chart.range" />. A range of semver versions, so an install picks one that fits.

<BeforeAfter>
<template #before>

```json [chart.json]
"version": "latest"
```

</template>
<template #after>

```json [chart.json]
"version": ">=0.1.0 <1.0.0"
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: requires.charts[0].version: A version range is not in the grammar. [chart.range]
       detail: requires.charts[0].version: latest: a range such as ">=0.1.0" or "^1.2.0" (chart.range)
       fix: Write ">=0.1.0 <1.0.0", "^1.2.0" or "~1.2.0" (no ||, * or x).
       docs: https://docs.altasystem.ai/reference/errors#chart-range
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A proof with a check type that does not exist {#chart-proof-check}

Rule <ErrorRef id="chart.proof-check" />. Without a known check type, the chart could never be proven ready.

<BeforeAfter>
<template #before>

```json [chart.json]
{ "type": "process", "name": "helper" }
```

</template>
<template #after>

```json [chart.json]
{ "type": "agent", "id": "helper" }
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: proofs.ready[0]: A proof is not a check of the closed list, or a check that reads an app instead of the machine. [chart.proof-check]
       detail: proofs.ready[0]: unknown check type process (chart.proof-check)
       fix: Use a read-only check type, e.g. { "type": "bin", "name": "ffmpeg" }; several that must all hold go in all { of }.
       docs: https://docs.altasystem.ai/reference/errors#chart-proof-check
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

### A proof of life without its period {#chart-alive-every}

Rule <ErrorRef id="chart.alive-every" />. How often the machine checks it: a number and a unit, five minutes at least.

<BeforeAfter>
<template #before>

```json [chart.json]
"every": "soon"
```

</template>
<template #after>

```json [chart.json]
"every": "1h"
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     error: proofs.alive[0].every: An alive period under 5 minutes, a bad duration, or a bad grace. [chart.alive-every]
       detail: proofs.alive[0].every: a duration of 5m or more (default 15m) (chart.alive-every)
       fix: Write "every": "15m" (5m at least) and a grace from 1 to 20.
       docs: https://docs.altasystem.ai/reference/errors#chart-alive-every
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 1 error, 1 warning
```

Still stuck? Every rule is on the [errors page](/reference/errors), and every recipe on [Recipes](/recipes/).
