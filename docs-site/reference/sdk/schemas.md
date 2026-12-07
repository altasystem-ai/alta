---
title: "schemas"
type: "reference"
outline: [2,2]
---


# `schemas` {#top}

The JSON Schema of each standard, for an editor, a form or another language.

## Example {#example}

<!-- example: examples/sdk/schemas.mjs -->
```js [example.mjs]
(drawn from the example)
```

Run it from a folder where the package is installed: `node example.mjs`.

<!-- example: docs-site/.generated/sdk/schemas.txt -->
```text [Output]
(drawn from the run)
```

## Functions {#functions}

### `schemaFor` {#schemafor}

```ts
function schemaFor(schemaField: string): Schema | undefined
```

The schema of a document, by its `schema` field (or `format`: `alta.system/1`).

### `validateSchema` {#validateschema}

```ts
function validateSchema(schema: Schema, value: unknown): string[]
```

Problems of a value against a schema (empty = valid): `<path>: <reason>`.

### `schemaFields` {#schemafields}

```ts
function schemaFields(doc: Schema): SchemaField[]
```

Every field of a schema: the properties of its definitions and its root, each once (a shared node is walked once).

## See also

- [SDK](/reference/sdk/)
- [Errors](/reference/errors)
