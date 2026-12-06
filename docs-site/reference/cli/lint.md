---
title: "alta lint"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta lint: validates every chart and content file (a chart folder, a .json with a 'schema', a universe folder); exit 1 on a problem."
---


# `alta lint`

Validates every chart and content file (a chart folder, a .json with a "schema", a universe folder); exit 1 on a problem.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta lint [path…] [--repo] [--json] [--strict] [--game <file>]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `path…` | *optional* | Files or folders to lint; folders are searched for charts and content files. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--repo` | *flag* |  | Lint all the content of the Alta OS repository. |
| `--json` | *flag* |  | Print the report as JSON (alta.check/1). |
| `--strict` | *flag* |  | Treat warnings as errors. |
| `--game` | *string* | *Default: the repository's game* | The game file to check quest packs against. |

</div>

## Exit codes {#exit-codes}

<div class="alta-params is-compact">

| Name | Description |
|---|---|
| `0` | ok |
| `1` | problems found |
| `2` | bad usage |
| `3` | not in this version |

</div>

</div>
<div class="alta-api-code">

## Examples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">Lint a chart</p>

```sh [Terminal]
alta lint my-agent
```

```text [Output]
ok   my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 0 errors, 1 warning
```

<p class="alta-api-caption">Warnings fail too</p>

```sh [Terminal]
alta lint my-agent --strict
```

```text [Output · exit 1]
FAIL my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])
     warning: source: The source still holds placeholders (zeros). [chart.source-placeholder]
       fix: Replace them with the commit git prints and the digest alta package prints.
       docs: https://docs.altasystem.ai/reference/errors#chart-source-placeholder
1 checked, 0 errors, 1 warning
```

</template>
<template #json>

<p class="alta-api-caption">JSON for a CI or an editor</p>

```sh [Terminal]
alta lint my-agent --json
```

```json [Output]
{
  "schema": "alta.check/1",
  "ok": true,
  "files": [
    {
      "path": "my-agent",
      "kind": "chart",
      "ok": true,
      "problems": [],
      "warnings": [
        {
          "level": "warning",
          "message": "source: the source is a placeholder (zeros): `alta package` prints the tree digest, git the commit (chart.source-placeholder)",
          "field": "source",
          "rule": "chart.source-placeholder",
          "guide": "https://docs.altasystem.ai/reference/advanced/specs/alta-chart-0.1",
          "docs": "https://docs.altasystem.ai/reference/errors#chart-source-placeholder"
        }
      ],
      "runsOn": "runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0], agents[0].permissions.tools.allow[1])"
    }
  ],
  "skipped": []
}
```

</template>
<template #sdk>

<p class="alta-api-caption">The same from TypeScript, with <code>validate</code> from <code>@altasystem/sdk</code>; run it with <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/validate.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/validate.txt -->
```text [Output]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Errors](/reference/errors)
- [Check a repository in GitHub Actions](/recipes/ci-github-actions)
- [alta dev](/reference/cli/dev)
- [`validate` (SDK)](/reference/sdk/validate)
