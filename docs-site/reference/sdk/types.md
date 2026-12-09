---
title: "Types"
type: reference
---

# Types

`@altasystem/sdk` exports the TypeScript type of every standard, so your editor completes and checks the files you build in code. Import them as types: they add nothing to your bundle.

| You write | Types | Standard |
|---|---|---|
| A quest file | `QuestFragment`, `QuestDef`, `Step`, `Check`, `Reset`, `Text` | [Quests](https://world.altasystem.ai/docs/reference/standards/quests) |
| A step that does it | `Input`, `InputKind`, `RunSpec`, `ArgValue`, `HumanReason`, `ExecutorInfo` | [Executors](/reference/standards/executors), [Check types](/reference/standards/checks) |
| An onboarding guide | `Onboarding`, `OnbStep`, `Beat` | [Onboarding](https://world.altasystem.ai/docs/reference/standards/onboarding) |
| Cinematics | `Cinematics`, `Cutscene` | [Cinematics](https://world.altasystem.ai/docs/reference/standards/cinematics) |
| A universe | `UniversePack` | [Universe](https://world.altasystem.ai/docs/reference/standards/universe) |
| A chart of the store | `Chart`, `ChartSource`, `Catalog` | [Agent Chart](/reference/standards/chart) |
| Where a step runs | `Support`, `OS` | [Support](/reference/standards/support) |
| Results of the SDK | `Result`, `Problem`, `ProblemContext`, `RuleInfo`, `Kind` | [validate](/reference/sdk/validate), [explain](/reference/sdk/explain) |

```ts
import type { QuestFragment, Step } from "@altasystem/sdk";
```

Every type, with its fields and comments, is in the [core API](/reference/advanced/core-api/) (advanced, generated from the code). The field tables of each [standard](/reference/standards/) say the same in an author's words.
