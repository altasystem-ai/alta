---
title: D'Alta OS à ton premier chart installé
type: tutorial
description: "Le chemin du développeur, de bout en bout : installe l'app Alta OS et la commande alta, crée un chart, installe-le sur ton Mac, vois-le, change-le, mets-le à jour et retire-le."
---

# D'Alta OS à ton premier chart installé

Voici tout le chemin sur une page. Tu installes l'app Alta OS, puis la commande `alta`, tu crées un chart d'agent, et tu l'installes sur ton propre Mac. Ensuite tu le vois, tu le changes, tu le mets à jour et tu le retires. Chaque étape renvoie à la page qui la raconte en détail.

<Prereqs time="30 minutes, plus l'installation d'Alta OS">

- Un Mac avec une puce Apple, macOS 13 ou plus.
- Node 20 ou plus (`node --version`).

</Prereqs>

<Steps>

<Step title="Installe Alta OS" id="installe-alta-os">

Télécharge l'app depuis la [version Alta OS 0.2.0](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0), fais-la glisser dans Applications et ouvre-la. Elle s'ouvre sur sa page **Installation** : fais ses étapes jusqu'à **Donner son nom à l'assistant**. Elles installent le runtime OpenClaw, l'IA avec laquelle tes agents réfléchissent (Claude, ChatGPT, ou un modèle local qui ne demande aucun compte) et le chart `alta-os` dont les charts d'agent ont besoin. Chaque étape attend ton oui ; les suivantes peuvent attendre.

Garde l'app ouverte : `alta` installe par son serveur. Vois [Installer Alta OS](/fr/start/alta-os).

</Step>

<Step title="Installe la CLI" id="installe-la-cli">

```sh [Terminal]
npm install --global @altasystem/cli
alta help
```

Vois [Installer la CLI](/fr/start/install).

</Step>

<Step title="Crée un chart" id="cree-un-chart">

Dans le dossier de ton choix :

```sh [Terminal]
alta chart new morning-brief --kind agent
alta lint ./morning-brief
alta template morning-brief
```

`alta chart new` écrit le dossier `morning-brief/` : `chart.json`, un README, et les fichiers de l'agent sous `agents/morning-brief/`. `alta lint` le vérifie avec les règles du moteur. `alta template` affiche ce que ferait une installation, sans serveur et sans rien écrire. Cherche sa ligne `requires:` : elle nomme `alta-os`, le chart que l'installation a mis en place.

Ce que veut dire chaque champ : [Ton premier chart en 5 minutes](/fr/start/quickstart).

</Step>

<Step title="Installe-le" id="installe-le">

Donne le dossier à `alta install`, avec `./` devant :

```sh [Terminal]
alta install ./morning-brief
```

Il vérifie le dossier, le copie dans `~/.local/share/alta/charts/local/morning-brief/`, et demande le plan au serveur d'Alta OS. Il affiche le plan et n'installe rien : l'IA avec laquelle l'agent réfléchira (celle que l'installation a choisie), le risque et ses raisons, chaque partie avec la façon de l'annuler, et les preuves. Sur un Mac dont l'installation a choisi un modèle local, ça donne :

```text [Sortie]
copied morning-brief 0.1.0 from ./morning-brief to ~/.local/share/alta/charts/local/morning-brief (alta lint: 1 warning)
morning-brief 0.1.0 (agent) on http://127.0.0.1:58498: installable
needs:
  Morning Brief will think with a model on this machine · change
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

Sans le `./`, `morning-brief` est lu comme l'id d'un chart que le Mac connaît déjà : la commande s'arrête et dit d'ajouter `./`. Lis le plan, puis lance-le :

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

L'agent existe maintenant dans OpenClaw : `openclaw agent --agent morning-brief -m "Qui es-tu ?"` lui pose une question. Un chart dont l'id est déjà pris par un chart d'Alta OS lui-même est refusé avant toute copie : change `"id"` dans `chart.json`.

</Step>

<Step title="Vois-le" id="vois-le">

```sh [Terminal]
alta status
alta status morning-brief
```

`alta status` liste chaque release du Mac. `alta status morning-brief` montre la tienne, objet par objet, avec ses deux états : conforme (comme installée ?) et santé (est-ce que ça marche ?). La même release est sur la page **Système** de l'app Alta OS, sous **Installé**. Elle reste **Non lu** tant que le gardien ne l'a pas lue : le gardien est installé par l'étape **Le gardien** de l'installation.

</Step>

<Step title="Change-le et mets-le à jour" id="mets-le-a-jour">

Modifie l'agent, par exemple `morning-brief/agents/morning-brief/SOUL.md`. Puis monte `"version"` dans `morning-brief/chart.json`, de `0.1.0` à `0.1.1` : c'est une nouvelle version qui fait une nouvelle révision.

```sh [Terminal]
alta lint ./morning-brief
alta upgrade ./morning-brief
alta upgrade ./morning-brief --yes
```

Le premier `alta upgrade` recopie le dossier et affiche le plan de la nouvelle révision ; le second le lance : les parties déjà là sont gardées, l'agent dont les fichiers ont changé est réécrit (`written again (the new version changes their files): agent`). La copie d'avant va dans `~/.local/share/archive/`. `alta status --history morning-brief` liste chaque révision, et `alta rollback morning-brief` revient à la précédente.

</Step>

<Step title="Retire-le" id="retire-le">

```sh [Terminal]
alta uninstall ./morning-brief --yes
```

L'annulation de chaque partie tourne, dans l'ordre inverse, et la fiche de la release part aux archives. `alta status` ne la liste plus.

</Step>

</Steps>

## Ce que tu as fait

- Installé Alta OS, le moteur qui installe, prouve et répare les charts sur ton Mac.
- Fait vivre un chart en entier : créé, vérifié, installé, vu, mis à jour, retiré. Chaque changement a attendu un oui.

<NextSteps :items="[
  { title: 'Empaqueter un agent', text: 'Un vrai agent, avec une connexion, un horaire et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
  { title: 'Déploie ton premier chart avec Alta', text: 'Un chart d’équipe avec des outils MCP, des événements et des flows.', link: '/fr/charts/tour', kind: 'tutorial' },
  { title: 'Publier un chart', text: 'Épingle un commit, liste-le dans un dépôt de charts.', link: '/fr/marketplace/publish', kind: 'guide' },
]" />
