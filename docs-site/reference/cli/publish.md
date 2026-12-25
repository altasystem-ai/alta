---
title: "alta publish"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta publish: dry run: checks the folder is committed and pushed, prints the pointer a charts repository keeps; sends nothing."
---


# `alta publish`

Dry run: checks the folder is committed and pushed, prints the pointer a charts repository keeps; sends nothing.

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta publish <dir> [--json]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Name | | Description |
|---|---|---|
| `dir` | **required** | A folder inside a git repository. |

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--json` | *flag* |  | Print the result as JSON. |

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

<p class="alta-api-caption">What a folder still needs before it can be published</p>

```sh [Terminal]
alta publish my-agent
```

```text [Output · exit 1]
not ready (dry run: nothing sent)
  problem: my-agent is not in a git repository
  1. Nothing was sent. Fix the problems above, then run `alta publish` again.
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Publish a chart](/marketplace/publish)
- [How charts are reviewed](/marketplace/review)
- [Pin a commit and fill source](/recipes/pin-commit)
