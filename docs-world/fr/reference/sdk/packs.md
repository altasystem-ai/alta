---
title: "Packs d'univers"
type: "reference"
outline: [2,2]
---


# Packs d'univers {#top}

Un pack d'univers comme un dossier de fichiers : l'assembler, le découper, trouver le fichier d'un champ ; vérifier guides et scènes avec les quêtes d'un pack.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

Depuis `@altasystem/sdk/world` : l'importer enregistre les formats du jeu auprès de `@altasystem/sdk`.

## Exemple {#example}

<!-- example: examples/sdk/world/packs.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/world/packs.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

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

## Voir aussi

- [@altasystem/sdk/world](/fr/reference/sdk/)
- [Erreurs (World)](/fr/reference/errors)
- [@altasystem/sdk](https://docs.altasystem.ai/fr/reference/sdk/)
