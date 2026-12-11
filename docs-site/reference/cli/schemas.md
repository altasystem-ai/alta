---
title: "alta schemas"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta schemas: writes the JSON Schemas (default docs/standards/schemas/)."
---


# `alta schemas`

Writes the JSON Schemas (default docs/standards/schemas/).

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta schemas [--out <dir>] [--check]
```

</div>

## Options {#options}

<div class="alta-params">

| Name | Type | Default | Description |
|---|---|---|---|
| `--out` | *string* | *Default: docs/standards/schemas/* | Where to write the schemas. |
| `--check` | *flag* |  | Write nothing; exit 1 if a schema on disk is out of date. |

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

<p class="alta-api-caption">Write the schemas for your editor</p>

```sh [Terminal]
alta schemas --out schemas
```

```text [Output]
wrote 15 schemas to schemas
```

</template>
<template #sdk>

<p class="alta-api-caption">The same from TypeScript, with <code>schemas</code> from <code>@altasystem/sdk</code>; run it with <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/schemas.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/schemas.txt -->
```text [Output]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## See also

- [Get autocomplete in an editor](/recipes/editor-schemas)
- [`schemas` (SDK)](/reference/sdk/schemas)
