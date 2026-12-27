---
name: alta-author
description: Author Alta OS content (quest packs, onboarding guides and their axis variants, cinematics, universe packs, store items, missions) through the alta-author MCP server, and validate it until `check` is green. Use when a task asks to create or change game content of Alta OS / Alta World, or when an `alta-author` MCP server is connected.
---

# Authoring Alta OS content with the alta-author MCP

The `alta-author` MCP server (lot K2, `tools/mcp/author/`) gives you every tool an author needs, bound to one
folder: the **root** (`--root`). It reads the repository's guides, standards and examples, and the game your content
joins; it writes only inside the root; it runs no command and uses no network. The rules of each format live in the
guides and standards, not here: read them through the `docs` tool (one source).

## The tools

| Tool | What it does |
|---|---|
| `world_genres` | What can be made, the files of each genre, its guide, standard and example. **Start here.** |
| `docs` | Reads a guide (`site/guides/quests/create-pack`), a standard (`standards/alta-onboarding-0.2`) or an example (`examples/axes/agent/onboarding.agent.json`). No name: the list. |
| `schema` | The JSON Schema of a file (`alta.quests`, `alta.onboarding`, …): the shape only; `check` has the full rules. |
| `world_scaffold` | Writes a skeleton of a genre into a folder of the root, valid as written, and checks it. `axis` makes an onboarding variant `onboarding.<axis>.json`. |
| `list`, `read`, `write` | The root's files. `write` takes `.json`, `.md`, `.txt`; JSON must parse; replacing needs `overwrite: true`; the folder is checked right after. |
| `check` | Validates a file or folder against the game. Each problem has `file`, `field`, `rule`, `guide`. |
| `pack` | Dry run of `alta pack`: archive sha256 and tree digest (`source.sha256`). Writes nothing. |

## The loop (always the same)

1. `world_genres`, then `docs` on the genre's guide and its example. Copy shapes from the examples: they are valid.
2. `world_scaffold { genre, id }` (ids: lower case, digits, dashes, 2 to 32 characters). Never start from an empty file.
3. `read` the files, change the texts and structure, `write` them back with `overwrite: true`.
4. Read the check report in the result of `write`. For each problem: go to `field`, apply the rule (open `guide`
   with `docs` if unsure), write again. Repeat until `ok: true`. Then `check { path, strict: true }`.
5. `pack { dir }` when the folder is a deliverable (a store item needs its tree digest).

## Rules that trip authors

- Every text shown to a player is `{ "en": "…", "fr": "…" }`; English is the fallback. Write both.
- Quest files and items stay **neutral**: `entity`, `module`, `automation`, `agent`, never a universe's own words.
  Only a universe pack, or an onboarding variant made for one universe, uses its vocabulary.
- A quest has a short `id` and a unique `uid` prefixed by its branch (`core.night-watch.welcome`).
- An onboarding guide only names quests that exist: the game's, or the ones of a quest pack **in the same folder**
  (check the folder, not the file alone). Its scenes come from a `cinematics.json` in the same folder.
- An onboarding variant for a marketing axis is `onboarding.<axis>.json` (axes: `play`, `agent`, `fleet`, `open`,
  `store`, `cockpit`; see `site/guides/onboarding/variant`). The real quests never change; the variant changes the lines, the
  order, the first quest tracked. Install quests prove themselves with `auto`: `app-open` (Mac) or `hosted` (cloud).
- `module` and `agent` genres wait for the engine (lot E1): `world_genres` lists them as reserved.
- A tool refused a path? Paths are relative to the root, with `/`; no `..`, no absolute path, no hidden name, no
  symbolic link. That is by design: do not look for a way around it.

## Example: a quest pack and its onboarding variant

```
world_scaffold { "genre": "quest-pack", "id": "night-watch" }                       -> night-watch/quests.json
read     { "path": "night-watch/quests.json" }  … edit titles and summaries …
write    { "path": "night-watch/quests.json", "content": "…", "overwrite": true }
world_scaffold { "genre": "onboarding", "id": "night-watch", "dir": "night-watch", "axis": "agent" }
                                                                               -> night-watch/onboarding.agent.json
write    { "path": "night-watch/onboarding.agent.json", "content": "… last beat: \"track\": \"core.night-watch.welcome\" …", "overwrite": true }
check    { "path": "night-watch", "strict": true }                             -> ok: true, 2 files
pack     { "dir": "night-watch" }                                              -> tree digest
```

## When the tools are not enough

Write what you had to do by hand, or what the tools could not express, in `docs/standards/DOGFOOD.md` (the friction
log of PLAN-V4 §5.4) if your lot is allowed to, otherwise in your report. Do not hand-edit around a failing `check`.
