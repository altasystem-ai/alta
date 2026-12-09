---
title: "Alta World tools of the author MCP"
type: "reference"
outline: [2,2]
---


# Alta World tools of the author MCP

The tools the author server offers for Alta World's content (`world_…`), as it lists them to an agent (`tools/list`). The same server serves the protocol's tools (scaffold a chart, read, write, check, pack): they are on the [tools page](https://docs.altasystem.ai/reference/mcp/tools) of the global docs, with how to set it up.

## At a glance

| Tool | What it does | Effect |
|---|---|---|
| [`world_genres`](#world-genres) | Genres of Alta World content | reads only |
| [`world_scaffold`](#world-scaffold) | New Alta World content from a skeleton | writes in the root |

## `world_genres` {#world-genres}

**Genres of Alta World content.** Lists the genres of Alta World content an author can make (quest pack, onboarding and its axis variants, cinematics, universe, mission, sign-in, content chart), the files each one is made of, the kind check reports, and the guide, standard and example to read. Start here for game content.

No argument.

## `world_scaffold` {#world-scaffold}

**New Alta World content from a skeleton.** Writes the skeleton of an Alta World genre (see world_genres) into a folder of the root (default: a folder named after the id), valid as written, then checks it. For an onboarding variant of an axis, give axis: the file is onboarding.`<axis>`.json. Edit the texts afterwards (read, write) and check again.

| Name | Type | Required | Description |
|---|---|---|---|
| `genre` | `quest-pack`, `onboarding`, `cinematics`, `universe`, `mission`, `signin`, `content-chart` | yes | What to make (see world_genres). |
| `id` | string | yes | Lower-case id of the new content: letters, digits, dashes; 2 to 32 characters. |
| `dir` | string | no | Folder of the root to write in (default: the id). Path relative to the root ("/" between folders). Absolute paths, "..", hidden names and symbolic links are refused. |
| `branch` | string | no | Branch a quest pack, mission or item joins (default core). |
| `axis` | string | no | Onboarding only: the axis of the variant (play, agent, fleet, open, store, cockpit, or your own). |
| `template` | `link-code`, `page-code`, `device-code`, `email-link`, `secret`, `tool-browser` | no | signin only: the sign-in template (default link-code). |
| `tool` | `claude`, `codex`, `gh`, `openai`, `voyage`, `wacli`, `rmapi`, `practice` | no | signin only: the tool (default: the template's own); it must offer the template. |
| `carry` | `quests`, `universe` | no | content-chart only: what its alta.world extension carries (default quests). |
| `overwrite` | boolean | no | Replace files that are already there (default false). |

### Example

The agent sends:

```json
{
  "name": "world_scaffold",
  "arguments": {
    "genre": "quest-pack",
    "id": "my-pack"
  }
}
```

It gets back:

```text
created my-pack/quests.json (quest-pack, id my-pack)
ok   my-pack/quests.json (quests)
1 checked, 0 errors, 0 warnings
next: read the files, change the texts (write with overwrite: true), then check my-pack
```
