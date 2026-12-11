# @altasystem/sdk

The Agent Charts protocol as a package: types and validators of charts (`alta.chart`, with `alta.catalog`,
`alta.license`, `alta.index`, `alta.repos`), their steps and checks, values, needs, attestations and runtimes, plus:

- `validate(doc, env)`: detects the kind by `schema` and returns problems that name the field, the rule and the docs
  page (`explain`, `formatProblem`);
- `SCHEMAS`, `validateSchema`: JSON Schemas (draft 2020-12) of each file, also shipped as files
  (`@altasystem/sdk/schemas/<name>.schema.json`);
- `chartScaffold(id, kind)`: a chart skeleton valid as written; `stepProblems`, `actionStep`, `humanStep`: steps;
- `pack(files)`, `treeDigest(files)`: a deterministic tar and the tree digest a community chart's `source.sha256`
  carries; `@altasystem/sdk/node` reads a folder (`readTree`, `packDir`, `readChartFolder`);
- `emit(name, data, { chart })` of `@altasystem/sdk/node`: a program of a chart says an event the chart declares, on
  the owner's machine (alta-event-0.1 §6). It calls the machine's own server and never throws.

Alta World's formats (quests, guides, scenes, universe packs, missions, the `alta.world` extension of a chart and
their skeletons) are in `@altasystem/sdk/world`. Importing it registers them: `validate`, `SCHEMAS` and the rules then
know them too.

No runtime dependency, no network, no disk outside the `node` entry (there: the folder it is given, and for `emit`
the machine's own server on its loopback address). The `alta` command (`@altasystem/cli`) is built
on it.

## Install

```sh
npm install @altasystem/sdk
```

Node 20 or later, ES modules only.

## Example

<!-- This block is run as it is by the repository's tests. -->
```js
import { chartScaffold, formatProblem, validate } from "@altasystem/sdk";

const files = chartScaffold("my-agent", "agent");
const chart = JSON.parse(files.find(f => f.path === "chart.json").content);

console.log(validate(chart).ok); // true

delete chart.kind;
const bad = validate(chart);
console.log(bad.ok, bad.problems[0].rule); // false, and the rule that failed
console.log(formatProblem(bad.problems[0]));
```

For Alta World's files, import the World entry once; the same `validate` then reads a quest pack:

```ts
import "@altasystem/sdk/world";
import { validate } from "@altasystem/sdk";

validate({ schema: "alta.quests/0.3", id: "my-pack", branch: "core", quests: [] });
```

## Links

- Reference: https://docs.altasystem.ai/reference/sdk/ (World entry: https://docs.altasystem.ai/world/reference/sdk/)
- The standards: https://docs.altasystem.ai/reference/standards/
- Every rule, with its fix: https://docs.altasystem.ai/reference/errors (World's rules:
  https://docs.altasystem.ai/world/reference/errors)
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Version 0.x: the API follows the standards it carries and may change between minor versions; a validator accepts the
documents written for its own minor version or an older one. Published from the repository's CI, with a provenance
statement.

Licence: Apache-2.0 (see `LICENSE`).
