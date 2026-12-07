---
title: "schemas"
type: "reference"
outline: [2,2]
---


# `schemas` {#top}

Le JSON Schema de chaque standard, pour un éditeur, un formulaire ou un autre langage.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/schemas.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/schemas.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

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

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
