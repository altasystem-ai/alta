---
title: "scaffold"
type: "reference"
outline: [2,2]
---


# `scaffold` {#top}

Les fichiers qu'écrit `alta world new`, sous forme de données : un départ valide pour chaque genre de contenu d'Alta World.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

Depuis `@altasystem/sdk/world` : l'importer enregistre les formats du jeu auprès de `@altasystem/sdk`.

## Exemple {#example}

<!-- example: examples/sdk/world/scaffold.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/world/scaffold.txt -->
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

- [@altasystem/sdk/world](/fr/reference/sdk/)
- [Erreurs (World)](/fr/reference/errors)
- [@altasystem/sdk](https://docs.altasystem.ai/fr/reference/sdk/)
