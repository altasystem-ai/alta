---
title: "Autocomplétion dans un éditeur"
type: guide
description: "Les noms de champs, les valeurs permises et les erreurs pendant la saisie, dans VS Code ou tout éditeur qui lit JSON Schema."
---

# Autocomplétion dans un éditeur

À la fin de cette recette, l'éditeur propose les noms de champs et les valeurs permises dans `chart.json`, et souligne une erreur avant le lancement d'`alta lint`. Il faut la commande `alta` ([Installer la CLI](/fr/start/install)).

## Solution

Écrire une fois les schémas JSON dans le projet :

```sh [Terminal]
alta schemas --out .alta/schemas
```

La commande répond par une ligne, comme `wrote 23 schemas to` suivi du dossier. Dire ensuite à VS Code quel schéma va avec quel fichier, dans `.vscode/settings.json` :

<!-- example: examples/recipes/vscode/settings.json -->
```json [.vscode/settings.json]
(tiré de l'exemple)
```

Ouvrir `chart.json` : taper `"kind": "` liste les sortes de chart, et un champ mal écrit est souligné.

## Comment ça marche

`alta schemas` écrit un schéma JSON par format, les mêmes que ceux d'`alta lint` et du SDK. Le réglage `json.schemas` associe des noms de fichiers à ces schémas : il n'y a rien à ajouter dans les fichiers de contenu.

Les schémas voient la forme d'un fichier : noms, types, listes fermées. `alta lint` fait le reste, comme une référence à un besoin que le chart ne déclare pas.

## Variantes

- **Autres éditeurs.** IDE JetBrains : *Settings › Languages & Frameworks › Schemas and DTDs › JSON Schema Mappings*, avec les mêmes fichiers. Neovim et Helix : donner la même association au serveur de langage JSON.
- **Les garder à jour.** Relancer `alta schemas --out .alta/schemas` après une mise à jour d'`alta`. `alta schemas --out .alta/schemas --check` n'écrit rien : la commande affiche `schemas up to date`, ou une ligne `stale:` par fichier qui diffère, et sort alors avec 1.
- **Les flows.** Le dossier contient aussi `alta.flow.schema.json` : ajouter une entrée dont le `fileMatch` est `flow.json`.
- **Autres noms de fichiers.** Ajouter d'autres noms à `fileMatch`, par exemple `"*.chart.json"`.

<NextSteps :items="[
  { title: 'alta schemas', text: 'Chaque option de la commande.', link: '/fr/reference/cli/schemas', kind: 'reference' },
  { title: 'Vérifier un dépôt dans GitHub Actions', text: 'alta lint à chaque pull request.', link: '/fr/recipes/ci-github-actions', kind: 'guide' },
]" />
