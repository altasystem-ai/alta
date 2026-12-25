---
title: "Vérifier un fichier depuis un script Node"
type: guide
description: "Utiliser validate du SDK dans un outil à soi, et afficher chaque problème avec sa règle, sa correction et sa page."
---

# Vérifier un fichier depuis un script Node

À la fin de cette recette, un script à soi vérifie un fichier de contenu comme `alta lint`, sans lancer de commande, et affiche chaque problème avec sa règle, sa correction et sa page. Il faut Node 20 ou plus récent ; le fichier d'essai ci-dessous est fabriqué avec la commande `alta` ([Installer la CLI](/fr/start/install)).

## Solution

Ajouter le SDK au projet :

```sh [Terminal]
npm install @altasystem/sdk
```

Enregistrer ce script sous `validate-file.mjs` :

<!-- example: examples/recipes/sdk/validate-file.mjs -->
```js [validate-file.mjs]
(tiré de l'exemple)
```

Le lancer sur un chart dont la version n'a pas trois nombres. Les deux premières commandes en fabriquent un, `broken.json`, à partir d'un nouveau chart :

```sh [Terminal]
alta chart new my-agent --kind agent
sed 's/"version": "0.1.0"/"version": "1.0"/' my-agent/chart.json > broken.json
node validate-file.mjs broken.json
```

```text [Sortie]
broken.json › version: version: three numbers, such as 1.0.0 (chart.core) [chart.core]
  fix: Write what the message says at the place it names; the core page lists every field.
  docs: https://docs.altasystem.ai/reference/errors#chart-core
1 problem(s) in broken.json
```

Le script sort avec 1. Sur le chart tel qu'il a été créé, `node validate-file.mjs my-agent/chart.json` affiche `ok my-agent/chart.json (chart)` et sort avec 0.

## Comment ça marche

`validate` trouve le standard grâce au champ `schema` du fichier et rend `kind`, `ok`, les `problems` et les `warnings`. Chaque problème porte le champ, le message et l'identifiant de la règle ; `ruleInfo` donne le résumé et la correction de la règle, et `ruleUrl` sa section de la [page des erreurs](/fr/reference/errors).

L'entrée principale du SDK ne lit rien sur le disque et n'envoie rien nulle part : le script lit le fichier et passe le document analysé.

## Variantes

- **Tout le dossier d'un chart.** `validate` seul ne lit que `chart.json`, et le dit dans `warnings` : `no folder given: the chart's files are not checked`. Pour vérifier aussi les fichiers, importer `readChartFolder` depuis `@altasystem/sdk/node` et appeler `validate(doc, { chartFiles: readChartFolder(dir), chartFolder: dir })`. Ou lancer `alta lint <dossier> --json` et lire son rapport.
- **Les lignes de contexte.** Certains problèmes portent aussi `context` (`where`, `detail`, `hint`) : les lignes `in`, `detail` et `hint` d'`alta lint`.
- **Les formats d'une app.** Une app construite sur Alta OS peut inscrire ses formats auprès du SDK par un point d'entrée à elle : une fois ce point d'entrée importé, le même `validate` lit ces fichiers et relie leurs problèmes à la page d'erreurs de l'app.

<NextSteps :items="[
  { title: 'validate', text: 'La fonction du SDK derrière alta lint.', link: '/fr/reference/sdk/validate', kind: 'reference' },
  { title: 'alta lint', text: 'Chaque option de la commande.', link: '/fr/reference/cli/lint', kind: 'reference' },
  { title: 'Erreurs', text: 'Chaque problème signalé par alta lint, avec sa correction.', link: '/fr/reference/errors', kind: 'reference' },
]" />
