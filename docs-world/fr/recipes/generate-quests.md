---
title: "Générer vingt quêtes depuis un tableau"
type: guide
description: "Écrire beaucoup de quêtes semblables depuis une liste dans un script, et n'enregistrer le fichier que s'il passe les vérifications."
---

# Générer vingt quêtes depuis un tableau

Tu as une liste, des programmes à installer ou des habitudes à garder, et tu veux une quête par ligne sans écrire vingt blocs à la main.

## Solution

Ajoute le SDK à ton projet comme dans [Vérifier un fichier depuis un script Node](https://docs.altasystem.ai/fr/recipes/validate-from-node), puis enregistre ce script sous `generate-quests.mjs` :

<!-- example: examples/recipes/sdk/generate-quests.mjs -->
```js [generate-quests.mjs]
(tiré de l'exemple)
```

Lance-le à côté de ton pack, puis vérifie le pack :

```sh [Terminal]
node generate-quests.mjs my-pack/tools.json
alta lint my-pack
```

```text [Sortie]
wrote 20 quests to my-pack/tools.json
ok   my-pack/quests.json (quests)
ok   my-pack/tools.json (quests)
2 checked, 0 errors, 0 warnings
```

## Comment ça marche

Chaque ligne devient une quête avec une étape `check` : une [vérification bin](https://docs.altasystem.ai/fr/reference/standards/checks#bin) la termine dès que le programme est installé, donc le joueur ne clique jamais « J'ai fait ». Le script vérifie tout le document avec `validate` avant de l'écrire : une faute dans le tableau (deux lignes avec la même commande, un nom de programme avec une majuscule) arrête le script au lieu de produire un fichier cassé. `alta lint` vérifie ensuite le nouveau fichier avec le reste de ton pack.

## Variantes

- **Laisser le jeu l'installer.** Fais de l'étape une `action` qui lance `pkg.install` ; son programme doit être dans la liste fermée de cet exécuteur. Vois [Exécuteurs](https://docs.altasystem.ai/fr/reference/standards/executors#pkg-install).
- **Depuis un tableur.** Exporte-le en CSV et construis `TABLE` à partir des lignes du fichier.
- **Constructeurs.** `actionStep` et `humanStep` du SDK construisent des étapes valides qui font quelque chose ; `stepProblems` vérifie des étapes seules.

<NextSteps :items="[
  { title: 'Faire une étape qui le fait', text: 'Un exécuteur, une vérification et le oui du joueur.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Exécuteurs', text: 'La liste fermée de ce qu’une étape peut lancer.', link: 'https://docs.altasystem.ai/fr/reference/standards/executors', kind: 'reference' },
]" />
