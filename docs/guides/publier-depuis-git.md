# Publier depuis un dépôt git

Standard : `alta.chart/0.1` avec `origin: "community"`. Référence : `docs/standards/alta-chart-0.1.md` (section
« Catalog and right of use »), code `core/charts/catalog.ts` (`checkSource`). Exemple complet :
`examples/chart-community/reading-log/`.

## La tâche

N'importe qui peut publier une chart depuis son propre dépôt git, sans passer par Alta. Le jeu l'affiche alors
**« Communauté, non vérifié par Alta »** : sur la fiche, sur l'entité et sur ses quêtes. Pour que la chart ne change
pas dans le dos du joueur, la source est **épinglée** sur un commit complet, avec l'empreinte du dossier de la chart.
Un autre commit est une autre version, donc un nouvel accord du joueur.

## Les fichiers

1. Dans ton dépôt, le dossier de la chart (`chart.json` et ses fichiers, comme au guide 5).
2. Dans la chart, `origin: "community"` et `source` :

<!-- example: examples/chart-community/reading-log/chart.json#/source -->
```json
{
  "git": "https://git.example.org/someone/alta-reading-log",
  "ref": "v0.2.0",
  "commit": "3f2c9a1e8b7d6c5f4e3d2c1b0a9f8e7d6c5b4a39",
  "sha256": "9c1e2a7f0b3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbccdd0"
}
```

- `git` : une adresse `https://`, sans identifiant ni mot de passe ;
- `commit` : le sha complet (40 caractères hexadécimaux), **jamais** une branche ni un tag seul ;
- `ref` : facultatif, pour l'affichage (le tag) ;
- `sha256` : l'empreinte du dossier de la chart, que `alta package` affiche.

3. **Ne déclare pas** `verified` : une chart de la communauté qui se dit vérifiée est refusée. La vérification est
   un geste d'Alta (`review`), pas de l'auteur.

## Étapes

1. Écris la chart et valide-la : `node tools/cli/bin/alta.mjs lint <dossier>`.
2. `node tools/cli/bin/alta.mjs package <dossier>` : l'archive et l'empreinte du dossier (`source.sha256`).
3. Commite, tague (`git tag v0.2.0`), pousse ; relève le commit complet : `git rev-parse v0.2.0^{commit}`.
4. Reporte `commit` et `sha256` dans `source`, revalide.
5. Donne l'adresse et le commit : le joueur les colle dans le store.

## Ce qui reste interdit, même dans une chart de la communauté

Les mêmes règles que pour Alta : exécuteurs de la liste fermée seulement, aucun code exécuté depuis un fichier,
`support` obligatoire. En plus : jamais de script livré (`chart.scripts-alta`), jamais de programme autorisé en exec
(`chart.exec-alta`), jamais les outils du plancher (`chart.tools-floor`). Une chart de la communauté n'est jamais
installée par défaut (`default` est refusé dans le catalogue), et son entrée de catalogue porte sa `source`.

## La validation

Règles de `checkSource` et `checkChart` :

- `chart.community-source` : une chart de la communauté est épinglée sur un commit, avec son empreinte ;
- `chart.source` : `source.commit` complet, `source.git` en https sans identifiants, `source.sha256` bien formé ;
- `chart.source-placeholder` : la source contient encore des zéros ;
- `chart.community-verified` : une chart de la communauté ne peut pas se dire vérifiée.
