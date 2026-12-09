---
title: "SDK World"
type: "index"
---


# `@altasystem/sdk/world`

Les formats d'Alta World en TypeScript : types et validateurs des fichiers de quêtes, des guides d'onboarding, des cinématiques, des packs d'univers, des missions et de l'extension `alta.world` d'un chart, leurs squelettes (`alta world new`), leurs règles et leurs schémas JSON. Une entrée du SDK, au-dessus du protocole (`@altasystem/sdk`).

```js
import "@altasystem/sdk/world";            // registers the game's kinds, rules and schemas
import { validate } from "@altasystem/sdk"; // now reads a quest pack, a guide, a universe pack…
```

Importer l'entrée enregistre ses sortes, ses règles, ses schémas et l'application `alta.world` d'un chart auprès du protocole : `validate`, `SCHEMAS` et `RULES` les connaissent ensuite. Chaque règle dit son espace : celles du jeu renvoient à la [page des erreurs d'Alta World](/fr/reference/errors).

| Je veux… | |
|---|---|
| Démarrer un contenu du jeu | [`scaffold`](/fr/reference/sdk/scaffold) |
| Assembler un pack d'univers | [Packs d'univers](/fr/reference/sdk/packs) |
| Vérifier un document, lire un problème | [`validate`](https://docs.altasystem.ai/fr/reference/sdk/validate), [`explain`](https://docs.altasystem.ai/fr/reference/sdk/explain) |
