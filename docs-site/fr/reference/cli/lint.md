---
title: "alta lint"
type: "reference"
split: true
aside: false
outline: [2,2]
description: "alta lint: validates every chart and content file (a chart folder, a .json with a 'schema', a folder an app recognises); exit 1 on a problem."
---


# `alta lint`

Validates every chart and content file (a chart folder, a .json with a "schema", a folder an app recognises); exit 1 on a problem.

<p class="alta-lang-note">Les descriptions et les sorties sont en anglais, comme la CLI.</p>

<div class="alta-api">
<div class="alta-api-text">

## Usage {#usage}

<div class="alta-usage">

```text
alta lint [path…] [--repo] [--json] [--strict]
```

</div>

## Arguments {#arguments}

<div class="alta-params">

| Nom | | Description |
|---|---|---|
| `path…` | *facultatif* | Files or folders to lint; folders are searched for charts and content files. |

</div>

## Options {#options}

<div class="alta-params">

| Nom | Type | Défaut | Description |
|---|---|---|---|
| `--repo` | *flag* |  | Lint all the content of the Alta OS repository. |
| `--json` | *flag* |  | Print the report as JSON (alta.check/1). |
| `--strict` | *flag* |  | Treat warnings as errors. |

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

<p class="alta-api-caption">Lint a chart</p>

```sh [Terminal]
alta lint my-agent
```

```text [Sortie]
ok   my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])
1 checked, 0 errors, 0 warnings
```

<p class="alta-api-caption">Warnings fail too</p>

```sh [Terminal]
alta lint my-agent --strict
```

```text [Sortie]
ok   my-agent (chart)
     runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])
1 checked, 0 errors, 0 warnings
```

</template>
<template #json>

<p class="alta-api-caption">JSON for a CI or an editor</p>

```sh [Terminal]
alta lint my-agent --json
```

```json [Sortie]
{
  "schema": "alta.check/1",
  "ok": true,
  "files": [
    {
      "path": "my-agent",
      "kind": "chart",
      "ok": true,
      "problems": [],
      "warnings": [],
      "runsOn": "runs on: openclaw, hermes (without agents[0].permissions.tools.allow[0])"
    }
  ],
  "skipped": []
}
```

</template>
<template #sdk>

<p class="alta-api-caption">La même chose en TypeScript, avec <code>validate</code> de <code>@altasystem/sdk</code> ; à lancer avec <code>node example.mjs</code>.</p>

<!-- example: examples/sdk/validate.mjs -->
```js [example.mjs]
(drawn from the example)
```

<!-- example: docs-site/.generated/sdk/validate.txt -->
```text [Sortie]
(drawn from the run)
```

</template>
</ToolTabs>

</div>
</div>

## Voir aussi

- [Erreurs](/fr/reference/errors)
- [Vérifier un dépôt dans GitHub Actions](/fr/recipes/ci-github-actions)
- [`validate` (SDK)](/fr/reference/sdk/validate)
