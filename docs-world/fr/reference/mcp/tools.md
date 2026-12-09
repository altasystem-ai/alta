---
title: "Outils Alta World du MCP auteur"
type: "reference"
outline: [2,2]
---


# Outils Alta World du MCP auteur

Les outils du serveur auteur pour le contenu d'Alta World (`world_…`), tels qu'il les liste à un agent (`tools/list`). Le même serveur sert les outils du protocole (créer un chart, lire, écrire, vérifier, empaqueter) : ils sont sur la [page des outils](https://docs.altasystem.ai/fr/reference/mcp/tools) de la doc globale, avec comment le brancher.

<p class="alta-lang-note">Les descriptions et les réponses sont en anglais, comme le serveur.</p>

## En un coup d'œil

| Outil | Ce qu'il fait | Effet |
|---|---|---|
| [`world_genres`](#world-genres) | Genres of Alta World content | lit seulement |
| [`world_scaffold`](#world-scaffold) | New Alta World content from a skeleton | écrit dans la racine |

## `world_genres` {#world-genres}

**Genres of Alta World content.** Lists the genres of Alta World content an author can make (quest pack, onboarding and its axis variants, cinematics, universe, mission, sign-in, content chart), the files each one is made of, the kind check reports, and the guide, standard and example to read. Start here for game content.

Aucun argument.

## `world_scaffold` {#world-scaffold}

**New Alta World content from a skeleton.** Writes the skeleton of an Alta World genre (see world_genres) into a folder of the root (default: a folder named after the id), valid as written, then checks it. For an onboarding variant of an axis, give axis: the file is onboarding.`<axis>`.json. Edit the texts afterwards (read, write) and check again.

| Nom | Type | Requis | Description |
|---|---|---|---|
| `genre` | `quest-pack`, `onboarding`, `cinematics`, `universe`, `mission`, `signin`, `content-chart` | oui | What to make (see world_genres). |
| `id` | string | oui | Lower-case id of the new content: letters, digits, dashes; 2 to 32 characters. |
| `dir` | string | non | Folder of the root to write in (default: the id). Path relative to the root ("/" between folders). Absolute paths, "..", hidden names and symbolic links are refused. |
| `branch` | string | non | Branch a quest pack, mission or item joins (default core). |
| `axis` | string | non | Onboarding only: the axis of the variant (play, agent, fleet, open, store, cockpit, or your own). |
| `template` | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser` | non | signin only: the sign-in template (default link-code). |
| `tool` | `claude`, `codex`, `gh`, `openai`, `voyage`, `wacli`, `rmapi`, `practice` | non | signin only: the tool (default: the template's own); it must offer the template. |
| `carry` | `quests`, `universe` | non | content-chart only: what its alta.world extension carries (default quests). |
| `overwrite` | boolean | non | Replace files that are already there (default false). |

### Exemple

L'agent envoie:

```json
{
  "name": "world_scaffold",
  "arguments": {
    "genre": "quest-pack",
    "id": "my-pack"
  }
}
```

Il reçoit:

```text
created my-pack/quests.json (quest-pack, id my-pack)
ok   my-pack/quests.json (quests)
1 checked, 0 errors, 0 warnings
next: read the files, change the texts (write with overwrite: true), then check my-pack
```
