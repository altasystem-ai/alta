---
title: Réunir un service entier en un bundle
type: guide
description: "Écrire un chart bundle : une installation qui amène plusieurs charts publiés dans un espace après un seul accord, chacun comme sa propre instance."
---

# Réunir un service entier en un bundle

À la fin de cette page, un chart bundle liste trois charts publiés, dont un optionnel, passe `alta lint` seul et avec ses membres, et montre son plan avec `alta template`.

Un bundle (`"kind": "bundle"`) installe un service entier en une fois : le responsable d'un espace et les agents qui travaillent avec lui, les agents d'une boutique, une équipe commerciale. Son seul contenu est la liste de ses **membres**, `requires.charts`. Il ne copie rien. Chaque membre est installé comme sa propre instance de l'espace, avec sa release, son rôle, ses valeurs, ses besoins et ses mises à jour, exactement comme s'il était installé seul. Un membre fait pour être installé une fois par machine l'est pour la machine, pas dans l'espace : ici `morning-brief`, qui se sert de la mémoire de la machine.

Un store montre un bundle comme un pack (« Pack · 3 charts en une installation »), et son aperçu liste les membres, les optionnels étant marqués.

<Prereqs time="10 minutes">

- Le [Démarrage rapide](/fr/start/quickstart) : `alta lint` et `alta template`.
- [Installer un agent dans un espace](/fr/charts/guides/spaces) : les membres d'un bundle s'installent dans un même espace, et un membre peut y donner ou y exiger un rôle.
- `git`, pour copier les dossiers de l'exemple.
- Rien d'autre : chaque commande de cette page lit des dossiers et n'installe rien.

</Prereqs>

<Steps>

<Step title="Récupérer le bundle et ses membres" id="get">

`alta chart new` n'a pas de squelette pour un bundle : un bundle est un seul `chart.json`, court. Celui de cette page est dans les exemples du dépôt, à côté des trois charts qu'il liste. Copier les quatre dossiers :

```sh [Terminal]
git clone https://github.com/altasystem-ai/alta.git
cp -r alta/examples/chart-bundle/space-starter alta/examples/chart-agent/space-lead alta/examples/chart-agent/social-posts alta/examples/chart-agent/morning-brief .
```

`space-starter/chart.json` est le bundle entier :

<!-- example: examples/chart-bundle/space-starter/chart.json -->
```json [space-starter/chart.json]
(tiré de l'exemple)
```

En plus de ce que dit tout chart (son id, sa version, ses textes, son auteur, sa licence, son prix, son origine, `source` et `support`), un bundle a trois choses :

| Champ | Ce qu'un bundle écrit |
|---|---|
| `kind` | `"bundle"` |
| `requires.charts` | ses membres : de 2 à 12 charts publiés, dans l'ordre de leur installation |
| `parts`, `capabilities` | `[]` et `[]` : un bundle ne fait rien lui-même |

Il n'a ni agent, ni valeur, ni besoin, ni connexion, ni flow, ni preuve à lui, et ne dit ni `locality`, ni `external`, ni `privacy` : ce qu'un bundle demande, c'est ce que demandent ses membres.

</Step>

<Step title="Lister les membres" id="members">

<!-- example: examples/chart-bundle/space-starter/chart.json#/requires -->
```json [space-starter/chart.json : requires]
(tiré de l'exemple)
```

Chaque membre est un chart publié, nommé par son `id` avec la plage de versions que le bundle accepte.

- **Une sorte qu'un bundle peut contenir.** Un membre est un chart `agent`, `team`, `module`, `skill` ou `content`. Jamais un `system`, un `runtime`, un `package` ni un autre bundle.
- **L'ordre est celui de l'installation.** `space-lead` donne le rôle `lead` et `social-posts` l'exige : le responsable est donc listé en premier.
- **Un seul membre par rôle.** Deux membres qui donnent le même rôle de l'espace ne peuvent pas être installés tous les deux.
- **`"optional": true`** marque un membre que le propriétaire peut laisser de côté au moment de l'accord. Sans ce choix, il est installé. Au moins un membre n'est pas optionnel.
- **Listé une seule fois.** Un chart n'est membre qu'une fois.

</Step>

<Step title="Le vérifier" id="check">

```sh [Terminal]
alta lint space-starter
```

<!-- example: docs-site/.generated/bundle/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

La ligne qui compte est `0 errors`. Pour voir un refus, retirer les deux derniers membres de `requires.charts`, pour qu'il n'en reste qu'un, et relancer la commande :

```sh [Terminal]
alta lint space-starter
```

<!-- example: docs-site/.generated/bundle/lint-one-member.txt -->
```text [Sortie]
(drawn from the CLI)
```

La ligne `detail:` dit ce que ce fichier a de faux, et `fix:` quoi écrire. Remettre les deux membres. Tous les cas de la règle : <ErrorRef id="chart.bundle" />.

</Step>

<Step title="Le vérifier avec ses membres" id="check-members">

Lu seul, un bundle ne connaît de ses membres que leur id. En donnant aussi leurs dossiers à `alta lint`, la commande vérifie ce qu'eux seuls disent : que chacun est d'une sorte qu'un bundle contient, et que leurs rôles vont ensemble.

```sh [Terminal]
alta lint space-starter space-lead social-posts morning-brief
```

<!-- example: docs-site/.generated/bundle/lint-members.txt -->
```text [Sortie]
(drawn from the CLI)
```

Lister maintenant `social-posts` avant `space-lead` dans `requires.charts`, et relancer :

```sh [Terminal]
alta lint space-starter space-lead social-posts morning-brief
```

<!-- example: docs-site/.generated/bundle/lint-order.txt -->
```text [Sortie]
(drawn from the CLI)
```

Un avertissement, pas une erreur : l'installation s'arrêterait à `social-posts`, qui exige un responsable qui n'est pas encore là. Remettre `space-lead` en premier. Deux membres qui donnent le même rôle sont une erreur de la même règle : <ErrorRef id="chart.bundle-roles" />.

</Step>

<Step title="Lire le plan" id="plan">

```sh [Terminal]
alta template space-starter
```

<!-- example: docs-site/.generated/bundle/template.txt -->
```text [Sortie]
(drawn from the CLI)
```

Rien n'est installé. Le plan d'un bundle n'a aucune partie. Ses preuves sont générées : une vérification `chart` par membre non optionnel, donc aucune pour `morning-brief`. Un bundle ne déclare jamais de preuve à lui.

Le risque et les lignes sur le réseau sont ceux du dossier seul, qui ne demande rien. Ce que le propriétaire accepte est calculé sur la machine, là où les membres sont connus : un seul accord qui additionne ce que demande chaque membre à installer, avec le risque le plus élevé, chaque besoin, ce qui sort de la machine et ce qui se répare seul. L'étape suivante le montre.

</Step>

<Step title="L'installer dans un espace" id="install">

Un bundle s'installe comme tout chart, dans l'espace qu'il sert, et l'installation passe par le serveur d'Alta OS ([Installer un chart sur un Mac](/fr/start/first-install)) : `alta install <bundle> --space <espace>` affiche le plan et n'installe rien, et `--yes` le lance. Les membres sont cherchés parmi les charts que la machine a déjà : ceux récupérés d'un dépôt de charts (`alta pull <id>`, dans [Trouver et installer un chart](/fr/marketplace/find-and-install)) et les dossiers de charts qui y ont été copiés.

Voici le plan de `alta install space-starter --space acme`, tel qu'un serveur de test l'affiche pour un Mac qui a les trois membres, dans un nouvel espace `acme` :

<!-- example: docs-site/.generated/bundle/install.txt -->
```text [Sortie]
(drawn from the CLI)
```

Après le risque, la ligne sur le réseau et les preuves du dossier, `members:` dit ce que l'installation fait de chaque membre :

| Dans le plan | Ce que cela veut dire |
|---|---|
| `installed by this bundle` | le membre est installé comme sa propre instance de l'espace, avec son propre plan ; ce qui demande une réponse attend le propriétaire sur la page de ce membre |
| `already here (<version>)` | une version dans la plage du bundle est installée dans l'espace : rien n'est redemandé |
| `blocked (<raison>)` | la machine ou l'espace refuse le membre, et le bundle avec lui |

`consent:` est le seul accord que donne le propriétaire : ce qu'amène chaque membre, chaque besoin, le risque le plus élevé avec toutes ses raisons, les services en ligne, et ce qui est toujours demandé.

Avec `--yes`, la release du bundle est enregistrée, puis chaque membre a sa ligne : `recorded, its install goes on`, ou `already here`. `alta install` installe aussi les membres optionnels : aucune option ne permet d'en laisser un de côté.

Un membre bloqué grise le bundle : il n'est pas installable, et la première ligne du plan nomme chaque membre bloqué avec sa raison. Ici sur une machine qui n'a aucun des trois :

<!-- example: docs-site/.generated/bundle/install-greyed.txt -->
```text [Sortie]
(drawn from the CLI)
```

Rien n'est enregistré, avec ou sans `--yes`, et la commande échoue.

| La première ligne dit | Ce que cela veut dire |
|---|---|
| `<id> <plage> is not in the catalog here` | la machine n'a aucune version du membre dans la plage du bundle : récupérer d'abord le membre |
| `<id> cannot be installed here (<raison>)` | le membre est refusé comme il le serait seul, pour une [raison](/fr/charts/concepts/conditions) telle que `RoleTaken` : un autre agent de l'espace a déjà le rôle qu'il donne |

Un membre qui ne peut pas être enregistré une fois l'accord donné est dit `not recorded (<raison>)` : les autres continuent, le bundle n'est pas prêt, et la commande échoue.

<Callout type="note">

Les trois membres de cette page sont des exemples : les services en ligne qu'ils nomment n'existent pas. S'arrêter au plan avec eux, et installer un bundle dont les membres sont publiés.

</Callout>

</Step>

</Steps>

## Après l'installation

- **Chaque membre suit ses propres versions.** Le bundle ne fixe que des plages. Une nouvelle version du bundle qui ajoute un membre ou élargit une plage redemande l'accord du propriétaire.
- **Retirer le bundle ne retire que sa release.** Les membres restent, et chacun se retire séparément.
- **Retirer un seul membre est permis.** La preuve que le bundle a de ce membre échoue alors : le bundle n'est plus prêt.

## Pièges

| À faire | À éviter |
|---|---|
| Le membre qui donne un rôle listé avant ceux qui l'exigent | Un membre dont le responsable vient plus loin dans la liste : son installation s'arrête |
| Des plages qui suivent les membres (`^0.1.0`, `>=0.4.0 <1.0.0`) | Une version exacte : le bundle est périmé à chaque version d'un membre |
| `optional` sur ce dont un service peut se passer | Tous les membres optionnels : le bundle est refusé |
| Les membres sur la machine avant le bundle (`alta pull <id>`) | Le bundle d'abord : il est grisé tant qu'il manque un membre qu'il installe |
| Une valeur, un besoin ou une connexion dans le membre qui s'en sert | Une section à lui dans le bundle : il est refusé |

Le bundle et ses membres sont dans le dépôt, à `examples/chart-bundle/space-starter` et `examples/chart-agent/` : les blocs de cette page en sont tirés.

<NextSteps :items="[
  { title: 'Installer un agent dans un espace', text: 'Un chart par espace, ses rôles et ce que l’espace partage.', link: '/fr/charts/guides/spaces', kind: 'guide' },
  { title: 'Dépendances', text: 'Ce qu’un chart exige, et comment se lisent les plages.', link: '/fr/charts/concepts/dependencies', kind: 'concept' },
  { title: 'Publier un chart', text: 'Lister le bundle et ses membres dans le store.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Référence des Agent Charts', text: 'Chaque champ d’un chart.', link: '/fr/charts/reference', kind: 'reference' },
]" />
