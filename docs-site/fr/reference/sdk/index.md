---
title: "SDK"
type: index
---

# Le SDK TypeScript

`@altasystem/sdk` contient les types et validateurs du protocole Agent Charts (charts, catalogues, licences, index, flows, étapes et vérifications), leurs schémas JSON, les squelettes de `alta chart new` et l'empaquetage déterministe de `alta package`. Il est pur : ni disque, ni réseau (`@altasystem/sdk/node` lit un dossier).

Une app ajoute ses propres formats par sa propre entrée : ceux de l'app World sont dans [`@altasystem/sdk/world`](/world/fr/reference/sdk/). L'importer les enregistre, et `validate` les lit alors aussi.

| Je veux… | |
|---|---|
| Vérifier un document | [`validate`](/fr/reference/sdk/validate) |
| Lire un problème | [`explain`](/fr/reference/sdk/explain) |
| Démarrer un chart | [`scaffold`](/fr/reference/sdk/scaffold) |
| Calculer une empreinte | [`pack`](/fr/reference/sdk/pack) |
| Construire des étapes qui le font | [Étapes](/fr/reference/sdk/steps) |
| Obtenir un schéma JSON | [`schemas`](/fr/reference/sdk/schemas) |
| Typer mon code | [Types](/fr/reference/sdk/types) |

<Callout type="soon">

Le paquet est construit dans le dépôt ; il ira sur npm quand le dépôt sera public.

</Callout>
