---
title: "Types"
type: reference
---

# Types

`@altasystem/sdk` exports the TypeScript type of every standard of the protocol, so your editor completes and checks the files you build in code. Import them as types: they add nothing to your bundle.

| You write | Types | Standard |
|---|---|---|
| A chart | `Chart`, `ChartSource`, `ChartCatalog`, `ChartLicense` | [Agent Chart](/reference/standards/chart) |
| A step that does it | `Step`, `Check`, `Input`, `InputKind`, `RunSpec`, `ArgValue`, `HumanReason`, `ExecutorInfo`, `Text` | [Executors](/reference/standards/executors), [Check types](/reference/standards/checks) |
| Where a step runs | `Support`, `OS` | [Support](/reference/standards/support) |
| Results of the SDK | `Result`, `Problem`, `ProblemContext`, `RuleInfo`, `Kind` | [validate](/reference/sdk/validate), [explain](/reference/sdk/explain) |

```ts
import type { Chart, Step } from "@altasystem/sdk";
```

The types of Alta World's formats (quest files, guides, scenes, universe packs) come from [`@altasystem/sdk/world`](/world/reference/sdk/).

Every type, with its fields and comments, is in the [core API](/reference/advanced/core-api/) (advanced, generated from the code). The field tables of each [standard](/reference/standards/) say the same in an author's words.
