---
title: "validate"
type: "reference"
outline: [2,2]
---


# `validate` {#top}

Check a document in memory: its kind is read from its `schema` field, and every problem comes explained (field, rule, fix).

## Example {#example}

<!-- example: examples/sdk/validate.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/validate.txt -->
```text [Output]
(drawn from the run)
```

## Functions {#functions}

### `validate` {#validate}

```ts
function validate(doc: unknown, env: Env = {}, kind: Kind | undefined = detect(doc)): Result
```

Validates a document: its kind (detected unless given), its problems explained (field, rule, guide).

### `detect` {#detect}

```ts
function detect(doc: unknown): Kind | undefined
```

The kind of a parsed JSON document, from its `schema` field (or `format`, for a kind that says so); undefined when it is not a content file.

### `withFragments` {#withfragments}

```ts
function withFragments(game: Game, fragments: QuestFragment[]): Game
```

A game with the fragments given added (to check guides and scenes that name a pack's quests).

## See also

- [SDK](/reference/sdk/)
- [Errors](/reference/errors)
