# @altasystem/sdk

The [Agent Charts](https://docs.altasystem.ai/charts/) standard as a library: the types, validators and JSON Schemas
of `alta.chart/0.2` and the formats around it, the chart skeletons of `alta chart new`, and deterministic packing. The
`alta` command (`@altasystem/cli`) is built on it, so a program that uses the SDK applies the rules `alta lint` applies.

An Agent Chart is one folder with a `chart.json` that says what an agent needs. The main entry is pure: no runtime
dependency, no network, no disk.

## Install

```sh
npm install @altasystem/sdk
```

Node 20 or later, ES modules only. The TypeScript types are in the package; they need `"moduleResolution": "bundler"` in
`tsconfig.json`.

## Example

Make a chart from a skeleton, validate it, then break it and read the problem:

<!-- This block is run as it is by the repository's tests. -->
```js
import { chartScaffold, formatProblem, validate } from "@altasystem/sdk";

const files = chartScaffold("my-agent", "agent");
const chart = JSON.parse(files.find(f => f.path === "chart.json").content);

console.log(validate(chart).ok); // true

delete chart.name;
const bad = validate(chart);
console.log(bad.ok, bad.problems[0].rule); // false, and the rule that failed
console.log(formatProblem(bad.problems[0]));
```

Saved as `example.mjs` and run with `node example.mjs`, it prints:

```text
true
false chart.core
error: name: 2 to 41 lower-case letters, digits and single dashes, starting with a letter, and not main (chart.core) [chart.core] (see https://docs.altasystem.ai/reference/errors#chart-core)
```

`validate` reads the kind of a document from its `schema` field and returns `{ kind, ok, problems, warnings }`. Each
problem carries its `field`, its `rule` (the id `alta lint` prints) and `docs`, the address of the rule on the errors
page.

## What is in the package

| Import | What it holds |
|---|---|
| `@altasystem/sdk` | `validate`, `explain`, `formatProblem`; the rules (`RULES`, `ruleInfo`, `ruleUrl`); the JSON Schemas (`SCHEMAS`, `schemaFor`, `validateSchema`); `chartScaffold(id, kind)`; `pack(files)` and `treeDigest(files)`; builders of steps (`actionStep`, `humanStep`, `stepProblems`); the types of every format |
| `@altasystem/sdk/node` | what reads a folder: `readTree`, `packDir`, `readChartFolder`; and `emit(name, data, { chart })`, by which a program of a chart says an event the chart declares, to the server of the machine it runs on |
| `@altasystem/sdk/schemas/<name>.schema.json` | the JSON Schemas as files (draft 2020-12), for an editor or another validator: `alta.chart.schema.json`, `alta.index.schema.json`, `alta.flow.schema.json`, ... |
| `@altasystem/sdk/world` | the formats of Alta World, an app built on Alta OS; importing it registers them, and `validate`, `SCHEMAS` and the rules then know them too |

`pack` gives the same archive and the same digests for the same files. `treeDigest` is the digest a published chart
carries in the `sha256` of its pointer.

The `node` entry touches only the folder it is given. `emit` calls the machine's own server on its loopback address
and never throws.

## Links

- Reference: https://docs.altasystem.ai/reference/sdk/ (the World entry: https://docs.altasystem.ai/world/reference/sdk/)
- The fields of every format: https://docs.altasystem.ai/reference/standards/
- Every rule, with its fix: https://docs.altasystem.ai/reference/errors
- The command built on it: `@altasystem/cli`
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Alpha, version 0.x, the same version as `@altasystem/cli`. The API follows the standards it carries and may change
between minor versions. Published from the repository's CI, with a provenance statement.

Licence: Apache-2.0 (see `LICENSE`).
