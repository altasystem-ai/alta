---
title: "Types"
type: reference
---

# Types

`@altasystem/sdk` exporte le type TypeScript de chaque standard : ton éditeur complète et vérifie les fichiers que tu construis en code. Importe-les comme types : ils n'ajoutent rien à ton paquet.

| Tu écris | Types | Standard |
|---|---|---|
| Un fichier de quêtes | `QuestFragment`, `QuestDef`, `Step`, `Check`, `Reset`, `Text` | [Quêtes](https://world.altasystem.ai/docs/fr/reference/standards/quests) |
| Une étape qui le fait | `Input`, `InputKind`, `RunSpec`, `ArgValue`, `HumanReason`, `ExecutorInfo` | [Exécuteurs](/fr/reference/standards/executors), [types de vérification](/fr/reference/standards/checks) |
| Un guide d'onboarding | `Onboarding`, `OnbStep`, `Beat` | [Onboarding](https://world.altasystem.ai/docs/fr/reference/standards/onboarding) |
| Des cinématiques | `Cinematics`, `Cutscene` | [Cinématiques](https://world.altasystem.ai/docs/fr/reference/standards/cinematics) |
| Un univers | `UniversePack` | [Univers](https://world.altasystem.ai/docs/fr/reference/standards/universe) |
| Une chart du store | `Chart`, `ChartSource`, `Catalog` | [Agent Chart](/fr/reference/standards/chart) |
| Où une étape tourne | `Support`, `OS` | [Support](/fr/reference/standards/support) |
| Les résultats du SDK | `Result`, `Problem`, `ProblemContext`, `RuleInfo`, `Kind` | [validate](/fr/reference/sdk/validate), [explain](/fr/reference/sdk/explain) |

```ts
import type { QuestFragment, Step } from "@altasystem/sdk";
```

Chaque type, avec ses champs et ses commentaires, est dans l'[API du cœur](/reference/advanced/core-api/) (avancé, généré depuis le code, en anglais). Les tables de champs de chaque [standard](/fr/reference/standards/) disent la même chose avec les mots d'un auteur.
