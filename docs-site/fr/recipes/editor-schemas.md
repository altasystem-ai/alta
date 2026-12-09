---
title: "Autocomplétion dans ton éditeur"
type: guide
description: "Les noms de champs, les valeurs permises et les erreurs pendant que tu tapes, dans VS Code ou tout éditeur qui lit JSON Schema."
---

# Autocomplétion dans ton éditeur

Tu veux que ton éditeur propose les noms de champs et les valeurs permises, et souligne une erreur avant que tu lances `alta lint`.

## Solution

Écris une fois les schémas JSON dans ton projet :

```sh [Terminal]
alta schemas --out .alta/schemas
```

Puis dis à VS Code quel schéma va avec quel fichier, dans `.vscode/settings.json` :

<!-- example: examples/recipes/vscode/settings.json -->
```json [.vscode/settings.json]
(tiré de l'exemple)
```

Ouvre `chart.json` : taper `"kind": "` liste les sortes de chart, et un champ mal écrit est souligné.

## Comment ça marche

`alta schemas` écrit un schéma JSON par standard, les mêmes que ceux de `alta lint` et du SDK. Le réglage `json.schemas` associe des noms de fichiers à ces schémas : rien à ajouter dans tes fichiers de contenu. Les schémas voient la forme d'un fichier (noms, types, listes fermées) ; `alta lint` fait le reste, comme une référence à un besoin que le chart ne déclare pas.

## Variantes

- **Autres éditeurs.** IDE JetBrains : *Settings › Languages & Frameworks › Schemas and DTDs › JSON Schema Mappings*, avec les mêmes fichiers. Neovim et Helix : donne la même association au serveur de langage JSON.
- **Les garder à jour.** Relance `alta schemas --out .alta/schemas` après une mise à jour de `alta` ; `alta schemas --out .alta/schemas --check` échoue s'ils sont en retard.
- **Autres noms de fichiers.** Ajoute tes noms à `fileMatch`, par exemple `"*.chart.json"`.

<NextSteps :items="[
  { title: 'alta schemas', text: 'Chaque option de la commande.', link: '/fr/reference/cli/schemas', kind: 'reference' },
  { title: 'Vérifier un dépôt dans GitHub Actions', text: 'alta lint à chaque pull request.', link: '/fr/recipes/ci-github-actions', kind: 'guide' },
]" />
