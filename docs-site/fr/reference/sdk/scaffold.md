---
title: "scaffold"
type: "reference"
outline: [2,2]
---


# `scaffold` {#top}

Les fichiers qu'écrit `alta new`, sous forme de données : un départ valide pour chaque genre.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/scaffold.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

### `scaffold` {#scaffold}

```ts
function scaffold(genre: Genre, opts: ScaffoldOptions): ScaffoldFile[]
```

The files of a new piece of content. Throws on an unknown genre or a malformed id.

### `resolveGenre` {#resolvegenre}

```ts
function resolveGenre(name: string): Genre | undefined
```

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
