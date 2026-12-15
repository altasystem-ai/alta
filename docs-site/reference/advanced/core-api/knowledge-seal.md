---
title: "core/knowledge/seal.ts"
type: "reference"
outline: [2,3]
---

# `core/knowledge/seal.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/knowledge/seal.ts"><code>core/knowledge/seal.ts</code></a> · <code>npm run docs:gen</code></p>

The seal of what the owner confirmed (alta-knowledge-0.1 §6): `hs256:` and the HMAC-SHA256, in hex, of what was confirmed (the space, the block's key or the document's id, the revision, the text, the time), with a key the owner's server keeps on the machine. Pure: no disk, no keychain, no crypto library. The key is given by the caller (the server reads it from the owner's keychain); SHA-256 is written here so that the same code runs everywhere.

**Standards that cite this file**: [alta.knowledge/0.1: what a space knows](/reference/advanced/specs/alta-knowledge-0.1)

## Exports

### `SEAL` <Badge type="info" text="const" />

What a seal says: `hs256:` and 64 hex digits.

```ts
const SEAL = /^hs256:[0-9a-f]{64}$/
```

### `sha256` <Badge type="info" text="function" />

SHA-256 of bytes.

```ts
function sha256(data: Uint8Array): Uint8Array
```

### `hmacSha256` <Badge type="info" text="function" />

HMAC-SHA256 (RFC 2104) of a message with a key, in hex.

```ts
function hmacSha256(key: Uint8Array | string, message: Uint8Array | string): string
```

### `Sealed` <Badge type="info" text="interface" />

What is sealed: the space, the block's key (or the document's id), its revision, its text, when it was confirmed.

```ts
interface Sealed { space: string; key: string; rev: number; text: string; at: string }
```

### `sealMessage` <Badge type="info" text="const" />

The message a seal is made of: the five fields, in this order, as one JSON array (no field can run into another).

```ts
const sealMessage = (s: Sealed): string => …
```

### `sealOf` <Badge type="info" text="const" />

The seal of what the owner confirmed, with the server's key.

```ts
const sealOf = (secret: Uint8Array | string, s: Sealed): string => …
```

### `sealHolds` <Badge type="info" text="function" />

Does this seal say exactly this, with this key? Compared in constant time over the hex digits.

```ts
function sealHolds(secret: Uint8Array | string, s: Sealed, seal: unknown): boolean
```
