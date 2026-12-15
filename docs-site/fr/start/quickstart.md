---
title: Démarrage rapide
type: tutorial
description: "Créer un Agent Chart, le vérifier, le casser et le corriger, lire son plan et l'empaqueter. Environ 5 minutes sur macOS, Linux ou Windows, avec la CLI seule."
---

# Démarrage rapide

À la fin de cette page, un Agent Chart passe `alta lint`, le plan de son installation a été lu, et son archive est écrite avec son empreinte.

La page ne demande ni Mac ni Alta OS. Ses commandes écrivent un dossier et une archive là où elles sont lancées ; elles n'installent rien et ne lancent rien.

<Prereqs time="5 minutes">

- macOS, Linux ou Windows.
- Node 20 ou plus (`node --version`).

</Prereqs>

<Steps>

<Step title="Installer la CLI" id="install-the-cli">

```sh [Terminal]
npm install --global @altasystem/cli
alta help
```

`alta help` affiche la version sur sa première ligne, puis les commandes : la CLI est installée.

Sans installation globale, écrire `npx @altasystem/cli` à la place de `alta` dans chaque commande de cette page. Détails : [Installer la CLI](/fr/start/install).

</Step>

<Step title="Créer un chart" id="create-a-chart">

Un chart est un dossier qui dit ce dont un agent a besoin. Dans un dossier au choix :

```sh [Terminal]
alta chart new morning-brief --kind agent
```

À son premier lancement dans un terminal, `alta` pose une question avant de répondre : envoyer ou non des compteurs d'usage anonymes. `n` dit non, Entrée dit oui ; [`alta telemetry`](/fr/reference/cli/telemetry) montre et change la réponse.

<!-- example: docs-site/.generated/chart-quickstart/new.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne nomme les quatre fichiers du nouveau dossier `morning-brief/` :

| Fichier | Ce qu'il contient |
| --- | --- |
| `chart.json` | Ce que le chart installe, ce dont il a besoin et comment il prouve qu'il marche. |
| `README.md` | Ce que le propriétaire lit en premier. |
| `agents/morning-brief/SOUL.md` | Qui est l'agent, ce qu'il fait, ce qu'il ne fait jamais. |
| `agents/morning-brief/AGENTS.md` | Sa routine, les outils qu'il peut utiliser, quand il demande d'abord. |

`chart.json` est le seul fichier que le moteur lit comme une structure. Sa section `parts` liste les changements que fait une installation, ici un seul :

<!-- example: docs-site/.generated/chart-quickstart/chart.json#/parts -->
```json [chart.json: parts]
(drawn from the CLI)
```

`do` nomme un exécuteur : une action d'une liste fermée, jamais une commande. `undo` dit comment la partie s'annule, et `proof` est la vérification en lecture seule qui montre que l'agent est là. Chaque champ : [Anatomie d'un chart](/fr/charts/concepts/anatomy).

</Step>

<Step title="Le vérifier" id="lint-it">

`alta lint` applique les mêmes règles que le moteur. Un chart qui passe est un chart que le moteur accepte.

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

La ligne qui compte est la dernière : `0 errors`. `runs on` liste les runtimes qui peuvent faire tourner le chart ; les parenthèses après `hermes` nomment ce que ce runtime laisse de côté.

L'avertissement est attendu : <ErrorRef id="chart.source-placeholder" /> dit que `source` contient encore des zéros. Ce champ se remplit quand le chart est [publié](/fr/marketplace/publish).

</Step>

<Step title="Le casser, puis le corriger" id="break-it">

Dans `morning-brief/chart.json`, remplacer `"do": "agent.create"` par `"do": "shell.run"`, puis vérifier à nouveau :

```sh [Terminal]
alta lint morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint-broken.txt -->
```text [Sortie]
(drawn from the CLI)
```

La dernière ligne compte maintenant `2 errors`, et la commande sort avec le code 1. Chaque problème se lit de la même façon :

| Ligne | Ce qu'elle donne |
| --- | --- |
| `error:` ou `warning:` | Le champ (`parts[0].do`), ce qui ne va pas, et l'id de la règle entre crochets. |
| `detail:` | La valeur trouvée, quand la règle a plus à dire. |
| `fix:` | Ce qu'il faut changer. |
| `docs:` | L'adresse de la règle sur la [page des erreurs](/fr/reference/errors). |

La première erreur est <ErrorRef id="chart.part-executor" /> : `shell.run` n'est pas un exécuteur. La seconde, <ErrorRef id="chart.capabilities" />, en découle : `capabilities` doit lister ce dont les exécuteurs du chart ont besoin, ni plus ni moins.

Remettre `"do": "agent.create"` et relancer `alta lint morning-brief` : la dernière ligne compte `0 errors`.

</Step>

<Step title="Lire le plan" id="read-the-plan">

`alta template` affiche ce que ferait l'installation du chart. La commande lit le dossier et n'installe rien.

```sh [Terminal]
alta template morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/template.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne finit par `installable`. `on local` nomme la machine pour laquelle le plan est calculé : un Mac de référence avec une puce Apple, pas la machine où tourne la commande. La sortie est la même sur tout ordinateur.

| Section | Ce qu'elle dit |
| --- | --- |
| `runtime` | Le runtime sur lequel l'agent tournerait, et ce que le chart lui demande. |
| `needs` | À quoi chaque besoin est lié. Ici l'esprit : l'IA avec laquelle l'agent réfléchit. |
| `risk` | Le niveau et ses raisons, calculés depuis le chart, jamais déclarés par son auteur. |
| `network` | Les services en ligne auxquels le chart parle, et ce qui sort de la machine. |
| `requires` | Les charts à installer d'abord. |
| `sign-ins` | Les comptes que le propriétaire connecte. |
| `parts` | Chaque changement dans l'ordre, avec son exécuteur et son annulation. |
| `proofs` | Les vérifications en lecture seule qui montrent que ça marche. |
| `repairs` | Ce qui est réparé sans demander, et ce qui est toujours demandé. |

`parts` a deux lignes pour une seule partie dans `chart.json` : le besoin `mind` ajoute sa propre partie, `bind-need-mind`.

</Step>

<Step title="L'empaqueter" id="package-it">

`alta package` vérifie encore le chart, puis écrit une archive.

```sh [Terminal]
alta package morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/package.txt -->
```text [Sortie]
(drawn from the CLI)
```

La première ligne donne l'archive, avec son chemin complet sur la machine. L'archive est déterministe : les mêmes fichiers donnent toujours la même archive, donc les deux mêmes empreintes.

`tree digest` est l'empreinte des fichiers du chart. Elle devient `source.sha256` quand le chart est publié, et c'est elle que `alta pull` compare à l'index quand une machine télécharge le chart.

</Step>

</Steps>

## Le résultat

- `morning-brief/` : un chart qui passe `alta lint`.
- Son plan : ce que ferait une installation, lu avant de toucher une machine.
- `morning-brief.alta.tar` : son archive, avec l'empreinte qui l'identifie.

Rien n'est encore installé. [Installer un chart sur un Mac](/fr/start/first-install) installe ce chart avec Alta OS.

## Si quelque chose échoue

| Ce que dit `alta` | Quoi faire |
| --- | --- |
| `not overwriting morning-brief/chart.json, …` | Le dossier existe déjà. Choisir un autre nom, ou ajouter `--force` pour réécrire le squelette. |
| `unknown chart kind …` | Donner à `--kind` une des sortes que liste le message. |
| `The path given to alta lint does not exist.` | Lancer la commande depuis le dossier qui contient `morning-brief/`. Règle <ErrorRef id="file.found" />. |
| `morning-brief does not pass alta lint:` | `alta template` vérifie d'abord le chart. Corriger ce que signale `alta lint morning-brief`. |
| `not packaged: fix the problems first` | Pareil : `alta package` n'écrit aucune archive pour un chart qui a une erreur. |

D'autres cas : [Dépannage](/fr/troubleshooting).

<NextSteps :items="[
  { title: 'Installer un chart sur un Mac', text: 'Installer ce chart avec Alta OS, le vérifier, le mettre à jour, le retirer.', link: '/fr/start/first-install', kind: 'tutorial' },
  { title: 'Empaqueter un agent', text: 'Un vrai agent, avec une connexion, un horaire et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Publier un chart', text: 'Épingler un commit, le lister dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
]" />
