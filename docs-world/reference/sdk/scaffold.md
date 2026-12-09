---
title: "scaffold"
type: "reference"
outline: [2,2]
---


# `scaffold` {#top}

The files `alta world new` writes, as data: a valid start for each genre of Alta World content.

From `@altasystem/sdk/world`: importing it registers the game's formats with `@altasystem/sdk`.

## Example {#example}

<!-- example: examples/sdk/world/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/world/scaffold.txt -->
```text [Output]
(drawn from the run)
```

## Functions {#functions}

### `scaffold` {#scaffold}

```ts
function scaffold(genre: Genre, opts: ScaffoldOptions): ScaffoldFile[]
```

The files of a new piece of content. Throws on an unknown genre or a malformed id.

### `resolveGenre` {#resolvegenre}

```ts
function resolveGenre(name: string): Genre | undefined
```

## See also

- [@altasystem/sdk/world](/reference/sdk/)
- [Errors (World)](/reference/errors)
- [@altasystem/sdk](https://docs.altasystem.ai/reference/sdk/)
