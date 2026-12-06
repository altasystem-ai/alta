# @altasystem/sdk

The Alta OS content standards as a package: types and validators of quests (`alta.game`, `alta.quests`), guides
(`alta.onboarding`), scenes (`alta.cinematics`), universe packs (`alta.universe`, `alta.art`) and Agent Charts
(`alta.chart`, with `alta.catalog` and `alta.license`), plus:

- `validate(doc, env)`: detects the kind by `schema` and returns problems that name the field, the rule and the docs
  page (`explain`, `formatProblem`);
- `SCHEMAS`, `validateSchema`: JSON Schemas (draft 2020-12) of each file, also shipped as files
  (`@altasystem/sdk/schemas/<name>.schema.json`);
- `scaffold(genre, { id })`, `chartScaffold`: skeletons valid as written;
- `pack(files)`, `treeDigest(files)`: a deterministic tar and the tree digest a community chart's `source.sha256`
  carries; `@altasystem/sdk/node` reads a folder (`readTree`, `packDir`, `readChartFolder`).

No runtime dependency, no network, no disk outside the `node` entry. The `alta` command (`@altasystem/cli`) is built
on it.

## Install

```sh
npm install @altasystem/sdk
```

Node 20 or later, ES modules only.

## Example

<!-- This block is run as it is by the repository's tests. -->
```js
import { formatProblem, validate } from "@altasystem/sdk";

const doc = {
  schema: "alta.quests/0.3",
  id: "my-pack",
  branch: "core",
  quests: [{
    uid: "core.my-pack.hello",
    title: { en: "Hello", fr: "Salut" },
    act: 1,
    giver: "daemon",
    steps: [{ id: "wave", kind: "manual", human: "judge", title: { en: "Wave at your agent", fr: "Fais signe à ton agent" } }],
    reward: { xp: 10 },
  }],
};

console.log(validate(doc).ok); // true

delete doc.quests[0].steps[0].kind;
const bad = validate(doc);
console.log(bad.ok, bad.problems[0].rule); // false, and the rule that failed
console.log(formatProblem(bad.problems[0]));
```

## Links

- Reference: https://docs.altasystem.ai/reference/sdk/
- The standards: https://docs.altasystem.ai/reference/standards/
- Every rule, with its fix: https://docs.altasystem.ai/reference/errors
- Source and issues: https://github.com/altasystem-ai/alta

## Status

Version 0.x: the API follows the standards it carries and may change between minor versions; a validator accepts the
documents written for its own minor version or an older one. Not on the registry yet.

Licence: Apache-2.0 (see `LICENSE`).
