---
title: "Universe packs"
type: "reference"
outline: [2,2]
---


# Universe packs {#top}

A universe pack as a folder of files: assemble it, split it, find the file of a field; check guides and scenes against a pack's quests.

From `@altasystem/sdk/world`: importing it registers the game's formats with `@altasystem/sdk`.

## Example {#example}

<!-- example: examples/sdk/world/packs.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/world/packs.txt -->
```text [Output]
(drawn from the run)
```

## Functions {#functions}

### `assemblePack` {#assemblepack}

```ts
function assemblePack(read: (name: string) => unknown): UniversePack
```

The pack, from its files (`read(name)` returns the parsed file, or undefined when it is absent).

### `splitPack` {#splitpack}

```ts
function splitPack(pk: UniversePack): Record<string, unknown>
```

The pack folder's files, from a pack (the inverse of assemblePack).

### `packFileOf` {#packfileof}

```ts
function packFileOf(field: string): { file?: string; field: string }
```

The file of a pack folder a field of the pack lives in, and the field inside that file.

### `withFragments` {#withfragments}

```ts
function withFragments(game: Game, fragments: QuestFragment[]): Game
```

A game with the fragments given added (to check guides and scenes that name a pack's quests).

## See also

- [@altasystem/sdk/world](/reference/sdk/)
- [Errors (World)](/reference/errors)
- [@altasystem/sdk](https://docs.altasystem.ai/reference/sdk/)
