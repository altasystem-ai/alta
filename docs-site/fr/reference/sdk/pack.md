---
title: "pack"
type: "reference"
outline: [2,2]
---


# `pack` {#top}

L'empaquetage déterministe : les mêmes fichiers donnent toujours la même archive et la même empreinte d'arbre, le `source.sha256` d'un chart.

<p class="alta-lang-note">Les signatures et leurs descriptions sont en anglais, comme le code.</p>

## Exemple {#example}

<!-- example: examples/sdk/pack.mjs -->
```js [example.mjs]
(drawn from the example)
```

Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.

<!-- example: docs-site/.generated/sdk/pack.txt -->
```text [Sortie]
(drawn from the run)
```

## Fonctions {#functions}

### `pack` {#pack}

```ts
function pack(input: PackFile[]): Packed
```

Packs files into a deterministic tar, with both digests. Throws on a bad path (see checkPackFiles).

### `treeDigest` {#treedigest}

```ts
function treeDigest(files: PackFile[]): string
```

The tree digest (alta.tree/1) of files.

### `unpack` {#unpack}

```ts
function unpack(archive: Uint8Array): PackFile[]
```

Reads back the files of an archive made by `pack` (used by tests and by `alta dev` on an archive).

### `sha256` {#sha256}

```ts
function sha256(input: Uint8Array | string): string
```

The sha256 of bytes (or of a string, as UTF-8), in lower-case hex.

### `checkPackFiles` {#checkpackfiles}

```ts
function checkPackFiles(files: PackFile[]): string[]
```

Problems of a list of files to pack (empty = it can be packed).

### `readTree` {#readtree}

```ts
function readTree(dir: string): PackFile[]
```

Every file under `dir`, with posix paths relative to it, without what `pack` leaves out.

Depuis `@altasystem/sdk/node` (lit le disque).

### `packDir` {#packdir}

```ts
function packDir(dir: string): Packed
```

Packs a folder: deterministic archive, its sha256 and the tree digest (alta.tree/1).

Depuis `@altasystem/sdk/node` (lit le disque).

## Voir aussi

- [SDK](/fr/reference/sdk/)
- [Erreurs](/fr/reference/errors)
