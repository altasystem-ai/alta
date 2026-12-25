---
title: "Faire écrire un pack par un agent"
type: guide
description: "Brancher le MCP auteur à Claude Code ou à tout client MCP, et laisser ton agent créer, écrire et vérifier du contenu dans un dossier."
---

# Faire écrire un pack par un agent

Tu veux qu'un agent IA écrive un pack de quêtes pour toi, et qu'il vérifie son travail avant de te le rendre.

## Solution

Donne à ton client MCP le serveur auteur de `alta` ([installé depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : le paquet npm ne le contient pas). Dans un dossier de projet, `.mcp.json` (Claude Code, et les clients qui lisent le même format) :

<!-- example: examples/recipes/mcp/mcp.json -->
```json [.mcp.json]
(tiré de l'exemple)
```

Ou ajoute-le depuis le terminal avec Claude Code :

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

Puis demande, par exemple : *« Fais un pack de quêtes dans my-pack avec une quête qui installe ripgrep, en anglais et en français, et vérifie-le. »*

## Comment ça marche

`alta mcp --author --root <dossier>` sert des outils sur stdio à l'agent qui l'a lancé : lister les genres (`world_genres`), lire un guide et un exemple, créer un squelette valide (`world_scaffold`, ou `scaffold` pour un chart), lire et écrire des fichiers (`read`, `write`), les vérifier comme `alta lint` (`check`), et `pack` en essai à blanc. Pour les étapes qui font quelque chose, il a aussi `executors`, `checks` et `step`, qui vérifie des étapes seules. Chaque fichier que l'agent lit ou écrit doit être dans `<dossier>` : il ne peut rien toucher d'autre, ne lance rien sur ta machine et n'envoie rien nulle part.

## Variantes

- **Un dossier plus étroit.** `--root ./my-pack` garde l'agent dans un seul pack.
- **Avant que `alta` soit dans ton chemin.** Utilise `"command": "node"` et `"args": ["<chemin de alta>/tools/cli/bin/alta.mjs", "mcp", "--author", "--root", "."]`.
- **Puis vérifie toi-même.** `alta lint my-pack` et `alta world dev my-pack` marchent sur ce que l'agent a écrit, comme sur tout pack.

<NextSteps :items="[
  { title: 'Brancher le MCP auteur', text: 'Laisse ton agent lire et écrire tes fichiers.', link: '/fr/guides/tools/connect-mcp', kind: 'guide' },
  { title: 'MCP auteur', text: 'Les outils que le serveur donne à ton agent.', link: 'https://docs.altasystem.ai/fr/reference/mcp/', kind: 'reference' },
]" />
