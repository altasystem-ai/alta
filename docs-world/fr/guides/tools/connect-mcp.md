---
title: "Brancher le MCP auteur"
type: guide
split: true
aside: false
description: "Donne à Claude Code, Claude Desktop ou Cursor les outils d'un auteur, enfermés dans un dossier : créer, écrire et vérifier du contenu depuis une conversation."
---

# Brancher le MCP auteur

Tu donnes à ton agent les outils d'un auteur : il crée du contenu depuis un squelette, lit les guides et les standards, écrit les fichiers et les vérifie avec les mêmes règles que `alta lint`. Tout se passe dans un dossier que tu choisis. Le serveur ne lance aucune commande, n'ouvre aucune connexion réseau, et ne lit ni n'écrit jamais hors de ce dossier.

<Prereqs time="5 minutes">

- La commande `alta`, [installée depuis le dépôt](https://docs.altasystem.ai/fr/start/install#depuis-le-depot) : le serveur auteur en fait partie, pas du paquet npm.
- Claude Code, Claude Desktop, Cursor, ou tout client qui parle MCP.

</Prereqs>

<Steps>

<Step title="Choisis le dossier" id="root">

`--root` est le seul dossier que l'agent voit. Chaque chemin est relatif à lui : un chemin absolu, `..`, un nom caché ou un lien symbolique est refusé, et seuls des fichiers `.json`, `.md` et `.txt` sont écrits. Commence avec un dossier vide pour ton contenu.

<template #code>

```sh [Terminal]
mkdir my-content
cd my-content
```

</template>
</Step>

<Step title="Ajoute-le à Claude Code" id="claude-code">

Dans le dossier, ajoute le serveur une fois. Claude Code le lance quand il en a besoin, avec le dossier où tu étais comme racine.

<template #code>

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

</template>
</Step>

<Step title="Ou ajoute-le à Claude Desktop ou Cursor" id="desktop">

Les applications de bureau lisent un fichier de configuration : `claude_desktop_config.json` pour Claude Desktop, `.cursor/mcp.json` pour Cursor. Ajoute le serveur avec le chemin absolu de ton dossier, puis relance l'application. Si elle ne trouve pas `alta`, donne son chemin complet, tel que `which alta` l'affiche.

<template #code>

<!-- example: examples/mcp/mcp.json -->
```json [mcp.json]
(tiré de l'exemple)
```

</template>
</Step>

<Step title="Connais ses outils" id="tools">

L'agent travaille en boucle : il regarde ce qu'il peut créer, lit le guide, crée un squelette, écrit, et vérifie jusqu'à ce que tout passe. Chaque problème revient avec le fichier, le champ, la règle et le lien vers sa réparation.

| Outil | Ce qu'il fait |
|---|---|
| `world_genres`, `docs`, `schema` | ce qu'on peut créer, les guides et les standards, le schéma d'un fichier |
| `executors`, `checks`, `step` | ce qu'une étape peut lancer et prouver ; vérifier des étapes seules |
| `world_scaffold` | crée du contenu du jeu depuis un squelette, déjà vérifié (`scaffold` : un chart) |
| `list`, `read`, `write` | les fichiers du dossier |
| `check` | vérifie un fichier ou un dossier, comme `alta lint` |
| `pack` | l'empreinte d'un dossier, sans rien écrire |

<template #code>

```text [Ce que l'agent appelle]
world_scaffold { "genre": "quest-pack", "id": "my-pack", "dir": "my-pack" }
read           { "path": "my-pack/quests.json" }
write          { "path": "my-pack/quests.json", "content": "…", "overwrite": true }
check          { "path": "my-pack" }
```

</template>
</Step>

<Step title="Demande du contenu, puis vérifie toi-même" id="verify">

Demande à ton agent, par exemple : « Crée un pack de quêtes my-pack avec une étape qui nomme l'assistant, et vérifie-le. » Quand il a fini, vérifie le dossier toi-même : c'est la même vérification.

<template #code>

```sh [Terminal]
alta lint my-pack
```

```text [Sortie]
ok   my-pack/quests.json (quests)
1 checked, 0 errors, 0 warnings
```

</template>
</Step>

</Steps>

<TryIt cmd="alta world dev my-pack">

Ouvre l'adresse affichée : ce que ton agent a écrit est dans le jeu. Rien ne tourne sur ta machine.

</TryIt>

## Pièges

| À faire | À éviter |
|---|---|
| Un dossier de contenu comme racine | Ton dossier personnel comme racine : l'agent le voit en entier |
| Vérifier tout le dossier : un guide ne connaît que les quêtes et les scènes de son dossier | Vérifier un fichier seul, puis te demander pourquoi une quête est inconnue |
| Relire ce que l'agent a écrit avant de le partager | Publier sans relire : la vérification prouve la forme, pas le sens |

Limites connues, dites simplement : c'est le profil auteur seulement. Le serveur ne joue pas au jeu, ne lance aucune action et ne publie rien : `pack` donne une empreinte et n'écrit rien, et `alta publish` reste une commande que tu lances.

## Aller plus loin

- [MCP](https://docs.altasystem.ai/fr/reference/mcp/) : les serveurs, leurs outils et les règles d'accord.
- [Installer le MCP auteur](https://docs.altasystem.ai/fr/reference/mcp/setup) : chaque option.
- [Avec ton agent](https://docs.altasystem.ai/fr/start/agents) : les autres façons dont un agent lit cette doc.

<NextSteps :items="[
  { title: 'Faire une étape qui le fait', text: 'Ce qu’il faut demander à ton agent d’écrire.', link: '/fr/guides/quests/do-it-step', kind: 'guide' },
  { title: 'Valider en CI', text: 'La même vérification à chaque push.', link: '/fr/guides/tools/validate-ci', kind: 'guide' },
  { title: 'MCP', text: 'Les serveurs et leurs outils.', link: 'https://docs.altasystem.ai/fr/reference/mcp/', kind: 'reference' },
]" />
