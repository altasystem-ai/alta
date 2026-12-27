---
title: "Types"
type: reference
description: "Les types TypeScript que @altasystem/sdk exporte pour chaque standard du protocole, et où chacun est décrit."
---

# Types

`@altasystem/sdk` exporte le type TypeScript de chaque standard du protocole : l'éditeur complète et vérifie les fichiers construits en code. Les importer comme types : ils n'ajoutent rien au paquet final.

| Ce qui s'écrit | Types | Standard |
|---|---|---|
| Un chart | `Chart`, `ChartSource`, `ChartCatalog`, `ChartLicense` | [Agent Chart](/fr/reference/standards/chart) |
| Une étape qui le fait | `Step`, `Check`, `Input`, `InputKind`, `RunSpec`, `ArgValue`, `HumanReason`, `ExecutorInfo`, `Text` | [Exécuteurs](/fr/reference/standards/executors), [types de vérification](/fr/reference/standards/checks) |
| Où une étape tourne | `Support`, `OS` | [Support](/fr/reference/standards/support) |
| Les résultats du SDK | `Result`, `Problem`, `ProblemContext`, `RuleInfo`, `Kind` | [validate](/fr/reference/sdk/validate), [explain](/fr/reference/sdk/explain) |

```ts
import type { Chart, Step } from "@altasystem/sdk";
```

Dans `tsconfig.json`, mettre `"module": "ESNext"` et `"moduleResolution": "bundler"`. Avec `nodenext`, TypeScript ne trouve pas ces types.

Une app construite sur Alta OS exporte les types de ses propres formats depuis un point d'entrée du SDK à elle.

Chaque type, avec ses champs et ses commentaires, est dans l'[API du cœur](/reference/advanced/core-api/) (avancé, généré depuis le code, en anglais). Les tables de champs de chaque [standard](/fr/reference/standards/) disent la même chose avec les mots d'un auteur.
