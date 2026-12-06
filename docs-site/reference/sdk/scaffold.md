---
title: "scaffold"
type: "reference"
outline: [2,2]
---


# `scaffold` {#top}

The files `alta new` writes, as data: a valid start for each genre.

## Example {#example}

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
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

- [SDK](/reference/sdk/)
- [Errors](/reference/errors)
