---
title: "Types"
type: reference
---

# Types

`@altasystem/sdk` exporte le type TypeScript de chaque standard du protocole : ton éditeur complète et vérifie les fichiers que tu construis en code. Importe-les comme types : ils n'ajoutent rien à ton paquet.

| Tu écris | Types | Standard |
|---|---|---|
| Un chart | `Chart`, `ChartSource`, `ChartCatalog`, `ChartLicense` | [Agent Chart](/fr/reference/standards/chart) |
| Une étape qui le fait | `Step`, `Check`, `Input`, `InputKind`, `RunSpec`, `ArgValue`, `HumanReason`, `ExecutorInfo`, `Text` | [Exécuteurs](/fr/reference/standards/executors), [types de vérification](/fr/reference/standards/checks) |
| Où une étape tourne | `Support`, `OS` | [Support](/fr/reference/standards/support) |
| Les résultats du SDK | `Result`, `Problem`, `ProblemContext`, `RuleInfo`, `Kind` | [validate](/fr/reference/sdk/validate), [explain](/fr/reference/sdk/explain) |

```ts
import type { Chart, Step } from "@altasystem/sdk";
```

Les types des formats d'Alta World (fichiers de quêtes, guides, scènes, packs d'univers) viennent de [`@altasystem/sdk/world`](/world/fr/reference/sdk/).

Chaque type, avec ses champs et ses commentaires, est dans l'[API du cœur](/reference/advanced/core-api/) (avancé, généré depuis le code, en anglais). Les tables de champs de chaque [standard](/fr/reference/standards/) disent la même chose avec les mots d'un auteur.
