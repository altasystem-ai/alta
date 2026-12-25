---
title: "Types"
type: reference
description: "The TypeScript types @altasystem/sdk exports for every standard of the protocol, and where each one is described."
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

In `tsconfig.json`, set `"module": "ESNext"` and `"moduleResolution": "bundler"`. With `nodenext`, TypeScript does not find these types.

An app built on Alta OS exports the types of its own formats from an SDK entry point of its own.

Every type, with its fields and comments, is in the [core API](/reference/advanced/core-api/) (advanced, generated from the code). The field tables of each [standard](/reference/standards/) say the same in an author's words.
