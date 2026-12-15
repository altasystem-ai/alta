---
title: "Utiliser avec un agent IA"
type: guide
split: true
aside: false
description: "Donner à un agent de code la doc et les outils d'Alta : llms.txt, les pages en Markdown, le MCP auteur et les sorties JSON de la CLI."
---

# Utiliser avec un agent IA

À la fin de cette page, un agent de code (Claude Code, Codex ou un autre) lit cette documentation et vérifie chaque chart qu'il écrit avec les règles du moteur.

<Prereqs time="5 minutes">

- La commande `alta` dans le chemin : voir [Installer la CLI](/fr/start/install).
- Un agent qui peut lancer des commandes ou se brancher à un serveur MCP.

</Prereqs>

<Steps>

<Step title="Lui donner la doc" id="docs">

La doc est publiée aussi pour les agents. `https://docs.altasystem.ai/llms.txt` commence par les règles qu'un agent suit pour écrire ou installer un chart, puis liste chaque page publique en une ligne. Chaque page est aussi servie en Markdown simple : ajouter `.md` à son adresse. Pour un outil qui lit des fichiers entiers, `llms-full.txt` contient tout le site en un fichier, et un fichier plus petit contient chaque section (`llms-start.txt`, `llms-charts.txt`, `llms-store.txt`, `llms-extend.txt`, `llms-reference.txt`).

Donner à l'agent l'adresse de `llms.txt` et le laisser choisir les pages qu'il lui faut.

<template #code>

```text [Consigne]
Lire https://docs.altasystem.ai/llms.txt,
puis les pages utiles. Écrire un Agent Chart
dans ./morning-brief. Lancer `alta lint morning-brief`
après chaque changement, et corriger chaque
problème signalé avant de s'arrêter.
```

</template>
</Step>

<Step title="Brancher le MCP auteur" id="mcp">

`alta mcp --author --root <dossier>` lance un serveur MCP sur l'entrée et la sortie standard. Il donne à l'agent des outils pour créer, lire, écrire et vérifier du contenu dans un seul dossier, et rien d'autre : aucune commande, aucun réseau, aucun fichier hors de la racine.

Ses onze outils : `docs` (les guides, standards et exemples), `schema`, `executors` et `checks` (les listes fermées d'actions et de preuves), `step` (vérifier des étapes seules pendant qu'il les écrit), `scaffold`, `list`, `read`, `write`, `check` et `pack` (un essai à blanc qui n'écrit rien). Chacun est décrit dans [Outils du MCP auteur](/fr/reference/mcp/tools).

Le serveur auteur n'est pas encore dans le paquet npm : il se lance depuis une copie du dépôt (`git clone https://github.com/altasystem-ai/alta.git`, puis `npm install` dedans). Sans copie du dépôt, passer à l'étape suivante : la CLI vérifie les mêmes règles.

<template #code>

```sh [Terminal]
claude mcp add alta-author -- node ~/alta/tools/cli/bin/alta.mjs mcp --author --root .
```

</template>
</Step>

<Step title="Ou le laisser utiliser la CLI" id="cli">

Sans MCP, l'agent lance `alta` comme une personne. Deux sorties sont faites pour lui : `alta help --json` décrit chaque commande, ses options, ses exemples et ses codes de sortie, et les versions de chaque standard ; `alta lint --json` donne chaque problème avec sa règle, son champ, son message et le lien vers sa section de la page des erreurs, où se trouve la correction.

<template #code>

```sh [Terminal]
alta help --json
alta lint morning-brief --json
```

</template>
</Step>

<Step title="Vérifier son travail" id="verify">

Quoi que l'agent ait écrit, `alta lint` est le juge : ce qu'il accepte, le moteur l'installe. Puis lire soi-même le plan d'installation : `alta template` affiche chaque partie, connexion et preuve, et n'écrit rien.

<template #code>

```sh [Terminal]
alta lint morning-brief
alta template morning-brief
```

</template>
</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| Donner à l'agent un seul dossier comme racine | Une racine qui contient d'autres projets ou des secrets |
| Lui demander de lancer `alta lint` jusqu'à ce que ça passe | Faire confiance à un chart jamais vérifié |
| Le laisser lire les exemples avec `docs` | Des champs inventés de mémoire |

Les outils d'auteur ne touchent jamais la machine hors de leur dossier racine. Un agent qui travaille sur la machine d'un propriétaire ne peut que proposer des actions ; le propriétaire accepte chaque plan. Voir [Jetons, capacités et accord](/fr/reference/mcp/consent).

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Un premier chart en 5 minutes, sur n’importe quelle machine.', link: '/fr/start/quickstart', kind: 'tutorial' },
  { title: 'MCP', text: 'Les outils pour auteurs, et la suite.', link: '/fr/reference/mcp/', kind: 'reference' },
  { title: 'Empaqueter un agent', text: 'Un vrai agent, avec une connexion, un horaire et une réparation.', link: '/fr/charts/guides/agent', kind: 'guide' },
]" />
