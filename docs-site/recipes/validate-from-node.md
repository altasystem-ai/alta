---
title: "Check a file from a Node script"
type: guide
description: "Use the SDK's validate in your own tool, and print each problem with its rule, its fix and its page."
---

# Check a file from a Node script

By the end of this recipe, your own script checks a content file the way `alta lint` does, without running a command, and prints each problem with its rule, its fix and its page. You need Node 20 or later; the test file below is made with the `alta` command ([Install the CLI](/start/install)).

## Solution

Add the SDK to your project:

```sh [Terminal]
npm install @altasystem/sdk
```

Save this script as `validate-file.mjs`:

<!-- example: examples/recipes/sdk/validate-file.mjs -->
```js [validate-file.mjs]
(drawn from the example)
```

Run it on a chart whose version is not three numbers. The first two commands make one, `broken.json`, from a new chart:

```sh [Terminal]
alta chart new my-agent --kind agent
sed 's/"version": "0.1.0"/"version": "1.0"/' my-agent/chart.json > broken.json
node validate-file.mjs broken.json
```

```text [Output]
broken.json › version: version: three numbers, such as 1.0.0 (chart.core) [chart.core]
  fix: Write what the message says at the place it names; the core page lists every field.
  docs: https://docs.altasystem.ai/reference/errors#chart-core
1 problem(s) in broken.json
```

The script exits with 1. On the chart as created, `node validate-file.mjs my-agent/chart.json` prints `ok my-agent/chart.json (chart)` and exits with 0.

## How it works

`validate` finds the standard from the file's `schema` field and returns `kind`, `ok`, the `problems` and the `warnings`. Each problem carries the field, the message and the rule id; `ruleInfo` gives the rule's summary and fix, and `ruleUrl` its section of the [errors page](/reference/errors).

The main entry of the SDK reads nothing from disk and sends nothing anywhere: the script reads the file and passes the parsed document.

## Variants

- **A whole chart folder.** `validate` alone reads `chart.json` only, and says so in `warnings`: `no folder given: the chart's files are not checked`. To check the files too, import `readChartFolder` from `@altasystem/sdk/node` and call `validate(doc, { chartFiles: readChartFolder(dir), chartFolder: dir })`. Or run `alta lint <folder> --json` and read its report.
- **The context lines.** Some problems also carry `context` (`where`, `detail`, `hint`): the `in`, `detail` and `hint` lines of `alta lint`.
- **An app's own formats.** An app built on Alta OS can register its formats with the SDK through an entry point of its own: once that entry is imported, the same `validate` reads those files and links their problems to the app's errors page.

<NextSteps :items="[
  { title: 'validate', text: 'The SDK function behind alta lint.', link: '/reference/sdk/validate', kind: 'reference' },
  { title: 'alta lint', text: 'Every option of the command.', link: '/reference/cli/lint', kind: 'reference' },
  { title: 'Errors', text: 'Every problem alta lint reports, with its fix.', link: '/reference/errors', kind: 'reference' },
]" />
