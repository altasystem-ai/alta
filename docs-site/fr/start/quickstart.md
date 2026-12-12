---
title: Démarrage rapide
type: tutorial
description: "Installe Alta OS et la commande alta, crée un Agent Chart, installe-le sur un Mac et vérifie qu'il marche. Environ 30 minutes, la plupart pour l'installation d'Alta OS."
---

# Démarrage rapide

À la fin de cette page, un agent que tu as empaqueté toi-même tourne sur ton Mac, et `alta status` le prouve.

<Prereqs time="30 minutes, la plupart pour l'installation d'Alta OS">

- Un Mac avec une puce Apple, macOS 13 ou plus.
- Node 20 ou plus (`node --version`).

</Prereqs>

<Steps>

<Step title="Installe Alta OS" id="installe-alta-os">

Télécharge l'app depuis la [version Alta OS 0.2.1](https://github.com/altasystem-ai/alta/releases/tag/v0.2.1), fais-la glisser dans Applications et ouvre-la.

L'app s'ouvre sur sa page **Installation**. Fais les étapes jusqu'à **Donner son nom à l'assistant**. Les suivantes peuvent attendre.

Garde l'app ouverte : `alta` installe les charts par elle. Détails : [Installer Alta OS](/fr/start/alta-os).

</Step>

<Step title="Installe la CLI" id="installe-la-cli">

```sh [Terminal]
npm install --global @altasystem/cli
alta help
```

`alta help` liste les commandes. Détails : [Installer la CLI](/fr/start/install).

</Step>

<Step title="Crée un chart" id="cree-un-chart">

Un chart est un dossier qui dit ce dont un agent a besoin. Dans le dossier de ton choix :

```sh [Terminal]
alta chart new morning-brief --kind agent
```

<!-- example: docs-site/.generated/chart-quickstart/new.txt -->
```text [Sortie]
(drawn from the CLI)
```

La commande écrit `morning-brief/` : un `chart.json`, un README, et les fichiers de l'agent sous `agents/morning-brief/`. Ce que veut dire chaque champ : [Anatomie d'un chart](/fr/charts/concepts/anatomy).

</Step>

<Step title="Vérifie-le" id="verifie-le">

`alta lint` applique les mêmes règles que le moteur. Un chart qui passe est un chart que le moteur accepte.

```sh [Terminal]
alta lint ./morning-brief
```

<!-- example: docs-site/.generated/chart-quickstart/lint.txt -->
```text [Sortie]
(drawn from the CLI)
```

L'avertissement est normal : `source` se remplit quand le chart est [publié](/fr/marketplace/publish). Chaque problème que signale `alta lint` nomme sa règle, sa réparation et un lien vers la [page des erreurs](/fr/reference/errors).

</Step>

<Step title="Lis le plan" id="lis-le-plan">

Donne le dossier à `alta install`, avec `./` devant. Sans `--yes`, il affiche le plan et n'installe rien.

```sh [Terminal]
alta install ./morning-brief
```

```text [Sortie]
copied morning-brief 0.1.0 from ./morning-brief to ~/.local/share/alta/charts/local/morning-brief (alta lint: 1 warning)
morning-brief 0.1.0 (agent) on http://127.0.0.1:58498: installable
needs:
  Thinking with a model on this machine · change
risk:
  Risk: medium. The reasons are below.
  - It installs programs on this machine.
  - An agent may reach the network where it chooses (channel.send).
network:
  Works with the network off. Some extras use online services.
parts:
  bind-need-mind       runtime.bind {"kind":"mind","provider":"local"}   no undo
  agent                agent.create {"agent":"morning-brief","chart":"morning-brief"}   undo: agent.archive
proofs:
  model
  agent morning-brief

Nothing installed (only the copy above was made). Run it again with --yes to install: each part runs as planned above, nothing else.
```

Le plan nomme l'IA avec laquelle l'agent réfléchit (celle que l'installation a choisie), le risque et ses raisons, chaque partie avec son annulation, et les preuves.

</Step>

<Step title="Installe-le" id="installe-le">

```sh [Terminal]
alta install ./morning-brief --yes
```

Chaque partie tourne dans l'ordre, puis chaque preuve est vérifiée :

```text [Sortie]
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

</Step>

<Step title="Vérifie qu'il marche" id="verifie-qu-il-marche">

```sh [Terminal]
alta status morning-brief
openclaw agent --agent morning-brief -m "Qui es-tu ?"
```

`alta status morning-brief` montre la release avec ses deux états : conforme (comme installée ?) et santé (est-ce que ça marche ?). La seconde commande pose une question à l'agent. La release est aussi sur la page **Système** de l'app Alta OS, sous **Installé**.

</Step>

</Steps>

## Si quelque chose échoue

| Ce que dit `alta` | Quoi faire |
| --- | --- |
| Il ne joint aucun serveur | Ouvre l'app Alta OS, puis relance la commande. |
| `morning-brief` n'est pas un chart que la machine connaît | Ajoute `./` devant le dossier : `./morning-brief`. |
| Le chart a besoin de `alta-os` | Fais l'installation d'Alta OS jusqu'à **Donner son nom à l'assistant**. |
| L'id est déjà pris | Change `"id"` dans `chart.json` : un chart d'Alta OS lui-même a cet id. |

D'autres cas : [Dépannage](/fr/troubleshooting).

## Change-le, puis retire-le

Pour changer l'agent, modifie ses fichiers, monte `"version"` dans `chart.json` (par exemple à `0.1.1`), puis lance [`alta upgrade`](/fr/reference/cli/upgrade) :

```sh [Terminal]
alta upgrade ./morning-brief --yes
```

[`alta rollback morning-brief`](/fr/reference/cli/rollback) revient à la révision d'avant. Pour retirer l'agent, [`alta uninstall`](/fr/reference/cli/uninstall) lance l'annulation de chaque partie dans l'ordre inverse :

```sh [Terminal]
alta uninstall ./morning-brief --yes
```

<NextSteps :items="[
  { title: 'Empaqueter un agent', text: 'Un vrai agent, avec une connexion, un horaire et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Comment marche Alta', text: 'D’un dossier sur un disque à un agent sur une machine.', link: '/fr/start/how-it-works', kind: 'concept' },
  { title: 'Publier un chart', text: 'Épingle un commit, liste-le dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
  { title: 'Utiliser la doc avec ton agent', text: 'Donne à un agent de code la doc et les outils.', link: '/fr/start/agents', kind: 'guide' },
]" />
