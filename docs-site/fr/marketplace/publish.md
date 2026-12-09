---
title: "Publier un chart"
type: guide
description: "Partage un chart depuis ton propre dépôt git : épingle-le sur un commit et son empreinte avec alta publish, puis liste-le dans un dépôt de charts par une pull request."
---

# Publier un chart

Tu partages un chart depuis ton propre dépôt git. `alta publish` vérifie que le commit est poussé et affiche deux choses : le bloc `source`, qui épingle ton chart sur ce commit et son empreinte, et le pointeur dont un dépôt de charts a besoin pour le lister. Tu ajoutes le pointeur à un dépôt de charts par une pull request ; sa relecture décide quand on peut l'installer.

> **Alpha.** La marketplace est en alpha : les dépôts, le format de l'index et la relecture peuvent encore changer.

<Prereqs time="10 minutes">

- Un chart qui passe `alta lint` : ici `morning-brief`, de [ton premier chart](/fr/charts/quickstart).
- Un dépôt git avec un remote en `https://`, lisible sans mot de passe.
- Pour un chart que d'autres installent : `"privacy": "shareable"` ([Partager un agent](/fr/charts/guides/share)) et une `locality` ([Dire ce que ton chart utilise en ligne](/fr/charts/guides/declare-services)).

</Prereqs>

<Steps>

<Step title="Commite et pousse" id="push">

`alta publish` ne fait que lire ton dépôt : il ne commite, ne pousse et ne récupère jamais rien. Commite le dossier du chart et pousse-le d'abord, pour que le commit qu'il épingle soit un commit que tout le monde peut cloner.

```sh [Terminal]
git add morning-brief
git commit -m "Morning brief"
git push
```

</Step>

<Step title="Récupère la source et le pointeur" id="publish">

`alta publish` vérifie le dossier avec les règles de `alta lint`, vérifie qu'il est commité et poussé, et calcule l'empreinte du dossier à ce commit. Il n'envoie rien : publier est un essai à blanc dans cette version.

```sh [Terminal]
alta publish morning-brief
```

<!-- example: docs-site/.generated/marketplace/publish.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Mets la source dans le chart" id="source">

Copie le bloc `source` dans `chart.json`, à côté de `"origin": "community"`. Il dit d'où vient le chart : `git` est une adresse `https://` sans nom d'utilisateur ni mot de passe, `commit` le commit complet de 40 caractères (jamais une branche, ni un tag seul), `sha256` l'empreinte. N'écris jamais `verified` : un chart de la communauté qui se dit vérifié est refusé.

<!-- example: docs-site/.generated/marketplace/source.json -->
```json [morning-brief/chart.json : source]
(drawn from the CLI)
```

L'avertissement sur les valeurs provisoires a disparu. Commite et pousse aussi ce changement.

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/marketplace/lint-sourced.txt -->
```text [Sortie]
(drawn from the CLI)
```

</Step>

<Step title="Ouvre une pull request sur un dépôt de charts" id="pointer">

Un dépôt de charts liste un chart gardé dans ton dépôt par un pointeur : un fichier, `sources/<id du chart>.json`, qui contient le commit et l'empreinte qu'`alta publish` a affichés. Ajoute-le dans une pull request. La première fois, ajoute aussi `publishers/<ton id>.json` avec ton nom et ton identifiant chez l'hébergeur.

<!-- example: docs-site/.generated/marketplace/pointer.json -->
```json [sources/morning-brief.json]
(drawn from the CLI)
```

Les vérifications du dépôt clonent ton commit, recalculent l'empreinte et refusent la moindre différence. Ensuite une relecture fixe le statut du chart : d'ici là, le chart est listé mais personne ne peut le récupérer. Vois [Comment les charts sont relus](/fr/marketplace/review).

</Step>

</Steps>

## Une nouvelle version

Change le chart, monte sa `version`, écris ce qui a changé dans `changes`, commite, pousse, et relance `alta publish` : un nouveau commit, c'est une nouvelle empreinte, donc un nouveau pointeur et une nouvelle relecture. Une nouvelle version qui demande plus (un nouveau service, une nouvelle connexion, plus de permissions) redemande l'accord du propriétaire avant de s'installer.

## Pièges

| Fais | Évite |
|---|---|
| Le commit complet, 40 caractères | Une branche ou un tag : ils bougent |
| Une adresse `https://` que tout le monde peut cloner | Une adresse avec un nom d'utilisateur, un mot de passe ou un jeton : refusée |
| Les mêmes règles que tout chart : liste fermée, une preuve par partie, `support`, `locality` | Attendre d'un chart de la communauté qu'il fasse plus : il ne lance jamais de code, et n'apporte jamais de scripts |
| Dire dans le résumé ce que fait ton chart | Le dire vérifié : refusé |

<NextSteps :items="[
  { title: 'Comment les charts sont relus', text: 'Les vérifications, les statuts, et le temps que ça prend.', link: '/fr/marketplace/review', kind: 'concept' },
  { title: 'Valider en CI', text: 'alta lint --json à chaque push.', link: 'https://world.altasystem.ai/docs/fr/guides/tools/validate-ci', kind: 'guide' },
  { title: 'alta publish', text: 'Chaque option de la commande.', link: '/fr/reference/cli/publish', kind: 'reference' },
]" />
