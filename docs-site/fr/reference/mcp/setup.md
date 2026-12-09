---
title: "Installer le MCP auteur"
type: reference
---

# Installer le MCP auteur

Le serveur auteur fait partie de la commande `alta` : `alta mcp --author --root <dir>` parle MCP sur l'entrée et la sortie standard, pour un dossier de contenu. Ajoute-le une fois à ton agent ; l'agent le lance quand il en a besoin.

## La commande {#command}

```text
alta mcp --author --root <dir>
```

| Option | Description |
|---|---|
| `--author` | Le profil auteur : créer, lire, écrire et vérifier du contenu. Le seul profil disponible aujourd'hui. |
| `--root` | Le dossier où l'agent travaille. Il ne lit et n'écrit rien en dehors, ne suit aucun lien qui en sort, et n'écrit que des fichiers `.json`, `.md` et `.txt`. |

## Claude Code {#claude-code}

Depuis le dossier de ton contenu :

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

## Claude Desktop, Cursor et les autres clients {#config-file}

Les clients qui lisent un fichier de configuration prennent la même commande. Mets le chemin complet de ton dossier dans `--root` :

<!-- example: examples/mcp/mcp.json -->
```json [mcp.json]
(tiré de l'exemple)
```

## Ce que l'agent peut faire {#tools}

Douze outils : pour apprendre (`genres`, `docs`, `schema`, `executors`, `checks`), pour écrire (`scaffold`, `list`, `read`, `write`) et pour vérifier (`step`, `check`, `pack`). Chacun est sur [Outils du MCP auteur](/fr/reference/mcp/tools), avec ses arguments et un exemple. Le serveur ne lance jamais de commande et n'ouvre jamais le réseau.

Le guide [Brancher le MCP auteur](https://world.altasystem.ai/docs/fr/guides/tools/connect-mcp) montre une première session.
