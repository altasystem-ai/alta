---
title: "Get autocomplete in an editor"
type: guide
description: "Field names, allowed values and errors as you type, in VS Code or any editor that reads JSON Schema."
---

# Get autocomplete in an editor

By the end of this recipe, your editor suggests field names and allowed values in `chart.json`, and underlines a mistake before you run `alta lint`. You need the `alta` command ([Install the CLI](/start/install)).

## Solution

Write the JSON Schemas into your project once:

```sh [Terminal]
alta schemas --out .alta/schemas
```

The command answers with one line, such as `wrote 24 schemas to` followed by the folder. Then tell VS Code which schema goes with which file, in `.vscode/settings.json`:

<!-- example: examples/recipes/vscode/settings.json -->
```json [.vscode/settings.json]
(drawn from the example)
```

Open `chart.json`: typing `"kind": "` lists the chart kinds, and a misspelled field is underlined.

## How it works

`alta schemas` writes one JSON Schema per format, the same ones `alta lint` and the SDK use. The `json.schemas` setting maps file names to these schemas, so you need nothing inside your content files.

The schemas catch the shape of a file: names, types, closed lists. `alta lint` still does the rest, such as a reference to a need the chart does not declare.

## Variants

- **Other editors.** JetBrains IDEs: *Settings › Languages & Frameworks › Schemas and DTDs › JSON Schema Mappings*, with the same files. Neovim and Helix: give the same mapping to the JSON language server.
- **Keep them current.** Run `alta schemas --out .alta/schemas` again after you update `alta`. `alta schemas --out .alta/schemas --check` writes nothing: it prints `schemas up to date`, or one `stale:` line per file that differs and exits with 1.
- **Flows.** The folder also holds `alta.flow.schema.json`: add an entry whose `fileMatch` is `flow.json`.
- **Other file names.** Add your names to `fileMatch`, for example `"*.chart.json"`.

<NextSteps :items="[
  { title: 'alta schemas', text: 'Every option of the command.', link: '/reference/cli/schemas', kind: 'reference' },
  { title: 'Check a repository in GitHub Actions', text: 'alta lint on every pull request.', link: '/recipes/ci-github-actions', kind: 'guide' },
]" />
