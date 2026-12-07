---
title: "validate"
type: "reference"
outline: [2,2]
---


# `validate` {#top}

Vérifier un document en mémoire : sa sorte est lue dans son champ `schema`, et chaque problème vient expliqué (champ, règle, réparation).

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/validate.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/validate.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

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

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
