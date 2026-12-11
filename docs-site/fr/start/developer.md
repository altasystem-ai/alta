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

Télécharge l'app depuis la [version Alta OS 0.2.0](https://github.com/altasystem-ai/alta/releases/tag/v0.2.0), fais-la glisser dans Applications et ouvre-la. Elle s'ouvre sur sa page **Installation** : fais au moins ses premières sections, qui installent le runtime OpenClaw, l'IA avec laquelle tes agents réfléchissent, et le chart `alta-os` dont les charts d'agent ont besoin. Chaque étape attend ton oui.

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
alta lint morning-brief
alta template morning-brief
```

`alta chart new` écrit le dossier `morning-brief/` : `chart.json`, un README, et les fichiers de l'agent sous `agents/helper/`. `alta lint` le vérifie avec les règles du moteur. `alta template` affiche ce que ferait une installation, sans serveur et sans rien écrire. Cherche sa ligne `requires:` : elle nomme `alta-os`, le chart que l'installation a mis en place.

Ce que veut dire chaque champ : [Ton premier chart en 5 minutes](/fr/charts/quickstart).

</Step>

<Step title="Installe-le" id="installe-le">

Donne le dossier à `alta install`, avec `./` devant :

```sh [Terminal]
alta install ./morning-brief
```

Il vérifie le dossier, le copie dans `~/.local/share/alta/charts/local/morning-brief/`, et demande le plan au serveur d'Alta OS. Il affiche le plan et ne change rien : les valeurs, les connexions, chaque partie avec la façon de l'annuler, et les preuves. Lis-le, puis lance-le :

```sh [Terminal]
alta install ./morning-brief --yes
```

Chaque partie tourne dans l'ordre, puis chaque preuve est vérifiée. Un chart dont l'id est déjà pris par un chart d'Alta OS lui-même est refusé : choisis un autre id.

</Step>

<Step title="Vois-le" id="vois-le">

```sh [Terminal]
alta status
alta status morning-brief
```

`alta status` liste chaque release du Mac. `alta status morning-brief` montre la tienne, objet par objet, avec ses deux états : conforme (comme installée ?) et santé (est-ce que ça marche ?). La même release est sur la page **Système** de l'app Alta OS.

</Step>

<Step title="Change-le et mets-le à jour" id="mets-le-a-jour">

Modifie l'agent, par exemple `morning-brief/agents/helper/SOUL.md`. Puis monte `"version"` dans `morning-brief/chart.json`, de `0.1.0` à `0.1.1` : c'est une nouvelle version qui fait une nouvelle révision.

```sh [Terminal]
alta lint morning-brief
alta upgrade ./morning-brief
alta upgrade ./morning-brief --yes
```

Le premier `alta upgrade` affiche le plan de la nouvelle révision, le second le lance : les parties déjà là sont gardées, l'agent dont les fichiers ont changé est réécrit. `alta status --history morning-brief` liste chaque révision, et `alta rollback morning-brief` revient à la précédente.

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
