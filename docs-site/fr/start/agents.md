---
title: "Utiliser la doc avec ton agent"
type: guide
split: true
aside: false
description: "Donne à ton agent de code la doc et les outils d'Alta : llms.txt, les pages en Markdown, le MCP auteur et les sorties JSON de la CLI."
---

# Utiliser la doc avec ton agent

Ton agent de code (Claude Code, Codex ou un autre) peut écrire du contenu Alta aussi bien que toi, s'il lit la même doc et passe les mêmes vérifications. Cette page lui donne les deux.

<Prereqs time="5 minutes">

- La commande `alta` dans ton chemin : voir [Installer la CLI](/fr/start/install).
- Un agent qui peut lancer des commandes ou se brancher à un serveur MCP.

</Prereqs>

<Steps>

<Step title="Donne-lui la doc" id="docs">

La doc est publiée aussi pour les agents. `https://docs.altasystem.ai/llms.txt` liste chaque page publique en une ligne, et `llms-full.txt` contient tout le site en un fichier. Chaque page est aussi servie en Markdown simple : ajoute `.md` à son adresse.

Donne à ton agent l'adresse de `llms.txt` et laisse-le choisir les pages qu'il lui faut.

<template #code>

```text [Consigne]
Lis https://docs.altasystem.ai/llms.txt,
puis les pages qu'il te faut. Écris le contenu
Alta dans ./my-pack. Lance `alta lint my-pack`
après chaque changement, et répare chaque
problème signalé avant de t'arrêter.
```

</template>
</Step>

<Step title="Branche le MCP auteur" id="mcp">

`alta mcp --author --root <dossier>` lance un serveur MCP sur l'entrée et la sortie standard. Il donne à ton agent des outils pour créer, lire, écrire et vérifier du contenu dans un seul dossier, et rien d'autre : aucune commande, aucun réseau, aucun fichier hors de la racine.

Ses outils : `genres` (ce qu'on peut faire), `docs` (les guides, standards et exemples), `schema`, `executors` et `checks` (les listes fermées d'actions et de preuves), `step` (vérifier des étapes seules pendant qu'il les écrit), `scaffold`, `list`, `read`, `write`, `check` et `pack` (un essai à blanc qui n'écrit rien).

<template #code>

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

</template>
</Step>

<Step title="Ou laisse-le utiliser la CLI" id="cli">

Sans MCP, l'agent lance `alta` comme toi. Deux sorties sont faites pour lui : `alta help --json` décrit chaque commande, ses options, ses exemples et ses codes de sortie, et les versions de chaque standard ; `alta lint --json` donne chaque problème avec sa règle, son champ, sa réparation et le lien vers sa section de la page des erreurs.

<template #code>

```sh [Terminal]
alta help --json
alta lint my-pack --json
```

</template>
</Step>

<Step title="Vérifie son travail" id="verify">

Quoi que l'agent ait écrit, `alta lint` est le juge : ce qu'il accepte, le jeu le joue. Puis regarde toi-même dans le jeu.

<template #code>

```sh [Terminal]
alta lint my-pack
alta dev my-pack
```

</template>
</Step>

</Steps>

## Pièges

| À faire | À éviter |
|---|---|
| Donner à l'agent un seul dossier comme racine | Une racine qui contient d'autres projets ou des secrets |
| Lui demander de lancer `alta lint` jusqu'à ce que ça passe | Faire confiance à un pack jamais vérifié |
| Le laisser lire les exemples avec `docs` | Des champs inventés de mémoire |

Les outils d'auteur ne touchent jamais au monde d'un joueur. Un agent qui travaille dans un monde ne peut que proposer des actions ; le joueur accepte dans le jeu. Voir [La carte de plan et l'accord du joueur](https://world.altasystem.ai/docs/fr/concepts/consent).

<NextSteps :items="[
  { title: 'Démarrage rapide', text: 'Une quête dans ton jeu en cinq minutes.', link: 'https://world.altasystem.ai/docs/fr/quickstart', kind: 'tutorial' },
  { title: 'MCP', text: 'Les outils pour auteurs, et la suite.', link: '/fr/reference/mcp/', kind: 'reference' },
  { title: 'Faire une étape qui le fait', text: 'Des champs, un exécuteur et une preuve.', link: 'https://world.altasystem.ai/docs/fr/guides/quests/do-it-step', kind: 'guide' },
]" />
