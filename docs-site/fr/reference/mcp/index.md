---
title: "MCP"
type: index
description: "Alta parle le Model Context Protocol : le serveur auteur laisse un agent de code écrire et vérifier un chart dans un dossier."
---

# MCP

Alta parle le Model Context Protocol : un agent de code peut utiliser les mêmes outils qu'un auteur, pour créer un chart, lire la référence, écrire des fichiers et les vérifier.

| Profil | Pour | État |
|---|---|---|
| **Auteur** | L'agent de code de l'auteur écrit du contenu dans un dossier, avec [les outils du serveur auteur](/fr/reference/mcp/tools), de `scaffold` à `check` | <Badge type="tip" text="Disponible" /> |
| **Machine** | Les agents d'un propriétaire lisent l'état de sa machine et *proposent* des actions ; le propriétaire accepte chaque plan | <Badge type="warning" text="Aperçu" /> |

Commencer par l'[installation](/fr/reference/mcp/setup). Le serveur auteur ne lance aucune commande, n'ouvre pas le réseau et n'écrit jamais hors de son dossier racine. Aujourd'hui, il tourne depuis une copie du dépôt, pas depuis le paquet npm : sans copie du dépôt, un agent obtient les mêmes vérifications avec la CLI ([Avec un agent IA](/fr/start/agents)).
