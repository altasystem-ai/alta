---
title: Installer un chart sur un Mac
type: tutorial
description: "Installer Alta OS, lire le plan du chart du démarrage rapide, l'installer, vérifier qu'il marche, puis le mettre à jour, revenir en arrière et le désinstaller."
---

# Installer un chart sur un Mac

À la fin de cette page, le chart du [Démarrage rapide](/fr/start/quickstart) tourne comme un agent sur le Mac, et `alta status` montre qu'il marche.

<Prereqs time="10 minutes, plus l'installation d'Alta OS">

- Un Mac avec une puce Apple, macOS 13 ou plus.
- Le dossier `morning-brief/` et la commande `alta`, tous deux du [Démarrage rapide](/fr/start/quickstart).

</Prereqs>

<Steps>

<Step title="Installer Alta OS" id="install-alta-os">

Télécharger l'app depuis la [version Alta OS 0.2.24](https://github.com/altasystem-ai/alta/releases/tag/v0.2.24), la faire glisser dans Applications et l'ouvrir.

L'app s'ouvre sur sa page **Installation**. **Commencer** la lance : répondre à ses questions et laisser l'installation se terminer. L'app donne sa propre estimation pour toute l'installation : 20 minutes à 1 heure. L'app s'ouvre quand tout ce qu'il lui faut est là ; un dernier téléchargement, un modèle qui trie la mémoire, continue en arrière-plan. L'app peut être quittée entre-temps : l'installation reprend toute seule quand elle est rouverte.

Garder l'app ouverte : `alta` installe les charts par elle. Pour vérifier que `alta` la trouve :

```sh [Terminal]
alta status
```

La première ligne dit quand la machine a été lue pour la dernière fois ; en dessous, les charts que l'installation a posés. Si `alta` répond `no server of this machine is running`, ouvrir l'app. Détails : [Installer Alta OS](/fr/start/alta-os).

</Step>

<Step title="Lire le plan" id="read-the-plan">

Dans le dossier qui contient `morning-brief/`, donner le dossier à `alta install`, avec `./` devant. Sans `--yes`, la commande affiche le plan et n'installe rien.

```sh [Terminal]
alta install ./morning-brief
```

La première ligne commence par `copied morning-brief 0.1.0` : `alta` a vérifié le dossier, puis l'a copié là où le serveur le lit. Le plan suit. Le voici tel qu'un serveur de test l'affiche pour une machine qui réfléchit avec l'abonnement Claude :

<!-- example: docs-site/.generated/chart-quickstart/install.txt -->
```text [Sortie]
(drawn from the CLI)
```

C'est le plan que `alta template` a affiché dans le Démarrage rapide, calculé cette fois par le serveur du Mac. Sur le Mac :

- l'adresse après `on` est celle de l'app ;
- `needs`, `risk`, `network`, `sign-ins` et `repairs` suivent l'IA choisie pendant l'installation d'Alta OS. Avec un modèle sur le Mac, `needs` dit `Thinking with a model on this machine` et il n'y a pas de section `sign-ins` ;
- la dernière ligne commence par `Nothing installed (only the copy above was made)`.

</Step>

<Step title="L'installer" id="install-it">

```sh [Terminal]
alta install ./morning-brief --yes
```

`alta` affiche le plan à nouveau, puis lance chaque partie dans l'ordre et vérifie chaque preuve. Sur un Mac qui réfléchit avec un modèle sur la machine, la sortie finit ainsi :

```text
release morning-brief 0.1.0, revision 1: recorded
  part-bind-need-mind: already there
  part-agent: Create the agent morning-brief
      openclaw agents add morning-brief --workspace ~/.openclaw/workspace-morning-brief --non-interactive --json
      done
proofs:
  ok      chart morning-brief
  ok      chart morning-brief: need mind
  ok      model
  ok      agent morning-brief
```

Une partie montre sa commande, puis `done` ; elle dit `already there` quand sa preuve tient déjà. L'installation a marché quand chaque ligne sous `proofs:` commence par `ok`. Une ligne qui commence par `not yet` est une preuve que `alta status` continue de suivre.

</Step>

<Step title="Vérifier qu'il marche" id="check-it">

```sh [Terminal]
alta status morning-brief
openclaw agent --agent morning-brief --message "Who are you?"
```

Dans la sortie de `alta status`, la ligne à lire est celle de la release. Quand tout va bien, elle dit `morning-brief 0.1.0, revision 1: As wanted, Works` : les premiers mots répondent à « est-il comme installé ? », le dernier à « est-ce qu'il marche ? ».

La seconde commande pose une question à l'agent par OpenClaw, le runtime que l'installation d'Alta OS a posé. L'app compte aussi le nouveau chart : **Système**, page **Vue d'ensemble**, sous **Ce qui tourne**.

</Step>

<Step title="Le mettre à jour" id="upgrade-it">

Modifier `morning-brief/agents/morning-brief/SOUL.md`, puis monter `"version"` à `0.1.1` dans `chart.json`. [`alta upgrade`](/fr/reference/cli/upgrade) fait une nouvelle révision de la release :

```sh [Terminal]
alta upgrade ./morning-brief --yes
alta status --history morning-brief
```

La mise à jour dit `upgrade morning-brief: revision 1 (0.1.0) → revision 2 (0.1.1)`, puis se déroule comme une installation : les parties déjà là sont gardées, et un agent dont les fichiers ont changé est réécrit. L'historique liste les deux révisions, la courante marquée d'un `*`.

</Step>

<Step title="Revenir en arrière" id="roll-it-back">

[`alta rollback`](/fr/reference/cli/rollback) revient à la révision d'avant. La commande prend l'id du chart, pas le dossier :

```sh [Terminal]
alta rollback morning-brief --yes
```

Revenir en arrière fait une nouvelle révision et ne supprime rien : la sortie dit `release morning-brief 0.1.0, revision 3 (back to revision 1): recorded`. Sans `--yes`, la commande affiche son plan et ne change rien.

</Step>

<Step title="Le désinstaller" id="uninstall-it">

[`alta uninstall`](/fr/reference/cli/uninstall) lance l'annulation de chaque partie dans l'ordre inverse, puis archive l'enregistrement de la release :

```sh [Terminal]
alta uninstall ./morning-brief --yes
```

La dernière ligne est `release morning-brief: uninstalled, its record archived`. `alta status morning-brief` répond alors `no release of morning-brief on this machine`. Le dossier `morning-brief/` n'est pas touché.

</Step>

</Steps>

## Si quelque chose échoue

| Ce que dit `alta` | Quoi faire |
| --- | --- |
| `no server of this machine is running` | Ouvrir l'app Alta OS, puis relancer la commande. |
| `a folder morning-brief/ with a chart.json is here` | Ajouter `./` devant le dossier : `alta install ./morning-brief`. |
| `morning-brief requires alta-os, not installed here` | Terminer l'installation dans l'app Alta OS. |
| `alta-os is Alta OS itself: … a folder does not replace it` | Alta OS ne change qu'avec ses propres mises à jour. Tout autre chart qu'il apporte peut être remplacé par un dossier. Rien n'a été copié. |
| `not installed: fix the problems first` | Le dossier ne passe pas `alta lint` : corriger ce qu'il signale. Rien n'a été copié. |
| `morning-brief 0.1.0 is installed here (revision 1)` | Le chart est déjà installé. `alta upgrade ./morning-brief` fait une nouvelle révision. |
| `is recorded here (revision 1) but does not work yet` | Une partie ne s'est pas bien terminée. `alta status --todo` dit ce qui reste ; ensuite `alta upgrade morning-brief --yes` relance les parties. |

D'autres cas : [Dépannage](/fr/troubleshooting).

<NextSteps :items="[
  { title: 'Empaqueter un agent', text: 'Un vrai agent, avec une connexion, un horaire et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Trouver et installer un chart', text: 'Chercher dans le store et installer un chart publié par quelqu’un d’autre.', link: '/fr/marketplace/find-and-install', kind: 'tutorial' },
  { title: 'Comment marche Alta', text: 'D’un dossier sur un disque à un agent sur une machine.', link: '/fr/start/how-it-works', kind: 'concept' },
]" />
