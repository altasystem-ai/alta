---
title: "Vérifier un fichier depuis un script Node"
type: guide
description: "Utiliser validate du SDK dans ton propre outil, et afficher chaque problème avec sa règle, sa réparation et sa page."
---

# Vérifier un fichier depuis un script Node

Ton propre outil écrit ou modifie des fichiers de contenu, et tu veux qu'il les vérifie comme `alta lint`, sans lancer de commande.

## Solution

Le SDK n'est pas encore sur npm : construis-le dans ta copie du dépôt Alta OS, puis ajoute-le à ton projet.

```sh [Terminal]
npm run build --prefix ~/alta-os/packages/sdk
npm install ~/alta-os/packages/sdk
```

Enregistre ce script sous `validate-file.mjs` :

<!-- example: examples/recipes/sdk/validate-file.mjs -->
```js [validate-file.mjs]
(tiré de l'exemple)
```

Lance-le sur un fichier de quêtes dont une étape nomme un champ qu'elle n'a pas :

```sh [Terminal]
node validate-file.mjs broken.json
```

```text [Sortie]
broken.json › quests[0].steps[2].run.args.name: core.my-pack.welcome/name: run.args.name: unknown input nmae [step.input-ref]
  fix: Write `{ "input": "<id of an input of this step>" }` or `{ "answer": "answers.<key>" }`, and feed every input to an argument (or `saves` it).
  docs: https://docs.altasystem.ai/reference/errors#step-input-ref
1 problem(s) in broken.json
```

## Comment ça marche

`validate` trouve le standard grâce au champ `schema` du fichier et rend `ok`, les `problems` et les `warnings`. Chaque problème porte le champ, le message et l'identifiant de la règle ; `ruleInfo` donne le résumé et la réparation de la règle, et `ruleUrl` sa section de la [page des erreurs](/fr/reference/errors). Le SDK est pur : il ne lit rien sur le disque et n'envoie rien nulle part.

## Variantes

- **Avec le jeu.** Sans jeu, un fichier de quêtes est vérifié seul (un avertissement le dit). Passe `{ game }` en deuxième argument pour vérifier aussi ses liens vers les quêtes du jeu.
- **Les lignes de contexte.** Un problème d'une étape qui fait quelque chose a aussi `context` (`where`, `detail`, `hint`) : les lignes `in`, `detail` et `hint` de `alta lint`.
- **Un dossier entier.** `@altasystem/sdk/node` lit un dossier ; ou lance `alta lint <dossier> --json` et lis son rapport.

<NextSteps :items="[
  { title: 'validate', text: 'La fonction du SDK derrière alta lint.', link: '/fr/reference/sdk/validate', kind: 'reference' },
  { title: 'alta lint', text: 'Chaque option de la commande.', link: '/fr/reference/cli/lint', kind: 'reference' },
  { title: 'Erreurs', text: 'Chaque problème de alta lint, avec sa correction.', link: '/fr/reference/errors', kind: 'reference' },
]" />
