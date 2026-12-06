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

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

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

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--out` | *string* | *Défaut: docs/standards/schemas/* | Where to write the schemas. |
| `--check` | *flag* |  | Write nothing; exit 1 if a schema on disk is out of date. |

</div>

## Codes de sortie {#exit-codes}

<div class="alta-params is-compact">

| Nom | Description |
|---|---|
| `0` | ok |
| `1` | problèmes trouvés |
| `2` | mauvais usage |
| `3` | pas dans cette version |

</div>

</div>
<div class="alta-api-code">

## Exemples {#examples}

<ToolTabs>
<template #cli>

<p class="alta-api-caption">Write the schemas for your editor</p>

```sh [Terminal]
alta schemas --out schemas
```

```text [Sortie]
wrote 11 schemas to schemas
```

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>schemas</code> de <code>@altasystem/sdk</code> ; lance-le avec <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/schemas.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/schemas.txt -->
```text [Sortie]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Autocomplétion dans ton éditeur](/fr/recipes/editor-schemas)
- [`schemas` (SDK)](/fr/reference/sdk/schemas)
