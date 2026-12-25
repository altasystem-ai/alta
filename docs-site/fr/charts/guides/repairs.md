---
title: Déclarer les réparations
type: guide
description: "Ajouter une preuve alive et une réparation à un chart, les vérifier avec alta lint, et lire ce que la machine répare sans demander ou demande toujours."
---

# Déclarer les réparations

À la fin de cette page, un chart a une preuve `alive` et une réparation pour elle, `alta lint` accepte les deux, et `alta template` montre quelles réparations la machine du propriétaire lance sans demander et lesquelles elle demande toujours.

Une réparation est une correction d'une liste fermée, essayée quand une preuve `alive` échoue. Sur la machine du propriétaire, la garde lance toute seule ce qui est sûr, puis le signale. Tout le reste est demandé.

<Prereqs time="15 minutes">

- Un chart avec une automatisation et sa partie, qui passe `alta lint`. Cette page utilise le chart `morning-brief` du guide [Empaqueter un agent](/fr/charts/guides/agent) : son automatisation est `morning-brief`, sa partie est `schedule`. Ce guide-là écrit déjà la preuve et la réparation des étapes 1 et 2 ; dans un autre chart, les écrire avec ses propres noms.
- [Les preuves](/fr/charts/concepts/proofs) : ce à quoi répondent `installed`, `ready` et `alive`.

</Prereqs>

<Steps>

<Step title="Dire comment savoir qu'il marche encore" id="alive">

Ajouter une preuve `alive` dans `proofs`. Celle-ci lit, toutes les heures, que l'automatisation a tourné dans les 26 dernières heures :

<!-- example: examples/chart-agent/morning-brief/chart.json#/proofs/alive -->
```json [chart.json : proofs.alive]
(drawn from the example)
```

| Champ | Ce qu'il dit |
|---|---|
| `check` | une [vérification](/fr/reference/standards/checks) en lecture seule, qui ne coûte rien : aucun appel à un modèle, aucun réseau au-delà de la machine |
| `every` | tous les combien la preuve est lue : `5m` au moins, `15m` par défaut |
| `repair` | les ids des réparations à essayer, dans l'ordre |
| `part` | la partie que la preuve surveille : une panne que rien ne répare propose de refaire l'étape de cette partie |
| `title` | ce que la preuve prouve, en anglais et en français |

```sh [Terminal]
alta lint morning-brief
```

Tant que le chart n'a pas de `repairs`, la première ligne commence par `FAIL` : <ErrorRef id="repair.proof" />, avec le détail `rerun is not a repair of this chart`. L'étape suivante la déclare.

</Step>

<Step title="Déclarer la réparation" id="repair">

Ajouter `repairs`, avec l'id que nomme la preuve :

<!-- example: examples/chart-agent/morning-brief/chart.json#/repairs -->
```json [chart.json : repairs]
(drawn from the example)
```

`kind` vient d'une [liste fermée](/fr/charts/concepts/repairs#les-sortes). `args` ne nomme que ce que le chart déclare, ici son automatisation, en valeurs littérales : jamais une référence à une valeur, jamais un secret. Ajouter un `title` en anglais et en français quand les mots de la sorte ne suffisent pas.

Cette sorte lance l'exécuteur `automation.run`, dont la capacité est `ask`. Écrire `"capabilities": ["ask", "install"]`, puis vérifier de nouveau :

```sh [Terminal]
alta lint morning-brief
```

La première ligne commence par `ok` et la dernière compte `0 errors`.

</Step>

<Step title="Lire ce que voit le propriétaire" id="owner">

L'étape d'accord dit en un bloc ce que le chart répare tout seul et ce qui est toujours demandé. `alta template` affiche le même bloc à la fin du plan, en anglais, et n'installe rien :

```sh [Terminal]
alta template morning-brief
```

```text [alta template]
repairs (policy auto, the default):
  Always asked:
  - Run morning-brief again: it may cost money.
  - Sign in to Claude again: a person must act.
  - Reconnect Telegram: a person must act.
  - Pair Telegram again: a person must act.
```

La première ligne sous `Always asked` est la réparation de ce chart. Les autres viennent des fournisseurs liés à ses besoins, ici Claude et Telegram, et changent avec eux : un chart ne les écrit pas.

`alta template --json` donne chaque réparation avec sa `class`, `alone` (elle tourne toute seule) et `asked` (pourquoi non).

</Step>

</Steps>

## Quelles réparations tournent sans demander {#classes}

Chaque sorte a une classe, fixée dans le moteur. Un chart ne peut pas la changer :

| Classe | Quoi | Tourne toute seule |
|---|---|---|
| `safe` | remet en place ce que le chart possède, rien à taper, rien à payer, rien d'effacé de ce qui est au propriétaire : relancer un service qu'il possède (`service.restart`), retélécharger son modèle (`model.pull`), remettre le runtime en marche (`runtime.recover`), remettre les règles du moteur dans les consignes de l'agent principal (`instructions.restore`), donner leur nouveau texte aux automatisations d'Alta (`automations.follow`), relier de nouveau Alta au runtime (`runtime.link`), revenir à la dernière version du runtime qui marchait (`runtime.rollback`), rendre au runtime les derniers réglages qu'il savait lire (`runtime.settings`), retirer les fichiers temporaires et les caches que les programmes refont quand le disque est presque plein (`disk.clean`), relancer un canal qui a abandonné après une coupure d'Internet (`channel.reconnect`) | oui, puis signalée |
| `person` | quelqu'un doit taper, choisir ou regarder : se reconnecter, appairer un appareil, appliquer une partie de nouveau | jamais : demandée |
| `money` | peut coûter de l'argent ou un appel à un modèle : refaire tourner une automatisation (`automation.rerun`) | jamais : demandée |
| `data` | efface ou écrase les données du propriétaire (aucune sorte de la liste n'a encore cette classe) | jamais : demandée |

Une réparation `safe` ressemble à celle-ci, tirée du chart d'Alta. La preuve vérifie toutes les 5 minutes que le service Ollama tourne, tant que le besoin d'embeddings est lié à Ollama (`when`). La réparation relance ce service, que le chart possède :

<!-- example: docs-site/.generated/charts/alta-os.json#/proofs/alive/0 -->
```json [chart.json d'alta-os : proofs.alive]
(drawn from the CLI)
```

<!-- example: docs-site/.generated/charts/alta-os.json#/repairs/0 -->
```json [chart.json d'alta-os : repairs]
(drawn from the CLI)
```

Dans le bloc de `alta template`, une réparation `safe` est listée sous `Fixed without asking, and reported:`. `suggest` n'y change rien : avec la politique `ask`, il ajoute les mots « suggérée par l'auteur » à côté de la case que le propriétaire peut cocher.

## Garder une partie demandée {#ask}

Une partie peut être plus prudente que la machine, jamais moins. Avec `"repair": "ask"` sur la partie, chaque réparation d'une preuve qui la nomme est demandée, même une réparation sûre :

```json [chart.json : parts]
{ "id": "schedule", "do": "automation.enable", "args": { "key": "morning-brief" }, "requires": ["agent"], "repair": "ask" }
```

Une réparation `safe` de cette preuve passe alors sous `Always asked:`, avec les mots `its part is always asked`. Toute autre valeur que `"ask"` est refusée (<ErrorRef id="chart.part-repair" />).

## Ce qui se passe sur la machine du propriétaire

L'installeur d'Alta OS allume la réparation automatique : il écrit `allow_repair = true` dans `~/.config/alta/system.toml`, sur un Mac comme sur une machine hébergée, et n'écrit jamais par-dessus une valeur déjà là.

Une tâche de garde tourne toutes les 5 minutes et lit chaque preuve `alive` à sa propre période. Après deux échecs de suite, un incident s'ouvre. La garde lance la première réparation permise de la liste de la preuve et relit la preuve : trois essais par réparation, puis la suivante, puis elle abandonne et demande au propriétaire.

Une chose revient sans réparation déclarée : une compétence ou une automatisation créée par une partie et qui manque est remise une fois par 24 heures ([Réparations et accords permanents](/fr/charts/concepts/repairs)).

Seule la preuve qui passe de nouveau compte comme réparé. Chaque réparation, chaque question et chaque arrêt est une ligne du journal.

Le propriétaire règle le reste avec `alta repairs`, sur une machine où [Alta OS](/fr/start/alta-os) tourne :

| Commande | Ce qu'elle fait |
|---|---|
| `alta repairs policy` | montre la politique et l'interrupteur de la machine |
| `alta repairs policy ask` | demande avant chaque réparation : écrit `repair = "ask"` dans `system.toml`, cette ligne et rien d'autre |
| `alta repairs list` | liste les réparations de chaque chart installé, avec la classe de chacune |
| `alta repairs grant <chart> <repair>` | avec `ask`, laisse une réparation `safe` tourner sans question ; `alta repairs revoke` retire cet accord |
| `alta repairs again <chart> <repair>` | relance une réparation qui s'est arrêtée, sans attendre le lendemain ; les pages de Système ont le même bouton |
| `alta repairs pause`, `alta repairs resume` | arrête tout de suite chaque réparation automatique, les relance |
| `alta repairs log` | montre ce qui a été réparé, demandé ou abandonné |

`allow_repair = false` dans `system.toml` éteint la réparation automatique.

## Si alta lint refuse le chart

`alta lint morning-brief --json` donne le message complet du validateur pour chaque problème.

| Règle | Ce qu'elle a trouvé | Correction |
|---|---|---|
| <ErrorRef id="repair.proof" /> | une preuve `alive` nomme une réparation que le chart ne déclare pas | la déclarer dans `repairs`, ou corriger l'id |
| <ErrorRef id="chart.capabilities" /> | `capabilities` diffère de ce que demande l'exécuteur de la réparation | lister exactement ce que donne le message, ici `["ask", "install"]` |
| <ErrorRef id="repair.kind" /> | une sorte qui n'est pas dans la liste fermée | choisir une des sortes qu'affiche la ligne de détail |
| <ErrorRef id="repair.target" /> | `args` nomme une automatisation, un service ou un modèle que ce chart ne déclare pas | en nommer un que le chart déclare |
| <ErrorRef id="repair.args" /> | une référence à une valeur, comme `$hour`, ou un secret dans `args` | écrire une valeur littérale |
| <ErrorRef id="chart.alive-every" /> | `every` sous `5m`, ou qui n'est pas une durée | écrire `5m` ou plus |
| <ErrorRef id="chart.alive-part" /> | `part` ne nomme aucune partie du chart ; avec des réparations et sans `part`, un avertissement | nommer la partie que la preuve surveille |
| <ErrorRef id="external.undeclared" /> | dans un chart sans besoin d'esprit, `automation.rerun` compte comme un accès au réseau | déclarer ce que demande la ligne de détail : [Déclarer les services en ligne](/fr/charts/guides/declare-services) |

<NextSteps :items="[
  { title: 'Réparations et accords permanents', text: 'Classes, attentes, plafonds, abandon, qui fait quoi.', link: '/fr/charts/concepts/repairs', kind: 'concept' },
  { title: 'Preuves', text: 'installed, ready et alive, et les règles de chacune.', link: '/fr/charts/concepts/proofs', kind: 'concept' },
  { title: 'alta repairs', text: 'Chaque sous-commande et option.', link: '/fr/reference/cli/repairs', kind: 'reference' },
]" />
