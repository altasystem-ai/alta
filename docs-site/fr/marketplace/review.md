---
title: Comment les charts sont relus
type: concept
description: "Entre une pull request sur le registre communautaire et la première installation : les vérifications, le statut de chaque version, et qui le fixe."
---

# Comment les charts sont relus

À la fin de cette page, le statut de relecture d'une version du store se lit d'un coup d'œil : quelles vérifications le fixent, et qui décide. Chaque version d'un chart dans un dépôt de charts porte un statut ; trois d'entre eux laissent installer, trois bloquent.

La relecture est un signal pour qui choisit un chart. Ce qui protège une machine est le même pour tous les charts : des listes fermées d'actions, et un plan qui liste chaque changement avec son annulation.

> **Alpha.** Le store est en alpha : les dépôts de charts, le format de l'index et la relecture peuvent encore changer.

## De la pull request à l'installable

Voici le chemin d'un chart dans le store. Les règles vivent dans le registre communautaire, à côté des charts.

1. **Un éditeur ouvre une pull request** qui ajoute `sources/<id du chart>.json` (ou le dossier du chart sous `charts/`), comme dans [Publier un chart](/fr/marketplace/publish).
2. **Des vérifications automatiques tournent dessus**, sans aucun secret. Elles utilisent les outils de la branche principale du registre : une pull request ne change donc jamais les règles qui la vérifient :
   - ce qui peut changer : seulement les charts et le fichier d'éditeur de l'auteur, jamais l'index, le chart d'un autre éditeur ou une version déjà publiée ;
   - `alta lint --strict` : le schéma, les listes fermées, les règles d'un chart partageable, et le [plancher de localité](/fr/charts/concepts/locality#what-lint-can-prove) ;
   - l'empreinte : le commit de l'éditeur est récupéré, l'empreinte du dossier est recalculée et doit être celle du pointeur ;
   - les fichiers : seulement du texte, du JSON et des images des types permis ; pas d'exécutable, pas d'archive, pas de lien, pas de fichier caché ;
   - le texte : caractères cachés ou bidirectionnels, longues suites encodées, téléchargement envoyé dans un shell, consignes d'ignorer les règles ou d'envoyer des données ailleurs, mention d'un coffre d'identifiants, adresses d'hôtes que le chart ne déclare pas comme services.

   Un constat nomme le fichier, la ligne et la règle, jamais le texte. Un fichier d'un type refusé fait échouer la pull request ; un constat dans le texte donne plutôt un statut à la version.
3. **Un modérateur le lit et fusionne.** Le modérateur ouvre les fichiers que les constats nomment, et compare ce que le chart demande (capacités, permissions, connexions, services en ligne) avec ce que dit son résumé. Personne ne relit un chart qu'il a publié.
4. **L'index est reconstruit** sur la branche principale, par la tâche propre au registre : chaque pointeur est récupéré à son commit, chaque version qu'aucun modérateur n'a tranchée est auditée à nouveau, puis l'index est construit avec `alta repo index`, signé, et servi sur `registry.altasystem.ai`. Une pull request ne modifie jamais l'index, et quand la tâche échoue, l'index précédent reste.

## Les statuts {#the-statuses}

| Statut | Installable | Fixé par |
|---|---|---|
| `pass` | Oui | Les vérifications automatiques, quand elles ne trouvent rien, ou un modérateur |
| `warn` | Oui, affiché avec une note | Les vérifications automatiques, pour un constat léger (un hôte non déclaré, une longue suite encodée), ou un modérateur |
| `review` | Oui, affiché avec une note | Un modérateur qui a lu la version et garde une réserve |
| `pending` | **Non** | Les vérifications automatiques, tant qu'un constat attend un modérateur |
| `error` | **Non** | Les vérifications automatiques, quand les fichiers ne peuvent pas être audités |
| `malicious` | **Non** | Un modérateur |

La décision d'un modérateur l'emporte toujours sur le statut automatique. Un constat qui demande une lecture (caractères cachés, téléchargement envoyé dans un shell) garde la version en `pending` jusqu'à ce qu'un modérateur inscrive `pass`, `warn`, `review` ou `malicious`.

`alta search` dit pourquoi une version ne peut pas être installée, et `alta pull` la refuse avec la même phrase. Sous une version installable, la commande ajoute `the review left a warning` pour `warn` et `a maintainer has yet to read it` pour `review`.

Une version peut aussi être **retirée** plus tard, avec une raison : elle reste dans l'index pour que les machines l'apprennent, et `alta pull` la refuse avant de télécharger quoi que ce soit.

Les charts d'Alta sont des pointeurs vers le dépôt d'Alta, listés par un modérateur. Leur statut est `pass`, fixé par Alta, leur auteur.

## Ce qu'une relecture ne fait pas

- Ce n'est pas elle qui protège une machine : un chart ne lance rien. Il nomme des actions qu'Alta OS connaît déjà, et le propriétaire voit chacune d'abord.
- Elle ne remplace pas le jugement de chacun : le badge, les services et le plan sont affichés avant l'installation. Voir [Badges](/fr/marketplace/badges).
- Elle ne voit pas tout : l'audit du texte est un ensemble d'heuristiques. Il manque ce qu'un auteur soigneux cache, et il signale des phrases honnêtes.
- Elle ne surveille pas un chart après l'installation : ce qu'un agent fait en tournant est borné par ses permissions, que son runtime applique.

## Où en est la relecture

- Le store relit chaque version de cette façon aujourd'hui. Les étapes des modérateurs sont dans le [REVIEWING.md](https://github.com/altasystem-ai/registry/blob/main/REVIEWING.md) du registre (en anglais).
- Une vérification est écrite et pas lancée : une installation contre des programmes factices, réseau coupé, pour un chart qui se dit `local` ou `local-first`.
- Une relecture n'est pas signée aujourd'hui : l'index nomme qui a décidé (`audit.by`), et ne porte aucune signature du relecteur.
- Un dépôt de charts [tenu par soi-même](/fr/marketplace/run-a-repository) fixe les statuts dans son `moderation.json` ; tout ce qu'il liste reste `pending` tant que ce n'est pas fait.

<NextSteps :items="[
  { title: 'Badges', text: 'Officiel, vérifié, communauté : qui a vérifié quoi.', link: '/fr/marketplace/badges', kind: 'concept' },
  { title: 'Signaler un chart', text: 'Quand un chart est faux ou dangereux.', link: '/fr/marketplace/report', kind: 'guide' },
  { title: 'Tenir un dépôt de charts', text: 'Fixer les statuts de son propre index.', link: '/fr/marketplace/run-a-repository', kind: 'guide' },
]" />
