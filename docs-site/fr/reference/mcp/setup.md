---
title: "Installer le MCP auteur"
type: reference
description: "Brancher le serveur MCP auteur sur un agent de code : la commande, ses deux options, Claude Code et les clients à fichier de configuration."
---

# Installer le MCP auteur

Le serveur auteur est lancé par la commande `alta` : `alta mcp --author --root <dir>` parle MCP sur l'entrée et la sortie standard, pour un dossier de contenu. Il s'ajoute une fois à l'agent ; l'agent le lance quand il en a besoin.

<Callout type="note">

Le serveur auteur n'est pas encore dans le paquet npm. Il demande `alta` installé depuis une copie du dépôt : voir [Depuis le dépôt](/fr/start/install#depuis-le-depot). Avec le paquet npm, la commande répond que le serveur auteur ne fait pas partie de ce paquet et sort avec le code 2.

</Callout>

## La commande {#command}

```text
alta mcp --author --root <dir>
```

| Option | Description |
|---|---|
| `--author` | Le profil auteur : créer, lire, écrire et vérifier du contenu. Le seul profil disponible aujourd'hui. |
| `--root` | Le dossier où l'agent travaille. Il ne lit et n'écrit rien en dehors, ne suit aucun lien qui en sort, et n'écrit que des fichiers `.json`, `.md` et `.txt`. |

## Claude Code {#claude-code}

Depuis le dossier du contenu :

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

## Claude Desktop, Cursor et les autres clients {#config-file}

Les clients qui lisent un fichier de configuration prennent la même commande. Mettre le chemin complet du dossier dans `--root` :

<!-- example: examples/mcp/mcp.json -->
```json [mcp.json]
(tiré de l'exemple)
```

## Ce que l'agent peut faire {#tools}

Onze outils pour les charts et les étapes : pour apprendre (`docs`, `schema`, `executors`, `checks`), pour écrire (`scaffold`, `list`, `read`, `write`) et pour vérifier (`step`, `check`, `pack`). Chacun est sur [Outils du MCP auteur](/fr/reference/mcp/tools), avec ses arguments, et un exemple pour les principaux. Le serveur ne lance jamais de commande et n'ouvre jamais le réseau.

[Avec un agent IA](/fr/start/agents) montre une première session.
