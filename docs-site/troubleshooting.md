---
title: "Troubleshooting"
type: reference
outline: [2, 2]
description: "Find your symptom or your error message, and how to fix it: the most common mistakes in a chart, before and after."
---

# Troubleshooting

Two ways in. **By message**: search the rule printed in brackets, `[chart.core]`; every rule has its section on the [errors page](/reference/errors), and the most common ones are below, before and after. **By symptom**: something does not happen and nothing tells you why. A problem with an app's own files is on that app's troubleshooting page.

## By symptom

### `alta: command not found` {#command-not-found}

`alta` is not on your path. Run the last line of [Install the CLI](/start/install) again, or run every command through npm from the repository folder: `npm run alta -- lint my-agent`.

### My file is not checked {#skipped}

`alta lint` checks a chart folder, and a `.json` file that has a `schema` field (or a folder an app recognises). A file without it, or with a misspelled one, is skipped:

```text [Output]
no content file found (a content file is a .json with a `schema` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
```

Write the schema as `alta chart new` does, for example `"schema": "alta.chart/0.2"`. The [standards](/reference/standards/) list every schema name.

### `alta template` says the chart is not installable {#not-installable}

`alta template` plans the install on a machine, read only, and says why a step cannot run there: a system the chart leaves out, a runtime that lacks what it asks for, a need no provider of that machine can meet. Try another machine with `--host` or another runtime with `--runtime` ([alta template](/reference/cli/template)), or change the chart's `platforms` and `needs`.

### `alta publish` says the folder is not in a git repository {#publish-not-git}

`alta publish` reads the commit, the remote and the files of a git repository; it sends nothing.

```text [Output]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

Put the folder in a git repository with an https remote, commit, push, and run it again. See [Pin a commit](/recipes/pin-commit).

## By message: the most common {#by-message}

Each case starts from the chart of `alta chart new my-agent`, breaks one thing, and shows what `alta lint my-agent` prints. Fix the **before** into the **after** and the check passes.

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
       detail: not JSON: Expected double-quoted property name in JSON at position 75 (line 4 column 22)
       fix: Look for a missing comma, a trailing comma or an unclosed quote near the position printed.
       docs: https://docs.altasystem.ai/reference/errors#file-json
1 checked, 1 error, 0 warnings
```

### A chart of an earlier format {#chart-schema}

Rule <ErrorRef id="chart.schema" />. Only the current format is read. Changing this line is not enough: write the chart again, it is much shorter.

<BeforeAfter>
<template #before>

```json [chart.json]
"schema": "alta.chart/0.1",
```

</template>
<template #after>

```json [chart.json]
"schema": "alta.chart/0.2",
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: schema: An Agent Chart must say alta.chart/0.2. [chart.schema]
       detail: schema must be alta.chart/0.2
       fix: Write "schema": "alta.chart/0.2" at the top of chart.json.
       docs: https://docs.altasystem.ai/reference/errors#chart-schema
1 checked, 1 error, 0 warnings
```

### A misspelled field name {#chart-core-misspelled}

Rule <ErrorRef id="chart.core" />. A chart has a closed list of fields: a name it does not know is refused, never ignored.

<BeforeAfter>
<template #before>

```json [chart.json]
"descripton": {
```

</template>
<template #after>

```json [chart.json]
"description": {
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: descripton: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: there is no field descripton here; there are schema, name, version, description, displayName, author, license, homepage, repository, keywords, agent, agents, plugins, needs, questions, automations, checks, platforms, requires, extensions
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
     error: description: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: a text is needed here
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 2 errors, 0 warnings
```

### A version that is not three numbers {#chart-core-version}

Rule <ErrorRef id="chart.core" />. Three numbers: an upgrade and a rollback compare versions.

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
     runs on: openclaw, hermes
     error: version: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: three numbers, such as 1.0.0
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 1 error, 0 warnings
```

### Instructions that are not there {#chart-core-file}

Rule <ErrorRef id="chart.core" />. A path starts from the chart's folder, and names a file that is there.

<BeforeAfter>
<template #before>

```json [chart.json]
"instructions": "AGENT.md"
```

</template>
<template #after>

```json [chart.json]
"instructions": "AGENTS.md"
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: agent.instructions: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: AGENT.md is not a text file of the chart
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 1 error, 0 warnings
```

### A tool that does not exist {#chart-core-tool}

Rule <ErrorRef id="chart.core" />. The tools are one closed list, the same on every host; the message gives it.

<BeforeAfter>
<template #before>

```json [chart.json]
"tools": ["fs.delete"]
```

</template>
<template #after>

```json [chart.json]
"tools": ["fs.write"]
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: agent.tools: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: fs.delete is not a tool: fs.read, fs.write, fs.edit, shell.run, web.search, web.fetch, web.browse, channel.send, agent.send, or mcp.<server>.<tool>
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 1 error, 0 warnings
```

### An agent that writes on a channel the chart does not ask for {#chart-core-channel}

Rule <ErrorRef id="chart.core" />. With the need, the agent has the tool: there is even no need to list it.

<BeforeAfter>
<template #before>

```json [chart.json]
"tools": ["channel.send"]
```

</template>
<template #after>

```json [chart.json]
"needs": { "channel": {} }
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: agent.tools: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: channel.send needs a channel: add "needs": { "channel": {} }
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 1 error, 0 warnings
```

### An hour written the wrong way {#chart-core-schedule}

Rule <ErrorRef id="chart.core" />. Hours and minutes on 24 hours, in the time zone of the person.

<BeforeAfter>
<template #before>

```json [chart.json]
"schedule": { "daily": "8am" }
```

</template>
<template #after>

```json [chart.json]
"schedule": { "daily": "08:00" }
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: automations.morning.schedule.daily: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: HH:MM on 24 hours, or "$<question>"
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 1 error, 0 warnings
```

### A mark for a question that is not there {#chart-core-mark}

Rule <ErrorRef id="chart.core" />. A mark takes the answer of a question of this chart.

<BeforeAfter>
<template #before>

```json [chart.json]
"prompt": "Give the weather in {{answers.city}}."
```

</template>
<template #after>

```json [chart.json]
"questions": {
  "city": { "ask": "Which city?", "type": "text" }
}
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes
     error: automations.morning.prompt: A field of an Agent Chart is missing, unknown, or does not hold what it should. [chart.core]
       detail: {{answers.city}}: city is not a question of this chart
       fix: Write what the message says at the place it names; the core page lists every field.
       docs: https://docs.altasystem.ai/reference/errors#chart-core
1 checked, 1 error, 0 warnings
```

### An executor that is not in the list {#chart-part-executor}

Rule <ErrorRef id="chart.part-executor" />. A chart never holds a command: each step of its own names an executor of the closed list.

<BeforeAfter>
<template #before>

```json [chart.json]
"do": "shell.run"
```

</template>
<template #after>

```json [chart.json]
"do": "database.create"
```

</template>
</BeforeAfter>

```text [Output]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without fs.read)
     error: extensions.ai.altasystem.engine.parts[0].do: A part runs an executor that is not in the closed list. [chart.part-executor]
       detail: shell.run is not in the closed list of executors
       fix: Use an executor of the closed list in do.
       docs: https://docs.altasystem.ai/reference/errors#chart-part-executor
1 checked, 1 error, 0 warnings
```

### A required chart without a version range {#chart-range}

Rule <ErrorRef id="chart.range" />. A range of versions, so an install picks one that fits.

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
     runs on: openclaw, hermes (without fs.read)
     error: extensions.ai.altasystem.engine.requires.charts[0].version: A version range is not in the grammar. [chart.range]
       detail: latest: a range such as ">=0.1.0" or "^1.2.0"
       fix: Write ">=0.1.0 <1.0.0", "^1.2.0" or "~1.2.0" (no ||, * or x).
       docs: https://docs.altasystem.ai/reference/errors#chart-range
1 checked, 1 error, 0 warnings
```

Still stuck? Every rule is on the [errors page](/reference/errors), and every recipe on [Recipes](/recipes/).
