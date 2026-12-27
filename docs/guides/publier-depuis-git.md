# Publier depuis un dépôt git

Standard : `alta.chart/0.2`, `alta.index/0.1`. Référence : `docs/standards/alta-index-0.1.md` (section
« A charts repository »), code `core/charts/catalog.ts` (`checkSource`). Exemple complet :
`examples/chart-community/reading-log/`.

## La tâche

N'importe qui peut publier une chart depuis son propre dépôt git, sans passer par Alta. Le jeu l'affiche alors
**« Communauté, non vérifié par Alta »** : sur la fiche, sur l'entité et sur ses quêtes. Pour que la chart ne change
pas dans le dos du joueur, la source est **épinglée** sur un commit complet, avec l'empreinte du dossier de la chart.
Un autre commit est une autre version, donc un nouvel accord du joueur.

## Les fichiers

1. Dans ton dépôt, le dossier de la chart (`chart.json` et ses fichiers, comme au guide 5).
2. Dans un dépôt de charts, un pointeur vers la chart, `sources/<nom>.json` :

<!-- example: examples/charts-repo/sources/tea-timer.json -->
```json
{
  "git": "https://git.example.org/quiet-lab/tea-timer",
  "commit": "2222222222222222222222222222222222222222",
  "sha256": "3c457232ee6e2a77655028ab3bd012229d6e63b430d742a3d23987dbc8ab22a0"
}
```

- `git` : une adresse `https://`, sans identifiant ni mot de passe ;
- `commit` : le sha complet (40 caractères hexadécimaux), **jamais** une branche ni un tag seul ;
- `path` : facultatif, le dossier de la chart dans le dépôt ;
- `sha256` : l'empreinte du dossier de la chart, que `alta package` affiche.

La chart elle-même ne dit ni d'où elle vient, ni qui l'a relue : c'est le dépôt de charts qui le dit.

## Étapes

1. Écris la chart et valide-la : `node tools/cli/bin/alta.mjs lint <dossier>`.
2. `node tools/cli/bin/alta.mjs package <dossier>` : l'archive et l'empreinte du dossier.
3. Commite, tague (`git tag v0.2.0`), pousse ; relève le commit complet : `git rev-parse v0.2.0^{commit}`.
4. Reporte `commit` et `sha256` dans le pointeur : `alta publish <dossier>` l'affiche tout prêt.
5. Propose le pointeur au dépôt de charts, par une pull request.

## Ce qui reste interdit, même dans une chart de la communauté

Les mêmes règles que pour Alta : exécuteurs de la liste fermée seulement, aucun code exécuté depuis un fichier,
En plus : jamais de script livré (`chart.scripts-alta`), jamais de programme autorisé en exec
(`chart.exec-alta`), jamais les outils du plancher (`chart.tools-floor`). Une chart de la communauté n'est jamais
installée par défaut (`default` est refusé dans le catalogue), et son entrée de catalogue porte sa `source`.

## La validation

Règles de `checkSource` et `checkChart` :

- `commit` complet, `git` en https sans identifiants, `sha256` bien formé ;
- `chart.core` : la chart n'a que les champs du format, donc ni `source`, ni `verified`.
